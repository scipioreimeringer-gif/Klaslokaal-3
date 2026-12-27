-- =====================================================================
-- Lingavio v194 (owner, 27 December 2026): "Ken ik" twice = known, back after a month. Words and own mistakes alike.
--
-- Run ONCE in the Supabase SQL Editor (TEST project first), after v183.sql. ADDITIVE and idempotent: nothing is deleted.
--   * vocab_items.known_times = how many moments in a row the word was known, in ANY exercise and direction (max 4).
--   * vocab_srs(): known once → back tomorrow; twice → rests 30 days, then 60 and 120. Wrong → back soon, count from 0.
--   * record_practice_item(): the same rhythm for the learner's own mistakes (key "err:…"). Grammar and homework: unchanged.
-- =====================================================================
do $$ begin
  -- the one-time carry-over happens only when the column is new
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'vocab_items' and column_name = 'known_times') then
    alter table public.vocab_items add column known_times smallint not null default 0;
    update public.vocab_items set known_times = case when status = 'mastered' then greatest(2, least(4, greatest(srs_passive, srs_active) - 2)) else 1 end
     where status = 'mastered' or (streak > 0 and greatest(srs_passive, srs_active) > 0);
  end if;
end $$;

create or replace function public.vocab_srs(p_item uuid, p_correct boolean, p_dir text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v record; s int; k int; relearn boolean; again boolean; due timestamptz; rest int[] := array[1,30,60,120]; np int; na int; st text;
begin
  select * into v from public.vocab_items where id = p_item for update;
  if not found then return null; end if;
  s := case when p_dir = 'active' then v.srs_active else v.srs_passive end;
  -- other parts of the app may set the status themselves: it decides from where we count
  k := case when v.status = 'mastered' then greatest(v.known_times, 2) else least(v.known_times, 1) end;
  relearn := v.last_wrong_at is not null and v.last_wrong_at > now() - interval '30 minutes';
  again := k > 0 and v.last_practiced_at is not null and v.last_practiced_at > now() - interval '1 minute';   -- a double click is one time
  if p_correct then
    if relearn then k := 1; s := 1;                                       -- right just after a miss: the first time again
    elsif not again then k := least(k + 1, 4); s := least(s + 1, 6); end if;
    due := now() + make_interval(days => rest[greatest(k, 1)]);
  else
    k := 0; if not relearn then s := 0; end if;
    due := now() + interval '10 minutes';
  end if;
  np := case when p_dir = 'active' then v.srs_passive else s end;
  na := case when p_dir = 'active' then s else v.srs_active end;
  st := case when k >= 2 then 'mastered' else 'practicing' end;
  update public.vocab_items set
    known_times = k, srs_passive = np, srs_active = na,
    -- a known word rests in both directions
    due_passive = case when p_dir <> 'active' then due when k >= 2 then greatest(coalesce(due_passive, due), due) else due_passive end,
    due_active = case when p_dir = 'active' then due when k >= 2 then greatest(coalesce(due_active, due), due) else due_active end,
    reviewed_passive_at = case when p_dir = 'active' then reviewed_passive_at else now() end,
    reviewed_active_at = case when p_dir = 'active' then now() else reviewed_active_at end,
    last_wrong_at = case when p_correct then last_wrong_at else now() end,
    lapses = lapses + (case when not p_correct and not relearn then 1 else 0 end),
    correct_count = correct_count + (case when p_correct then 1 else 0 end),
    wrong_count = wrong_count + (case when p_correct then 0 else 1 end),
    streak = case when p_correct then streak + 1 else 0 end,
    status = st, due_at = due,
    last_practiced_at = now(), last_seen_at = now(), updated_at = now()
  where id = p_item;
  return jsonb_build_object('step', s, 'known', k, 'due', due, 'status', st);
end; $$;
revoke all on function public.vocab_srs(uuid, boolean, text) from public, anon, authenticated;

create or replace function public.record_practice_item(p_student uuid, p_key text, p_kind text, p_label text, p_correct boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare s int; d numeric; last timestamptz; mine boolean := p_key like 'err:%'; again boolean;
begin
  if not (public.is_linked_student(p_student) or public.is_student_teacher(p_student)) then raise exception 'Not authorized'; end if;
  insert into public.practice_items(student_id, item_key, kind, label) values (p_student, p_key, p_kind, left(coalesce(p_label, ''), 120))
  on conflict (student_id, item_key) do update set label = case when excluded.label <> '' then excluded.label else public.practice_items.label end;
  select streak, last_practiced_at into s, last from public.practice_items where student_id = p_student and item_key = p_key for update;
  again := mine and s > 0 and last is not null and last > now() - interval '1 minute';
  s := case when not p_correct then 0 when again then s else s + 1 end;
  d := case when not p_correct then 0.007 when mine then (array[1,30,60,120])[least(s, 4)] else least(60, power(2.2, s - 1)) end;
  update public.practice_items set streak = s,
    correct_count = correct_count + (case when p_correct then 1 else 0 end),
    wrong_count = wrong_count + (case when p_correct then 0 else 1 end),
    due_at = now() + make_interval(secs => d * 86400), last_practiced_at = now()
  where student_id = p_student and item_key = p_key;
end; $$;
revoke all on function public.record_practice_item(uuid, text, text, text, boolean) from public, anon;
grant execute on function public.record_practice_item(uuid, text, text, text, boolean) to authenticated;

select exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'vocab_items' and column_name = 'known_times') as klaar;
