-- =====================================================================
-- Lingavio v148 — the word list with approval (phase 1 of the new daily practice).
--
-- Run ONCE in the Supabase SQL Editor (TEST project first), after v145.sql. ADDITIVE and idempotent: nothing is deleted.
--   * vocab_items.approved_at  = the teacher agrees with this word (needed for the new daily exercises). Existing words
--     count as approved, except the student's own words and Lingavio's built-in level words.
--   * vocab_items.seen / vocab_suggestions.seen = how the word was written ("huizen" for "het huis").
--   * vocab_suggestions: word forms, "difficult", and `parts` (whole expression or separate words: the teacher decides).
--   * vocab_sources (per student): canvas and lesson reports on/off. vocab_prefs (per teacher): approve first (default) or add.
--   * vocab_merge(): same signature; words found by AI wait for approval, unless the teacher adds them directly.
--   * vocab_decide(): the teacher's decision on one suggestion, in one step.
--   * A word the teacher rejects or deletes is never proposed or added automatically again.
-- =====================================================================

-- 1. columns -----------------------------------------------------------------------------------------------------
do $$ begin
  -- the one-time approval happens only when the column is new, so running this file again never approves later words
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'vocab_items' and column_name = 'approved_at') then
    alter table public.vocab_items add column approved_at timestamptz;
    update public.vocab_items set approved_at = now() where source not in ('student', 'level');
  end if;
end $$;
alter table public.vocab_items add column if not exists approved_at timestamptz;
alter table public.vocab_items add column if not exists seen text[] not null default '{}';
alter table public.vocab_suggestions add column if not exists grammar jsonb;
alter table public.vocab_suggestions add column if not exists difficult boolean not null default false;
alter table public.vocab_suggestions add column if not exists parts jsonb;
alter table public.vocab_suggestions add column if not exists seen text[] not null default '{}';

-- 2. settings ----------------------------------------------------------------------------------------------------
create table if not exists public.vocab_sources (
  student_id uuid primary key references public.students(id) on delete cascade,
  from_canvas boolean not null default true,
  from_reports boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.vocab_sources enable row level security;
drop policy if exists "vocab sources teacher" on public.vocab_sources;
create policy "vocab sources teacher" on public.vocab_sources for all to authenticated
  using (public.is_student_teacher(student_id)) with check (public.is_student_teacher(student_id));
revoke all on public.vocab_sources from anon, authenticated;
grant select, insert, update on public.vocab_sources to authenticated;

create table if not exists public.vocab_prefs (
  teacher_id uuid primary key references public.profiles(id) on delete cascade,
  auto_add boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.vocab_prefs enable row level security;
drop policy if exists "vocab prefs own" on public.vocab_prefs;
create policy "vocab prefs own" on public.vocab_prefs for all to authenticated
  using (teacher_id = (select auth.uid())) with check (teacher_id = (select auth.uid()));
revoke all on public.vocab_prefs from anon, authenticated;
grant select, insert, update on public.vocab_prefs to authenticated;

-- 3. approval and "never again" ----------------------------------------------------------------------------------
create or replace function public.vocab_items_approval() returns trigger
language plpgsql security definer set search_path = '' as $$
declare mine boolean := (select auth.uid()) is null or public.is_student_teacher(new.student_id);
begin
  if tg_op = 'INSERT' then
    -- rejected or deleted by the teacher → not added automatically again (typing it by hand is always possible)
    if new.source in ('ai', 'canvas', 'lesson') and exists (select 1 from public.vocab_suggestions s
        where s.student_id = new.student_id and lower(s.term) = lower(new.term) and s.status = 'rejected') then return null; end if;
    if new.source = 'teacher' and mine then
      update public.vocab_suggestions s set status = 'accepted', decided_at = now()
       where s.student_id = new.student_id and lower(s.term) = lower(new.term) and s.status <> 'accepted';
    end if;
    new.approved_at := case when new.source in ('student', 'level') or not mine then null else coalesce(new.approved_at, now()) end;
  elsif not mine then
    -- the student never approves; changing an approved own word asks for approval again
    new.approved_at := case when lower(new.term) = lower(old.term) then old.approved_at end;
  end if;
  return new;
end; $$;
revoke all on function public.vocab_items_approval() from public, anon, authenticated;
drop trigger if exists vocab_items_approval on public.vocab_items;
create trigger vocab_items_approval before insert or update of term, approved_at on public.vocab_items
  for each row execute function public.vocab_items_approval();

create or replace function public.vocab_items_forget() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- only a deletion by the teacher (not when the whole student is removed: then the relation is already gone)
  if (select auth.uid()) is not null and public.is_student_teacher(old.student_id) and char_length(old.term) <= 120 then
    insert into public.vocab_suggestions(student_id, term, translation, kind, lang, origin, status, decided_at)
    values (old.student_id, old.term, left(old.translation, 300), old.kind, old.lang, case when old.source = 'canvas' then 'canvas' else 'analysis' end, 'rejected', now())
    on conflict (student_id, lower(term)) do update set status = 'rejected', decided_at = now();
  end if;
  return old;
end; $$;
revoke all on function public.vocab_items_forget() from public, anon, authenticated;
drop trigger if exists vocab_items_forget on public.vocab_items;
create trigger vocab_items_forget after delete on public.vocab_items for each row execute function public.vocab_items_forget();

-- 4. automatic words ---------------------------------------------------------------------------------------------
create or replace function public.vocab_texts(j jsonb) returns text[]
language sql immutable set search_path = '' as $$
  select coalesce(array_agg(distinct left(btrim(x), 120)), '{}') from (
    select x from jsonb_array_elements_text(case when jsonb_typeof(j) = 'array' then j else '[]'::jsonb end) x where btrim(x) <> '' limit 20) t;
$$;
revoke all on function public.vocab_texts(jsonb) from public, anon;
grant execute on function public.vocab_texts(jsonb) to authenticated;

-- p_items: [{term, translation, example, pos, kind, lang, difficult, grammar, page, seen[], parts[]}] → {added, linked, suggested}
create or replace function public.vocab_merge(p_student uuid, p_items jsonb, p_source text, p_lesson_date date, p_lesson_id uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare it jsonb; t text; vid uuid; added int := 0; linked int := 0; suggested int := 0; src text; d date := coalesce(p_lesson_date, current_date); lid uuid; g jsonb;
  wait boolean; st text; pt jsonb; sn text[]; lg text; kd text; n int;
begin
  if not public.is_student_teacher(p_student) then raise exception 'Not authorized'; end if;
  src := case when p_source in ('canvas','ai','error','teacher','student','lesson') then p_source else 'lesson' end;
  select l.id into lid from public.lessons l where l.id = p_lesson_id and l.student_id = p_student;
  -- found by AI → first the teacher (default), unless this teacher adds words directly
  wait := src in ('canvas', 'ai', 'error') and not coalesce((select p.auto_add from public.vocab_prefs p join public.students s on s.teacher_id = p.teacher_id where s.id = p_student), false);
  for it in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) loop
    vid := null; st := null;
    t := btrim(regexp_replace(left(coalesce(it->>'term', ''), 200), '\s+', ' ', 'g'));
    if t = '' then continue; end if;
    g := case when jsonb_typeof(it->'grammar') = 'object' and length((it->'grammar')::text) <= 6000 then it->'grammar' end;
    pt := case when jsonb_typeof(it->'parts') = 'array' and jsonb_array_length(it->'parts') > 0 and length((it->'parts')::text) <= 20000 then it->'parts' end;
    sn := public.vocab_texts(it->'seen');
    lg := case when coalesce(it->>'lang', '') ~ '^[a-z]{2}(-[A-Z]{2})?$' then it->>'lang' end;
    kd := case when it->>'kind' in ('word','expression') then it->>'kind' when t ~ '\s' then 'expression' else 'word' end;
    select v.id into vid from public.vocab_items v where v.student_id = p_student and lower(v.term) = lower(t);
    if vid is null then
      select s.status into st from public.vocab_suggestions s where s.student_id = p_student and lower(s.term) = lower(t);
      if src in ('canvas', 'ai', 'error') and st in ('rejected', 'accepted') then continue; end if;   -- decided before
      if (wait or (pt is not null and src in ('canvas', 'ai', 'error'))) and char_length(t) <= 120 then
        insert into public.vocab_suggestions(student_id, term, translation, example, pos, kind, lang, origin, lesson_date, lesson_id, source_page, grammar, difficult, parts, seen)
        values (p_student, t, left(coalesce(it->>'translation', ''), 300), left(coalesce(it->>'example', ''), 300), nullif(left(coalesce(it->>'pos', ''), 40), ''), kd, lg,
                case when src = 'canvas' then 'canvas' else 'analysis' end, d, lid, nullif(left(coalesce(it->>'page', ''), 120), ''), g, coalesce((it->>'difficult')::boolean, false), pt, sn)
        on conflict (student_id, lower(term)) do update set
          translation = case when public.vocab_suggestions.translation = '' then excluded.translation else public.vocab_suggestions.translation end,
          grammar = coalesce(public.vocab_suggestions.grammar, excluded.grammar),
          difficult = public.vocab_suggestions.difficult or excluded.difficult,
          seen = (select coalesce(array_agg(distinct x), '{}') from unnest(public.vocab_suggestions.seen || excluded.seen) x);
        if st is null then suggested := suggested + 1; end if;
        continue;
      end if;
      insert into public.vocab_items(student_id, term, translation, example, kind, source, lesson_date, lesson_id, pos, lang, difficult, grammar, seen)
      values (p_student, t, left(coalesce(it->>'translation', ''), 300), left(coalesce(it->>'example', ''), 500), kd,
              case when src in ('canvas','teacher','student','lesson') then src else 'ai' end, d, lid,
              nullif(left(coalesce(it->>'pos', ''), 40), ''), lg, coalesce((it->>'difficult')::boolean, false), g, sn)
      on conflict do nothing returning id into vid;
      if vid is null then select v.id into vid from public.vocab_items v where v.student_id = p_student and lower(v.term) = lower(t);
      else added := added + 1; update public.vocab_suggestions s set status = 'accepted', decided_at = now() where s.student_id = p_student and lower(s.term) = lower(t) and s.status = 'pending'; end if;
    else
      update public.vocab_items v set
        translation = case when v.translation = '' then left(coalesce(it->>'translation', ''), 300) else v.translation end,
        example = case when v.example = '' then left(coalesce(it->>'example', ''), 500) else v.example end,
        pos = coalesce(v.pos, nullif(left(coalesce(it->>'pos', ''), 40), '')),
        grammar = coalesce(v.grammar, g),                                                  -- never overwrites
        seen = (select coalesce(array_agg(distinct x), '{}') from unnest(v.seen || sn) x),
        difficult = v.difficult or coalesce((it->>'difficult')::boolean, false),
        due_at = case when coalesce((it->>'difficult')::boolean, false) then least(v.due_at, now()) else v.due_at end,
        updated_at = now()
      where v.id = vid;
      linked := linked + 1;
    end if;
    if vid is not null then
      insert into public.vocab_lessons(vocab_id, student_id, lesson_date, lesson_id, source, source_page)
      values (vid, p_student, d, lid, src, nullif(left(coalesce(it->>'page', ''), 120), ''))
      on conflict (vocab_id, lesson_date) do update set source_page = coalesce(public.vocab_lessons.source_page, excluded.source_page);
    end if;
  end loop;
  return jsonb_build_object('added', added, 'linked', linked, 'suggested', suggested);
end; $$;
revoke all on function public.vocab_merge(uuid, jsonb, text, date, uuid) from public, anon;
grant execute on function public.vocab_merge(uuid, jsonb, text, date, uuid) to authenticated;

-- 5. the teacher decides -----------------------------------------------------------------------------------------
-- p_items = the word(s) to add as the teacher left them (one word, or the separate words of a combination). Returns the
-- number of new words. The suggestion keeps its own text, so what was written on the canvas is not proposed again.
create or replace function public.vocab_decide(p_id uuid, p_accept boolean, p_items jsonb default '[]'::jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare s record; it jsonb; t text; g jsonb; vid uuid; added int := 0; ids int := 0;
begin
  select * into s from public.vocab_suggestions where id = p_id for update;
  if not found or not public.is_student_teacher(s.student_id) then raise exception 'Not authorized'; end if;
  if s.status <> 'pending' then return 0; end if;
  if not p_accept then update public.vocab_suggestions set status = 'rejected', decided_at = now() where id = p_id; return 0; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 8 then raise exception 'Invalid words'; end if;
  update public.vocab_suggestions set status = 'accepted', decided_at = now() where id = p_id;
  for it in select * from jsonb_array_elements(p_items) loop
    vid := null;
    t := btrim(regexp_replace(left(coalesce(it->>'term', ''), 200), '\s+', ' ', 'g'));
    if t = '' then continue; end if;
    ids := ids + 1;
    g := case when jsonb_typeof(it->'grammar') = 'object' and length((it->'grammar')::text) <= 6000 then it->'grammar' end;
    -- the teacher's own choice wins over an earlier decision about the same word
    update public.vocab_suggestions x set status = 'accepted', decided_at = now() where x.student_id = s.student_id and lower(x.term) = lower(t) and x.status <> 'accepted';
    insert into public.vocab_items(student_id, term, translation, example, kind, source, lesson_date, lesson_id, source_page, pos, lang, difficult, grammar, seen)
    values (s.student_id, t, left(coalesce(it->>'translation', ''), 300), left(coalesce(it->>'example', ''), 500),
            case when it->>'kind' in ('word','expression') then it->>'kind' when t ~ '\s' then 'expression' else 'word' end,
            case when (it->>'own')::boolean then 'teacher' when s.origin = 'canvas' then 'canvas' else 'ai' end, s.lesson_date, s.lesson_id, s.source_page,
            nullif(left(coalesce(it->>'pos', ''), 40), ''), s.lang, s.difficult, g,
            (select coalesce(array_agg(distinct x), '{}') from unnest(s.seen || array[s.term]) x))
    on conflict do nothing returning id into vid;
    if vid is not null then added := added + 1;
    else update public.vocab_items v set grammar = coalesce(v.grammar, g), approved_at = coalesce(v.approved_at, now()), updated_at = now() where v.student_id = s.student_id and lower(v.term) = lower(t); end if;
  end loop;
  if ids = 0 then raise exception 'Invalid words'; end if;
  return added;
end; $$;
revoke all on function public.vocab_decide(uuid, boolean, jsonb) from public, anon;
grant execute on function public.vocab_decide(uuid, boolean, jsonb) to authenticated;

select to_regclass('public.vocab_sources') is not null and to_regclass('public.vocab_prefs') is not null
  and to_regprocedure('public.vocab_decide(uuid,boolean,jsonb)') is not null as klaar;
