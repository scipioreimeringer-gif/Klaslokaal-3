-- v117 (owner): a learning phase of 3 days for words, then short "flash" repetitions; new words of the level join the
-- word bank with their own label. Additive and idempotent (safe to run twice). Deletes nothing.
--
--   * vocab_items.source may now be 'level' (= a new word of the learner's level, from Lingavio's built-in word list).
--   * adopt_level_word(student, term, translation): the learner (or teacher) puts a level word in the word bank the first
--     time it is answered; an existing word with the same term is reused. Returns the word id.
--   * vocab_srs(): the ONE review rule, new rhythm — learning phase: right → back the next day, three days in a row
--     (steps 1, 2, 3); after the third right day the word is KNOWN (status 'mastered', shown as "beheerst") and comes
--     back only to flash: after 14, 30, 60, 120 days. Wrong → back in ~10 minutes and the learning phase starts again.
--     A second right answer on the same day does not count as a new day (at least 8 hours apart).
--   * One-time: words that already passed three review moments (passive step ≥ 3) and have no recent mistake count as known.

-- 1. new source 'level' ------------------------------------------------------------------------------------------
alter table public.vocab_items drop constraint if exists vocab_items_source_check;
alter table public.vocab_items add constraint vocab_items_source_check check (source in ('teacher','lesson','ai','student','canvas','level'));

-- 2. a level word enters the word bank ---------------------------------------------------------------------------
create or replace function public.adopt_level_word(p_student uuid, p_term text, p_translation text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare t text; vid uuid;
begin
  if not (public.is_linked_student(p_student) or public.is_student_teacher(p_student)) then raise exception 'Not authorized'; end if;
  t := btrim(regexp_replace(left(coalesce(p_term, ''), 80), '\s+', ' ', 'g'));
  if t = '' then return null; end if;
  select v.id into vid from public.vocab_items v where v.student_id = p_student and lower(v.term) = lower(t) limit 1;
  if vid is not null then return vid; end if;
  insert into public.vocab_items(student_id, term, translation, kind, source, lesson_date)
  values (p_student, t, left(btrim(coalesce(p_translation, '')), 200), case when t ~ '\s' then 'expression' else 'word' end, 'level', current_date)
  on conflict do nothing returning id into vid;
  if vid is null then select v.id into vid from public.vocab_items v where v.student_id = p_student and lower(v.term) = lower(t) limit 1; end if;
  return vid;
end; $$;
revoke all on function public.adopt_level_word(uuid, text, text) from public, anon;
grant execute on function public.adopt_level_word(uuid, text, text) to authenticated;

-- 3. the review rule: 3 learning days, then flash after 14 · 30 · 60 · 120 days ------------------------------------
create or replace function public.vocab_srs(p_item uuid, p_correct boolean, p_dir text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v record; s int; last timestamptz; relearn boolean; due timestamptz; steps int[] := array[1,1,14,30,60,120];
  np int; na int; st text;
begin
  select * into v from public.vocab_items where id = p_item for update;
  if not found then return null; end if;
  if p_dir = 'active' then s := v.srs_active; last := v.reviewed_active_at; else s := v.srs_passive; last := v.reviewed_passive_at; end if;
  relearn := v.last_wrong_at is not null and v.last_wrong_at > now() - interval '30 minutes';
  if p_correct then
    if relearn then s := 1;                                                                   -- right just after a miss: day 1 again
    elsif last is not null and last > now() - interval '8 hours' and s > 0 then s := s;       -- same day: no extra step
    else s := least(s + 1, 6); end if;
    due := now() + make_interval(days => steps[greatest(s, 1)]);
  else
    if not relearn then s := 0; end if;                                                       -- the learning phase starts again
    due := now() + interval '10 minutes';
  end if;
  np := case when p_dir = 'active' then v.srs_passive else s end;
  na := case when p_dir = 'active' then s else v.srs_active end;
  st := case when not p_correct then 'practicing'
             when np >= 3 or na >= 3 then 'mastered'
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

-- 4. one-time: words that already passed three review moments count as known -------------------------------------
update public.vocab_items set status = 'mastered'
 where status = 'practicing' and (srs_passive >= 3 or srs_active >= 3)
   and (last_wrong_at is null or last_wrong_at < now() - interval '14 days');
