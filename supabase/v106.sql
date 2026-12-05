-- =====================================================================
-- Lingavio v106 — adaptive personal learning system: one practice log, active/passive spaced repetition for the
-- word bank, and an automatic, once-per-day preparation of the daily challenge.
--
-- Run ONCE in the Supabase SQL Editor (TEST project first), AFTER v100.sql. NON-DESTRUCTIVE and idempotent:
--   * vocab_items: new nullable/defaulted columns for passive (word → meaning) and active (meaning → word) review.
--     Existing words get their passive step from their current streak once (only where it is still empty).
--     Words are never deleted; the existing columns (status, streak, due_at, counts) keep being filled.
--   * practice_attempts: NEW table — every answered exercise item (question, answers, first/second attempt, hint,
--     topic, type). Written ONLY through record_practice(); read by the linked student and the own teacher (RLS).
--   * daily_prep: NEW table — the prepared personal questions of one relation (= learning language) and day, with a
--     lease so several tabs/devices never generate twice. Written ONLY through claim_/finish_daily_prep().
--   * record_vocab_practice(): same signature, now uses the shared step rhythm 1-3-7-14-30-60-120 days.
-- Nothing existing is dropped; no data is deleted; no official grammar status is touched.
-- =====================================================================

-- 1. Spaced repetition per direction ------------------------------------------------------------------------------
alter table public.vocab_items add column if not exists srs_passive smallint not null default 0;
alter table public.vocab_items add column if not exists srs_active smallint not null default 0;
alter table public.vocab_items add column if not exists due_passive timestamptz;
alter table public.vocab_items add column if not exists due_active timestamptz;
alter table public.vocab_items add column if not exists reviewed_passive_at timestamptz;
alter table public.vocab_items add column if not exists reviewed_active_at timestamptz;
alter table public.vocab_items add column if not exists last_wrong_at timestamptz;
alter table public.vocab_items add column if not exists last_seen_at timestamptz;
alter table public.vocab_items add column if not exists lapses integer not null default 0;
-- one-time carry-over: the measured streak becomes the passive step (5 in a row = 30 days), only where still empty
update public.vocab_items set srs_passive = least(streak, 6), due_passive = due_at,
  reviewed_passive_at = last_practiced_at
 where due_passive is null and last_practiced_at is not null;

-- The ONE review rule (used by every exercise type). correct → next step (1, 3, 7, 14, 30, 60, 120 days);
-- a second correct answer within 20 hours does not promote again (no grinding); right after a wrong answer in the same
-- session → back to 1 day; wrong → the card returns in ~10 minutes and its step drops by two (once per session).
create or replace function public.vocab_srs(p_item uuid, p_correct boolean, p_dir text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v record; s int; last timestamptz; relearn boolean; due timestamptz; steps int[] := array[1,3,7,14,30,60,120];
  np int; na int; st text;
begin
  select * into v from public.vocab_items where id = p_item for update;
  if not found then return null; end if;
  if p_dir = 'active' then s := v.srs_active; last := v.reviewed_active_at; else s := v.srs_passive; last := v.reviewed_passive_at; end if;
  relearn := v.last_wrong_at is not null and v.last_wrong_at > now() - interval '30 minutes';
  if p_correct then
    if relearn then s := 1;
    elsif last is not null and last > now() - interval '20 hours' and s > 0 then s := s;
    else s := least(s + 1, 7); end if;
    due := now() + make_interval(days => steps[greatest(s, 1)]);
  else
    if not relearn then s := greatest(0, s - 2); end if;
    due := now() + interval '10 minutes';
  end if;
  np := case when p_dir = 'active' then v.srs_passive else s end;
  na := case when p_dir = 'active' then s else v.srs_active end;
  st := case when not p_correct then 'practicing'
             when (np >= 4 and na >= 3) or np >= 5 or na >= 5 then 'mastered'
             when v.status = 'mastered' then 'mastered' else 'practicing' end;
  update public.vocab_items set
    srs_passive = np, srs_active = na,
    due_passive = case when p_dir = 'active' then due_passive else due end,
    due_active = case when p_dir = 'active' then due else due_active end,
    reviewed_passive_at = case when p_dir = 'active' then reviewed_passive_at else now() end,
    reviewed_active_at = case when p_dir = 'active' then now() else reviewed_active_at end,
    last_wrong_at = case when p_correct then last_wrong_at else now() end,
    lapses = lapses + (case when not p_correct and not relearn then 1 else 0 end),
    correct_count = correct_count + (case when p_correct then 1 else 0 end),
    wrong_count = wrong_count + (case when p_correct then 0 else 1 end),
    streak = case when p_correct then streak + 1 else 0 end,
    status = st,
    due_at = least(due, coalesce(case when p_dir = 'active' then due_passive else due_active end, due)),
    last_practiced_at = now(), last_seen_at = now(), updated_at = now()
  where id = p_item;
  return jsonb_build_object('step', s, 'due', due, 'status', st);
end; $$;
revoke all on function public.vocab_srs(uuid, boolean, text) from public, anon, authenticated;

-- existing callers (classroom, older clients) keep their signature and now share the same rhythm (passive direction)
create or replace function public.record_vocab_practice(item uuid, correct boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare sid uuid;
begin
  select student_id into sid from public.vocab_items where id = item;
  if sid is null or not public.can_access_student(sid) then raise exception 'Not authorized'; end if;
  perform public.vocab_srs(item, correct, 'passive');
end; $$;
revoke all on function public.record_vocab_practice(uuid, boolean) from public;
grant execute on function public.record_vocab_practice(uuid, boolean) to authenticated;

-- 2. Practice log -------------------------------------------------------------------------------------------------
create table if not exists public.practice_attempts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  user_id uuid not null,
  created_at timestamptz not null default now(),
  day date not null,
  source text not null check (source in ('daily','flashcards','quiz','typing','match','sentence','conjugate','errors')),
  item_kind text not null check (item_kind in ('word','grammar','mistake','homework')),
  ref text check (ref is null or char_length(ref) <= 200),
  vocab_id uuid references public.vocab_items(id) on delete set null,
  topic text check (topic is null or char_length(topic) <= 120),
  topic_key text check (topic_key is null or char_length(topic_key) <= 200),
  qtype text check (qtype is null or char_length(qtype) <= 20),
  direction text check (direction is null or direction in ('passive','active')),
  prompt text check (prompt is null or char_length(prompt) <= 400),
  answer text check (answer is null or char_length(answer) <= 400),
  answer2 text check (answer2 is null or char_length(answer2) <= 400),
  correct text check (correct is null or char_length(correct) <= 400),
  accepted jsonb not null default '[]'::jsonb,
  result text not null check (result in ('correct','second','wrong','unknown','self_known','self_again','other')),
  hint text check (hint is null or char_length(hint) <= 400),
  explanation text check (explanation is null or char_length(explanation) <= 600),
  seconds integer check (seconds is null or seconds between 0 and 3600)
);
create index if not exists practice_attempts_student_idx on public.practice_attempts(student_id, created_at desc);
create index if not exists practice_attempts_vocab_idx on public.practice_attempts(vocab_id) where vocab_id is not null;
alter table public.practice_attempts enable row level security;
drop policy if exists "practice_attempts read" on public.practice_attempts;
create policy "practice_attempts read" on public.practice_attempts for select to authenticated using (public.can_access_student(student_id));
revoke insert, update, delete on public.practice_attempts from anon, authenticated;
grant select on public.practice_attempts to authenticated;

-- One call per answer: logs the attempt AND updates the spaced repetition of the word or the practice item.
-- Only the linked student writes their own practice; p_srs = null logs without changing the repetition.
create or replace function public.record_practice(p_student uuid, p jsonb, p_srs boolean default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare vid uuid; k text; d date; out jsonb := null; kind text;
begin
  if not public.is_linked_student(p_student) then raise exception 'Not authorized'; end if;
  d := coalesce(nullif(p->>'day', '')::date, current_date);
  if d < current_date - 1 or d > current_date + 1 then d := current_date; end if;
  vid := public.try_uuid(p->>'vocab_id');
  if vid is not null and not exists (select 1 from public.vocab_items where id = vid and student_id = p_student) then vid := null; end if;
  kind := coalesce(p->>'item_kind', case when vid is not null then 'word' else 'grammar' end);
  insert into public.practice_attempts(student_id, user_id, day, source, item_kind, ref, vocab_id, topic, topic_key, qtype, direction,
    prompt, answer, answer2, correct, accepted, result, hint, explanation, seconds)
  values (p_student, auth.uid(), d, p->>'source', kind, left(p->>'ref', 200), vid, left(p->>'topic', 120), left(p->>'topic_key', 200),
    left(p->>'qtype', 20), nullif(p->>'direction', ''), left(p->>'prompt', 400), left(p->>'answer', 400), left(p->>'answer2', 400),
    left(p->>'correct', 400), case when jsonb_typeof(p->'accepted') = 'array' then p->'accepted' else '[]'::jsonb end,
    p->>'result', left(p->>'hint', 400), left(p->>'explanation', 600),
    case when (p->>'seconds') ~ '^[0-9]{1,4}$' then least(3600, (p->>'seconds')::int) end);
  if p_srs is not null then
    if vid is not null then
      out := public.vocab_srs(vid, p_srs, coalesce(nullif(p->>'direction', ''), 'passive'));
    else
      k := left(p->>'ref', 200);
      if k ~ '^(err|hw|gr):[A-Za-z0-9:_-]{1,200}$' then
        perform public.record_practice_item(p_student, k, case when k like 'err:%' then 'error' when k like 'hw:%' then 'homework' else 'grammar' end,
          coalesce(p->>'topic', ''), p_srs);
      end if;
    end if;
  end if;
  return out;
end; $$;
revoke all on function public.record_practice(uuid, jsonb, boolean) from public, anon;
grant execute on function public.record_practice(uuid, jsonb, boolean) to authenticated;

-- 3. Automatic preparation of the daily challenge -----------------------------------------------------------------
create table if not exists public.daily_prep (
  student_id uuid not null references public.students(id) on delete cascade,
  day date not null,
  status text not null check (status in ('running','ready','failed')),
  lease_until timestamptz,
  attempts integer not null default 1,
  explain_lang text,
  questions jsonb not null default '[]'::jsonb,
  generated integer not null default 0,
  error text check (error is null or char_length(error) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (student_id, day)
);
alter table public.daily_prep enable row level security;
drop policy if exists "daily_prep read" on public.daily_prep;
create policy "daily_prep read" on public.daily_prep for select to authenticated using (public.can_access_student(student_id));
revoke insert, update, delete on public.daily_prep from anon, authenticated;
grant select on public.daily_prep to authenticated;

-- 'claimed' = the caller prepares now (lease 2 minutes); otherwise the current state. A started day is never prepared
-- again; a failed preparation may be retried once after 2 minutes ('limit' failures not at all).
create or replace function public.claim_daily_prep(p_student uuid, p_day date, p_explain text) returns text
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if not public.can_access_student(p_student) then raise exception 'Not authorized'; end if;
  if p_day < current_date - 1 or p_day > current_date + 1 then raise exception 'Invalid day'; end if;
  if exists (select 1 from public.daily_runs where student_id = p_student and day = p_day) then return 'started'; end if;
  insert into public.daily_prep(student_id, day, status, lease_until, explain_lang)
  values (p_student, p_day, 'running', now() + interval '2 minutes', left(p_explain, 5))
  on conflict (student_id, day) do nothing;
  if found then return 'claimed'; end if;
  select * into r from public.daily_prep where student_id = p_student and day = p_day for update;
  if (r.status = 'running' and r.lease_until < now() and r.attempts < 3)
     or (r.status = 'failed' and r.attempts < 2 and coalesce(r.error, '') <> 'limit' and r.updated_at < now() - interval '2 minutes') then
    update public.daily_prep set status = 'running', lease_until = now() + interval '2 minutes', attempts = attempts + 1, updated_at = now()
     where student_id = p_student and day = p_day;
    return 'claimed';
  end if;
  return r.status;
end; $$;
revoke all on function public.claim_daily_prep(uuid, date, text) from public, anon;
grant execute on function public.claim_daily_prep(uuid, date, text) to authenticated;

create or replace function public.finish_daily_prep(p_student uuid, p_day date, p_ok boolean, p_questions jsonb, p_generated int, p_error text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.can_access_student(p_student) then raise exception 'Not authorized'; end if;
  update public.daily_prep set status = case when p_ok then 'ready' else 'failed' end, lease_until = null,
    questions = case when jsonb_typeof(p_questions) = 'array' then p_questions else '[]'::jsonb end,
    generated = greatest(0, coalesce(p_generated, 0)), error = left(p_error, 300), updated_at = now()
   where student_id = p_student and day = p_day and status = 'running';
end; $$;
revoke all on function public.finish_daily_prep(uuid, date, boolean, jsonb, int, text) from public, anon;
grant execute on function public.finish_daily_prep(uuid, date, boolean, jsonb, int, text) to authenticated;
