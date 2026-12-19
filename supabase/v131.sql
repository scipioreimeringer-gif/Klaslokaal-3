-- =====================================================================
-- Lingavio v131 — brothers and sisters: two learners on ONE account (e.g. Lars and Valerie with their mother's e-mail).
--
-- Run ONCE in the Supabase SQL Editor AFTER v126.sql. NON-DESTRUCTIVE: two new columns, new functions and one rule widened:
-- "one profile per teacher + account + language" becomes "… + brother/sister number". Every existing profile has number 0,
-- so for them nothing changes and accidental doubles stay impossible. The new rule is created BEFORE the old one goes.
-- No student, lesson or account is changed. Idempotent: safe to run twice.
-- =====================================================================

alter table public.students add column if not exists sibling int not null default 0;
alter table public.students add column if not exists room_opened_at timestamptz;

create unique index if not exists students_teacher_email_lang_sib_unique
  on public.students(teacher_id, email, public.relation_language(curriculum_subject, subject, lesson_language), sibling);
create unique index if not exists students_teacher_user_lang_sib_unique
  on public.students(teacher_id, user_id, public.relation_language(curriculum_subject, subject, lesson_language), sibling)
  where user_id is not null;
drop index if exists public.students_teacher_email_lang_unique;
drop index if exists public.students_teacher_user_lang_unique;

/** A second learner on the same account and language. The existing profile keeps everything and gets its own name; the new one
 *  starts empty, linked to the same account (which already accepted this teacher), so the parent has nothing to do. */
create or replace function public.teacher_add_sibling(p_source uuid, p_name text, p_source_name text default null, p_level text default '') returns uuid
language plpgsql security definer set search_path = '' as $$
declare src public.students; new_id uuid; nm text := btrim(coalesce(p_name, '')); own text;
begin
  select * into src from public.students where id = p_source and teacher_id = (select auth.uid()) for update;
  if src.id is null or not public.is_student_teacher(p_source) then raise exception 'Not authorized'; end if;
  own := coalesce(nullif(btrim(coalesce(p_source_name, '')), ''), src.name);
  if nm = '' or char_length(nm) > 80 or char_length(own) > 80 then raise exception 'INVALID_NAME'; end if;
  if coalesce(p_level, '') not in ('', 'A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2') then raise exception 'Invalid level'; end if;
  if lower(nm) = lower(own) or exists (select 1 from public.students s where s.teacher_id = src.teacher_id and s.email = src.email and s.id <> src.id and lower(btrim(s.name)) = lower(nm)) then
    raise exception 'NAME_EXISTS'; end if;
  insert into public.students(teacher_id, user_id, email, name, subject, curriculum_subject, lesson_language, level, sibling)
  values (src.teacher_id, src.user_id, src.email, nm, src.subject, src.curriculum_subject, src.lesson_language, coalesce(p_level, ''),
    (select coalesce(max(s.sibling), 0) + 1 from public.students s where s.teacher_id = src.teacher_id and (s.email = src.email or s.user_id = src.user_id)))
  returning id into new_id;
  if own <> src.name then update public.students set name = own, updated_at = now() where id = src.id; end if;
  return new_id;
end; $$;

/** v31, now for brothers and sisters too: an extra language stays with the same child. */
create or replace function public.teacher_add_language(p_source uuid, p_language text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare src public.students; new_id uuid;
begin
  if p_language is null or p_language !~ '^[a-z]{2}$' then raise exception 'Invalid language'; end if;
  select * into src from public.students where id = p_source;
  if src.id is null or not public.is_student_teacher(p_source) then raise exception 'Not authorized'; end if;
  begin
    insert into public.students(teacher_id, user_id, email, name, curriculum_subject, lesson_language, level, sibling)
    values (src.teacher_id, src.user_id, src.email, src.name, p_language, p_language, '', src.sibling)
    returning id into new_id;
  exception when unique_violation then
    raise exception 'LANGUAGE_EXISTS';
  end;
  return new_id;
end; $$;

/** The teacher is in this classroom right now (repeated while in the lesson); only kept for brothers and sisters. */
create or replace function public.room_here(p_student uuid) returns void
language sql security definer set search_path = '' as $$
  update public.students s set room_opened_at = now() where s.id = p_student and s.teacher_id = (select auth.uid())
    and exists (select 1 from public.students o where o.teacher_id = s.teacher_id and o.user_id = s.user_id and o.id <> s.id);
$$;

/** The account in the classroom of one child: in which child's classroom is the teacher now? Null = nowhere. Own profiles only. */
create or replace function public.family_room(p_student uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select o.id from public.students me join public.students o on o.teacher_id = me.teacher_id and o.user_id = me.user_id
   where me.id = p_student and me.user_id = (select auth.uid()) and o.archived_at is null and o.room_opened_at > now() - interval '100 seconds'
   order by o.room_opened_at desc limit 1;
$$;

revoke all on function public.teacher_add_sibling(uuid, text, text, text), public.teacher_add_language(uuid, text), public.room_here(uuid), public.family_room(uuid) from public, anon;
grant execute on function public.teacher_add_sibling(uuid, text, text, text), public.teacher_add_language(uuid, text), public.room_here(uuid), public.family_room(uuid) to authenticated;
