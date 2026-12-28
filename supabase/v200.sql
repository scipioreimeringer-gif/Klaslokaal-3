-- =====================================================================
-- v200 — what the App Store asks for: a choice about AI, consent of a parent under 16, reporting and blocking in the chat.
-- 1. account_choices: per account the age group, the parent's consent and the choice about AI. Written only by save_account_choices.
-- 2. ai_blocked: asked by the server before text goes to an AI service. A learner's own use needs a yes; a learner's no also
--    stops the teacher's use for that learner. Lesson recordings keep their own consent per recording.
-- 3. chat_reports and chat_blocks. The administrator sees only the reported message, never the conversation.
-- Additive and idempotent. Run after v197.sql. Ends with: klaar = true.
-- =====================================================================

-- 1. choices ------------------------------------------------------------------------------------------------------
create table if not exists public.account_choices (
  user_id uuid primary key references auth.users(id) on delete cascade,
  under16 boolean not null,
  parent_name text check (parent_name is null or char_length(parent_name) between 2 and 120),
  parent_ok_at timestamptz,
  ai boolean not null,
  ai_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint account_choices_parent check (not under16 or (parent_name is not null and parent_ok_at is not null))
);
alter table public.account_choices enable row level security;
drop policy if exists "account choices read own" on public.account_choices;
create policy "account choices read own" on public.account_choices for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.account_choices from anon;
revoke insert, update, delete, truncate on public.account_choices from authenticated;

create or replace function public.save_account_choices(p_under16 boolean, p_ai boolean, p_parent_name text default null, p_parent_ok boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); nm text := nullif(btrim(coalesce(p_parent_name, '')), '');
begin
  if me is null then raise exception 'Not authorized'; end if;
  if p_under16 is null or p_ai is null then raise exception 'CHOICE_MISSING'; end if;
  if p_under16 and (p_parent_ok is not true or nm is null or char_length(nm) not between 2 and 120) then raise exception 'PARENT_NEEDED'; end if;
  insert into public.account_choices as c (user_id, under16, parent_name, parent_ok_at, ai)
  values (me, p_under16, case when p_under16 then nm end, case when p_under16 then now() end, p_ai)
  on conflict (user_id) do update set under16 = excluded.under16, parent_name = excluded.parent_name, parent_ok_at = excluded.parent_ok_at,
    ai = excluded.ai, ai_at = case when c.ai is distinct from excluded.ai then now() else c.ai_at end, updated_at = now();
end; $$;
revoke all on function public.save_account_choices(boolean, boolean, text, boolean) from public, anon;
grant execute on function public.save_account_choices(boolean, boolean, text, boolean) to authenticated;

-- 2. may text go to an AI service? --------------------------------------------------------------------------------
create or replace function public.ai_blocked(p_student uuid default null) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); learner uuid;
begin
  if me is null then return true; end if;
  if p_student is not null and public.is_student_teacher(p_student) then
    select s.user_id into learner from public.students s where s.id = p_student;
    return learner is distinct from me and exists (select 1 from public.account_choices c where c.user_id = learner and not c.ai);
  end if;
  if p_student is null and public.is_teacher() then return false; end if;
  return not exists (select 1 from public.account_choices c where c.user_id = me and c.ai);
end; $$;
revoke all on function public.ai_blocked(uuid) from public, anon;
grant execute on function public.ai_blocked(uuid) to authenticated;

-- 3. chat: report and block ---------------------------------------------------------------------------------------
create table if not exists public.chat_reports (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  message_id uuid references public.chat_messages(id) on delete set null,
  sender_id uuid references auth.users(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  body text not null default '',                                               -- the message as it was; it may be deleted later
  file_name text,
  created_at timestamptz not null default now(),
  handled_at timestamptz
);
create unique index if not exists chat_reports_once_idx on public.chat_reports(message_id, reporter_id);
create index if not exists chat_reports_student_idx on public.chat_reports(student_id);
create index if not exists chat_reports_sender_idx on public.chat_reports(sender_id);
create index if not exists chat_reports_reporter_idx on public.chat_reports(reporter_id);
alter table public.chat_reports enable row level security;
revoke all on public.chat_reports from anon, authenticated;

create table if not exists public.chat_blocks (
  student_id uuid not null references public.students(id) on delete cascade,
  blocker_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (student_id, blocker_id)
);
alter table public.chat_blocks enable row level security;
drop policy if exists "chat blocks read" on public.chat_blocks;
create policy "chat blocks read" on public.chat_blocks for select to authenticated using (public.can_access_student(student_id));
revoke all on public.chat_blocks from anon;
revoke insert, update, delete, truncate on public.chat_blocks from authenticated;

create or replace function public.report_chat_message(p_message uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.chat_messages;
begin
  select * into m from public.chat_messages where id = p_message;
  if m.id is null or not public.can_access_student(m.student_id) or m.sender_id is not distinct from (select auth.uid()) then raise exception 'Not authorized'; end if;
  insert into public.chat_reports(student_id, message_id, sender_id, reporter_id, body, file_name)
  values (m.student_id, m.id, m.sender_id, (select auth.uid()), m.body, m.file_name) on conflict (message_id, reporter_id) do nothing;
end; $$;
revoke all on function public.report_chat_message(uuid) from public, anon;
grant execute on function public.report_chat_message(uuid) to authenticated;

create or replace function public.set_chat_block(p_student uuid, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.can_access_student(p_student) then raise exception 'Not authorized'; end if;
  if p_on is null then raise exception 'On or off'; end if;
  if p_on then insert into public.chat_blocks(student_id, blocker_id) values (p_student, (select auth.uid())) on conflict do nothing;
  else delete from public.chat_blocks where student_id = p_student and blocker_id = (select auth.uid()); end if;
end; $$;
revoke all on function public.set_chat_block(uuid, boolean) from public, anon;
grant execute on function public.set_chat_block(uuid, boolean) to authenticated;

/** While one of the two has blocked the other, neither can send. */
create or replace function public.chat_block_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.chat_blocks b where b.student_id = new.student_id) then raise exception 'CHAT_BLOCKED'; end if;
  return new;
end; $$;
revoke all on function public.chat_block_guard() from public, anon, authenticated;
drop trigger if exists chat_block_guard on public.chat_messages;
create trigger chat_block_guard before insert on public.chat_messages for each row execute function public.chat_block_guard();

create or replace function public.admin_chat_reports()
returns table(id uuid, created_at timestamptz, handled_at timestamptz, body text, file_name text, sender_email text, reporter_email text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  return query select r.id, r.created_at, r.handled_at, r.body, r.file_name, s.email::text, p.email::text
    from public.chat_reports r left join auth.users s on s.id = r.sender_id join auth.users p on p.id = r.reporter_id
    order by r.handled_at is not null, r.created_at desc limit 100;
end; $$;
create or replace function public.handle_chat_report(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  update public.chat_reports set handled_at = coalesce(handled_at, now()) where chat_reports.id = p_id;
end; $$;
revoke all on function public.admin_chat_reports(), public.handle_chat_report(uuid) from public, anon;
grant execute on function public.admin_chat_reports(), public.handle_chat_report(uuid) to authenticated;

select to_regclass('public.account_choices') is not null and to_regclass('public.chat_reports') is not null and to_regclass('public.chat_blocks') is not null
  and to_regprocedure('public.ai_blocked(uuid)') is not null and exists (select 1 from pg_trigger where tgname = 'chat_block_guard') as klaar;
