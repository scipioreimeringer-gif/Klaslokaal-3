-- v195: exercises with a fixed sentence that the owner approved (word order: inversion and subordinate clauses). Such an
-- exercise belongs to a grammar topic and not to one word, so vocab_id may be empty. Additive and safe to run again; run
-- v165.sql first. Students still see nothing: word_practice.enabled stays false.
do $$ begin if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'word_schedule' and column_name = 'missed') then raise exception 'Voer eerst supabase/v165.sql uit.'; end if; end $$;

alter table public.word_exercises alter column vocab_id drop not null;
alter table public.word_answers alter column vocab_id drop not null;
-- without a word only as a fixed sentence of a topic
do $$ begin if not exists (select 1 from pg_constraint where conname = 'word_exercises_fixed_check') then
  alter table public.word_exercises add constraint word_exercises_fixed_check check (vocab_id is not null or (topic is not null and variant like 'vast-%')); end if; end $$;
-- a fixed sentence at most once per student
create unique index if not exists word_exercises_fixed_idx on public.word_exercises(student_id, variant) where vocab_id is null;

drop policy if exists "word exercises teacher" on public.word_exercises;
create policy "word exercises teacher" on public.word_exercises for all to authenticated
  using (public.is_student_teacher(student_id))
  with check (public.is_student_teacher(student_id) and (vocab_id is null or exists (select 1 from public.vocab_items v where v.id = vocab_id and v.student_id = word_exercises.student_id and v.approved_at is not null)));

-- as in v165; new: a fixed sentence has no word to repeat. Right → done, wrong or shown → it stays in stock and comes back another day
create or replace function public.answer_word_exercise(p_id uuid, p_ok boolean, p_answer text, p_day date) returns date
language plpgsql security definer set search_path = '' as $$
declare e record; c record; d date; n int; was int; last int; nxt date; good boolean := coalesce(p_ok, false);
begin
  select * into e from public.word_exercises where id = p_id for update;
  if e.id is null or not public.is_linked_student(e.student_id) or not exists (select 1 from public.word_practice w where w.student_id = e.student_id and w.enabled) then raise exception 'Not found'; end if;
  if e.used_on is not null then return null; end if;
  d := case when p_day between current_date - 1 and current_date + 1 then p_day else current_date end;   -- the learner's own day
  if e.vocab_id is null then
    insert into public.word_answers(exercise_id, student_id, vocab_id, topic, form, day, ok, answer) values (e.id, e.student_id, null, e.topic, e.form, d, good, left(coalesce(p_answer, ''), 300))
      on conflict (exercise_id) do update set day = excluded.day, ok = excluded.ok, answer = excluded.answer, created_at = now();
    if good then update public.word_exercises set used_on = d where id = e.id; return null; end if;
    return d + 1;
  end if;
  insert into public.word_answers(exercise_id, student_id, vocab_id, topic, form, day, ok, answer)
    values (e.id, e.student_id, e.vocab_id, coalesce(e.topic, ''), e.form, d, good, left(coalesce(p_answer, ''), 300)) on conflict (exercise_id) do nothing;
  update public.word_exercises set used_on = d where id = e.id;
  select * into c from public.word_schedule s where s.student_id = e.student_id and s.vocab_id = e.vocab_id and s.topic = coalesce(e.topic, '') for update;
  was := coalesce(c.step, 0); last := case when e.topic is null then 4 else 3 end;
  n := case when good then least(was + 1, last) when p_ok is null then least(was, last - 1) when e.topic is null and was >= 3 then 1 else 0 end;
  nxt := d + case when not good then 1 when n = 1 then 3 when n = 2 then 7 else 16 end;
  insert into public.word_schedule(student_id, vocab_id, topic, step, due_on, done_at, missed) values (e.student_id, e.vocab_id, coalesce(e.topic, ''), n, nxt, case when good and n = last then now() end, not good)
    on conflict (student_id, vocab_id, topic) do update set step = excluded.step, due_on = excluded.due_on, done_at = excluded.done_at, missed = excluded.missed, updated_at = now();
  if not good then update public.vocab_items set status = 'practicing', updated_at = now() where id = e.vocab_id and status = 'mastered';
  elsif exists (select 1 from public.word_schedule s where s.student_id = e.student_id and s.vocab_id = e.vocab_id and s.topic = '' and s.done_at is not null)
    and not exists (select 1 from public.word_schedule s where s.student_id = e.student_id and s.vocab_id = e.vocab_id and s.missed) then
    update public.vocab_items set status = 'mastered', srs_passive = greatest(srs_passive, 3), due_passive = greatest(due_passive, now() + interval '14 days'), due_at = greatest(due_at, now() + interval '14 days'), updated_at = now() where id = e.vocab_id;
  end if;
  return case when good and n = last then null else nxt end;
end; $$;
revoke all on function public.answer_word_exercise(uuid, boolean, text, date) from public, anon;
grant execute on function public.answer_word_exercise(uuid, boolean, text, date) to authenticated;

-- the other grammar of Dutch, so that sentences for it can follow without another step here; the app shows a topic only when it has them
insert into public.practice_topics (code, lang, title, sort) values
  ('nl-plural', 'nl', 'Meervoud', 12), ('nl-preposition', 'nl', 'Voorzetsels', 13), ('nl-comparison', 'nl', 'Vergelijken (groter, grootst)', 14), ('nl-demonstrative', 'nl', 'Deze, dit, die of dat', 15),
  ('nl-pronoun', 'nl', 'Voornaamwoorden', 16), ('nl-reflexive', 'nl', 'Wederkerende werkwoorden', 17), ('nl-conjunction', 'nl', 'Voegwoorden', 18), ('nl-relative', 'nl', 'Betrekkelijke bijzinnen', 19),
  ('nl-infinitive', 'nl', 'Te en om te', 20), ('nl-question', 'nl', 'Vraagwoorden', 21), ('nl-imperative', 'nl', 'Gebiedende wijs', 22), ('nl-conditional', 'nl', 'Zullen en zouden', 23),
  ('nl-pluperfect', 'nl', 'Voltooid verleden tijd', 24), ('nl-passive', 'nl', 'Lijdende vorm', 25), ('nl-er', 'nl', 'Er', 26)
on conflict (code) do nothing;

select exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'word_exercises' and column_name = 'vocab_id' and is_nullable = 'YES')
  and exists (select 1 from pg_constraint where conname = 'word_exercises_fixed_check')
  and (select count(*) from public.practice_topics where lang = 'nl') >= 26 as klaar;
