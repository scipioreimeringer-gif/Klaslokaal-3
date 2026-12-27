-- v165: three steps per word (meaning → first letter → only the sentence) and "good sentence, but …". Additive and safe to
-- run again; run v160.sql first. Students still see nothing: word_practice.enabled stays false.
do $$ begin if to_regclass('public.word_schedule') is null then raise exception 'Voer eerst supabase/v160.sql uit.'; end if; end $$;

-- meaning that is meant here, good sentences that are not the asked answer, verbs that mean the same (lib/wordex/check.ts Extra)
alter table public.word_exercises add column if not exists extra jsonb not null default '{}'::jsonb;
do $$ begin if not exists (select 1 from pg_constraint where conname = 'word_exercises_extra_check') then
  alter table public.word_exercises add constraint word_exercises_extra_check check (jsonb_typeof(extra) = 'object' and pg_column_size(extra) < 20000); end if; end $$;

-- a word itself needs a fourth right answer (without help); step = right answers in a row
do $$ begin if exists (select 1 from pg_constraint where conname = 'word_schedule_step_check' and pg_get_constraintdef(oid) not like '%4%') then
  alter table public.word_schedule drop constraint word_schedule_step_check; end if;
  if not exists (select 1 from pg_constraint where conname = 'word_schedule_step_check') then
  alter table public.word_schedule add constraint word_schedule_step_check check (step between 0 and 4); end if; end $$;
-- the last answer was wrong, or the learner asked to see the word
alter table public.word_schedule add column if not exists missed boolean not null default false;

-- p_ok: true = right · false = wrong · null = the word was shown (Hulp): not right, back tomorrow, same step.
-- Vocabulary (topic ''): right → after 3, 7 and 16 days, the fourth time → finished; wrong → tomorrow, one step back
--   (only the sentence → first letter → meaning). Grammar: right → after 3 and 7 days, the third time → finished; wrong → from the start.
-- A word is mastered when the word itself is finished and nothing was missed since. Only the learner, only once per sentence.
create or replace function public.answer_word_exercise(p_id uuid, p_ok boolean, p_answer text, p_day date) returns date
language plpgsql security definer set search_path = '' as $$
declare e record; c record; d date; n int; was int; last int; nxt date; good boolean := coalesce(p_ok, false);
begin
  select * into e from public.word_exercises where id = p_id for update;
  if e.id is null or not public.is_linked_student(e.student_id) or not exists (select 1 from public.word_practice w where w.student_id = e.student_id and w.enabled) then raise exception 'Not found'; end if;
  if e.used_on is not null then return null; end if;
  d := case when p_day between current_date - 1 and current_date + 1 then p_day else current_date end;   -- the learner's own day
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

-- another meaning: every exercise with this word shows the meaning now, so all of them are made again
create or replace function public.vocab_items_exercises() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if lower(new.term) <> lower(old.term) or new.approved_at is null or (new.grammar - 'checked') is distinct from (old.grammar - 'checked') or new.translation is distinct from old.translation then
    update public.word_exercises set status = 'removed' where vocab_id = new.id and status <> 'removed';
  end if;
  return null;
end; $$;
revoke all on function public.vocab_items_exercises() from public, anon, authenticated;

select exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'word_exercises' and column_name = 'extra')
  and exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'word_schedule' and column_name = 'missed')
  and exists (select 1 from pg_constraint where conname = 'word_schedule_step_check' and pg_get_constraintdef(oid) like '%4%')
  and not exists (select 1 from public.word_practice where enabled) as klaar;
