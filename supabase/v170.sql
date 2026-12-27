-- v170: homework and exercises in three kinds. Run ONCE in the Supabase SQL Editor (TEST project first), after v168.sql.
-- ADDITIVE and idempotent: nothing is deleted and no existing homework or answer is changed.
--   * assignments.created_by: who started it (new homework only; existing rows stay empty, nothing is guessed)
--   * homework_progress: answers of homework that is not finished yet (status "Bezig"; continue on another device)
--   * "Bijna goed" (near) as a result, and the teacher can change a result: the score follows
--   * notifications for the teacher: daily exercises, homework, own practice; each kind can be switched off
begin;
do $$ begin
  if to_regclass('public.notifications') is null then raise exception 'Voer eerst supabase/v149.sql uit.'; end if;
  if to_regclass('public.practice_attempts') is null then raise exception 'Voer eerst supabase/v106.sql uit.'; end if;
end $$;

-- 1. who started it --------------------------------------------------------------------------------------------------
alter table public.assignments add column if not exists created_by uuid references auth.users(id) on delete set null;
alter table public.assignments alter column created_by set default auth.uid();   -- set after adding: old rows stay null

-- 2. homework in progress --------------------------------------------------------------------------------------------
create table if not exists public.homework_progress (
  assignment_id uuid primary key references public.assignments(id) on delete cascade,
  student_user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  answers jsonb not null default '[]'::jsonb check (jsonb_typeof(answers) = 'array' and pg_column_size(answers) < 100000),
  updated_at timestamptz not null default now()
);
create index if not exists homework_progress_user_idx on public.homework_progress(student_user_id);
alter table public.homework_progress enable row level security;
drop policy if exists "homework progress read" on public.homework_progress;
create policy "homework progress read" on public.homework_progress for select to authenticated
  using ((student_user_id = (select auth.uid()) and public.is_assignment_student(assignment_id)) or public.owns_assignment(assignment_id));
drop policy if exists "homework progress start" on public.homework_progress;
create policy "homework progress start" on public.homework_progress for insert to authenticated
  with check (student_user_id = (select auth.uid()) and public.is_assignment_student(assignment_id));
drop policy if exists "homework progress save" on public.homework_progress;
create policy "homework progress save" on public.homework_progress for update to authenticated
  using (student_user_id = (select auth.uid()) and public.is_assignment_student(assignment_id))
  with check (student_user_id = (select auth.uid()) and public.is_assignment_student(assignment_id));
revoke all on public.homework_progress from anon, authenticated;
grant select, insert, update on public.homework_progress to authenticated;

-- 3. "Bijna goed" and a result changed by the teacher ------------------------------------------------------------------
do $$ begin
  if exists (select 1 from pg_constraint where conname = 'practice_attempts_result_check' and pg_get_constraintdef(oid) not like '%near%') then
    alter table public.practice_attempts drop constraint practice_attempts_result_check; end if;
  if not exists (select 1 from pg_constraint where conname = 'practice_attempts_result_check') then
    alter table public.practice_attempts add constraint practice_attempts_result_check
      check (result in ('correct','near','second','wrong','unknown','self_known','self_again','other')); end if;
end $$;
alter table public.practice_attempts add column if not exists auto_result text;   -- what the app said, when the teacher changed it

/** The score in the teacher's notification follows a changed result. */
create or replace function public.work_note_score(p_session uuid, p_score integer, p_total integer) returns void
language sql security definer set search_path = '' as $$
  update public.notifications set data = data || jsonb_build_object('score', p_score, 'total', p_total)
   where kind in ('daily_done','homework_done','practice_done') and data->>'session' = p_session::text and not (data ? 'rounds');
$$;
revoke all on function public.work_note_score(uuid, integer, integer) from public, anon, authenticated;

/** One answer of homework or a self-made exercise. p_shown = the result the teacher saw (older rows have none stored). */
create or replace function public.set_answer_result(p_session uuid, p_index integer, p_result text, p_shown text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s public.practice_sessions; it jsonb; was text; sc integer; tot integer;
begin
  select * into s from public.practice_sessions where id = p_session for update;
  if s.id is null or not public.is_student_teacher(s.student_id) then raise exception 'Not authorized'; end if;
  if p_result is null or p_result not in ('correct','near','wrong') then raise exception 'Invalid result'; end if;
  it := s.details->'items'->p_index;
  if s.kind not in ('homework','exercise') or p_index < 0 or it is null or jsonb_typeof(it) <> 'object' then raise exception 'Not found'; end if;
  was := coalesce(it->>'result', case when p_shown in ('correct','accent','near','wrong') then p_shown end);
  tot := least(jsonb_array_length(s.details->'items'), s.total + case when was is null then 1 else 0 end);
  sc := s.score + case when p_result <> 'wrong' then 1 else 0 end - case when was is not null and was <> 'wrong' then 1 else 0 end;
  sc := greatest(0, least(tot, sc));
  if not it ? 'auto' then it := it || jsonb_build_object('auto', was); end if;
  it := it || jsonb_build_object('result', p_result);
  update public.practice_sessions set score = sc, total = tot, details = jsonb_set(details, array['items', p_index::text], it) where id = s.id;
  perform public.work_note_score(s.id, sc, tot);
  return jsonb_build_object('score', sc, 'total', tot);
end; $$;
revoke all on function public.set_answer_result(uuid, integer, text, text) from public, anon;
grant execute on function public.set_answer_result(uuid, integer, text, text) to authenticated;

/** One answer of the daily exercises. */
create or replace function public.set_attempt_result(p_attempt uuid, p_result text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.practice_attempts; s public.practice_sessions; d integer; sc integer;
begin
  select * into a from public.practice_attempts where id = p_attempt for update;
  if a.id is null or not public.is_student_teacher(a.student_id) then raise exception 'Not authorized'; end if;
  if p_result is null or p_result not in ('correct','near','wrong') then raise exception 'Invalid result'; end if;
  d := case when p_result <> 'wrong' then 1 else 0 end - case when a.result in ('wrong','unknown','self_again') then 0 else 1 end;
  update public.practice_attempts set result = p_result, auto_result = coalesce(auto_result, a.result) where id = a.id;
  if a.source <> 'daily' then return null; end if;
  select * into s from public.practice_sessions x where x.student_id = a.student_id and x.kind = 'daily' and coalesce(x.details->>'day', x.created_at::date::text) = a.day::text
   order by x.created_at limit 1 for update;
  if s.id is null then return null; end if;
  sc := greatest(0, least(s.total, s.score + d));
  update public.practice_sessions set score = sc where id = s.id;
  perform public.work_note_score(s.id, sc, s.total);
  return jsonb_build_object('score', sc, 'total', s.total);
end; $$;
revoke all on function public.set_attempt_result(uuid, text) from public, anon;
grant execute on function public.set_attempt_result(uuid, text) to authenticated;

-- 4. notifications for the teacher -------------------------------------------------------------------------------------
do $$ begin
  if exists (select 1 from pg_constraint where conname = 'notifications_kind_check' and pg_get_constraintdef(oid) not like '%daily_done%') then
    alter table public.notifications drop constraint notifications_kind_check; end if;
  if not exists (select 1 from pg_constraint where conname = 'notifications_kind_check') then
    alter table public.notifications add constraint notifications_kind_check
      check (kind in ('lesson_planned','lesson_moved','lesson_cancelled','homework_feedback','daily_done','homework_done','practice_done')); end if;
end $$;
-- at most one notification per student per day about the daily exercises
create unique index if not exists notifications_daily_once on public.notifications(user_id, student_id, (data->>'day')) where kind = 'daily_done';

create table if not exists public.notification_prefs (       -- no row = everything on
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  daily boolean not null default true,
  homework boolean not null default true,
  practice boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.notification_prefs enable row level security;
drop policy if exists "notification prefs own" on public.notification_prefs;
create policy "notification prefs own" on public.notification_prefs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.notification_prefs from anon, authenticated;
grant select, insert, update on public.notification_prefs to authenticated;

/** Daily set finished (one per day) or the student practised on their own. Rounds of the same game on one day = one line. */
create or replace function public.practice_notify() returns trigger
language plpgsql security definer set search_path = '' as $$
declare who uuid; pr public.notification_prefs; d jsonb; old uuid;
begin
  select s.teacher_id into who from public.students s where s.id = new.student_id;
  if who is null or who = new.user_id or new.kind = 'homework' or new.total <= 0 then return null; end if;
  select * into pr from public.notification_prefs p where p.user_id = who;
  d := jsonb_build_object('score', new.score, 'total', new.total, 'session', new.id, 'day', coalesce(new.details->>'day', new.created_at::date::text));
  if new.kind = 'daily' then
    if coalesce(pr.daily, true) then
      insert into public.notifications(user_id, student_id, kind, ref_id, data) values (who, new.student_id, 'daily_done', new.id, d) on conflict do nothing;
    end if;
  elsif coalesce(pr.practice, true) and (new.kind = 'exercise' or new.details->>'by' = 'student') then
    d := d || jsonb_build_object('title', left(case when new.kind = 'exercise' then coalesce(new.details->>'title', '') else '' end, 200), 'game', case when new.kind <> 'exercise' then new.kind end);
    if new.kind <> 'exercise' then
      select n.id into old from public.notifications n where n.user_id = who and n.student_id = new.student_id and n.kind = 'practice_done' and n.read_at is null
         and n.data->>'game' = new.kind and n.data->>'day' = d->>'day' limit 1 for update;
    end if;
    if old is null then insert into public.notifications(user_id, student_id, kind, ref_id, data) values (who, new.student_id, 'practice_done', new.id, d);
    else update public.notifications n set created_at = now(), ref_id = new.id, data = d || jsonb_build_object('rounds', coalesce((n.data->>'rounds')::int, 1) + 1,
        'score', (n.data->>'score')::int + new.score, 'total', (n.data->>'total')::int + new.total) where n.id = old; end if;
  end if;
  return null;
exception when others then return null;                      -- a notification never blocks practising
end; $$;
revoke all on function public.practice_notify() from public, anon, authenticated;
drop trigger if exists practice_notify on public.practice_sessions;
create trigger practice_notify after insert on public.practice_sessions for each row execute function public.practice_notify();

create or replace function public.submission_notify() returns trigger
language plpgsql security definer set search_path = '' as $$
declare a public.assignments; who uuid; s public.practice_sessions; d jsonb;
begin
  select * into a from public.assignments x where x.id = new.assignment_id;
  select t.teacher_id into who from public.students t where t.id = a.student_id;
  if who is null or exists (select 1 from public.notification_prefs p where p.user_id = who and not p.homework) then return null; end if;
  -- older homework has a made-up title ("Huiswerk op maat"): then the topics are shown
  d := jsonb_build_object('title', a.title, 'topics', (select jsonb_agg(distinct x->>'topic') filter (where x->>'topic' <> '')
    from jsonb_array_elements(case when jsonb_typeof(a.exercises->'sections') = 'array' then a.exercises->'sections' else '[]'::jsonb end) x));
  select * into s from public.practice_sessions x where x.assignment_id = a.id and x.kind = 'homework' order by x.created_at desc limit 1;
  if s.id is not null and s.total > 0 then d := d || jsonb_build_object('score', s.score, 'total', s.total, 'session', s.id); end if;
  perform public.notify_person(who, a.student_id, 'homework_done', a.id, d);
  return null;
exception when others then return null;
end; $$;
revoke all on function public.submission_notify() from public, anon, authenticated;
drop trigger if exists submission_notify on public.homework_submissions;
create trigger submission_notify after insert on public.homework_submissions for each row execute function public.submission_notify();
commit;

-- Control: must say klaar = true
select to_regclass('public.homework_progress') is not null and to_regclass('public.notification_prefs') is not null
  and to_regprocedure('public.set_answer_result(uuid,integer,text,text)') is not null and to_regprocedure('public.set_attempt_result(uuid,text)') is not null
  and exists (select 1 from pg_trigger where tgname = 'practice_notify') and exists (select 1 from pg_trigger where tgname = 'submission_notify') as klaar;
