-- =====================================================================
-- Lingavio v124 — Preply lessons in the Lingavio agenda (one way: Google → Lingavio).
--
-- The account holder chooses the Google calendar in which Preply puts its lessons ("Preply Schedule"). Lingavio READS it
-- and shows those lessons in the owner's own agenda (personal_events, kind 'preply': private to the owner by RLS); they
-- count as busy when planning and when learners book. Nothing is ever written to that calendar, and imported lessons are
-- never sent to any other Google calendar.
--
-- Run ONCE in the Supabase SQL Editor AFTER v120.sql. NON-DESTRUCTIVE: new columns, one rule widened (kind), new
-- functions, two functions replaced:
--   * gcal_extra_plan  as before, without the imported Preply lessons;
--   * lessons_guard    as before, but the double-booking check only runs when a lesson is planned, moved or restored —
--                      not for e.g. "paid" on a lesson that already overlaps an imported Preply lesson.
-- No lesson, student or existing appointment is changed. Idempotent: safe to run twice.
-- =====================================================================

alter table public.personal_events add column if not exists external_id text;
alter table public.personal_events drop constraint if exists personal_events_kind;
alter table public.personal_events add constraint personal_events_kind check (kind in ('personal','block','preply'));
create unique index if not exists personal_events_external_once on public.personal_events(owner_id, external_id);

alter table public.calendar_connections add column if not exists import_calendar_id text;
alter table public.calendar_connections add column if not exists import_calendar_name text;
alter table public.calendar_connections add column if not exists import_at timestamptz;
alter table public.calendar_connections add column if not exists import_error text;
alter table public.calendar_connections add column if not exists import_channel_id text;
alter table public.calendar_connections add column if not exists import_resource_id text;
alter table public.calendar_connections add column if not exists import_token_hash text;
alter table public.calendar_connections add column if not exists import_expires_at timestamptz;

-- Other calendar chosen, import switched off or Google disconnected: the COPIES of coming Preply lessons disappear (they
-- would otherwise block time for ever); the lessons themselves live in Preply / Google. Past ones stay visible.
create or replace function public.gcal_import_cleanup() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' or new.import_calendar_id is distinct from old.import_calendar_id then
    delete from public.personal_events e where e.owner_id = old.teacher_id and e.kind = 'preply' and e.ends_at > now();
  end if;
  return null;
end; $$;
drop trigger if exists gcal_import_cleanup on public.calendar_connections;
create trigger gcal_import_cleanup after update or delete on public.calendar_connections for each row execute function public.gcal_import_cleanup();

/** Own import settings (null = not connected). */
create or replace function public.gcal_import() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('calendar_id', c.import_calendar_id, 'calendar_name', c.import_calendar_name, 'at', c.import_at, 'error', c.import_error,
    'channel_id', c.import_channel_id, 'resource_id', c.import_resource_id, 'expires_at', c.import_expires_at)
  from public.calendar_connections c where c.teacher_id = (select auth.uid());
$$;

/** Choose the calendar to read (null = stop). Never the calendar Lingavio itself writes to. */
create or replace function public.gcal_set_import(p_calendar text, p_name text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); c public.calendar_connections; cal text := nullif(left(p_calendar, 300), '');
begin
  select * into c from public.calendar_connections where teacher_id = me;
  if not found then raise exception 'Not connected'; end if;
  if cal is not null and cal = c.calendar_id then raise exception 'SAME_CALENDAR'; end if;
  update public.calendar_connections set import_calendar_name = case when cal is null then null else left(p_name, 200) end, import_calendar_id = cal, import_error = null,
    import_at = case when cal is distinct from c.import_calendar_id then null else import_at end,
    import_channel_id = case when cal is distinct from c.import_calendar_id then null else import_channel_id end,
    import_resource_id = case when cal is distinct from c.import_calendar_id then null else import_resource_id end,
    import_token_hash = case when cal is distinct from c.import_calendar_id then null else import_token_hash end,
    import_expires_at = case when cal is distinct from c.import_calendar_id then null else import_expires_at end, updated_at = now()
  where teacher_id = me;
end; $$;

/** Internal: the copies in [p_from, p_to) become exactly p_events: [{id, title, start, end, tz}]. */
create or replace function public.gcal_import_internal(p_user uuid, p_calendar text, p_events jsonb, p_from timestamptz, p_to timestamptz) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform 1 from public.calendar_connections c where c.teacher_id = p_user and c.import_calendar_id = p_calendar for update;
  if not found then return 0; end if;                                                         -- switched off or changed meanwhile
  delete from public.personal_events e where e.owner_id = p_user and e.kind = 'preply' and e.ends_at > p_from and e.starts_at < p_to
    and not exists (select 1 from jsonb_array_elements(coalesce(p_events, '[]'::jsonb)) x where x->>'id' = e.external_id);
  insert into public.personal_events as e (owner_id, kind, external_id, title, starts_at, ends_at, timezone, blocks_lessons)
  select distinct on (x->>'id') p_user, 'preply', x->>'id', coalesce(nullif(btrim(left(x->>'title', 200)), ''), 'Preply'), (x->>'start')::timestamptz, (x->>'end')::timestamptz,
    case when public.is_valid_timezone(x->>'tz') then x->>'tz' else 'Europe/Amsterdam' end, true
  from jsonb_array_elements(coalesce(p_events, '[]'::jsonb)) x
  where coalesce(x->>'id', '') <> '' and (x->>'end')::timestamptz > (x->>'start')::timestamptz and (x->>'end')::timestamptz - (x->>'start')::timestamptz <= interval '24 hours'
  on conflict (owner_id, external_id) do update set title = excluded.title, starts_at = excluded.starts_at, ends_at = excluded.ends_at, timezone = excluded.timezone, updated_at = now()
    where (e.title, e.starts_at, e.ends_at, e.timezone) is distinct from (excluded.title, excluded.starts_at, excluded.ends_at, excluded.timezone);
  update public.calendar_connections set import_at = now(), import_error = null where teacher_id = p_user;
  select count(*) into n from public.personal_events e where e.owner_id = p_user and e.kind = 'preply' and e.ends_at > now();
  return n;
end; $$;

create or replace function public.gcal_import_apply(p_calendar text, p_events jsonb, p_from timestamptz, p_to timestamptz) returns int
language sql security definer set search_path = '' as $$
  select public.gcal_import_internal((select auth.uid()), p_calendar, p_events, p_from, p_to);
$$;
create or replace function public.gcal_import_state(p_channel_id text, p_resource_id text, p_token_hash text, p_expires timestamptz, p_error text) returns void
language sql security definer set search_path = '' as $$
  update public.calendar_connections set import_channel_id = coalesce(p_channel_id, import_channel_id), import_resource_id = coalesce(p_resource_id, import_resource_id),
    import_token_hash = coalesce(p_token_hash, import_token_hash), import_expires_at = coalesce(p_expires, import_expires_at), import_error = left(p_error, 500), updated_at = now()
  where teacher_id = (select auth.uid()) and import_calendar_id is not null;
$$;

/** Google push (no user session): checked with the secret channel token, like v45. */
create or replace function public.gcal_import_webhook_context(p_channel text, p_token_hash text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('refresh_enc', c.refresh_token_enc, 'calendar_id', c.import_calendar_id) from public.calendar_connections c
  where c.import_channel_id = p_channel and c.import_token_hash is not null and c.import_token_hash = p_token_hash and c.status <> 'revoked';
$$;
create or replace function public.gcal_import_webhook_apply(p_channel text, p_token_hash text, p_calendar text, p_events jsonb, p_from timestamptz, p_to timestamptz) returns int
language plpgsql security definer set search_path = '' as $$
declare t uuid;
begin
  select teacher_id into t from public.calendar_connections where import_channel_id = p_channel and import_token_hash is not null and import_token_hash = p_token_hash;
  if t is null then raise exception 'Unknown channel'; end if;
  return public.gcal_import_internal(t, p_calendar, p_events, p_from, p_to);
end; $$;

-- as v57, without imported Preply lessons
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
    where c.sync_personal and e.owner_id = c.teacher_id and e.kind <> 'preply' and e.ends_at > now() - interval '30 days' and e.starts_at < now() + interval '180 days')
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

-- as v57, the check only runs when the time is (newly) claimed
create or replace function public.lessons_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare rel_teacher uuid; rel_user uuid; clash timestamptz;
begin
  select s.teacher_id, s.user_id into rel_teacher, rel_user from public.students s where s.id = new.student_id;
  if rel_teacher is null then raise exception 'Unknown student'; end if;
  new.teacher_id := rel_teacher;
  if not public.is_valid_timezone(new.timezone) then raise exception 'Invalid time zone'; end if;
  new.updated_at := now();
  if new.status = 'cancelled' and new.cancelled_at is null then new.cancelled_at := now(); end if;
  if new.status <> 'cancelled' and not (tg_op = 'UPDATE' and old.status <> 'cancelled' and new.starts_at = old.starts_at
     and new.ends_at = old.ends_at and new.student_id = old.student_id) then                  -- v124: only when the time is (newly) claimed
    -- serialize per person (fixed order, so two people planning at once can never deadlock)
    perform pg_advisory_xact_lock(hashtext(x::text)) from unnest(array[rel_teacher, rel_user]) x where x is not null order by x::text;
    -- the teacher: gives another lesson, OR follows a lesson as learner, OR has a personal appointment that blocks
    select l.starts_at into clash from public.lessons l left join public.students s on s.id = l.student_id
     where l.id <> new.id and l.status <> 'cancelled' and (l.teacher_id = rel_teacher or s.user_id = rel_teacher)
       and tstzrange(l.starts_at, l.ends_at) && tstzrange(new.starts_at, new.ends_at) limit 1;
    if clash is not null then raise exception 'DOUBLE_BOOKING_TEACHER %', to_char(clash at time zone new.timezone, 'YYYY-MM-DD HH24:MI'); end if;
    select e.starts_at into clash from public.personal_events e
     where e.owner_id = rel_teacher and e.blocks_lessons and tstzrange(e.starts_at, e.ends_at) && tstzrange(new.starts_at, new.ends_at) limit 1;
    if clash is not null then raise exception 'DOUBLE_BOOKING_PERSONAL %', to_char(clash at time zone new.timezone, 'YYYY-MM-DD HH24:MI'); end if;
    if rel_user is not null and rel_user <> rel_teacher then
      -- the learner: follows another lesson (any teacher), OR gives a lesson as teacher
      select l.starts_at into clash from public.lessons l left join public.students s on s.id = l.student_id
       where l.id <> new.id and l.status <> 'cancelled' and (s.user_id = rel_user or l.teacher_id = rel_user)
         and tstzrange(l.starts_at, l.ends_at) && tstzrange(new.starts_at, new.ends_at) limit 1;
      if clash is not null then raise exception 'DOUBLE_BOOKING_STUDENT %', to_char(clash at time zone new.timezone, 'YYYY-MM-DD HH24:MI'); end if;
    end if;
  end if;
  return new;
end; $$;

revoke all on function public.gcal_import_cleanup(), public.gcal_import_internal(uuid, text, jsonb, timestamptz, timestamptz) from public, anon, authenticated;
revoke all on function public.gcal_import(), public.gcal_set_import(text, text), public.gcal_import_apply(text, jsonb, timestamptz, timestamptz),
  public.gcal_import_state(text, text, text, timestamptz, text), public.gcal_extra_plan() from public, anon;
grant execute on function public.gcal_import(), public.gcal_set_import(text, text), public.gcal_import_apply(text, jsonb, timestamptz, timestamptz),
  public.gcal_import_state(text, text, text, timestamptz, text), public.gcal_extra_plan() to authenticated;
revoke all on function public.gcal_import_webhook_context(text, text), public.gcal_import_webhook_apply(text, text, text, jsonb, timestamptz, timestamptz) from public;
grant execute on function public.gcal_import_webhook_context(text, text), public.gcal_import_webhook_apply(text, text, text, jsonb, timestamptz, timestamptz) to anon, authenticated;
