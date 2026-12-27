-- v173: notes that are only for the teacher can no longer be read by the student. Run ONCE in the Supabase SQL Editor (TEST
-- project first), after v170.sql. The app of v173 works before and after this file. Idempotent; no text is lost.
--   Three columns were in rows the student may read (never shown on a screen, but available through the API):
--     lesson_goals.note            → lesson_goal_notes.note
--     student_goal_progress.note   → goal_progress_notes.note
--     students.history             → teacher_private_notes.history
--   The text MOVES to a table only the own teacher can read; the old column stays and is empty. The file counts and compares
--   every note before it commits: one difference = nothing changes.
--   A note that is still written to an old column (older version of the app) is moved at once by a trigger.
begin;
do $$ begin
  if to_regclass('public.lesson_goals') is null or to_regclass('public.teacher_private_notes') is null
    or not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'lesson_goals' and column_name = 'note')
  then raise exception 'Voer eerst supabase/v68.sql uit.'; end if; end $$;

create table if not exists public.lesson_goal_notes (
  lesson_goal_id uuid primary key references public.lesson_goals(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  note text not null default '',
  updated_at timestamptz not null default now()
);
create index if not exists lesson_goal_notes_student_idx on public.lesson_goal_notes(student_id);
create table if not exists public.goal_progress_notes (
  student_id uuid not null references public.students(id) on delete cascade,
  goal_id uuid not null references public.curriculum_goals(id) on delete cascade,
  note text not null default '',
  updated_at timestamptz not null default now(),
  primary key (student_id, goal_id)
);
alter table public.teacher_private_notes add column if not exists history text not null default '';

alter table public.lesson_goal_notes enable row level security;
alter table public.goal_progress_notes enable row level security;
drop policy if exists "lesson goal notes teacher" on public.lesson_goal_notes;
create policy "lesson goal notes teacher" on public.lesson_goal_notes for all to authenticated
  using (public.is_student_teacher(student_id))
  with check (public.is_student_teacher(student_id) and exists (select 1 from public.lesson_goals g where g.id = lesson_goal_id and g.student_id = lesson_goal_notes.student_id));
drop policy if exists "goal progress notes teacher" on public.goal_progress_notes;
create policy "goal progress notes teacher" on public.goal_progress_notes for all to authenticated
  using (public.is_student_teacher(student_id)) with check (public.is_student_teacher(student_id));
revoke all on public.lesson_goal_notes, public.goal_progress_notes from anon;
grant select, insert, update, delete on public.lesson_goal_notes, public.goal_progress_notes to authenticated;

-- A note in an old column goes to the teacher's table in the same transaction, so a student never sees it. An EMPTY old column
-- says nothing (every other change of the row has one), so it never clears a note.
create or replace function public.teacher_note_move() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'lesson_goals' then
    insert into public.lesson_goal_notes(lesson_goal_id, student_id, note) values (new.id, new.student_id, new.note)
      on conflict (lesson_goal_id) do update set note = excluded.note, updated_at = now();
    update public.lesson_goals set note = '' where id = new.id;
  elsif tg_table_name = 'student_goal_progress' then
    insert into public.goal_progress_notes(student_id, goal_id, note) values (new.student_id, new.goal_id, new.note)
      on conflict (student_id, goal_id) do update set note = excluded.note, updated_at = now();
    update public.student_goal_progress set note = '' where student_id = new.student_id and goal_id = new.goal_id;
  else
    insert into public.teacher_private_notes(student_id, history) values (new.id, new.history)
      on conflict (student_id) do update set history = excluded.history, updated_at = now();
    update public.students set history = '' where id = new.id;
  end if;
  return null;
end; $$;
revoke all on function public.teacher_note_move() from public, anon, authenticated;
drop trigger if exists teacher_note_move on public.lesson_goals;
create trigger teacher_note_move after insert or update on public.lesson_goals for each row when (new.note <> '') execute function public.teacher_note_move();
drop trigger if exists teacher_note_move on public.student_goal_progress;
create trigger teacher_note_move after insert or update on public.student_goal_progress for each row when (new.note <> '') execute function public.teacher_note_move();
drop trigger if exists teacher_note_move on public.students;
create trigger teacher_note_move after insert or update on public.students for each row when (new.history <> '') execute function public.teacher_note_move();

-- move what is there, then compare
create temp table v173_before on commit drop as
  select 'l' as k, id::text as id, note as txt from public.lesson_goals where note <> ''
  union all select 'p', student_id || ' ' || goal_id, note from public.student_goal_progress where note <> ''
  union all select 's', id::text, history from public.students where history <> '';
update public.lesson_goals set note = note where note <> '';
update public.student_goal_progress set note = note where note <> '';
update public.students set history = history where history <> '';
do $$ begin
  if exists (select 1 from v173_before b where not exists (
       select 1 from (select 'l' as k, lesson_goal_id::text as id, note as txt from public.lesson_goal_notes
         union all select 'p', student_id || ' ' || goal_id, note from public.goal_progress_notes
         union all select 's', student_id::text, history from public.teacher_private_notes) n where n.k = b.k and n.id = b.id and n.txt = b.txt))
    or exists (select 1 from public.lesson_goals where note <> '') or exists (select 1 from public.student_goal_progress where note <> '')
    or exists (select 1 from public.students where history <> '')
  then raise exception 'v173: niet alle notities zijn goed overgezet; er is niets veranderd.'; end if; end $$;
commit;

-- Control: must say klaar = true
select not exists (select 1 from public.lesson_goals where note <> '') and not exists (select 1 from public.student_goal_progress where note <> '')
  and not exists (select 1 from public.students where history <> '')
  and (select count(*) from pg_trigger where tgname = 'teacher_note_move') = 3
  and (select bool_and(relrowsecurity) from pg_class where oid in ('public.lesson_goal_notes'::regclass, 'public.goal_progress_notes'::regclass)) as klaar;
