-- =====================================================================
-- v213 — AI only for a learner who has a teacher (owner, 28 December 2026: not everybody who downloads the app may cause AI costs).
-- ai_state: may this account use AI, and if not, why? ai_blocked (v200) now follows it, so every AI route is covered.
--   'ok'         AI may be used
--   'no_teacher' no active link with an approved teacher: no link, archived, or only a website trial lesson the teacher has not confirmed
--   'no_choice'  the learner did not say yes to AI (as in v200)
-- An approved teacher (approval by the administrator) keeps AI for the own learners. Nothing is deleted or changed in the data.
-- Additive and idempotent. Run after v200.sql. Ends with: klaar = true.
-- =====================================================================

/** The caller learns from an approved teacher who still teaches them; p_student = that one relation, null = any. */
create or replace function public.has_active_teacher(p_student uuid default null) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.students s join public.profiles t on t.id = s.teacher_id and t.role in ('teacher','admin')
    where s.user_id = (select auth.uid()) and (p_student is null or s.id = p_student) and s.archived_at is null
      -- anybody can book a trial lesson on the website and link to it: that counts once the teacher has confirmed it or plans another lesson
      and (not exists (select 1 from public.website_bookings b where b.student_id = s.id and b.new_student)
        or exists (select 1 from public.website_bookings b where b.student_id = s.id and b.status = 'confirmed')
        or exists (select 1 from public.lessons l where l.student_id = s.id and l.status <> 'cancelled' and l.created_via in ('teacher','import'))));
$$;
revoke all on function public.has_active_teacher(uuid) from public, anon;
grant execute on function public.has_active_teacher(uuid) to authenticated;

create or replace function public.ai_state(p_student uuid default null) returns text
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); learner uuid;
begin
  if me is null then return 'no_teacher'; end if;
  if p_student is not null and public.is_student_teacher(p_student) then
    select s.user_id into learner from public.students s where s.id = p_student;
    if learner is distinct from me and exists (select 1 from public.account_choices c where c.user_id = learner and not c.ai) then return 'no_choice'; end if;
    return 'ok';
  end if;
  if p_student is null and public.is_teacher() then return 'ok'; end if;
  if not public.has_active_teacher(p_student) then return 'no_teacher'; end if;
  if not exists (select 1 from public.account_choices c where c.user_id = me and c.ai) then return 'no_choice'; end if;
  return 'ok';
end; $$;
revoke all on function public.ai_state(uuid) from public, anon;
grant execute on function public.ai_state(uuid) to authenticated;

create or replace function public.ai_blocked(p_student uuid default null) returns boolean
language sql stable security definer set search_path = '' as $$ select public.ai_state(p_student) <> 'ok'; $$;
revoke all on function public.ai_blocked(uuid) from public, anon;
grant execute on function public.ai_blocked(uuid) to authenticated;

select to_regprocedure('public.has_active_teacher(uuid)') is not null and to_regprocedure('public.ai_state(uuid)') is not null
  and exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'ai_blocked' and p.prosrc like '%ai_state%') as klaar;
