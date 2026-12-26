-- v166: delete an account. Run ONCE in the Supabase SQL Editor (TEST project first), after v165.sql (or v160.sql when v165 is not there yet).
-- ADDITIVE and idempotent: running this file deletes NOTHING. It adds functions that delete one account when a person asks for it.
--   * Everyone can delete the own account; only the admin can delete somebody else's. An admin account itself is protected.
--   * A learner leaves: everything personal goes, planned lessons are cancelled. The teacher keeps only dates, amounts and payments, without a name.
--   * A teacher leaves: that teacher's students, lessons and material go with it. The learners keep their own accounts.
--   * One transaction: it happens completely or not at all. Files are queued here and removed by the server (Storage API).

create table if not exists public.account_files (                      -- files of deleted accounts, until the server has removed them
  id bigserial primary key,
  bucket text not null,
  path text not null,                                                  -- ends with '/' = the whole folder
  created_at timestamptz not null default now()
);
alter table public.account_files enable row level security;            -- no policies: only the server key
revoke all on public.account_files from anon, authenticated;

/** May the signed-in person delete this account? Raises when not. */
create or replace function public.account_delete_check(p_target uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null or p_target is null then raise exception 'Not authorized'; end if;
  if p_target <> (select auth.uid()) and not public.is_admin() then raise exception 'Not authorized'; end if;
  if exists (select 1 from public.profiles where id = p_target and role = 'admin') then raise exception 'ACCOUNT_IS_ADMIN'; end if;
  if not exists (select 1 from auth.users where id = p_target) then raise exception 'ACCOUNT_GONE'; end if;
end; $$;

/** What will disappear: shown before the person confirms. */
create or replace function public.account_delete_preview(p_target uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.account_delete_check(p_target);
  return jsonb_build_object(
    'email', (select lower(coalesce(u.email, '')) from auth.users u where u.id = p_target),
    'students', (select count(*) from public.students where teacher_id = p_target),
    'taught', (select count(*) from public.lessons where teacher_id = p_target and status <> 'cancelled'),
    'teachers', (select count(distinct teacher_id) from public.students where user_id = p_target and teacher_id <> p_target),
    'planned', (select count(*) from public.lessons l join public.students s on s.id = l.student_id
                 where s.user_id = p_target and s.teacher_id <> p_target and l.status = 'scheduled' and l.starts_at > now()));
end; $$;

/** Deletes one account, completely or not at all. p_confirm = the e-mail address of that account, typed by the person. */
create or replace function public.delete_account(p_target uuid, p_confirm text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare mail text; rel uuid[]; own uuid[]; teachers uuid[]; r record;
begin
  perform public.account_delete_check(p_target);
  select lower(coalesce(u.email, '')) into mail from auth.users u where u.id = p_target for update;
  if mail = '' or lower(btrim(coalesce(p_confirm, ''))) <> mail then raise exception 'ACCOUNT_CONFIRM'; end if;
  select coalesce(array_agg(id), '{}') into own from public.students where teacher_id = p_target;
  select coalesce(array_agg(id), '{}'), coalesce(array_agg(distinct teacher_id), '{}') into rel, teachers from public.students where user_id = p_target and teacher_id <> p_target;

  -- 1. files
  insert into public.account_files(bucket, path) select b, p_target::text || '/' from unnest(array['homework','avatars']) b;
  insert into public.account_files(bucket, path) select b, s::text || '/' from unnest(own || rel) s, unnest(array['recordings','canvas-images','chat-files']) b;
  insert into public.account_files(bucket, path) select 'homework', h.file_path from public.homework_submissions h join public.assignments a on a.id = h.assignment_id
   where a.student_id = any(own) and h.file_path is not null;

  -- 2. as a teacher: the own students with everything that hangs on them
  delete from public.students where id = any(own);

  -- 3. as a learner: everything in every table that belongs to the relation, except the teacher's lesson and payment administration
  if cardinality(rel) > 0 then
    for r in select c.conrelid::regclass::text as tab, a.attname as col from pg_catalog.pg_constraint c
               join pg_catalog.pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
              where c.contype = 'f' and c.confrelid = 'public.students'::regclass and c.confdeltype = 'c'
                and c.conrelid not in ('public.lessons'::regclass, 'public.lesson_packages'::regclass, 'public.payment_records'::regclass) loop
      execute format('delete from %s where %I = any($1)', r.tab, r.col) using rel;
    end loop;
    delete from public.lesson_teacher_notes n using public.lessons l where l.id = n.lesson_id and l.student_id = any(rel);
    update public.students set user_id = null, name = 'Verwijderde leerling', email = 'verwijderd-' || id::text || '@deleted.invalid', subject = '', notes = '', goals = '',
      homework = '', history = '', about = '', level = '', target_level = null, canvas_data = null, room_opened_at = null, archived_at = coalesce(archived_at, now()), updated_at = now(),
      room_code = substr(replace(gen_random_uuid()::text, '-', ''), 1, 20) where id = any(rel);
    update public.lessons set status = 'cancelled' where student_id = any(rel) and status = 'scheduled' and starts_at > now();
    update public.lessons set title = null, description = null where student_id = any(rel) and (title is not null or description is not null);
    update public.payment_records set note = null where student_id = any(rel) and note is not null;
    update public.lesson_packages set note = null where student_id = any(rel) and note is not null;
  end if;
  delete from public.booking_messages m using public.website_bookings b where b.id = m.booking_id and (b.student_id = any(rel) or lower(b.email) = mail);
  update public.website_bookings set first_name = 'Verwijderd', last_name = '', email = 'verwijderd@deleted.invalid', goal = '', token_enc = null, token_hash = 'deleted-' || id::text
   where student_id = any(rel) or lower(email) = mail;

  -- 4. links to the account that would block the deletion; anything unknown stops here and nothing is deleted
  delete from public.homework_submissions where student_user_id = p_target;
  delete from public.practice_attempts where user_id = p_target;
  update public.lessons l set created_by = l.teacher_id where l.created_by = p_target;
  update public.lesson_recordings x set created_by = s.teacher_id from public.students s where s.id = x.student_id and x.created_by = p_target;
  update public.lesson_analyses x set created_by = s.teacher_id from public.students s where s.id = x.student_id and x.created_by = p_target;
  for r in select c.conrelid::regclass::text as tab, a.attname as col from pg_catalog.pg_constraint c
             join pg_catalog.pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
            where c.contype = 'f' and c.confrelid = 'auth.users'::regclass and c.confdeltype in ('a','r') and not a.attnotnull
              and c.connamespace = 'public'::regnamespace loop
    execute format('update %s set %I = null where %I = $1', r.tab, r.col, r.col) using p_target;
  end loop;

  -- 5. the account itself; profile, settings, connections and notifications go with it
  delete from auth.users where id = p_target;
  return jsonb_build_object('teachers', to_jsonb(teachers));
end; $$;

/** The admin's list of accounts (name, e-mail, role): never lesson content. */
create or replace function public.admin_accounts(p_search text default '') returns table(id uuid, email text, full_name text, role text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  return query select p.id, p.email, p.full_name, p.role, p.created_at from public.profiles p
   where btrim(coalesce(p_search, '')) = '' or position(lower(btrim(p_search)) in lower(p.email || ' ' || coalesce(p.full_name, ''))) > 0
   order by p.created_at desc limit 50;
end; $$;

revoke all on function public.account_delete_check(uuid) from public, anon, authenticated;
revoke all on function public.account_delete_preview(uuid), public.delete_account(uuid, text), public.admin_accounts(text) from public, anon;
grant execute on function public.account_delete_preview(uuid), public.delete_account(uuid, text), public.admin_accounts(text) to authenticated;
do $$ begin
  if exists (select 1 from pg_catalog.pg_roles where rolname = 'service_role') then
    grant select, delete on public.account_files to service_role;
  end if;
end $$;
