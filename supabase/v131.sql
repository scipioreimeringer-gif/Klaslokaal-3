-- =====================================================================
-- Lingavio v131 — two strictly separated Google accounts: "synchronise availability, never learner data".
--
--   Account B (business)  the existing connection (calendar_connections): full lessons. New: other busy appointments in
--                         chosen calendars block lesson time too (only start and end are stored).
--   Account A (Preply)    new, own table and own token (calendar_shield): Lingavio reads ONLY busy times there and writes
--                         ONLY blocks "Busy" with a start and an end, in a calendar of its own.
--
-- Between the two accounts nothing but start, end and "busy" exists. Which block belongs to which lesson is only known
-- here (calendar_shield_blocks, random event ids): not in Google. The same Google account can never be used for both.
--
-- Run ONCE in the Supabase SQL Editor AFTER v130.sql. NON-DESTRUCTIVE: two new tables, three new columns, one rule
-- widened (personal_events.kind also allows 'busy'), new functions, four functions replaced (same names and arguments):
--   gcal_extra_plan (also skips 'busy'), gcal_import_cleanup, booking_srv_gcal (more allowed calls), booking_srv_tick.
-- No lesson, student, appointment or existing connection is changed. Idempotent: safe to run twice.
-- =====================================================================

alter table public.personal_events drop constraint if exists personal_events_kind;
alter table public.personal_events add constraint personal_events_kind check (kind in ('personal','block','preply','busy'));

alter table public.calendar_connections add column if not exists busy_calendars jsonb;      -- [{id,name}]; null = off
alter table public.calendar_connections add column if not exists busy_at timestamptz;
alter table public.calendar_connections add column if not exists busy_error text;

create table if not exists public.calendar_shield (
  user_id uuid primary key references auth.users(id) on delete cascade,
  google_email text not null,
  refresh_token_enc text not null check (refresh_token_enc like 'v1:%'),                     -- AES-256-GCM ciphertext only
  names boolean not null default false,                                                      -- explicit choice: also read the lesson titles (own earnings)
  calendar_id text,                                                                          -- Lingavio's own calendar with the blocks
  read_calendars jsonb not null default '[]',                                                -- [{id,name}] read for busy times
  status text not null default 'ok' check (status in ('ok','revoked')),
  last_error text,
  leak boolean not null default false,                                                       -- the business calendar is visible in this account
  read_at timestamptz,
  pushed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.calendar_shield_blocks (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id uuid not null,
  event_id text not null unique default replace(gen_random_uuid()::text, '-', ''),           -- random: says nothing about the lesson
  primary key (user_id, item_id)
);
alter table public.calendar_shield enable row level security;
alter table public.calendar_shield_blocks enable row level security;
revoke all on public.calendar_shield, public.calendar_shield_blocks from anon, authenticated;

-- 1. The accounts stay apart -------------------------------------------
create or replace function public.calendar_accounts_apart() returns trigger
language plpgsql security definer set search_path = '' as $$
declare a text;
begin
  select lower(s.google_email) into a from public.calendar_shield s where s.user_id = new.teacher_id;
  if a is null then return new; end if;
  if new.google_email is null or lower(new.google_email) = a then raise exception 'SAME_ACCOUNT'; end if;
  if new.import_calendar_id is not null then raise exception 'USE_SHIELD'; end if;           -- Preply times come from account A only
  return new;
end; $$;
drop trigger if exists calendar_accounts_apart on public.calendar_connections;
create trigger calendar_accounts_apart before insert or update of google_email, import_calendar_id on public.calendar_connections
  for each row execute function public.calendar_accounts_apart();

-- as v124; with a separate Preply account the Preply copies do not depend on this connection; its own busy times go with it
create or replace function public.gcal_import_cleanup() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (tg_op = 'DELETE' or new.import_calendar_id is distinct from old.import_calendar_id)
     and not exists (select 1 from public.calendar_shield s where s.user_id = old.teacher_id) then
    delete from public.personal_events e where e.owner_id = old.teacher_id and e.kind = 'preply' and e.ends_at > now();
  end if;
  if tg_op = 'DELETE' then delete from public.personal_events e where e.owner_id = old.teacher_id and e.kind = 'busy'; end if;
  return null;
end; $$;

-- 2. Busy times → the owner's agenda (they block lesson time there) -----
/** Internal: the copies of one kind in [p_from, p_to) become exactly p_events: [{id, title, start, end}]. */
create or replace function public.calendar_times_internal(p_user uuid, p_kind text, p_title text, p_events jsonb, p_from timestamptz, p_to timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.personal_events e where e.owner_id = p_user and e.kind = p_kind and e.ends_at > p_from and e.starts_at < p_to
    and not exists (select 1 from jsonb_array_elements(coalesce(p_events, '[]'::jsonb)) x where x->>'id' = e.external_id);
  insert into public.personal_events as e (owner_id, kind, external_id, title, starts_at, ends_at, timezone, blocks_lessons)
  select distinct on (x->>'id') p_user, p_kind, x->>'id', coalesce(nullif(btrim(left(x->>'title', 200)), ''), p_title), (x->>'start')::timestamptz, (x->>'end')::timestamptz, 'UTC', true
  from jsonb_array_elements(coalesce(p_events, '[]'::jsonb)) x
  where coalesce(x->>'id', '') <> '' and (x->>'end')::timestamptz > (x->>'start')::timestamptz and (x->>'end')::timestamptz - (x->>'start')::timestamptz <= interval '24 hours'
  on conflict (owner_id, external_id) do update set title = excluded.title, starts_at = excluded.starts_at, ends_at = excluded.ends_at, updated_at = now()
    where (e.title, e.starts_at, e.ends_at) is distinct from (excluded.title, excluded.starts_at, excluded.ends_at);
end; $$;

-- 2a. account B
create or replace function public.gcal_busy() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('calendars', c.busy_calendars, 'at', c.busy_at, 'error', c.busy_error, 'status', c.status)
  from public.calendar_connections c where c.teacher_id = (select auth.uid());
$$;
create or replace function public.gcal_busy_set(p_calendars jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); v jsonb := p_calendars;
begin
  if v is not null and (jsonb_typeof(v) <> 'array' or jsonb_array_length(v) > 20) then raise exception 'INVALID'; end if;
  if v is null or jsonb_array_length(v) = 0 then v := null; end if;
  update public.calendar_connections set busy_calendars = v, busy_at = null, busy_error = null, updated_at = now() where teacher_id = me;
  if not found then raise exception 'Not connected'; end if;
  if v is null then delete from public.personal_events e where e.owner_id = me and e.kind = 'busy'; end if;
end; $$;
/** p_error = could not be read: the known times stay (never "free" by mistake) and the error is shown. */
create or replace function public.gcal_busy_apply(p_events jsonb, p_from timestamptz, p_to timestamptz, p_error text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid());
begin
  perform 1 from public.calendar_connections where teacher_id = me and busy_calendars is not null for update;
  if not found then return; end if;
  if p_error is not null then update public.calendar_connections set busy_error = left(p_error, 300) where teacher_id = me; return; end if;
  perform public.calendar_times_internal(me, 'busy', 'Bezet', p_events, p_from, p_to);
  update public.calendar_connections set busy_at = now(), busy_error = null where teacher_id = me;
end; $$;

-- 2b. account A
create or replace function public.shield_status() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object('connected', true, 'email', s.google_email, 'names', s.names, 'calendars', s.read_calendars, 'status', s.status, 'last_error', s.last_error,
      'leak', s.leak, 'read_at', s.read_at, 'pushed_at', s.pushed_at) from public.calendar_shield s where s.user_id = (select auth.uid())), jsonb_build_object('connected', false));
$$;
create or replace function public.shield_context() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('refresh_enc', s.refresh_token_enc, 'names', s.names, 'calendar_id', s.calendar_id, 'calendars', s.read_calendars, 'status', s.status, 'last_error', s.last_error,
    'leak', s.leak, 'read_at', s.read_at, 'business_calendar', c.calendar_id, 'business_busy_only', coalesce(c.busy_only, true))
  from public.calendar_shield s left join public.calendar_connections c on c.teacher_id = s.user_id where s.user_id = (select auth.uid());
$$;
create or replace function public.shield_connect(p_email text, p_refresh_enc text, p_names boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); em text := left(btrim(p_email), 320);
begin
  if not public.is_teacher() then raise exception 'Not authorized'; end if;
  if coalesce(em, '') = '' then raise exception 'NO_ACCOUNT'; end if;
  if exists (select 1 from public.calendar_connections c where c.teacher_id = me and (c.google_email is null or lower(c.google_email) = lower(em))) then raise exception 'SAME_ACCOUNT'; end if;
  -- Preply lessons read through the business connection stop here: from now on only from this account
  update public.calendar_connections set import_calendar_id = null, import_calendar_name = null, import_at = null, import_error = null, import_channel_id = null,
    import_resource_id = null, import_token_hash = null, import_expires_at = null, updated_at = now() where teacher_id = me and import_calendar_id is not null;
  delete from public.calendar_shield where user_id = me and lower(google_email) <> lower(em);
  insert into public.calendar_shield(user_id, google_email, refresh_token_enc, names) values (me, em, p_refresh_enc, coalesce(p_names, false))
  on conflict (user_id) do update set google_email = excluded.google_email, refresh_token_enc = excluded.refresh_token_enc, names = excluded.names,
    status = 'ok', last_error = null, read_at = null, updated_at = now();                    -- same account again: keeps its calendar and choices
end; $$;
create or replace function public.shield_set(p_calendar text, p_calendars jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_calendars is not null and (jsonb_typeof(p_calendars) <> 'array' or jsonb_array_length(p_calendars) not between 1 and 20) then raise exception 'INVALID'; end if;
  update public.calendar_shield set calendar_id = coalesce(left(p_calendar, 300), calendar_id), read_calendars = coalesce(p_calendars, read_calendars),
    read_at = case when p_calendars is null then read_at end, updated_at = now() where user_id = (select auth.uid());
end; $$;
create or replace function public.shield_state(p_status text, p_error text, p_leak boolean, p_pushed boolean) returns void
language sql security definer set search_path = '' as $$
  update public.calendar_shield set status = coalesce(p_status, status), last_error = left(p_error, 300), leak = coalesce(p_leak, leak),
    pushed_at = case when p_pushed then now() else pushed_at end, updated_at = now() where user_id = (select auth.uid());
$$;
create or replace function public.shield_read_apply(p_events jsonb, p_from timestamptz, p_to timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); nm boolean; ev jsonb;
begin
  select names into nm from public.calendar_shield where user_id = me for update;
  if not found then return; end if;
  -- without the explicit choice no title can get in, whatever the server sends
  select case when nm then p_events else coalesce(jsonb_agg(x - 'title'), '[]'::jsonb) end into ev from jsonb_array_elements(coalesce(p_events, '[]'::jsonb)) x;
  perform public.calendar_times_internal(me, 'preply', 'Preply', ev, p_from, p_to);
  update public.calendar_shield set read_at = now() where user_id = me;
end; $$;

/** The blocks that must exist in account A now: random id, start, end. Nothing else ever leaves here. Lessons given or
 *  followed, own appointments and busy times of account B; never the times that came from account A itself (no loop). */
create or replace function public.shield_plan() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); r jsonb;
begin
  if not exists (select 1 from public.calendar_shield where user_id = me) then return '[]'::jsonb; end if;
  with want as (
    select l.id, l.starts_at, l.ends_at from public.lessons l left join public.students x on x.id = l.student_id
     where (l.teacher_id = me or x.user_id = me) and l.status <> 'cancelled' and l.ends_at > now() and l.starts_at < now() + interval '180 days'
    union all
    select e.id, e.starts_at, e.ends_at from public.personal_events e
     where e.owner_id = me and e.blocks_lessons and e.kind <> 'preply' and e.ends_at > now() and e.starts_at < now() + interval '180 days'),
  gone as (delete from public.calendar_shield_blocks b where b.user_id = me and not exists (select 1 from want w where w.id = b.item_id)),
  made as (insert into public.calendar_shield_blocks(user_id, item_id) select me, w.id from want w on conflict (user_id, item_id) do update set item_id = excluded.item_id returning item_id, event_id)
  select coalesce(jsonb_agg(jsonb_build_object('id', m.event_id, 'start', w.starts_at, 'end', w.ends_at)), '[]'::jsonb) into r from want w join made m on m.item_id = w.id;
  return r;
end; $$;
create or replace function public.shield_disconnect() returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid());
begin
  delete from public.calendar_shield_blocks where user_id = me;
  delete from public.calendar_shield where user_id = me;
  delete from public.personal_events e where e.owner_id = me and e.kind = 'preply' and e.ends_at > now();   -- copies only, as v124
end; $$;

-- 3. As v124, also without the busy times of account B (they came from Google and must not go back) -----
create or replace function public.gcal_extra_plan() returns jsonb
language sql stable security definer set search_path = '' as $$
  with c as (select * from public.calendar_connections where teacher_id = (select auth.uid()) and sync_confirmed_at is not null and calendar_id is not null),
  want as (
    select 'learn'::text as kind, l.id as item_id, l.starts_at, l.ends_at, l.timezone, l.status, l.language, s.id as student_id,
      s.curriculum_subject, s.lesson_language, coalesce(nullif(p.full_name, ''), split_part(p.email, '@', 1)) as teacher_name, null::text as title
    from c, public.lessons l join public.students s on s.id = l.student_id left join public.profiles p on p.id = l.teacher_id
    where c.sync_learning and s.user_id = c.teacher_id and l.teacher_id <> c.teacher_id and l.status <> 'cancelled'
      and l.ends_at > now() - interval '30 days' and l.starts_at < now() + interval '180 days'
    union all
    select 'personal', e.id, e.starts_at, e.ends_at, e.timezone, 'scheduled', null, null, null, null, null, e.title
    from c, public.personal_events e
    where c.sync_personal and e.owner_id = c.teacher_id and e.kind not in ('preply','busy') and e.ends_at > now() - interval '30 days' and e.starts_at < now() + interval '180 days')
  select jsonb_build_object(
    'want', coalesce((select jsonb_agg(to_jsonb(w) || jsonb_build_object('event_id', k.event_id, 'fingerprint', k.fingerprint))
      from want w left join public.calendar_extra_links k on k.item_id = w.item_id and k.user_id = (select auth.uid())), '[]'::jsonb),
    'remove', coalesce((select jsonb_agg(jsonb_build_object('item_id', k.item_id, 'event_id', k.event_id))
      from public.calendar_extra_links k where k.user_id = (select auth.uid())
        and not exists (select 1 from want w where w.item_id = k.item_id)
        -- older than the window but still valid: stays in Google, untouched
        and not exists (select 1 from c, public.lessons l join public.students s on s.id = l.student_id
                         where l.id = k.item_id and c.sync_learning and s.user_id = c.teacher_id and l.teacher_id <> c.teacher_id and l.status <> 'cancelled' and l.ends_at <= now() - interval '30 days')
        and not exists (select 1 from c, public.personal_events e where e.id = k.item_id and c.sync_personal and e.owner_id = c.teacher_id and e.ends_at <= now() - interval '30 days')), '[]'::jsonb));
$$;

-- 4. The same calls without the teacher being online (server only, as v130) -----
create or replace function public.booking_srv_gcal(p_teacher uuid, p_fn text, a jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r jsonb; old text := current_setting('request.jwt.claim.sub', true);
begin
  if not exists (select 1 from public.booking_settings where teacher_id = p_teacher) and not exists (select 1 from public.calendar_shield where user_id = p_teacher)
     and not exists (select 1 from public.calendar_connections where teacher_id = p_teacher) then raise exception 'Not authorized'; end if;
  perform set_config('request.jwt.claim.sub', p_teacher::text, true);
  case p_fn
    when 'gcal_context' then r := public.gcal_context();
    when 'gcal_import' then r := public.gcal_import();
    when 'gcal_extra_plan' then r := public.gcal_extra_plan();
    when 'gcal_outbox' then r := public.gcal_outbox((a->>'p_limit')::int);
    when 'gcal_outbox_done' then perform public.gcal_outbox_done((a->>'p_id')::bigint, a->>'p_event_id', (a->>'p_updated')::timestamptz, a->>'p_error');
    when 'gcal_extra_done' then perform public.gcal_extra_done(a->>'p_kind', (a->>'p_item')::uuid, a->>'p_event_id', a->>'p_fingerprint', (a->>'p_removed')::boolean);
    when 'gcal_apply' then r := public.gcal_apply(a->'p_events', a->>'p_sync_token');
    when 'gcal_save_state' then perform public.gcal_save_state(a->>'p_sync_token', (a->>'p_reset_sync')::boolean, a->>'p_channel_id', a->>'p_resource_id',
      a->>'p_token_hash', (a->>'p_expires')::timestamptz, a->>'p_status', a->>'p_error');
    when 'gcal_import_apply' then r := to_jsonb(public.gcal_import_apply(a->>'p_calendar', a->'p_events', (a->>'p_from')::timestamptz, (a->>'p_to')::timestamptz));
    when 'gcal_import_state' then perform public.gcal_import_state(a->>'p_channel_id', a->>'p_resource_id', a->>'p_token_hash', (a->>'p_expires')::timestamptz, a->>'p_error');
    when 'gcal_busy' then r := public.gcal_busy();
    when 'gcal_busy_apply' then perform public.gcal_busy_apply(a->'p_events', (a->>'p_from')::timestamptz, (a->>'p_to')::timestamptz, a->>'p_error');
    when 'shield_context' then r := public.shield_context();
    when 'shield_set' then perform public.shield_set(a->>'p_calendar', nullif(a->'p_calendars', 'null'::jsonb));
    when 'shield_state' then perform public.shield_state(a->>'p_status', a->>'p_error', (a->>'p_leak')::boolean, (a->>'p_pushed')::boolean);
    when 'shield_read_apply' then perform public.shield_read_apply(a->'p_events', (a->>'p_from')::timestamptz, (a->>'p_to')::timestamptz);
    when 'shield_plan' then r := public.shield_plan();
    else raise exception 'Not allowed';
  end case;
  perform set_config('request.jwt.claim.sub', coalesce(old, ''), true);
  return r;
end; $$;
/** as v130, plus everyone with a separate Preply account (daily catch-up) */
create or replace function public.booking_srv_tick() returns uuid[]
language plpgsql security definer set search_path = '' as $$
begin
  perform public.booking_expire(null);
  return (select coalesce(array_agg(x.id), '{}') from (select teacher_id as id from public.booking_settings where enabled union select user_id from public.calendar_shield) x);
end; $$;

-- 5. Rights -------------------------------------------------------------
revoke all on function public.calendar_accounts_apart(), public.gcal_import_cleanup(), public.calendar_times_internal(uuid, text, text, jsonb, timestamptz, timestamptz) from public, anon, authenticated;
revoke all on function public.gcal_busy(), public.gcal_busy_set(jsonb), public.gcal_busy_apply(jsonb, timestamptz, timestamptz, text), public.shield_status(), public.shield_context(),
  public.shield_connect(text, text, boolean), public.shield_set(text, jsonb), public.shield_state(text, text, boolean, boolean), public.shield_read_apply(jsonb, timestamptz, timestamptz),
  public.shield_plan(), public.shield_disconnect(), public.gcal_extra_plan() from public, anon;
grant execute on function public.gcal_busy(), public.gcal_busy_set(jsonb), public.gcal_busy_apply(jsonb, timestamptz, timestamptz, text), public.shield_status(), public.shield_context(),
  public.shield_connect(text, text, boolean), public.shield_set(text, jsonb), public.shield_state(text, text, boolean, boolean), public.shield_read_apply(jsonb, timestamptz, timestamptz),
  public.shield_plan(), public.shield_disconnect(), public.gcal_extra_plan() to authenticated;
revoke all on function public.booking_srv_gcal(uuid, text, jsonb), public.booking_srv_tick() from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_catalog.pg_roles where rolname = 'service_role') then grant execute on function public.booking_srv_gcal(uuid, text, jsonb), public.booking_srv_tick() to service_role; end if;
end $$;
