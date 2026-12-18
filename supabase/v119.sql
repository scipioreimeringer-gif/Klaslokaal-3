-- =====================================================================
-- Lingavio v119 — Google Calendar "alleen als Bezet": lessons and appointments go to Google WITHOUT names,
-- descriptions, links or guests (only the word "Bezet"), e.g. a calendar "Lingavio Busy" that Preply reads to block
-- times. Preply then never sees learner names.
--
-- Run ONCE in the Supabase SQL Editor AFTER v57.sql. NON-DESTRUCTIVE: one new column with a default, three functions
-- (two replaced with the same output plus one field, one new). No lesson, appointment or connection is changed.
-- Idempotent: safe to run twice.
-- =====================================================================

alter table public.calendar_connections add column if not exists busy_only boolean not null default false;

create or replace function public.gcal_context() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('refresh_enc', c.refresh_token_enc, 'calendar_id', c.calendar_id, 'sync_token', c.sync_token, 'invite', c.invite_students,
    'channel_id', c.channel_id, 'resource_id', c.channel_resource_id, 'channel_expires_at', c.channel_expires_at, 'status', c.status,
    'confirmed', c.sync_confirmed_at is not null, 'sync_teaching', c.sync_teaching and public.is_teacher(), 'sync_learning', c.sync_learning, 'sync_personal', c.sync_personal,
    'busy_only', c.busy_only)
  from public.calendar_connections c where c.teacher_id = (select auth.uid());
$$;

create or replace function public.gcal_status() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object('connected', true, 'email', c.google_email, 'calendar_id', c.calendar_id, 'calendar_name', c.calendar_name,
      'invite_students', c.invite_students, 'status', c.status, 'last_error', c.last_error, 'last_synced_at', c.last_synced_at,
      'push', c.channel_expires_at is not null and c.channel_expires_at > now(),
      'pending', (select count(*) from public.calendar_outbox o where o.teacher_id = c.teacher_id),
      'failed', (select count(*) from public.calendar_outbox o where o.teacher_id = c.teacher_id and o.attempts > 0),
      'sync_teaching', c.sync_teaching, 'sync_learning', c.sync_learning, 'sync_personal', c.sync_personal,
      'confirmed', c.sync_confirmed_at is not null, 'is_teacher', public.is_teacher(), 'busy_only', c.busy_only)
    from public.calendar_connections c where c.teacher_id = (select auth.uid())), jsonb_build_object('connected', false, 'is_teacher', public.is_teacher()));
$$;

-- switching "alleen als Bezet" on or off rewrites the lessons already in Google (same event ids, no duplicates);
-- lessons I follow and personal appointments are rewritten by the next sync (their fingerprint changes)
create or replace function public.gcal_set_busy_only(p_on boolean) returns int
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); c public.calendar_connections; n int;
begin
  select * into c from public.calendar_connections where teacher_id = me;
  if not found then raise exception 'Not connected'; end if;
  update public.calendar_connections set busy_only = coalesce(p_on, false), updated_at = now() where teacher_id = me;
  if c.busy_only is distinct from coalesce(p_on, false) and c.calendar_id is not null and c.sync_confirmed_at is not null
     and c.sync_teaching and public.is_teacher() then
    perform public.gcal_enqueue(me, l.id) from public.lessons l
     where l.teacher_id = me and l.ends_at > now() - interval '30 days' and l.status <> 'cancelled';
  end if;
  select count(*) into n from public.calendar_outbox where teacher_id = me;
  return n;
end; $$;

revoke all on function public.gcal_context(), public.gcal_status(), public.gcal_set_busy_only(boolean) from public, anon;
grant execute on function public.gcal_context(), public.gcal_status(), public.gcal_set_busy_only(boolean) to authenticated;
