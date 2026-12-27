-- v180: brothers and sisters: a lesson is for both, or for one of them.
-- Run ONCE in the Supabase SQL Editor, after v131.sql. ADDITIVE and idempotent: one new, empty column and one check.
-- Nothing is changed or deleted: lesson, student, price, package and payment stay exactly as they are.
-- only_student empty = for all brothers/sisters on this account (the normal case); filled = only for that child.
alter table public.lessons add column if not exists only_student uuid references public.students(id) on delete set null;

create or replace function public.lessons_only_student() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.only_student is not null and not exists (
    select 1 from public.students o join public.students s on s.id = new.student_id
     where o.id = new.only_student and o.teacher_id = s.teacher_id and (o.id = s.id or lower(o.email) = lower(s.email))) then
    raise exception 'Not a brother or sister'; end if;
  return new;
end; $$;
revoke all on function public.lessons_only_student() from public, anon, authenticated;
drop trigger if exists lessons_only_student on public.lessons;
create trigger lessons_only_student before insert or update of only_student, student_id on public.lessons
  for each row when (new.only_student is not null) execute function public.lessons_only_student();

notify pgrst, 'reload schema';
select exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'lessons' and column_name = 'only_student') as klaar;
