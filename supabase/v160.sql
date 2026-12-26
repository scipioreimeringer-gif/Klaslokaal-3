-- v160: repetition of the word exercises and the daily set (phase 3). Additive and safe to run again; run v155.sql first.
-- Students still see nothing: word_practice.enabled stays false and there is no function to switch it on.
do $$ begin if to_regclass('public.word_exercises') is null then raise exception 'Voer eerst supabase/v155.sql uit.'; end if; end $$;

alter table public.word_practice add column if not exists per_day smallint not null default 10;
do $$ begin if not exists (select 1 from pg_constraint where conname = 'word_practice_per_day_check') then
  alter table public.word_practice add constraint word_practice_per_day_check check (per_day between 5 and 20); end if; end $$;
-- the day the learner got this sentence: a sentence is asked once
alter table public.word_exercises add column if not exists used_on date;
create index if not exists word_exercises_stock_idx on public.word_exercises(student_id) where used_on is null and status = 'active';

-- one row per combination of word and grammar (topic '' = vocabulary). step = right answers in a row
create table if not exists public.word_schedule (
  student_id uuid not null references public.students(id) on delete cascade,
  vocab_id uuid not null references public.vocab_items(id) on delete cascade,
  topic text not null default '',
  step smallint not null default 0 check (step between 0 and 3),
  due_on date not null,
  done_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (student_id, vocab_id, topic)
);
create index if not exists word_schedule_vocab_idx on public.word_schedule(vocab_id);
alter table public.word_schedule enable row level security;
drop policy if exists "word schedule read" on public.word_schedule;
create policy "word schedule read" on public.word_schedule for select to authenticated using (public.can_access_student(student_id));
revoke all on public.word_schedule from anon, authenticated;
grant select on public.word_schedule to authenticated;

-- every answer once (for the teacher's overview, phase 4)
create table if not exists public.word_answers (
  exercise_id uuid primary key references public.word_exercises(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  vocab_id uuid not null references public.vocab_items(id) on delete cascade,
  topic text not null default '',
  form text not null,
  day date not null,
  ok boolean not null,
  answer text not null default '' check (char_length(answer) <= 300),
  created_at timestamptz not null default now()
);
create index if not exists word_answers_student_idx on public.word_answers(student_id, day desc);
create index if not exists word_answers_vocab_idx on public.word_answers(vocab_id);
alter table public.word_answers enable row level security;
drop policy if exists "word answers read" on public.word_answers;
create policy "word answers read" on public.word_answers for select to authenticated using (public.can_access_student(student_id));
revoke all on public.word_answers from anon, authenticated;
grant select on public.word_answers to authenticated;

-- wrong → tomorrow; right → after 3 and then after 7 days; the third time right → finished. A word with a finished combination
-- and no open mistake is mastered (vocab_items.status) and leaves the exercises; a mistake brings it back. Only the learner, only once.
create or replace function public.answer_word_exercise(p_id uuid, p_ok boolean, p_answer text, p_day date) returns date
language plpgsql security definer set search_path = '' as $$
declare e record; c record; d date; n int; nxt date;
begin
  select * into e from public.word_exercises where id = p_id for update;
  if e.id is null or not public.is_linked_student(e.student_id) or not exists (select 1 from public.word_practice w where w.student_id = e.student_id and w.enabled) then raise exception 'Not found'; end if;
  if e.used_on is not null or p_ok is null then return null; end if;
  d := case when p_day between current_date - 1 and current_date + 1 then p_day else current_date end;   -- the learner's own day
  insert into public.word_answers(exercise_id, student_id, vocab_id, topic, form, day, ok, answer)
    values (e.id, e.student_id, e.vocab_id, coalesce(e.topic, ''), e.form, d, p_ok, left(coalesce(p_answer, ''), 300)) on conflict (exercise_id) do nothing;
  update public.word_exercises set used_on = d where id = e.id;
  select * into c from public.word_schedule s where s.student_id = e.student_id and s.vocab_id = e.vocab_id and s.topic = coalesce(e.topic, '') for update;
  n := case when p_ok then least(coalesce(c.step, 0) + 1, 3) else 0 end;
  nxt := d + case n when 0 then 1 when 1 then 3 else 7 end;
  insert into public.word_schedule(student_id, vocab_id, topic, step, due_on, done_at) values (e.student_id, e.vocab_id, coalesce(e.topic, ''), n, nxt, case when n = 3 then now() end)
    on conflict (student_id, vocab_id, topic) do update set step = excluded.step, due_on = excluded.due_on, done_at = excluded.done_at, updated_at = now();
  if not p_ok then update public.vocab_items set status = 'practicing', updated_at = now() where id = e.vocab_id and status = 'mastered';
  elsif exists (select 1 from public.word_schedule s where s.student_id = e.student_id and s.vocab_id = e.vocab_id and s.done_at is not null)
    and not exists (select 1 from public.word_schedule s where s.student_id = e.student_id and s.vocab_id = e.vocab_id and s.step = 0) then
    update public.vocab_items set status = 'mastered', srs_passive = greatest(srs_passive, 3), due_passive = greatest(due_passive, now() + interval '14 days'), due_at = greatest(due_at, now() + interval '14 days'), updated_at = now() where id = e.vocab_id;
  end if;
  return case when n = 3 then null else nxt end;
end; $$;
revoke all on function public.answer_word_exercise(uuid, boolean, text, date) from public, anon;
grant execute on function public.answer_word_exercise(uuid, boolean, text, date) to authenticated;

create or replace function public.set_word_practice_size(p_student uuid, p_per_day integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_student_teacher(p_student) then raise exception 'Not authorized'; end if;
  if p_per_day is null or p_per_day not between 5 and 20 then raise exception 'Between 5 and 20'; end if;
  insert into public.word_practice(student_id, per_day) values (p_student, p_per_day)
    on conflict (student_id) do update set per_day = excluded.per_day, updated_at = now();
end; $$;
revoke all on function public.set_word_practice_size(uuid, integer) from public, anon;
grant execute on function public.set_word_practice_size(uuid, integer) to authenticated;

select to_regclass('public.word_schedule') is not null and to_regclass('public.word_answers') is not null
  and to_regprocedure('public.answer_word_exercise(uuid,boolean,text,date)') is not null and to_regprocedure('public.set_word_practice_size(uuid,integer)') is not null
  and not exists (select 1 from public.word_practice where enabled) as klaar;
