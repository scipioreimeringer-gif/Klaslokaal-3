-- v181: a notification for the learner when the teacher shares feedback or a pronunciation point about a lesson.
-- Run ONCE in the Supabase SQL Editor (TEST project first), after v175.sql and v178.sql. The app works before and after this file.
-- ADDITIVE and idempotent: nothing is deleted, existing notifications and feedback stay as they are (nothing is made up for the past).
--   * new kind feedback_lesson; the notification holds which lesson and its day, never the text itself
--   * at most one unread notification per lesson; saving the same text again is no news; taken back = no longer news
begin;
do $$ begin
  if to_regprocedure('public.notifications_seen(uuid,text[],uuid,timestamptz,jsonb)') is null then raise exception 'Voer eerst supabase/v175.sql uit.'; end if;
  if to_regclass('public.lesson_shares') is null then raise exception 'Voer eerst supabase/v178.sql uit.'; end if;
end $$;

do $$ begin
  if exists (select 1 from pg_constraint where conname = 'notifications_kind_check' and pg_get_constraintdef(oid) not like '%feedback_lesson%') then
    alter table public.notifications drop constraint notifications_kind_check; end if;
  if not exists (select 1 from pg_constraint where conname = 'notifications_kind_check') then
    alter table public.notifications add constraint notifications_kind_check check (kind in ('lesson_planned','lesson_moved','lesson_cancelled',
      'homework_new','homework_feedback','feedback_lesson','message_new','words_added','daily_done','homework_done','practice_done')); end if;
end $$;

/** The time of a change comes from the server: it decides which version the learner has seen. */
create or replace function public.lesson_share_time() returns trigger
language plpgsql set search_path = '' as $$ begin new.updated_at := now(); return new; end; $$;
revoke all on function public.lesson_share_time() from public, anon, authenticated;
drop trigger if exists lesson_share_time on public.lesson_shares;
create trigger lesson_share_time before insert or update on public.lesson_shares for each row execute function public.lesson_share_time();

create or replace function public.lesson_share_notify() returns trigger
language plpgsql security definer set search_path = '' as $$
declare who uuid; d text; news boolean;
begin
  if new.feedback = '' and new.pronunciation = '' then
    update public.notifications set read_at = now()
     where student_id = new.student_id and kind = 'feedback_lesson' and data->>'key' = new.lesson_key and read_at is null;
    return null;
  end if;
  if tg_op = 'INSERT' then news := true;
  else news := (new.feedback <> '' and new.feedback is distinct from old.feedback) or (new.pronunciation <> '' and new.pronunciation is distinct from old.pronunciation); end if;
  if not news then return null; end if;
  select s.user_id into who from public.students s where s.id = new.student_id;
  d := case when new.lesson_key like 'day-%' then right(new.lesson_key, 10)
    when new.lesson_key like 'an-%' then (select a.lesson_date::text from public.lesson_analyses a where a.id::text = substr(new.lesson_key, 4) and a.student_id = new.student_id)
    else (select l.lesson_date::text from public.lesson_sessions l where l.id::text = new.lesson_key and l.student_id = new.student_id) end;
  -- a lesson has a text key, a notification a uuid: the same lesson always gives the same uuid
  perform public.notify_person(who, new.student_id, 'feedback_lesson', md5(new.student_id::text || new.lesson_key)::uuid,
    jsonb_strip_nulls(jsonb_build_object('key', new.lesson_key, 'day', d)));
  return null;
exception when others then return null;                      -- a notification never blocks saving feedback
end; $$;
revoke all on function public.lesson_share_notify() from public, anon, authenticated;
drop trigger if exists lesson_share_notify on public.lesson_shares;
create trigger lesson_share_notify after insert or update on public.lesson_shares for each row execute function public.lesson_share_notify();
commit;

-- Control: must say klaar = true
select (select count(*) from pg_trigger where tgname in ('lesson_share_time','lesson_share_notify')) = 2
  and exists (select 1 from pg_constraint where conname = 'notifications_kind_check' and pg_get_constraintdef(oid) like '%feedback_lesson%') as klaar;
