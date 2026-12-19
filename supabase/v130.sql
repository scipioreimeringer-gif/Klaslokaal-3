-- =====================================================================
-- Lingavio v130 — trial lessons booked on the teacher's own website (manual payment).
--
-- A visitor picks a free time → a normal lesson appears in the agenda as "waiting for payment" (so every existing
-- double-booking check and the Google Calendar sync apply) → the teacher clicks "Betaald" → the lesson is final.
-- Not paid in time and not reported as paid → the reservation lapses by itself and the time is free again.
--
-- Run ONCE in the Supabase SQL Editor AFTER v126.sql. NON-DESTRUCTIVE: four new tables, one rule widened
-- (lessons.created_via also allows 'website'), new functions. No lesson, student or appointment is changed.
-- Nothing is public until the teacher switches booking on. Idempotent: safe to run twice.
--
-- Access: visitors have NO rights here. The booking_pub_* and booking_srv_* functions can only be called by the
-- Lingavio server (service_role); the teacher uses the booking_admin_* functions with their own session.
-- =====================================================================

alter table public.lessons drop constraint if exists lessons_created_via_check;
alter table public.lessons add constraint lessons_created_via_check check (created_via in ('teacher','booking_link','import','website'));

-- 1. Tables ------------------------------------------------------------
create table if not exists public.booking_settings (
  teacher_id uuid primary key references auth.users(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),       -- part of the public address
  enabled boolean not null default false,
  require_calendar boolean not null default true,                      -- no times when the Preply calendar cannot be read
  timezone text not null,
  minutes int not null default 25 check (minutes between 10 and 240),
  buffer_minutes int not null default 5 check (buffer_minutes between 0 and 120),
  step_minutes int not null default 30 check (step_minutes between 5 and 240),
  min_notice_hours int not null default 12 check (min_notice_hours between 0 and 336),
  max_days int not null default 30 check (max_days between 1 and 120),
  pay_hours int not null default 24 check (pay_hours between 1 and 336),              -- time to pay …
  pay_before_hours int not null default 3 check (pay_before_hours between 0 and 168), -- … and never later than this before the lesson
  change_hours int not null default 24 check (change_hours between 0 and 336),        -- free move / cancel until
  price_cents int not null default 1000 check (price_cents between 0 and 1000000),
  currency text not null default 'EUR' check (currency ~ '^[A-Z]{3}$'),
  payment_info text not null default '' check (char_length(payment_info) <= 2000),
  notify_email text check (notify_email is null or char_length(notify_email) <= 254),
  week jsonb not null default '[]'::jsonb,                             -- [{"d":1,"s":"08:30","e":"09:30"}], d: 1 = Monday
  exceptions jsonb not null default '[]'::jsonb,                       -- [{"from":"2026-12-25","to":"2026-12-26","blocks":[]}], no blocks = closed
  updated_at timestamptz not null default now()
);
create table if not exists public.website_bookings (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  student_id uuid references public.students(id) on delete set null,
  lesson_id uuid unique references public.lessons(id) on delete set null,
  token_hash text not null unique,                                     -- SHA-256 of the secret in the visitor's manage link
  token_enc text,                                                      -- the same secret, encrypted by the server (for links in e-mails)
  first_name text not null,
  last_name text not null,
  email text not null,
  level text not null default '',
  goal text not null default '',
  language text not null default 'en' check (language in ('nl','en','es')),
  visitor_timezone text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending','reported','confirmed','expired','declined','cancelled')),
  payment_due timestamptz not null,
  price_cents int not null,
  currency text not null,
  new_student boolean not null default false,                          -- the student record was made (or re-opened) for this booking
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists website_bookings_teacher_idx on public.website_bookings(teacher_id, status, starts_at);
create table if not exists public.booking_messages (
  id bigserial primary key,
  booking_id uuid not null references public.website_bookings(id) on delete cascade,
  kind text not null,
  starts_at timestamptz not null,
  created_at timestamptz not null default now(),
  attempts int not null default 0,
  taken_at timestamptz,
  sent_at timestamptz,
  last_error text,
  unique (booking_id, kind, starts_at)                                 -- never the same e-mail twice
);
create table if not exists public.booking_rate (
  bucket text not null,
  hour timestamptz not null,
  n int not null default 1,
  primary key (bucket, hour)
);
alter table public.booking_settings enable row level security;
alter table public.website_bookings enable row level security;
alter table public.booking_messages enable row level security;
alter table public.booking_rate enable row level security;
revoke all on public.booking_settings, public.website_bookings, public.booking_messages, public.booking_rate from anon, authenticated;
drop policy if exists booking_settings_owner on public.booking_settings;
create policy booking_settings_owner on public.booking_settings for select to authenticated using (teacher_id = (select auth.uid()));
grant select on public.booking_settings to authenticated;

-- 2. Internal helpers --------------------------------------------------
create or replace function public.booking_message(p_booking uuid, p_kind text) returns void
language sql security definer set search_path = '' as $$
  insert into public.booking_messages(booking_id, kind, starts_at)
  select b.id, p_kind, b.starts_at from public.website_bookings b where b.id = p_booking
  on conflict do nothing;
$$;

/** Ends a booking: the lesson is cancelled (the time is free, Google follows) and a student made only for it is archived. */
create or replace function public.booking_release(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare b public.website_bookings;
begin
  update public.website_bookings set status = p_status, updated_at = now()
   where id = p_id and status in ('pending','reported','confirmed') returning * into b;
  if b.id is null then return; end if;
  update public.lessons set status = 'cancelled' where id = b.lesson_id and status = 'scheduled';
  if b.new_student then
    update public.students s set archived_at = now() where s.id = b.student_id and s.archived_at is null and s.user_id is null
      and not exists (select 1 from public.lessons l where l.student_id = s.id and l.status <> 'cancelled');
  end if;
  perform public.booking_message(b.id, p_status);
end; $$;

create or replace function public.booking_expire(p_teacher uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare r record; n int := 0;
begin
  for r in select id from public.website_bookings where (p_teacher is null or teacher_id = p_teacher) and status = 'pending' and payment_due <= now() for update skip locked loop
    perform public.booking_release(r.id, 'expired');
    n := n + 1;
  end loop;
  return n;
end; $$;

/** The agenda stays in charge: paid / cancelled / moved there (by any route) is followed by the booking. */
create or replace function public.lessons_website_booking() returns trigger
language plpgsql security definer set search_path = '' as $$
declare b public.website_bookings;
begin
  select * into b from public.website_bookings where lesson_id = new.id;
  if b.id is null or b.status not in ('pending','reported','confirmed') then return null; end if;
  if new.status = 'cancelled' then perform public.booking_release(b.id, 'cancelled'); return null; end if;
  if (new.starts_at, new.ends_at) is distinct from (b.starts_at, b.ends_at) then
    update public.website_bookings set starts_at = new.starts_at, ends_at = new.ends_at, updated_at = now() where id = b.id;
    perform public.booking_message(b.id, 'moved');
  end if;
  if b.status <> 'confirmed' and new.payment_status in ('paid','na') then
    update public.website_bookings set status = 'confirmed', updated_at = now() where id = b.id;
    perform public.booking_message(b.id, 'confirmed');
  elsif b.status = 'confirmed' and new.payment_status = 'open' then          -- "Betaald" undone: to be checked, never lapses by itself
    update public.website_bookings set status = 'reported', updated_at = now() where id = b.id;
  elsif b.status = 'pending' and new.payment_status = 'reported' then
    update public.website_bookings set status = 'reported', updated_at = now() where id = b.id;
    perform public.booking_message(b.id, 'owner_reported');
  end if;
  return null;
end; $$;
drop trigger if exists lessons_website_booking on public.lessons;
create trigger lessons_website_booking after update on public.lessons for each row
  when (new.created_via = 'website') execute function public.lessons_website_booking();

/** The bookable blocks of one local day: an exception replaces the normal week (no blocks = closed). */
create or replace function public.booking_blocks(c public.booking_settings, p_day date) returns table(bs time, be time)
language sql stable set search_path = '' as $$
  with x as (select v from jsonb_array_elements(c.exceptions) q(v) where p_day between (v->>'from')::date and (v->>'to')::date limit 1)
  select (o.v->>'s')::time, (o.v->>'e')::time from x, jsonb_array_elements(x.v->'blocks') o(v)
  union all
  select (w.v->>'s')::time, (w.v->>'e')::time from jsonb_array_elements(c.week) w(v)
   where not exists (select 1 from x) and (w.v->>'d')::int = extract(isodow from p_day);
$$;
/** Does [s, e) fit inside one block, on the start grid, in the teacher's own time zone? */
create or replace function public.booking_fits(c public.booking_settings, s timestamptz, e timestamptz) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from (select s at time zone c.timezone as ls, e at time zone c.timezone as le) d, lateral public.booking_blocks(c, d.ls::date) b
    where d.ls::date = d.le::date and d.ls::time >= b.bs and d.le::time <= b.be
      and mod(extract(epoch from d.ls::time - b.bs)::numeric, c.step_minutes * 60) = 0);
$$;
/** Nothing at [s, e): lessons given or followed, blocking appointments (Preply copies too); website lessons keep their buffer. */
create or replace function public.booking_clear(c public.booking_settings, s timestamptz, e timestamptz, p_except uuid) returns boolean
language sql stable set search_path = '' as $$
  select not exists (select 1 from public.lessons l left join public.students x on x.id = l.student_id
      where l.id is distinct from p_except and l.status <> 'cancelled' and (l.teacher_id = c.teacher_id or x.user_id = c.teacher_id)
        and l.starts_at < e and l.ends_at + case when l.created_via = 'website' then make_interval(mins => c.buffer_minutes) else interval '0' end > s)
    and not exists (select 1 from public.personal_events p where p.owner_id = c.teacher_id and p.blocks_lessons and p.starts_at < e and p.ends_at > s);
$$;
create or replace function public.booking_allowed(c public.booking_settings, s timestamptz, p_except uuid) returns boolean
language sql stable set search_path = '' as $$
  select s >= now() + make_interval(hours => c.min_notice_hours) and s <= now() + make_interval(days => c.max_days)
    and public.booking_fits(c, s, s + make_interval(mins => c.minutes + c.buffer_minutes))
    and public.booking_clear(c, s, s + make_interval(mins => c.minutes + c.buffer_minutes), p_except);
$$;
create or replace function public.booking_due(c public.booking_settings, s timestamptz) returns timestamptz
language sql stable set search_path = '' as $$
  select least(s, greatest(now() + interval '30 minutes', least(now() + make_interval(hours => c.pay_hours), s - make_interval(hours => c.pay_before_hours))));
$$;
/** What the visitor may know about the own booking. */
create or replace function public.booking_view(b public.website_bookings, c public.booking_settings) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('status', b.status, 'starts_at', b.starts_at, 'ends_at', b.ends_at, 'timezone', b.visitor_timezone, 'first_name', b.first_name,
    'payment_due', b.payment_due, 'price_cents', b.price_cents, 'currency', b.currency, 'change_hours', c.change_hours,
    'payment_info', case when b.status in ('pending','reported') then c.payment_info end,
    'can_change', b.status in ('pending','reported','confirmed') and b.starts_at > now() and (b.status = 'pending' or b.starts_at >= now() + make_interval(hours => c.change_hours)),
    'can_join', b.status = 'confirmed' and b.ends_at > now());
$$;
create or replace function public.booking_lock(p_teacher uuid, p_user uuid) returns void
language plpgsql set search_path = '' as $$
begin
  -- the same locks in the same order as lessons_guard: two people at once wait for each other, never deadlock
  perform pg_advisory_xact_lock(hashtext(x::text)) from unnest(array[p_teacher, p_user]) x where x is not null order by x::text;
end; $$;
/** The existing Dutch relation with this e-mail address, if any (active one first). */
create or replace function public.booking_student(p_teacher uuid, p_email text) returns uuid
language sql stable set search_path = '' as $$
  select s.id from public.students s where s.teacher_id = p_teacher and lower(s.email) = p_email
    and public.relation_language(s.curriculum_subject, s.subject, s.lesson_language) = 'nl' order by s.archived_at nulls first limit 1;
$$;

-- 3. Public site, only through the Lingavio server (service_role) ------
create or replace function public.booking_pub_limit(p_bucket text, p_max int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare k int;
begin
  insert into public.booking_rate as r (bucket, hour) values (left(p_bucket, 100), date_trunc('hour', now()))
  on conflict (bucket, hour) do update set n = r.n + 1 returning r.n into k;
  delete from public.booking_rate r where r.hour < now() - interval '2 days';
  return k <= p_max;
end; $$;

create or replace function public.booking_pub_teacher(p_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('teacher_id', c.teacher_id, 'enabled', c.enabled, 'require_calendar', c.require_calendar, 'minutes', c.minutes,
    'price_cents', c.price_cents, 'currency', c.currency, 'max_days', c.max_days, 'pay_hours', c.pay_hours, 'change_hours', c.change_hours)
  from public.booking_settings c where c.slug = p_slug;
$$;

/** Free start times only: never who or what is in the agenda. p_except_token = moving the own booking. */
create or replace function public.booking_pub_slots(p_slug text, p_except_token text default null) returns timestamptz[]
language plpgsql security definer set search_path = '' as $$
declare c public.booking_settings; today date; ex uuid;
begin
  select * into c from public.booking_settings where slug = p_slug and enabled;
  if c.teacher_id is null then raise exception 'NOT_FOUND'; end if;
  perform public.booking_expire(c.teacher_id);
  select lesson_id into ex from public.website_bookings where token_hash = p_except_token and teacher_id = c.teacher_id;
  today := (now() at time zone c.timezone)::date;
  return (select coalesce(array_agg(z.s order by z.s), '{}') from (
    select distinct g.s at time zone c.timezone as s
    from generate_series(0, c.max_days + 1) n, lateral public.booking_blocks(c, today + n) b,
      lateral generate_series(today + n + b.bs, today + n + b.be - make_interval(mins => c.minutes + c.buffer_minutes), make_interval(mins => c.step_minutes)) g(s)
    ) z where public.booking_allowed(c, z.s, ex));
end; $$;

create or replace function public.booking_pub_book(p_slug text, p_token_hash text, p_token_enc text, p_start timestamptz, p_first text, p_last text, p_email text,
  p_level text, p_goal text, p_tz text, p_language text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.booking_settings; b public.website_bookings; st public.students; lid uuid; em text := lower(btrim(p_email)); fresh boolean := false;
begin
  select * into c from public.booking_settings where slug = p_slug and enabled;
  if c.teacher_id is null then raise exception 'NOT_FOUND'; end if;
  if coalesce(p_token_hash, '') !~ '^[0-9a-f]{64}$' or coalesce(btrim(p_first), '') = '' or coalesce(btrim(p_last), '') = '' or char_length(p_first) > 60 or char_length(p_last) > 80
     or em is null or char_length(em) > 254 or em !~ '^[^@[:space:]<>,;"]+@[^@[:space:]<>,;"]+\.[^@[:space:]<>,;"]+$'
     or char_length(coalesce(p_level, '')) > 40 or char_length(coalesce(p_goal, '')) > 1000
     or not coalesce(public.is_valid_timezone(p_tz), false) or p_start is null then raise exception 'INVALID'; end if;
  perform public.booking_lock(c.teacher_id, (select s.user_id from public.students s where s.id = public.booking_student(c.teacher_id, em)));
  select * into b from public.website_bookings where token_hash = p_token_hash;          -- same click twice = one booking
  if b.id is not null then return public.booking_view(b, c) || '{"repeated":true}'; end if;
  perform public.booking_expire(c.teacher_id);
  if exists (select 1 from public.website_bookings w where w.teacher_id = c.teacher_id and w.email = em and w.status in ('pending','reported','confirmed') and w.ends_at > now())
     or (select count(*) from public.website_bookings w where w.teacher_id = c.teacher_id and w.status in ('pending','reported')) >= 20 then raise exception 'LIMIT'; end if;
  if not public.booking_allowed(c, p_start, null) then raise exception 'TAKEN'; end if;
  select * into st from public.students where id = public.booking_student(c.teacher_id, em);
  if st.id is null then
    insert into public.students(teacher_id, email, name, curriculum_subject, lesson_language, level, goals)
    values (c.teacher_id, em, btrim(p_first) || ' ' || btrim(p_last), 'nl', 'nl', coalesce(btrim(p_level), ''), coalesce(btrim(p_goal), '')) returning * into st;
    fresh := true;
  elsif st.archived_at is not null then
    update public.students set archived_at = null where id = st.id;
    -- made by an earlier trial booking and never used → still "new"; a former student is not
    fresh := exists (select 1 from public.website_bookings w where w.student_id = st.id and w.new_student);
  end if;
  insert into public.lessons(student_id, teacher_id, starts_at, ends_at, timezone, language, created_via, created_by, payment_status, price_cents, currency)
  values (st.id, c.teacher_id, p_start, p_start + make_interval(mins => c.minutes), c.timezone, 'nl', 'website', c.teacher_id,
    case when c.price_cents > 0 then 'open' else 'na' end, c.price_cents, c.currency) returning id into lid;
  insert into public.website_bookings(teacher_id, student_id, lesson_id, token_hash, token_enc, first_name, last_name, email, level, goal, language, visitor_timezone,
    starts_at, ends_at, payment_due, price_cents, currency, new_student, status)
  values (c.teacher_id, st.id, lid, p_token_hash, p_token_enc, btrim(p_first), btrim(p_last), em, coalesce(btrim(p_level), ''), coalesce(btrim(p_goal), ''),
    case when p_language in ('nl','en','es') then p_language else 'en' end, p_tz, p_start, p_start + make_interval(mins => c.minutes), public.booking_due(c, p_start),
    c.price_cents, c.currency, fresh, case when c.price_cents > 0 then 'pending' else 'confirmed' end)
  returning * into b;
  perform public.booking_message(b.id, case when c.price_cents > 0 then 'request' else 'confirmed' end);
  perform public.booking_message(b.id, 'owner_new');
  return public.booking_view(b, c);
exception when raise_exception then
  if sqlerrm like 'DOUBLE_BOOKING%' then raise exception 'TAKEN'; end if;
  raise;
end; $$;

/** The visitor's own booking: view · paid · cancel · move · join (secret link). */
create or replace function public.booking_pub_manage(p_slug text, p_token_hash text, p_action text, p_start timestamptz default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.booking_settings; b public.website_bookings; st public.students; secret text;
begin
  select * into c from public.booking_settings where slug = p_slug;
  select * into b from public.website_bookings where token_hash = p_token_hash and teacher_id = c.teacher_id;
  if b.id is null then raise exception 'NOT_FOUND'; end if;
  select * into st from public.students where id = b.student_id;
  if p_action <> 'view' then perform public.booking_lock(c.teacher_id, st.user_id); end if;
  perform public.booking_expire(c.teacher_id);
  select * into b from public.website_bookings where id = b.id;
  if p_action = 'paid' then
    if b.status = 'pending' then update public.lessons set payment_status = 'reported', payment_reported_at = now() where id = b.lesson_id;
    elsif b.status not in ('reported','confirmed') then raise exception 'GONE'; end if;
  elsif p_action in ('cancel','move') then
    if b.status not in ('pending','reported','confirmed') then raise exception 'GONE'; end if;
    if not (public.booking_view(b, c)->>'can_change')::boolean then raise exception 'TOO_LATE'; end if;
    if p_action = 'cancel' then
      perform public.booking_release(b.id, 'cancelled');
      perform public.booking_message(b.id, 'owner_cancelled');
    elsif p_start is distinct from b.starts_at then
      if not c.enabled or p_start is null or not public.booking_allowed(c, p_start, b.lesson_id) then raise exception 'TAKEN'; end if;
      update public.lessons set starts_at = p_start, ends_at = p_start + (b.ends_at - b.starts_at) where id = b.lesson_id;
      update public.website_bookings set payment_due = least(payment_due, public.booking_due(c, p_start)) where id = b.id;
      perform public.booking_message(b.id, 'owner_moved');
    end if;
  elsif p_action = 'join' then
    if not (public.booking_view(b, c)->>'can_join')::boolean then raise exception 'GONE'; end if;
    -- a student record that already existed is never handed out here: that person logs in as usual
    if b.new_student and st.user_id is null then
      secret := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
      insert into public.student_invitations(student_id, teacher_id, token_hash) values (st.id, c.teacher_id, encode(extensions.digest(secret, 'sha256'), 'hex'));
    end if;
    return jsonb_build_object('invitation', secret);                        -- claiming still requires logging in with the booked e-mail address
  elsif p_action <> 'view' then raise exception 'INVALID'; end if;
  select * into b from public.website_bookings where id = b.id;
  return public.booking_view(b, c);
exception when raise_exception then
  if sqlerrm like 'DOUBLE_BOOKING%' then raise exception 'TAKEN'; end if;
  raise;
end; $$;

/** Calendar sync without the teacher being online: exactly the teacher's own checked functions, nothing else. */
create or replace function public.booking_srv_gcal(p_teacher uuid, p_fn text, a jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r jsonb; old text := current_setting('request.jwt.claim.sub', true);
begin
  if not exists (select 1 from public.booking_settings where teacher_id = p_teacher) then raise exception 'Not authorized'; end if;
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
    else raise exception 'Not allowed';
  end case;
  perform set_config('request.jwt.claim.sub', coalesce(old, ''), true);
  return r;
end; $$;

/** Daily / on demand: lapse unpaid reservations; returns the teachers with booking on (for the calendar sync). */
create or replace function public.booking_srv_tick() returns uuid[]
language plpgsql security definer set search_path = '' as $$
begin
  perform public.booking_expire(null);
  return (select coalesce(array_agg(teacher_id), '{}') from public.booking_settings where enabled);
end; $$;

/** E-mails to send now (handed out once at a time, 5 attempts; older than a day = no longer useful). */
create or replace function public.booking_srv_messages() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  with t as (select m.id from public.booking_messages m where m.sent_at is null and m.attempts < 5 and m.created_at > now() - interval '24 hours'
               and (m.taken_at is null or m.taken_at < now() - interval '2 minutes' * power(2, m.attempts)) order by m.id limit 20 for update skip locked),
  u as (update public.booking_messages m set attempts = m.attempts + 1, taken_at = now() from t where m.id = t.id returning m.*)
  select coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'kind', u.kind, 'slug', c.slug, 'token_enc', b.token_enc, 'first_name', b.first_name, 'last_name', b.last_name,
    'email', b.email, 'language', b.language, 'level', b.level, 'goal', b.goal, 'starts_at', u.starts_at, 'visitor_timezone', b.visitor_timezone, 'teacher_timezone', c.timezone,
    'minutes', round(extract(epoch from b.ends_at - b.starts_at) / 60), 'payment_due', b.payment_due, 'price_cents', b.price_cents, 'currency', b.currency, 'payment_info', c.payment_info,
    'change_hours', c.change_hours, 'teacher', coalesce(nullif(p.full_name, ''), 'Lingavio'), 'owner_email', coalesce(c.notify_email, p.email)) order by u.id), '[]') into r
  from u join public.website_bookings b on b.id = u.booking_id join public.booking_settings c on c.teacher_id = b.teacher_id join public.profiles p on p.id = b.teacher_id;
  return r;
end; $$;
create or replace function public.booking_srv_message_done(p_id bigint, p_error text) returns void
language sql security definer set search_path = '' as $$
  update public.booking_messages set sent_at = case when p_error is null then now() end, last_error = left(p_error, 200) where id = p_id;
$$;

-- 4. Teacher, own session ----------------------------------------------
create or replace function public.booking_admin_save(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); b jsonb; x jsonb;
begin
  if not public.is_teacher() then raise exception 'Not authorized'; end if;
  if not coalesce(public.is_valid_timezone(p->>'timezone'), false) then raise exception 'Invalid time zone'; end if;
  if jsonb_typeof(p->'week') is distinct from 'array' or jsonb_typeof(p->'exceptions') is distinct from 'array' then raise exception 'INVALID'; end if;
  if jsonb_array_length(p->'week') > 70 or jsonb_array_length(p->'exceptions') > 100 then raise exception 'INVALID'; end if;
  for b in select v from jsonb_array_elements(p->'week') q(v) loop
    if coalesce((b->>'d')::int not between 1 and 7, true) or coalesce((b->>'s')::time >= (b->>'e')::time, true) then raise exception 'INVALID'; end if;
  end loop;
  for x in select v from jsonb_array_elements(p->'exceptions') q(v) loop
    if coalesce((x->>'from')::date > (x->>'to')::date, true) or jsonb_typeof(x->'blocks') is distinct from 'array' then raise exception 'INVALID'; end if;
    for b in select v from jsonb_array_elements(x->'blocks') q(v) loop
      if coalesce((b->>'s')::time >= (b->>'e')::time, true) then raise exception 'INVALID'; end if;
    end loop;
  end loop;
  if (p->>'enabled')::boolean and btrim(coalesce(p->>'payment_info', '')) = '' and (p->>'price_cents')::int > 0 then raise exception 'PAYMENT_INFO'; end if;
  insert into public.booking_settings as o (teacher_id, slug, enabled, require_calendar, timezone, minutes, buffer_minutes, step_minutes, min_notice_hours, max_days, pay_hours,
    pay_before_hours, change_hours, price_cents, currency, payment_info, notify_email, week, exceptions)
  values (me, p->>'slug', (p->>'enabled')::boolean, (p->>'require_calendar')::boolean, p->>'timezone', (p->>'minutes')::int, (p->>'buffer_minutes')::int, (p->>'step_minutes')::int,
    (p->>'min_notice_hours')::int, (p->>'max_days')::int, (p->>'pay_hours')::int, (p->>'pay_before_hours')::int, (p->>'change_hours')::int, (p->>'price_cents')::int, p->>'currency',
    coalesce(btrim(p->>'payment_info'), ''), nullif(btrim(p->>'notify_email'), ''), p->'week', p->'exceptions')
  on conflict (teacher_id) do update set slug = excluded.slug, enabled = excluded.enabled, require_calendar = excluded.require_calendar, timezone = excluded.timezone,
    minutes = excluded.minutes, buffer_minutes = excluded.buffer_minutes, step_minutes = excluded.step_minutes, min_notice_hours = excluded.min_notice_hours, max_days = excluded.max_days,
    pay_hours = excluded.pay_hours, pay_before_hours = excluded.pay_before_hours, change_hours = excluded.change_hours, price_cents = excluded.price_cents, currency = excluded.currency,
    payment_info = excluded.payment_info, notify_email = excluded.notify_email, week = excluded.week, exceptions = excluded.exceptions, updated_at = now();
end; $$;

create or replace function public.booking_admin_list() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid());
begin
  if not public.is_teacher() then raise exception 'Not authorized'; end if;
  perform public.booking_expire(me);
  return (select coalesce(jsonb_agg(to_jsonb(z) order by z.starts_at), '[]') from (
    select b.id, b.lesson_id, b.student_id, b.first_name, b.last_name, b.email, b.level, b.goal, b.starts_at, b.ends_at, b.status, b.payment_due, b.price_cents, b.currency, b.created_at,
      b.status in ('pending','reported','confirmed') and exists (select 1 from public.personal_events e
        where e.owner_id = me and e.kind = 'preply' and e.starts_at < b.ends_at and e.ends_at > b.starts_at) as clash,
      (select m.last_error from public.booking_messages m where m.booking_id = b.id and m.sent_at is null and m.last_error is not null order by m.id desc limit 1) as mail_error
    from public.website_bookings b where b.teacher_id = me order by b.created_at desc limit 200) z);
end; $$;

/** paid → the lesson is final · decline → the reservation ends and the time is free. */
create or replace function public.booking_admin_decide(p_id uuid, p_action text) returns void
language plpgsql security definer set search_path = '' as $$
declare b public.website_bookings;
begin
  select * into b from public.website_bookings where id = p_id and teacher_id = (select auth.uid()) for update;
  if b.id is null or not public.is_teacher() then raise exception 'Not authorized'; end if;
  if b.status not in ('pending','reported','confirmed') then raise exception 'GONE'; end if;
  if p_action = 'paid' then perform public.set_payment(b.lesson_id, 'paid');
  elsif p_action = 'decline' then perform public.booking_release(b.id, case when b.status = 'confirmed' then 'cancelled' else 'declined' end);
  else raise exception 'INVALID'; end if;
end; $$;

-- 5. Rights -------------------------------------------------------------
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, p.proname::text as n from pg_catalog.pg_proc p
            where p.pronamespace = 'public'::regnamespace and (p.proname like 'booking\_%' or p.proname = 'lessons_website_booking') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.n like 'booking\_admin\_%' then execute format('grant execute on function %s to authenticated', f.sig); end if;
    if (f.n like 'booking\_pub\_%' or f.n like 'booking\_srv\_%') and exists (select 1 from pg_catalog.pg_roles where rolname = 'service_role') then
      execute format('grant execute on function %s to service_role', f.sig);
    end if;
  end loop;
end $$;
