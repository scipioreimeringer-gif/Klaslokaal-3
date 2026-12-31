-- v256: everybody chooses which notifications they get, and the iPhone app gets them at once (push).
-- Run ONCE in the Supabase SQL Editor (TEST project first), after v249.sql. The app works before and after this file.
-- ADDITIVE and idempotent: nothing is deleted, existing choices (v170) and notifications stay as they are.
--   * notification_prefs.off: the kinds that somebody switched off, next to the three switches of v170. No row = everything on
--   * a kind that is off is not made at all: not in the bell and not on the phone
--   * push_devices: which iPhone belongs to which account. Only functions reach it; nobody can read it from the app
--   * a new notification tells the website its id and nothing else; /api/push looks it up and sends it to Apple, once
begin;
do $$ begin
  if to_regclass('public.lesson_requests') is null then raise exception 'Voer eerst supabase/v249.sql uit.'; end if;
end $$;

-- 1. choosing --------------------------------------------------------------------------------------------------------
alter table public.notification_prefs add column if not exists off text[] not null default '{}';

/** The switch in the settings that a kind belongs to (the same list as NOTE_GROUP in lib/notifications.ts). */
create or replace function public.note_group(p_kind text) returns text language sql immutable set search_path = '' as $$
  select case when p_kind in ('lesson_planned','lesson_moved','lesson_cancelled','lesson_request_declined') then 'lessons' when p_kind = 'lesson_request' then 'requests'
    when p_kind = 'message_new' then 'messages' when p_kind in ('homework_feedback','feedback_lesson') then 'feedback' when p_kind = 'words_added' then 'words'
    when p_kind = 'daily_done' then 'daily' when p_kind = 'homework_done' then 'homework' when p_kind = 'practice_done' then 'practice' else p_kind end;
$$;

create or replace function public.note_wanted() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.notification_prefs p where p.user_id = new.user_id and public.note_group(new.kind) = any(p.off)) then return null; end if;
  return new;
end; $$;
revoke all on function public.note_wanted() from public, anon, authenticated;
drop trigger if exists note_wanted on public.notifications;
create trigger note_wanted before insert on public.notifications for each row execute function public.note_wanted();

-- 2. which iPhone ----------------------------------------------------------------------------------------------------
create table if not exists public.push_devices (
  token text primary key check (token ~ '^[0-9a-f]{64,200}$'),
  user_id uuid not null references auth.users(id) on delete cascade,
  lang text not null default 'nl' check (lang in ('nl','en','pt','es','fr','de')),
  updated_at timestamptz not null default now()
);
create index if not exists push_devices_user_idx on public.push_devices(user_id);
alter table public.push_devices enable row level security;                      -- no policies: only the functions below
revoke all on public.push_devices from anon, authenticated;

/** This iPhone belongs to the account that is signed in on it now (and no longer to the one before). */
create or replace function public.push_register(p_token text, p_lang text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Not authorized'; end if;
  insert into public.push_devices as d (token, user_id, lang) values (lower(p_token), me, case when p_lang in ('nl','en','pt','es','fr','de') then p_lang else 'nl' end)
    on conflict (token) do update set user_id = excluded.user_id, lang = excluded.lang, updated_at = now();
  delete from public.push_devices d where d.user_id = me and d.token not in (select x.token from public.push_devices x where x.user_id = me order by x.updated_at desc limit 10);
end; $$;
revoke all on function public.push_register(text, text) from public, anon;
grant execute on function public.push_register(text, text) to authenticated;

/** Signed out, or Apple says that the app is gone. Whoever knows the token has the phone, so signed out works too. */
create or replace function public.push_forget(p_token text) returns void
language sql security definer set search_path = '' as $$ delete from public.push_devices where token = lower(p_token); $$;
revoke all on function public.push_forget(text) from public;
grant execute on function public.push_forget(text) to anon, authenticated, service_role;

-- 3. sending ---------------------------------------------------------------------------------------------------------
alter table public.notifications add column if not exists pushed_at timestamptz;

/** For /api/push only: a notification that was not sent yet, with the iPhones it goes to. A second call gets nothing. */
create or replace function public.push_claim(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare n public.notifications;
begin
  update public.notifications x set pushed_at = now() where x.id = p_id and x.read_at is null and (x.pushed_at is null or x.pushed_at < x.created_at)
     and x.created_at > now() - interval '15 minutes' returning * into n;
  if n.id is null then return null; end if;
  return jsonb_build_object('note', jsonb_build_object('id', n.id, 'kind', n.kind, 'student_id', n.student_id, 'ref_id', n.ref_id, 'data', n.data),
    'learner', exists (select 1 from public.students s where s.id = n.student_id and s.user_id = n.user_id),
    'devices', coalesce((select jsonb_agg(jsonb_build_object('token', d.token, 'lang', d.lang)) from public.push_devices d where d.user_id = n.user_id), '[]'::jsonb));
end; $$;
revoke all on function public.push_claim(uuid) from public, anon, authenticated;
grant execute on function public.push_claim(uuid) to service_role;

/** Only for somebody with the app. Another round of the same practice or more words is no reason for a second sound. */
create or replace function public.note_push() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then if new.created_at <= old.created_at or new.kind in ('practice_done','words_added') then return null; end if; end if;
  if new.read_at is not null or not exists (select 1 from public.push_devices d where d.user_id = new.user_id) then return null; end if;
  perform net.http_post(url := 'https://www.lingavio.com/api/push', body := jsonb_build_object('id', new.id));
  return null;
exception when others then return null;                      -- a push message never blocks anything
end; $$;
revoke all on function public.note_push() from public, anon, authenticated;
drop trigger if exists note_push on public.notifications;
create trigger note_push after insert or update of created_at on public.notifications for each row execute function public.note_push();
commit;

-- The extension that lets the database call the website. Without it everything works except the push messages.
do $$ begin
  create extension if not exists pg_net with schema extensions;
exception when others then raise notice 'pg_net: %', sqlerrm;
end $$;

-- Control: must say klaar = true and pushberichten = true
select to_regprocedure('public.push_claim(uuid)') is not null and to_regprocedure('public.push_register(text,text)') is not null
  and (select count(*) from pg_trigger where tgname in ('note_wanted','note_push')) = 2 as klaar,
  exists (select 1 from pg_extension where extname = 'pg_net') as pushberichten;
