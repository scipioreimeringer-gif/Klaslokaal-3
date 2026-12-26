-- =====================================================================
-- Lingavio v155 — grammar per student and stored word exercises (phase 2 of the new daily practice).
--
-- Run ONCE in the Supabase SQL Editor (TEST project first), after v148.sql. ADDITIVE and idempotent: nothing existing changes.
--   * practice_topics:  the grammar a teacher can choose, per lesson language (Dutch first).
--   * student_topics:   the teacher's choice per student, at most 3 at the same time (set_practice_topics).
--   * word_exercises:   exercises made in advance with an approved word; all right answers are stored.
--   * word_practice:    per student: may the student see them? OFF for everybody, and nothing in this phase can switch it on.
--   * report_word_exercise(): a reported exercise is hidden until the teacher has looked at it.
-- A teacher sees only the own students, a student only the own exercises.
-- =====================================================================
create table if not exists public.practice_topics (
  code text primary key check (code ~ '^[a-z]{2}-[a-z]+$'),
  lang text not null,
  title text not null,
  sort int not null default 0
);
insert into public.practice_topics (code, lang, title, sort) values
  ('nl-present', 'nl', 'Tegenwoordige tijd', 1), ('nl-past', 'nl', 'Verleden tijd', 2), ('nl-participle', 'nl', 'Voltooid deelwoord', 3), ('nl-aux', 'nl', 'Hebben of zijn', 4),
  ('nl-separable', 'nl', 'Scheidbare werkwoorden', 5), ('nl-modal', 'nl', 'Modale werkwoorden', 6), ('nl-article', 'nl', 'De of het', 7), ('nl-adjective', 'nl', 'Bijvoeglijk naamwoord met of zonder -e', 8),
  ('nl-negation', 'nl', 'Niet of geen', 9), ('nl-inversion', 'nl', 'Inversie', 10), ('nl-subclause', 'nl', 'Bijzinnen', 11)
on conflict (code) do nothing;
alter table public.practice_topics enable row level security;
drop policy if exists "practice topics read" on public.practice_topics;
create policy "practice topics read" on public.practice_topics for select to authenticated using (true);
revoke all on public.practice_topics from anon, authenticated;
grant select on public.practice_topics to authenticated;

create table if not exists public.student_topics (
  student_id uuid not null references public.students(id) on delete cascade,
  topic text not null references public.practice_topics(code),
  created_at timestamptz not null default now(),
  primary key (student_id, topic)
);
alter table public.student_topics enable row level security;
drop policy if exists "student topics read" on public.student_topics;
create policy "student topics read" on public.student_topics for select to authenticated using (public.can_access_student(student_id));
revoke all on public.student_topics from anon, authenticated;
grant select on public.student_topics to authenticated;

create or replace function public.set_practice_topics(p_student uuid, p_topics text[]) returns integer
language plpgsql security definer set search_path = '' as $$
declare t text[];
begin
  if not public.is_student_teacher(p_student) then raise exception 'Not authorized'; end if;
  select coalesce(array_agg(distinct x), '{}') into t from unnest(coalesce(p_topics, '{}')) x;
  if cardinality(t) > 3 then raise exception 'At most 3 topics'; end if;
  if (select count(*) from public.practice_topics p where p.code = any(t)) <> cardinality(t) or (select count(distinct p.lang) from public.practice_topics p where p.code = any(t)) > 1 then raise exception 'Unknown topic'; end if;
  perform 1 from public.students s where s.id = p_student for update;   -- two tabs at the same time: never more than 3
  delete from public.student_topics s where s.student_id = p_student and not (s.topic = any(t));
  insert into public.student_topics(student_id, topic) select p_student, x from unnest(t) x on conflict do nothing;
  return cardinality(t);
end; $$;
revoke all on function public.set_practice_topics(uuid, text[]) from public, anon;
grant execute on function public.set_practice_topics(uuid, text[]) to authenticated;

create table if not exists public.word_practice (
  student_id uuid primary key references public.students(id) on delete cascade,
  enabled boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.word_practice enable row level security;
drop policy if exists "word practice read" on public.word_practice;
create policy "word practice read" on public.word_practice for select to authenticated using (public.can_access_student(student_id));
revoke all on public.word_practice from anon, authenticated;
grant select on public.word_practice to authenticated;

create table if not exists public.word_exercises (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  vocab_id uuid not null references public.vocab_items(id) on delete cascade,
  lang text not null,
  level text,
  term text not null check (char_length(term) <= 200),
  topic text references public.practice_topics(code),            -- null = vocabulary only
  form text not null check (form in ('conjugate', 'inflect', 'word', 'choice', 'order', 'expression')),
  variant text not null check (char_length(variant) <= 40),
  sentence text not null check (char_length(sentence) between 5 and 400),
  instruction text not null check (char_length(instruction) <= 200),
  cue text not null default '' check (char_length(cue) <= 200),
  hints text[] not null default '{}',
  options text[] not null default '{}',
  answers jsonb not null check (jsonb_typeof(answers) = 'array' and jsonb_array_length(answers) between 1 and 8),
  forms text[] not null default '{}',
  notes jsonb not null default '[]'::jsonb,
  status text not null default 'active' check (status in ('active', 'reported', 'removed')),
  reported_by text check (reported_by in ('student', 'teacher')),
  report_note text not null default '' check (char_length(report_note) <= 300),
  reported_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists word_exercises_student_idx on public.word_exercises(student_id, status, created_at desc);
create index if not exists word_exercises_vocab_idx on public.word_exercises(vocab_id);
alter table public.word_exercises enable row level security;
drop policy if exists "word exercises teacher" on public.word_exercises;
create policy "word exercises teacher" on public.word_exercises for all to authenticated
  using (public.is_student_teacher(student_id))
  with check (public.is_student_teacher(student_id) and exists (select 1 from public.vocab_items v where v.id = vocab_id and v.student_id = word_exercises.student_id and v.approved_at is not null));
drop policy if exists "word exercises student" on public.word_exercises;
create policy "word exercises student" on public.word_exercises for select to authenticated
  using (status = 'active' and public.is_linked_student(student_id) and exists (select 1 from public.word_practice w where w.student_id = word_exercises.student_id and w.enabled));
revoke all on public.word_exercises from anon, authenticated;
grant select, insert, update, delete on public.word_exercises to authenticated;

-- a word that changes (other term, other forms, no longer approved): its exercises are no longer right
create or replace function public.vocab_items_exercises() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if lower(new.term) <> lower(old.term) or new.approved_at is null or (new.grammar - 'checked') is distinct from (old.grammar - 'checked') then
    update public.word_exercises set status = 'removed' where vocab_id = new.id and status <> 'removed';
  elsif new.translation <> old.translation then
    update public.word_exercises set status = 'removed' where vocab_id = new.id and form = 'word' and status <> 'removed';
  end if;
  return null;
end; $$;
revoke all on function public.vocab_items_exercises() from public, anon, authenticated;
drop trigger if exists vocab_items_exercises on public.vocab_items;
create trigger vocab_items_exercises after update of term, translation, grammar, approved_at on public.vocab_items for each row execute function public.vocab_items_exercises();

create or replace function public.report_word_exercise(p_id uuid, p_note text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare s uuid; teacher boolean;
begin
  select student_id into s from public.word_exercises where id = p_id and status = 'active' for update;
  teacher := s is not null and public.is_student_teacher(s);
  if s is null or not (teacher or (public.is_linked_student(s) and exists (select 1 from public.word_practice w where w.student_id = s and w.enabled))) then raise exception 'Not found'; end if;
  update public.word_exercises set status = 'reported', reported_by = case when teacher then 'teacher' else 'student' end, report_note = left(btrim(coalesce(p_note, '')), 300), reported_at = now() where id = p_id;
end; $$;
revoke all on function public.report_word_exercise(uuid, text) from public, anon;
grant execute on function public.report_word_exercise(uuid, text) to authenticated;

select to_regclass('public.word_exercises') is not null and to_regprocedure('public.set_practice_topics(uuid,text[])') is not null
  and to_regprocedure('public.report_word_exercise(uuid,text)') is not null and (select count(*) from public.practice_topics where lang = 'nl') = 11 as klaar;
