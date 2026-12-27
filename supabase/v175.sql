-- v175: notifications that open the right thing and disappear once it has been seen.
-- Run ONCE in the Supabase SQL Editor (TEST project first), after v170.sql.
-- ADDITIVE and idempotent: nothing is deleted, existing notifications stay as they are (nothing is made up for the past).
--   * new kinds: homework_new, message_new, words_added
--   * new feedback on homework that was already looked at gives a new notification; saving the same text again does not
--   * at most one unread notification per homework, conversation or word list (it is brought up to date instead)
--   * notifications_seen: marks only what belongs to the content that was really opened. It touches read_at of my own
--     notifications and nothing else: "seen" never means "made" or "marked"
begin;
do $$ begin
  if to_regclass('public.notification_prefs') is null then raise exception 'Voer eerst supabase/v170.sql uit.'; end if;
end $$;

do $$ begin
  if exists (select 1 from pg_constraint where conname = 'notifications_kind_check' and pg_get_constraintdef(oid) not like '%homework_new%') then
    alter table public.notifications drop constraint notifications_kind_check; end if;
  if not exists (select 1 from pg_constraint where conname = 'notifications_kind_check') then
    alter table public.notifications add constraint notifications_kind_check check (kind in ('lesson_planned','lesson_moved','lesson_cancelled',
      'homework_new','homework_feedback','message_new','words_added','daily_done','homework_done','practice_done')); end if;
end $$;
create index if not exists notifications_unread_idx on public.notifications(user_id, created_at desc) where read_at is null;

-- 1. making notifications --------------------------------------------------------------------------------------------
/** Lessons: several in one action are one line with a count (as before). Everything else: an unread notification about the
    same thing is brought up to date, so there is never a second one; a notification that was read stays read. */
create or replace function public.notify_person(p_user uuid, p_student uuid, p_kind text, p_ref uuid, p_data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_user is null or p_user = (select auth.uid()) then return; end if;
  if p_kind like 'lesson%' then
    update public.notifications set data = data || jsonb_build_object('count', coalesce((data->>'count')::int, 1) + 1)
     where user_id = p_user and student_id = p_student and kind = p_kind and created_at = now();
  else
    perform pg_advisory_xact_lock(hashtextextended(p_user::text || p_kind || coalesce(p_ref, p_student)::text, 175));   -- two at the same moment: still one
    update public.notifications set created_at = now(), data = p_data || case when p_kind in ('message_new','words_added')
        then jsonb_build_object('count', coalesce((data->>'count')::int, 1) + coalesce((p_data->>'count')::int, 1)) else '{}'::jsonb end
     where user_id = p_user and student_id = p_student and kind = p_kind and ref_id is not distinct from p_ref and read_at is null;
  end if;
  if not found then
    insert into public.notifications(user_id, student_id, kind, ref_id, data) values (p_user, p_student, p_kind, p_ref, p_data);
  end if;
end; $$;
revoke all on function public.notify_person(uuid, uuid, text, uuid, jsonb) from public, anon, authenticated;

/** Title and topics: older homework has a made-up title ("Huiswerk op maat"), then the topics are shown. */
create or replace function public.homework_note_data(a public.assignments) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('title', a.title, 'topics', (select jsonb_agg(distinct x->>'topic') filter (where x->>'topic' <> '')
    from jsonb_array_elements(case when jsonb_typeof(a.exercises->'sections') = 'array' then a.exercises->'sections' else '[]'::jsonb end) x));
$$;
revoke all on function public.homework_note_data(public.assignments) from public, anon, authenticated;

/** Homework sent to the student (never a concept). Changing it later is no news. */
create or replace function public.assignment_notify() returns trigger
language plpgsql security definer set search_path = '' as $$
declare who uuid;
begin
  if new.published_at is null then return null; end if;
  if tg_op = 'UPDATE' then if old.published_at is not null then return null; end if; end if;
  select s.user_id into who from public.students s where s.id = new.student_id;
  perform public.notify_person(who, new.student_id, 'homework_new', new.id, public.homework_note_data(new));
  return null;
exception when others then return null;                      -- a notification never blocks sending homework
end; $$;
revoke all on function public.assignment_notify() from public, anon, authenticated;
drop trigger if exists assignment_notify on public.assignments;
create trigger assignment_notify after insert or update of published_at on public.assignments for each row execute function public.assignment_notify();

/** Deleted homework: what was still unread about it is no longer news. In the list of all notifications it says so. */
create or replace function public.assignment_gone() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.notifications set read_at = coalesce(read_at, now()), data = data || '{"gone": true}'::jsonb
   where ref_id = old.id and student_id = old.student_id and kind in ('homework_new','homework_feedback','homework_done');
  return null;
exception when others then return null;
end; $$;
revoke all on function public.assignment_gone() from public, anon, authenticated;
drop trigger if exists assignment_gone on public.assignments;
create trigger assignment_gone after delete on public.assignments for each row execute function public.assignment_gone();

/** Feedback: the first time and every time the text really changes. Taken back = no longer news. */
create or replace function public.homework_notify() returns trigger
language plpgsql security definer set search_path = '' as $$
declare a public.assignments;
begin
  if new.feedback_published_at is null then
    if old.feedback_published_at is not null then
      update public.notifications set read_at = now() where user_id = new.student_user_id and kind = 'homework_feedback' and ref_id = new.assignment_id and read_at is null;
    end if;
    return null;
  end if;
  if old.feedback_published_at is not null and new.teacher_feedback is not distinct from old.teacher_feedback then return null; end if;
  select * into a from public.assignments x where x.id = new.assignment_id;
  perform public.notify_person(new.student_user_id, a.student_id, 'homework_feedback', a.id, public.homework_note_data(a));
  return null;
exception when others then return null;
end; $$;
revoke all on function public.homework_notify() from public, anon, authenticated;

/** A message for the other side of the conversation. The text is not copied: a deleted message leaves nothing behind. */
create or replace function public.chat_notify() returns trigger
language plpgsql security definer set search_path = '' as $$
declare s public.students;
begin
  select * into s from public.students x where x.id = new.student_id;
  perform public.notify_person(case when new.from_teacher then s.user_id else s.teacher_id end, s.id, 'message_new', s.id, '{}'::jsonb);
  return null;
exception when others then return null;                      -- a notification never blocks a message
end; $$;
revoke all on function public.chat_notify() from public, anon, authenticated;
drop trigger if exists chat_notify on public.chat_messages;
create trigger chat_notify after insert on public.chat_messages for each row execute function public.chat_notify();

create or replace function public.chat_note_gone() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.read_at is not null then return null; end if;
  update public.notifications n set read_at = now() from public.students s
   where s.id = old.student_id and n.kind = 'message_new' and n.ref_id = s.id and n.read_at is null
     and n.user_id = case when old.from_teacher then s.user_id else s.teacher_id end
     and not exists (select 1 from public.chat_messages m where m.student_id = s.id and m.from_teacher = old.from_teacher and m.read_at is null);
  return null;
exception when others then return null;
end; $$;
revoke all on function public.chat_note_gone() from public, anon, authenticated;
drop trigger if exists chat_note_gone on public.chat_messages;
create trigger chat_note_gone after delete on public.chat_messages for each row execute function public.chat_note_gone();

/** Words added for the student (by the teacher or from a lesson): one line per word list with the number of words. */
create or replace function public.vocab_notify() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  for r in select w.student_id, s.user_id, count(*)::int as n from added w join public.students s on s.id = w.student_id
            where w.source <> 'student' and s.user_id is not null group by w.student_id, s.user_id loop
    perform public.notify_person(r.user_id, r.student_id, 'words_added', r.student_id, jsonb_build_object('count', r.n));
  end loop;
  return null;
exception when others then return null;                      -- a notification never blocks the word list
end; $$;
revoke all on function public.vocab_notify() from public, anon, authenticated;
drop trigger if exists vocab_notify on public.vocab_items;
create trigger vocab_notify after insert on public.vocab_items referencing new table as added for each statement execute function public.vocab_notify();

-- 2. reading ---------------------------------------------------------------------------------------------------------
/** The content was opened: mark what belongs to it. p_ref = homework, lesson, exercise or conversation; p_until = how new
    the content on the screen was (what arrived later stays unread); p_match = part of the data (day, game, start time). */
create or replace function public.notifications_seen(p_student uuid, p_kinds text[], p_ref uuid default null, p_until timestamptz default null, p_match jsonb default null)
returns setof uuid language sql security definer set search_path = '' as $$
  update public.notifications set read_at = now()
   where user_id = (select auth.uid()) and read_at is null and student_id = p_student and kind = any(p_kinds)
     and (p_ref is not null or p_match is not null)
     and (p_ref is null or ref_id = p_ref) and (p_until is null or created_at <= p_until) and (p_match is null or data @> p_match)
  returning id;
$$;
revoke all on function public.notifications_seen(uuid, text[], uuid, timestamptz, jsonb) from public, anon;
grant execute on function public.notifications_seen(uuid, text[], uuid, timestamptz, jsonb) to authenticated;

/** One notification that was clicked and opened. */
create or replace function public.notification_read(p_id uuid) returns void
language sql security definer set search_path = '' as $$
  update public.notifications set read_at = now() where id = p_id and user_id = (select auth.uid()) and read_at is null;
$$;
revoke all on function public.notification_read(uuid) from public, anon;
grant execute on function public.notification_read(uuid) to authenticated;

/** "Alles als gelezen markeren": only of the profile that is open (one account can be teacher and learner) and only
    what was on the screen (p_until). */
create or replace function public.notifications_read_all(p_learner boolean, p_until timestamptz) returns void
language sql security definer set search_path = '' as $$
  update public.notifications n set read_at = now()
   where n.user_id = (select auth.uid()) and n.read_at is null and n.created_at <= p_until
     and p_learner = exists (select 1 from public.students s where s.id = n.student_id and s.user_id = n.user_id);
$$;
revoke all on function public.notifications_read_all(boolean, timestamptz) from public, anon;
grant execute on function public.notifications_read_all(boolean, timestamptz) to authenticated;
commit;

-- Control: must say klaar = true
select to_regprocedure('public.notifications_seen(uuid,text[],uuid,timestamptz,jsonb)') is not null and to_regprocedure('public.notification_read(uuid)') is not null
  and to_regprocedure('public.notifications_read_all(boolean,timestamptz)') is not null
  and (select count(*) from pg_trigger where tgname in ('assignment_notify','assignment_gone','chat_notify','chat_note_gone','vocab_notify')) = 5 as klaar;
