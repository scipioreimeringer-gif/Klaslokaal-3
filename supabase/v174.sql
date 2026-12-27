-- v174: the lesson library. Run ONCE in the Supabase SQL Editor (TEST project first), after v173.sql.
-- ADDITIVE and idempotent: nothing is changed or deleted.
--   * library_items: one lesson (PDF for the lesson and the student, PowerPoint with notes for teachers). A teacher sees the own
--     lessons and the lessons the admin shares with every teacher; only the admin can share with every teacher.
--   * library_access: lessons a teacher puts ready for one of the own students. That student may open the PDF, never the PowerPoint.
--   * bucket "library": private, 20 MB, only PDF and PPTX, path "<teacher>/<uuid>.<ext>".
create table if not exists public.library_items (
  id uuid primary key default gen_random_uuid(),
  owner_teacher uuid not null default auth.uid() references auth.users(id) on delete cascade,
  subject text not null check (subject ~ '^[a-z]{2}$'),
  level text not null check (level in ('A0','A1','A2','B1','B2','C1','C2')),
  lesson_no integer not null check (lesson_no between 1 and 999),
  title text not null check (char_length(title) between 1 and 200),
  pdf_path text,
  pptx_path text,
  shared boolean not null default false,                               -- for every teacher; only the admin
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_teacher, subject, level, lesson_no),
  check (pdf_path is not null or pptx_path is not null)
);
create table if not exists public.library_access (
  student_id uuid not null references public.students(id) on delete cascade,
  item_id uuid not null references public.library_items(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (student_id, item_id)
);
create index if not exists library_access_item_idx on public.library_access(item_id);
alter table public.library_items enable row level security;
alter table public.library_access enable row level security;

/** As a teacher: the own lessons and the shared ones. */
create or replace function public.library_teaches(p_item uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_teacher() and exists (select 1 from public.library_items i where i.id = p_item and (i.shared or i.owner_teacher = (select auth.uid())));
$$;
/** As a student: put ready by the own teacher, who may still use that lesson. */
create or replace function public.library_learns(p_item uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.library_access a join public.students s on s.id = a.student_id join public.library_items i on i.id = a.item_id
    where a.item_id = p_item and s.user_id = (select auth.uid()) and (i.shared or i.owner_teacher = s.teacher_id));
$$;
/** May this person open this file? The PowerPoint has the teacher's notes: never for a student. */
create or replace function public.library_file(p_path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.library_items i where (i.pdf_path = p_path or i.pptx_path = p_path)
    and (public.library_teaches(i.id) or (i.pdf_path = p_path and public.library_learns(i.id))));
$$;
/** Owner, file paths and time are checked here, not in the browser. */
create or replace function public.library_item_prepare() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then new.owner_teacher := old.owner_teacher; new.created_at := old.created_at; end if;
  if (new.pdf_path is not null and new.pdf_path !~ ('^' || new.owner_teacher || '/[0-9a-f-]{36}\.pdf$'))
    or (new.pptx_path is not null and new.pptx_path !~ ('^' || new.owner_teacher || '/[0-9a-f-]{36}\.pptx$')) then raise exception 'Invalid file'; end if;
  new.title := btrim(new.title); new.updated_at := now();
  return new;
end; $$;
drop trigger if exists library_item_prepare on public.library_items;
create trigger library_item_prepare before insert or update on public.library_items for each row execute function public.library_item_prepare();
/** Files that are no longer used go to the clean-up list of v166 (the server removes them). */
create or replace function public.library_item_files() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.pdf_path is not null and (tg_op = 'DELETE' or new.pdf_path is distinct from old.pdf_path) then insert into public.account_files(bucket, path) values ('library', old.pdf_path); end if;
  if old.pptx_path is not null and (tg_op = 'DELETE' or new.pptx_path is distinct from old.pptx_path) then insert into public.account_files(bucket, path) values ('library', old.pptx_path); end if;
  return null;
end; $$;
drop trigger if exists library_item_files on public.library_items;
create trigger library_item_files after update of pdf_path, pptx_path or delete on public.library_items for each row execute function public.library_item_files();

revoke all on function public.library_teaches(uuid), public.library_learns(uuid), public.library_file(text) from public, anon;
grant execute on function public.library_teaches(uuid), public.library_learns(uuid), public.library_file(text) to authenticated;
revoke all on function public.library_item_prepare(), public.library_item_files() from public, anon, authenticated;

drop policy if exists "library read" on public.library_items;
create policy "library read" on public.library_items for select to authenticated
  using ((public.is_teacher() and (shared or owner_teacher = (select auth.uid()))) or public.library_learns(id));
drop policy if exists "library add" on public.library_items;
create policy "library add" on public.library_items for insert to authenticated
  with check (owner_teacher = (select auth.uid()) and public.is_teacher() and (not shared or public.is_admin()));
drop policy if exists "library change" on public.library_items;
create policy "library change" on public.library_items for update to authenticated
  using (owner_teacher = (select auth.uid()) and public.is_teacher())
  with check (owner_teacher = (select auth.uid()) and public.is_teacher() and (not shared or public.is_admin()));
drop policy if exists "library remove" on public.library_items;
create policy "library remove" on public.library_items for delete to authenticated using (owner_teacher = (select auth.uid()) and public.is_teacher());

drop policy if exists "library access read" on public.library_access;
create policy "library access read" on public.library_access for select to authenticated using (public.can_access_student(student_id));
drop policy if exists "library access give" on public.library_access;
create policy "library access give" on public.library_access for insert to authenticated
  with check (public.is_student_teacher(student_id) and public.library_teaches(item_id));
drop policy if exists "library access take" on public.library_access;
create policy "library access take" on public.library_access for delete to authenticated using (public.is_student_teacher(student_id));
revoke all on public.library_items, public.library_access from anon;
revoke update on public.library_access from authenticated;
grant select, insert, update, delete on public.library_items to authenticated;
grant select, insert, delete on public.library_access to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('library', 'library', false, 20971520, array['application/pdf','application/vnd.openxmlformats-officedocument.presentationml.presentation'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "library files read" on storage.objects;
create policy "library files read" on storage.objects for select to authenticated
  using (bucket_id = 'library' and (public.library_file(name) or (public.is_teacher() and (storage.foldername(name))[1] = (select auth.uid())::text)));
drop policy if exists "library files add" on storage.objects;
create policy "library files add" on storage.objects for insert to authenticated
  with check (bucket_id = 'library' and public.is_teacher() and (storage.foldername(name))[1] = (select auth.uid())::text
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(pdf|pptx)$');
drop policy if exists "library files remove" on storage.objects;
create policy "library files remove" on storage.objects for delete to authenticated
  using (bucket_id = 'library' and public.is_teacher() and (storage.foldername(name))[1] = (select auth.uid())::text);
