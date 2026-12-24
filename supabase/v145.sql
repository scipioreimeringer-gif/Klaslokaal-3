-- v145: the teacher decides which grammar comes back in the daily practice (per student). Additive and idempotent.
--   ai      = as before: the app chooses from the lessons, mistakes and the learning line
--   mix     = the teacher's topics first, the app fills the rest
--   teacher = only the teacher's topics
create table if not exists public.daily_grammar (
  student_id uuid primary key references public.students(id) on delete cascade,
  mode text not null default 'ai' check (mode in ('ai', 'mix', 'teacher')),
  goal_ids uuid[] not null default '{}' check (cardinality(goal_ids) <= 5),
  note text not null default '' check (char_length(note) <= 600),
  updated_at timestamptz not null default now()
);
alter table public.daily_grammar enable row level security;
revoke all on public.daily_grammar from anon, authenticated;
grant select on public.daily_grammar to authenticated;
-- the student's own session prepares the questions, so the student may read the choice; nobody writes directly
drop policy if exists daily_grammar_read on public.daily_grammar;
create policy daily_grammar_read on public.daily_grammar for select to authenticated using (public.can_access_student(student_id));

-- Saves the choice. Questions already prepared but not started yet are prepared again with the new choice.
-- Returns 'today' (counts from the next start) or 'tomorrow' (the student already started today).
create or replace function public.set_daily_grammar(p_student uuid, p_mode text, p_goals uuid[], p_note text) returns text
language plpgsql security definer set search_path = '' as $$
declare g uuid[] := coalesce(p_goals, '{}'); v_note text := btrim(coalesce(p_note, ''));
begin
  if not public.is_student_teacher(p_student) then raise exception 'Not authorized'; end if;
  if p_mode is null or p_mode not in ('ai', 'mix', 'teacher') then raise exception 'Invalid mode'; end if;
  if cardinality(g) > 5 or char_length(v_note) > 600 then raise exception 'Too much'; end if;
  if p_mode <> 'ai' and cardinality(g) = 0 then raise exception 'Choose at least one topic'; end if;
  if (select count(*) from public.curriculum_goals c where c.id = any(g) and (c.owner_teacher is null or c.owner_teacher = (select auth.uid()))) <> cardinality(g) then raise exception 'Unknown topic'; end if;
  insert into public.daily_grammar as d (student_id, mode, goal_ids, note) values (p_student, p_mode, g, v_note)
  on conflict (student_id) do update set mode = excluded.mode, goal_ids = excluded.goal_ids, note = excluded.note, updated_at = now()
    where (d.mode, d.goal_ids, d.note) is distinct from (excluded.mode, excluded.goal_ids, excluded.note);
  if found then
    update public.daily_prep p set status = 'failed', attempts = 0, error = null, updated_at = now() - interval '1 hour'
     where p.student_id = p_student and p.day >= current_date - 1 and p.status in ('ready', 'failed')
       and not exists (select 1 from public.daily_runs r where r.student_id = p.student_id and r.day = p.day);
  end if;
  return case when exists (select 1 from public.daily_runs r where r.student_id = p_student and r.day = current_date) then 'tomorrow' else 'today' end;
end; $$;
revoke all on function public.set_daily_grammar(uuid, text, uuid[], text) from public, anon;
grant execute on function public.set_daily_grammar(uuid, text, uuid[], text) to authenticated;

select to_regclass('public.daily_grammar') is not null and to_regprocedure('public.set_daily_grammar(uuid,text,uuid[],text)') is not null as klaar;
