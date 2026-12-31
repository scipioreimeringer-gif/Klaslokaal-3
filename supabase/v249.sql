-- v249: learners book within the lessons they paid for; without lessons left they send a proposal to the teacher.
-- Run ONCE in the Supabase SQL Editor (TEST project first), after v181.sql and v144.sql. The app works before and after this file.
-- ADDITIVE and idempotent: one new table, new functions, two new kinds of notification. No lesson, payment or package is changed.
--   * book_lesson: every lesson must be covered by a paid package or prepaid credit, otherwise nothing is booked (NO_CREDIT)
--   * request_lesson: the learner proposes a moment inside the availability; it does not block the teacher's agenda
--   * decide_lesson_request: the teacher says yes (the lessons are planned at once) or no; withdraw_lesson_request: the learner takes it back
begin;
do $$ begin
  if to_regprocedure('public.package_minutes_left(uuid)') is null then raise exception 'Voer eerst supabase/v144.sql uit.'; end if;
  if to_regprocedure('public.lesson_share_notify()') is null then raise exception 'Voer eerst supabase/v181.sql uit.'; end if;
end $$;

do $$ begin
  if exists (select 1 from pg_constraint where conname = 'notifications_kind_check' and pg_get_constraintdef(oid) not like '%lesson_request%') then
    alter table public.notifications drop constraint notifications_kind_check; end if;
  if not exists (select 1 from pg_constraint where conname = 'notifications_kind_check') then
    alter table public.notifications add constraint notifications_kind_check check (kind in ('lesson_planned','lesson_moved','lesson_cancelled','lesson_request','lesson_request_declined',
      'homework_new','homework_feedback','feedback_lesson','message_new','words_added','daily_done','homework_done','practice_done')); end if;
end $$;

create table if not exists public.lesson_requests (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  timezone text not null,                                                       -- the teacher's: a weekly proposal keeps the same clock time
  weeks integer not null default 1 check (weeks between 1 and 12),
  status text not null default 'pending' check (status in ('pending','accepted','declined','withdrawn')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  constraint lesson_requests_order check (ends_at > starts_at)
);
create index if not exists lesson_requests_student_idx on public.lesson_requests(student_id, created_at desc);
create unique index if not exists lesson_requests_once on public.lesson_requests(student_id, starts_at) where status = 'pending';
alter table public.lesson_requests enable row level security;
drop policy if exists "lesson requests read" on public.lesson_requests;
create policy "lesson requests read" on public.lesson_requests for select to authenticated using (public.can_access_student(student_id));
revoke all on public.lesson_requests from anon, authenticated;
grant select on public.lesson_requests to authenticated;                        -- writes only through the functions below

/** Prepaid credit counted in lessons (v61/v63) minus the lessons that will still be taken from it. Below 0 = more planned than paid. */
create or replace function public.lesson_credit_free(p_student uuid) returns integer
language sql stable security definer set search_path = '' as $$
  with p as (select k.id, k.lessons_total, k.created_at from public.lesson_packages k where k.student_id = p_student and k.unit_minutes is null and k.paid_at is not null)
  select coalesce((select sum(p.lessons_total - (select count(*) from public.lesson_package_uses u where u.package_id = p.id)) from p), 0)::int
    - (select count(*) from public.lessons l where l.student_id = p_student and l.status = 'scheduled' and l.payment_status is distinct from 'paid' and l.created_via <> 'website'
         and l.starts_at >= coalesce((select min(p.created_at) from p), now())
         and not exists (select 1 from public.lesson_package_uses u where u.lesson_id = l.id))::int;
$$;

/** How many lessons of this length the learner can still book at once, on or after this moment. */
create or replace function public.booking_credit(p_student uuid, p_minutes int, p_at timestamptz default now()) returns integer
language plpgsql stable security definer set search_path = '' as $$
declare n int := 0;
begin
  if not public.can_access_student(p_student) then raise exception 'Not authorized'; end if;
  if p_minutes is null or p_minutes < 15 or p_minutes > 240 then raise exception 'Invalid duration'; end if;
  -- the same exception as package_cover: who pays per month is not covered by a package
  if not exists (select 1 from public.student_billing b join public.students s on s.id = b.student_id join public.profiles t on t.id = s.teacher_id
                 where b.student_id = p_student and t.billing_enabled and b.mode not in ('lesson', 'package')) then
    select coalesce(sum(greatest(0, public.package_minutes_left(p.id)) / p_minutes), 0)::int into n
      from public.lesson_packages p where p.student_id = p_student and p.unit_minutes is not null and p.paid_at is not null and p.covers_from <= greatest(p_at, now());
  end if;
  return n + greatest(0, public.lesson_credit_free(p_student));
end; $$;

/** v59, now only within the lessons that are paid for (all or nothing). */
create or replace function public.book_lesson(p_student uuid, p_start timestamptz, p_minutes int, p_weeks int default 1)
returns setof public.lessons
language plpgsql security definer set search_path = '' as $$
declare st public.students; me uuid := (select auth.uid()); tz text; i int; s timestamptz; series uuid; row public.lessons; made uuid[] := '{}';
begin
  select * into st from public.students where id = p_student;
  if st.id is null or st.user_id is distinct from me or st.archived_at is not null then raise exception 'Not authorized'; end if;
  if st.teacher_id = me then raise exception 'Not authorized'; end if;                       -- own test profile: plan as teacher
  if p_minutes is null or p_minutes < 15 or p_minutes > 240 then raise exception 'Invalid duration'; end if;
  if p_weeks is null or p_weeks < 1 or p_weeks > 12 then raise exception 'Invalid number of weeks'; end if;
  select a.timezone into tz from public.teacher_availability a where a.teacher_id = st.teacher_id limit 1;
  if tz is null then raise exception 'NO_AVAILABILITY'; end if;
  series := case when p_weeks > 1 then gen_random_uuid() end;
  for i in 0 .. p_weeks - 1 loop
    s := ((p_start at time zone tz) + make_interval(weeks => i)) at time zone tz;            -- same wall-clock time (DST-safe)
    if s <= now() + interval '1 hour' then raise exception 'TOO_SOON'; end if;
    if not public.in_availability(st.teacher_id, s, s + make_interval(mins => p_minutes)) then
      raise exception 'NOT_AVAILABLE %', to_char(s at time zone tz, 'YYYY-MM-DD HH24:MI');
    end if;
    insert into public.lessons(student_id, teacher_id, starts_at, ends_at, timezone, series_id, created_via, created_by)
    values (st.id, st.teacher_id, s, s + make_interval(mins => p_minutes), tz, series, 'booking_link', me)
    returning * into row;                                                                    -- lessons_guard: double bookings, one at a time per teacher
    made := made || row.id;                                                                  -- lessons_package_sync has now taken it from a package, if it fits
  end loop;
  -- what no package in minutes covers must fit in the credit counted in lessons
  if exists (select 1 from unnest(made) m where not exists (select 1 from public.lesson_package_uses u where u.lesson_id = m))
     and public.lesson_credit_free(st.id) < 0 then
    raise exception 'NO_CREDIT: geen betaalde lessen meer over. Werk de app bij om een voorstel te sturen.';   -- rolls back: nothing is booked
  end if;
  return query select l.* from public.lessons l where l.id = any(made) order by l.starts_at;
end; $$;

/** The learner proposes one lesson, or the same moment for p_weeks weeks. */
create or replace function public.request_lesson(p_student uuid, p_start timestamptz, p_minutes int, p_weeks int default 1) returns uuid
language plpgsql security definer set search_path = '' as $$
declare st public.students; me uuid := (select auth.uid()); tz text; i int; s timestamptz; e timestamptz; rid uuid;
begin
  select * into st from public.students where id = p_student for update;                     -- one at a time, for the limit below
  if st.id is null or st.user_id is distinct from me or st.archived_at is not null or st.teacher_id = me then raise exception 'Not authorized'; end if;
  if p_minutes is null or p_minutes < 15 or p_minutes > 240 then raise exception 'Invalid duration'; end if;
  if p_weeks is null or p_weeks < 1 or p_weeks > 12 then raise exception 'Invalid number of weeks'; end if;
  select a.timezone into tz from public.teacher_availability a where a.teacher_id = st.teacher_id limit 1;
  if tz is null then raise exception 'NO_AVAILABILITY'; end if;
  if exists (select 1 from public.lesson_requests r where r.student_id = st.id and r.status = 'pending' and r.starts_at = p_start) then raise exception 'REQUEST_TWICE'; end if;
  if (select count(*) from public.lesson_requests r where r.student_id = st.id and r.status = 'pending' and r.starts_at > now()) >= 10 then raise exception 'REQUEST_LIMIT'; end if;
  for i in 0 .. p_weeks - 1 loop
    s := ((p_start at time zone tz) + make_interval(weeks => i)) at time zone tz; e := s + make_interval(mins => p_minutes);
    if s <= now() + interval '1 hour' then raise exception 'TOO_SOON'; end if;
    if not public.in_availability(st.teacher_id, s, e) or not public.slot_free(st.teacher_id, me, s, e) then
      raise exception 'NOT_AVAILABLE %', to_char(s at time zone tz, 'YYYY-MM-DD HH24:MI');
    end if;
  end loop;
  insert into public.lesson_requests(student_id, starts_at, ends_at, timezone, weeks, created_by)
  values (st.id, p_start, p_start + make_interval(mins => p_minutes), tz, p_weeks, me) returning id into rid;
  perform public.notify_person(st.teacher_id, st.id, 'lesson_request', rid, jsonb_build_object('starts_at', p_start, 'count', p_weeks));
  return rid;
end; $$;

/** The teacher answers. Yes = the lessons are planned at once (double bookings are still refused; then the proposal stays open). */
create or replace function public.decide_lesson_request(p_id uuid, p_accept boolean) returns integer
language plpgsql security definer set search_path = '' as $$
declare r public.lesson_requests; st public.students; i int; s timestamptz; series uuid;
begin
  select * into r from public.lesson_requests where id = p_id for update;
  if r.id is null or p_accept is null or not public.is_student_teacher(r.student_id) then raise exception 'Not authorized'; end if;
  if r.status <> 'pending' then raise exception 'REQUEST_GONE'; end if;
  select * into st from public.students where id = r.student_id;
  if p_accept then
    if r.starts_at <= now() then raise exception 'REQUEST_PAST'; end if;
    series := case when r.weeks > 1 then gen_random_uuid() end;
    for i in 0 .. r.weeks - 1 loop
      s := ((r.starts_at at time zone r.timezone) + make_interval(weeks => i)) at time zone r.timezone;
      insert into public.lessons(student_id, teacher_id, starts_at, ends_at, timezone, series_id, created_via, created_by)
      values (st.id, st.teacher_id, s, s + (r.ends_at - r.starts_at), r.timezone, series, 'booking_link', coalesce(r.created_by, st.teacher_id));   -- lessons_notify tells the learner
    end loop;
  else
    perform public.notify_person(st.user_id, st.id, 'lesson_request_declined', r.id, jsonb_build_object('starts_at', r.starts_at, 'count', r.weeks));
  end if;
  update public.lesson_requests set status = case when p_accept then 'accepted' else 'declined' end, decided_at = now() where id = r.id;
  update public.notifications set read_at = now() where kind = 'lesson_request' and ref_id = r.id and read_at is null;
  return case when p_accept then r.weeks else 0 end;
end; $$;

create or replace function public.withdraw_lesson_request(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.lesson_requests;
begin
  select * into r from public.lesson_requests where id = p_id for update;
  if r.id is null or not exists (select 1 from public.students s where s.id = r.student_id and s.user_id = (select auth.uid())) then raise exception 'Not authorized'; end if;
  if r.status <> 'pending' then raise exception 'REQUEST_GONE'; end if;
  update public.lesson_requests set status = 'withdrawn', decided_at = now() where id = r.id;
  update public.notifications set read_at = now() where kind = 'lesson_request' and ref_id = r.id and read_at is null;
end; $$;

revoke all on function public.lesson_credit_free(uuid) from public, anon, authenticated;
revoke all on function public.booking_credit(uuid, int, timestamptz), public.book_lesson(uuid, timestamptz, int, int), public.request_lesson(uuid, timestamptz, int, int),
  public.decide_lesson_request(uuid, boolean), public.withdraw_lesson_request(uuid) from public, anon;
grant execute on function public.booking_credit(uuid, int, timestamptz), public.book_lesson(uuid, timestamptz, int, int), public.request_lesson(uuid, timestamptz, int, int),
  public.decide_lesson_request(uuid, boolean), public.withdraw_lesson_request(uuid) to authenticated;
commit;

-- Control: must say klaar = true
select to_regclass('public.lesson_requests') is not null and to_regprocedure('public.decide_lesson_request(uuid,boolean)') is not null
  and exists (select 1 from pg_constraint where conname = 'notifications_kind_check' and pg_get_constraintdef(oid) like '%lesson_request_declined%') as klaar;
