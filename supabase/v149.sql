-- =====================================================================
-- Lingavio v149 — notifications (bell) and chat between teacher and student.
--
-- Run ONCE in the Supabase SQL Editor (TEST project first), after v148.sql. ADDITIVE and idempotent: nothing is deleted.
--   * notifications: lesson planned / moved / cancelled and homework feedback, for the OTHER person (never for who did it).
--     Written only by triggers; everybody reads only their own.
--   * chat_messages: one conversation per teacher–student relation, with text, one file or one shared homework per message.
--     Only the teacher of the relation and the linked student can read it (an admin cannot).
--   * chat-files: private bucket (20 MB per file), path "<student_id>/<sender_id>/<uuid>.<ext>".
-- =====================================================================

-- 1. notifications ------------------------------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,          -- who sees it
  student_id uuid references public.students(id) on delete cascade,
  kind text not null check (kind in ('lesson_planned','lesson_moved','lesson_cancelled','homework_feedback')),
  ref_id uuid,                                                                 -- lesson or assignment
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists notifications_user_idx on public.notifications(user_id, created_at desc);
create index if not exists notifications_student_idx on public.notifications(student_id);
alter table public.notifications enable row level security;
drop policy if exists "notifications read own" on public.notifications;
create policy "notifications read own" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
revoke insert, update, delete on public.notifications from anon, authenticated;

/** One notification; several lessons in the same action (a weekly series) become one line with a count. */
create or replace function public.notify_person(p_user uuid, p_student uuid, p_kind text, p_ref uuid, p_data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_user is null or p_user = (select auth.uid()) then return; end if;
  update public.notifications set data = data || jsonb_build_object('count', coalesce((data->>'count')::int, 1) + 1)
   where user_id = p_user and student_id = p_student and kind = p_kind and created_at = now() and p_kind like 'lesson%';
  if not found then
    insert into public.notifications(user_id, student_id, kind, ref_id, data) values (p_user, p_student, p_kind, p_ref, p_data);
  end if;
end; $$;
revoke all on function public.notify_person(uuid, uuid, text, uuid, jsonb) from public, anon, authenticated;

create or replace function public.lessons_notify() returns trigger
language plpgsql security definer set search_path = '' as $$
declare k text; who uuid; d jsonb;
begin
  if new.starts_at < now() and (tg_op = 'INSERT' or old.starts_at < now()) then return null; end if;     -- the past: no news
  if tg_op = 'INSERT' then
    if new.status = 'scheduled' then k := 'lesson_planned'; end if;
  elsif new.status = 'cancelled' and old.status <> 'cancelled' then k := 'lesson_cancelled';
  elsif new.status = 'scheduled' and old.status = 'cancelled' then k := 'lesson_planned';
  elsif new.status = 'scheduled' and new.starts_at <> old.starts_at then k := 'lesson_moved';
  end if;
  if k is null then return null; end if;
  d := jsonb_build_object('starts_at', new.starts_at);
  if k = 'lesson_moved' then d := d || jsonb_build_object('from', old.starts_at); end if;
  select s.user_id into who from public.students s where s.id = new.student_id;
  perform public.notify_person(new.teacher_id, new.student_id, k, new.id, d);
  if who is distinct from new.teacher_id then perform public.notify_person(who, new.student_id, k, new.id, d); end if;
  return null;
exception when others then return null;                                        -- a notification never blocks the agenda
end; $$;
revoke all on function public.lessons_notify() from public, anon, authenticated;
drop trigger if exists lessons_notify on public.lessons;
create trigger lessons_notify after insert or update of status, starts_at on public.lessons for each row execute function public.lessons_notify();

create or replace function public.homework_notify() returns trigger
language plpgsql security definer set search_path = '' as $$
declare a public.assignments;
begin
  if new.feedback_published_at is null or old.feedback_published_at is not null then return null; end if;
  select * into a from public.assignments x where x.id = new.assignment_id;
  perform public.notify_person(new.student_user_id, a.student_id, 'homework_feedback', a.id, jsonb_build_object('title', a.title));
  return null;
exception when others then return null;
end; $$;
revoke all on function public.homework_notify() from public, anon, authenticated;
drop trigger if exists homework_notify on public.homework_submissions;
create trigger homework_notify after update of feedback_published_at on public.homework_submissions for each row execute function public.homework_notify();

create or replace function public.notifications_read() returns void
language sql security definer set search_path = '' as $$
  update public.notifications set read_at = now() where user_id = (select auth.uid()) and read_at is null;
$$;
revoke all on function public.notifications_read() from public, anon;
grant execute on function public.notifications_read() to authenticated;

-- 2. chat ---------------------------------------------------------------------------------------------------------
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,   -- = one teacher–student(–language) relation
  sender_id uuid default auth.uid() references auth.users(id) on delete set null,
  from_teacher boolean not null default false,                                 -- set by the trigger
  body text not null default '' check (char_length(body) <= 4000),
  file_path text,
  file_name text check (file_name is null or char_length(file_name) between 1 and 200),
  file_size integer check (file_size is null or file_size >= 0),
  assignment_id uuid references public.assignments(id) on delete set null,     -- shared homework
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists chat_messages_student_idx on public.chat_messages(student_id, created_at desc);
create index if not exists chat_messages_unread_idx on public.chat_messages(student_id, from_teacher) where read_at is null;
create index if not exists chat_messages_assignment_idx on public.chat_messages(assignment_id) where assignment_id is not null;
alter table public.chat_messages enable row level security;

/** Sender, side and time are decided here, never by the browser. */
create or replace function public.chat_message_prepare() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.sender_id := (select auth.uid()); new.created_at := now(); new.read_at := null;
  new.from_teacher := public.is_student_teacher(new.student_id);
  new.body := btrim(new.body);
  if new.body = '' and new.file_path is null and new.assignment_id is null then raise exception 'Empty message'; end if;
  if new.file_path is not null and (new.file_name is null
     or new.file_path !~ ('^' || new.student_id || '/' || new.sender_id || '/[0-9a-f-]{36}\.[a-z0-9]{1,5}$')) then raise exception 'Invalid file'; end if;
  if new.assignment_id is not null and not (new.from_teacher and exists (select 1 from public.assignments a
     where a.id = new.assignment_id and a.student_id = new.student_id and a.published_at is not null)) then raise exception 'Invalid homework'; end if;
  return new;
end; $$;
revoke all on function public.chat_message_prepare() from public, anon, authenticated;
drop trigger if exists chat_message_prepare on public.chat_messages;
create trigger chat_message_prepare before insert on public.chat_messages for each row execute function public.chat_message_prepare();

drop policy if exists "chat read" on public.chat_messages;
create policy "chat read" on public.chat_messages for select to authenticated using (public.can_access_student(student_id));
drop policy if exists "chat send" on public.chat_messages;
create policy "chat send" on public.chat_messages for insert to authenticated
  with check (sender_id = (select auth.uid()) and public.can_access_student(student_id));
drop policy if exists "chat delete own" on public.chat_messages;
create policy "chat delete own" on public.chat_messages for delete to authenticated
  using (sender_id = (select auth.uid()) and public.can_access_student(student_id));
revoke update on public.chat_messages from anon, authenticated;                -- messages are never changed afterwards

create or replace function public.chat_read(sid uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.can_access_student(sid) then raise exception 'Not authorized'; end if;
  update public.chat_messages set read_at = now()
   where student_id = sid and read_at is null and from_teacher <> public.is_student_teacher(sid);
end; $$;
revoke all on function public.chat_read(uuid) from public, anon;
grant execute on function public.chat_read(uuid) to authenticated;

/** My conversations: last message and number of unread messages. */
create or replace function public.chat_overview()
returns table(student_id uuid, last_at timestamptz, last_body text, last_file text, last_homework boolean, last_mine boolean, unread integer)
language sql stable security definer set search_path = '' as $$
  with me as (select (select auth.uid()) as id, public.is_teacher() as teach),
  rel as (select s.id, (me.teach and s.teacher_id = me.id) as t from public.students s, me
           where (me.teach and s.teacher_id = me.id) or s.user_id = me.id)
  select r.id, m.created_at, left(m.body, 120), m.file_name, m.assignment_id is not null, m.from_teacher = r.t,
    (select count(*)::int from public.chat_messages u where u.student_id = r.id and u.read_at is null and u.from_teacher <> r.t)
  from rel r cross join lateral (select * from public.chat_messages x where x.student_id = r.id order by x.created_at desc limit 1) m;
$$;
revoke all on function public.chat_overview() from public, anon;
grant execute on function public.chat_overview() to authenticated;

-- 3. files --------------------------------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chat-files', 'chat-files', false, 20971520, array['application/pdf','image/png','image/jpeg','image/webp','image/gif','image/heic','text/plain',
  'audio/mpeg','audio/mp4','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint','application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "chat files read" on storage.objects;
create policy "chat files read" on storage.objects for select to authenticated
  using (bucket_id = 'chat-files' and public.can_access_student(public.try_uuid((storage.foldername(name))[1])));
drop policy if exists "chat files add" on storage.objects;
create policy "chat files add" on storage.objects for insert to authenticated
  with check (bucket_id = 'chat-files' and public.can_access_student(public.try_uuid((storage.foldername(name))[1]))
    and (storage.foldername(name))[2] = (select auth.uid())::text and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.[a-z0-9]{1,5}$');
drop policy if exists "chat files delete own" on storage.objects;
create policy "chat files delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'chat-files' and (storage.foldername(name))[2] = (select auth.uid())::text
    and public.can_access_student(public.try_uuid((storage.foldername(name))[1])));
