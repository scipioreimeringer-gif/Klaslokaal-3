-- v178: per lesson: feedback and pronunciation points the teacher shares, and the lesson material that belongs to it.
-- Run ONCE in the Supabase SQL Editor (TEST project first), after v174.sql. The app works before and after this file.
-- ADDITIVE and idempotent: two new tables, nothing is changed or deleted.
--   * lesson_shares:    text the learner may read. Notes that are only for the teacher stay in their own tables (v173).
--   * lesson_materials: lessons of the library linked to one lesson. Only what is put ready for this learner (library_access);
--                       no longer ready = also gone from the lesson.
--   lesson_key = the lesson in the list "Lessen" (its session, its day or its report).
begin;
do $$ begin
  if to_regclass('public.library_access') is null then raise exception 'Voer eerst supabase/v174.sql uit.'; end if;
end $$;
create table if not exists public.lesson_shares (
  student_id uuid not null references public.students(id) on delete cascade,
  lesson_key text not null check (lesson_key ~ '^[a-z0-9-]{4,90}$'),
  feedback text not null default '' check (char_length(feedback) <= 4000),
  pronunciation text not null default '' check (char_length(pronunciation) <= 4000),
  updated_at timestamptz not null default now(),
  primary key (student_id, lesson_key)
);
create table if not exists public.lesson_materials (
  student_id uuid not null,
  lesson_key text not null check (lesson_key ~ '^[a-z0-9-]{4,90}$'),
  item_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (student_id, lesson_key, item_id),
  foreign key (student_id, item_id) references public.library_access(student_id, item_id) on delete cascade
);
create index if not exists lesson_materials_access_idx on public.lesson_materials(student_id, item_id);
alter table public.lesson_shares enable row level security;
alter table public.lesson_materials enable row level security;

-- read: the own teacher and the linked learner; write: only the own teacher
drop policy if exists "lesson shares read" on public.lesson_shares;
create policy "lesson shares read" on public.lesson_shares for select to authenticated using (public.can_access_student(student_id));
drop policy if exists "lesson shares add" on public.lesson_shares;
create policy "lesson shares add" on public.lesson_shares for insert to authenticated with check (public.is_student_teacher(student_id));
drop policy if exists "lesson shares change" on public.lesson_shares;
create policy "lesson shares change" on public.lesson_shares for update to authenticated
  using (public.is_student_teacher(student_id)) with check (public.is_student_teacher(student_id));
drop policy if exists "lesson materials read" on public.lesson_materials;
create policy "lesson materials read" on public.lesson_materials for select to authenticated using (public.can_access_student(student_id));
drop policy if exists "lesson materials add" on public.lesson_materials;
create policy "lesson materials add" on public.lesson_materials for insert to authenticated
  with check (public.is_student_teacher(student_id) and public.library_teaches(item_id));
drop policy if exists "lesson materials remove" on public.lesson_materials;
create policy "lesson materials remove" on public.lesson_materials for delete to authenticated using (public.is_student_teacher(student_id));
revoke all on public.lesson_shares, public.lesson_materials from anon, authenticated;
grant select, insert, update on public.lesson_shares to authenticated;
grant select, insert, delete on public.lesson_materials to authenticated;
commit;

-- Control: must say klaar = true
select to_regclass('public.lesson_shares') is not null and to_regclass('public.lesson_materials') is not null
  and (select count(*) from pg_policies where schemaname = 'public' and tablename in ('lesson_shares','lesson_materials')) = 6 as klaar;
