-- v207: words come into the daily exercises by themselves (the owner, 28 December 2026). Additive and safe to run again; run
-- v196.sql first. Nothing is deleted and no student is switched on here.
--   1. words of the canvas go straight into the list, unless the teacher chose "eerst goedkeuren" (vocab_merge, same as v148 with another default)
--   2. practice_words: proposals of the canvas that still wait, and a few words of the student's level when there are too few
--   3. practice_stock: puts fixed sentences ready and lets sentences of a topic come back after two days
-- 2 and 3 work for the own teacher, and for the student only while the exercises are switched on for that student.
do $$ begin if to_regprocedure('public.set_word_practice_enabled(uuid,boolean)') is null then raise exception 'Voer eerst supabase/v196.sql uit.'; end if; end $$;

-- as in v148; new: words that the app adds itself for the daily exercises count as approved (only inside practice_words)
create or replace function public.vocab_items_approval() returns trigger
language plpgsql security definer set search_path = '' as $$
declare mine boolean := (select auth.uid()) is null or public.is_student_teacher(new.student_id);
begin
  if coalesce(current_setting('lingavio.practice', true), '') = 'on' then new.approved_at := coalesce(new.approved_at, now()); return new; end if;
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

-- 1. ---------------------------------------------------------------------------------------------------------------
create or replace function public.vocab_merge(p_student uuid, p_items jsonb, p_source text, p_lesson_date date, p_lesson_id uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare it jsonb; t text; vid uuid; added int := 0; linked int := 0; suggested int := 0; src text; d date := coalesce(p_lesson_date, current_date); lid uuid; g jsonb;
  wait boolean; st text; pt jsonb; sn text[]; lg text; kd text; n int;
begin
  if not public.is_student_teacher(p_student) then raise exception 'Not authorized'; end if;
  src := case when p_source in ('canvas','ai','error','teacher','student','lesson') then p_source else 'lesson' end;
  select l.id into lid from public.lessons l where l.id = p_lesson_id and l.student_id = p_student;
  -- found by AI → straight into the list (v207: the default), unless this teacher chose to approve first
  wait := src in ('canvas', 'ai', 'error') and not coalesce((select p.auto_add from public.vocab_prefs p join public.students s on s.teacher_id = p.teacher_id where s.id = p_student), true);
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

-- 2. ---------------------------------------------------------------------------------------------------------------
create or replace function public.practice_open(p_student uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_student_teacher(p_student) or (public.is_linked_student(p_student) and exists (select 1 from public.word_practice w where w.student_id = p_student and w.enabled));
$$;
revoke all on function public.practice_open(uuid) from public, anon, authenticated;

-- p_words: [{term, translation, pos}] words of the level, at most 10 a call and 20 a day. Returns the number of new words.
create or replace function public.practice_words(p_student uuid, p_lang text, p_words jsonb default '[]'::jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare s record; it jsonb; t text; added int := 0; vid uuid; today int; direct boolean;
begin
  if not coalesce(public.practice_open(p_student), false) then raise exception 'Not authorized'; end if;
  if p_lang is null or p_lang !~ '^[a-z]{2}(-[A-Z]{2})?$' or jsonb_typeof(coalesce(p_words, '[]'::jsonb)) <> 'array' then raise exception 'Invalid words'; end if;
  perform set_config('lingavio.practice', 'on', true);
  direct := coalesce((select p.auto_add from public.vocab_prefs p join public.students x on x.teacher_id = p.teacher_id where x.id = p_student), true);
  if direct then
    for s in select * from public.vocab_suggestions v where v.student_id = p_student and v.origin = 'canvas' and v.status = 'pending' and coalesce(v.lang, p_lang) = p_lang order by v.created_at limit 100 for update loop
      -- a loose group (het blauwe water) comes in as its separate words
      for it in select x from jsonb_array_elements(case when jsonb_typeof(s.parts) = 'array' and jsonb_array_length(s.parts) > 0 then s.parts
          else jsonb_build_array(jsonb_build_object('term', s.term, 'translation', s.translation, 'pos', s.pos, 'kind', s.kind, 'grammar', s.grammar)) end) x limit 8 loop
        t := btrim(regexp_replace(left(coalesce(it->>'term', ''), 200), '\s+', ' ', 'g')); vid := null;
        if t = '' or exists (select 1 from public.vocab_suggestions r where r.student_id = p_student and lower(r.term) = lower(t) and r.status = 'rejected') then continue; end if;
        insert into public.vocab_items(student_id, term, translation, example, kind, source, lesson_date, lesson_id, source_page, pos, lang, difficult, grammar, seen, approved_at)
        values (p_student, t, left(coalesce(it->>'translation', ''), 300), left(coalesce(s.example, ''), 500), case when it->>'kind' = 'expression' then 'expression' else 'word' end, 'canvas', s.lesson_date, s.lesson_id, s.source_page,
                nullif(left(coalesce(it->>'pos', ''), 40), ''), coalesce(s.lang, p_lang), s.difficult, case when jsonb_typeof(it->'grammar') = 'object' then it->'grammar' end, s.seen, now())
        on conflict do nothing returning id into vid;
        if vid is not null then added := added + 1; end if;
      end loop;
      update public.vocab_suggestions set status = 'accepted', decided_at = now() where id = s.id;
    end loop;
  end if;
  select count(*) into today from public.vocab_items v where v.student_id = p_student and v.source = 'level' and v.approved_at > now() - interval '20 hours';
  for it in select x from jsonb_array_elements(coalesce(p_words, '[]'::jsonb)) x limit 10 loop
    exit when today >= 20;
    t := btrim(regexp_replace(left(coalesce(it->>'term', ''), 80), '\s+', ' ', 'g')); vid := null;
    if t = '' or exists (select 1 from public.vocab_suggestions r where r.student_id = p_student and lower(r.term) = lower(t) and r.status = 'rejected') then continue; end if;
    -- a level word that the student practised before was still waiting for approval
    update public.vocab_items v set approved_at = now(), updated_at = now() where v.student_id = p_student and lower(v.term) = lower(t) and v.source = 'level' and v.approved_at is null returning v.id into vid;
    if vid is null then
      insert into public.vocab_items(student_id, term, translation, kind, source, lesson_date, pos, lang, approved_at)
      values (p_student, t, left(coalesce(it->>'translation', ''), 200), case when it->>'pos' = 'expression' then 'expression' else 'word' end, 'level', current_date, nullif(left(coalesce(it->>'pos', ''), 40), ''), p_lang, now())
      on conflict do nothing returning id into vid;
    end if;
    if vid is not null then added := added + 1; today := today + 1; end if;
  end loop;
  perform set_config('lingavio.practice', '', true);
  return added;
end; $$;
revoke all on function public.practice_words(uuid, text, jsonb) from public, anon;
grant execute on function public.practice_words(uuid, text, jsonb) to authenticated;

-- 3. ---------------------------------------------------------------------------------------------------------------
-- p_items: fixed sentences (variant vast-<nr>) and words without a sentence (los-1), at most 60 a call; p_back: sentences that come back
create or replace function public.practice_stock(p_student uuid, p_lang text, p_level text, p_items jsonb, p_back uuid[] default '{}') returns integer
language plpgsql security definer set search_path = '' as $$
declare it jsonb; r public.word_exercises; n int := 0; waiting int; hit int;
begin
  if not coalesce(public.practice_open(p_student), false) then raise exception 'Not authorized'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 60 or cardinality(coalesce(p_back, '{}')) > 60 then raise exception 'Too many exercises'; end if;
  perform pg_advisory_xact_lock(hashtext('practice_stock:' || p_student::text));   -- two devices at the same moment: one after the other
  select count(*) into waiting from public.word_exercises w where w.student_id = p_student and w.status = 'active' and w.used_on is null;
  for it in select x from jsonb_array_elements(p_items) x loop
    exit when waiting + n >= 300;
    r := jsonb_populate_record(null::public.word_exercises, it);
    if coalesce(r.variant, '') !~ '^(vast-[0-9]{1,6}|los-1)$' then raise exception 'Invalid exercise'; end if;
    if r.vocab_id is not null and (not exists (select 1 from public.vocab_items v where v.id = r.vocab_id and v.student_id = p_student and v.approved_at is not null)
      or exists (select 1 from public.word_exercises w where w.student_id = p_student and w.vocab_id = r.vocab_id and w.topic is null and w.status = 'active' and w.used_on is null)) then continue; end if;
    insert into public.word_exercises(student_id, vocab_id, lang, level, term, topic, form, variant, sentence, instruction, cue, hints, options, answers, forms, extra, notes)
    values (p_student, r.vocab_id, p_lang, p_level, r.term, r.topic, r.form, r.variant, r.sentence, r.instruction, coalesce(r.cue, ''), coalesce(r.hints, '{}'), coalesce(r.options, '{}'), r.answers, coalesce(r.forms, '{}'), coalesce(r.extra, '{}'::jsonb), coalesce(r.notes, '[]'::jsonb))
    on conflict do nothing;
    get diagnostics hit = row_count; n := n + hit;
  end loop;
  update public.word_exercises w set used_on = null where w.student_id = p_student and w.id = any(coalesce(p_back, '{}')) and w.vocab_id is null and w.status = 'active' and w.used_on <= current_date - 2;
  return n;
end; $$;
revoke all on function public.practice_stock(uuid, text, text, jsonb, uuid[]) from public, anon;
grant execute on function public.practice_stock(uuid, text, text, jsonb, uuid[]) to authenticated;

select to_regprocedure('public.practice_words(uuid,text,jsonb)') is not null and to_regprocedure('public.practice_stock(uuid,text,text,jsonb,uuid[])') is not null
  and pg_get_functiondef('public.vocab_merge(uuid,jsonb,text,date,uuid)'::regprocedure) like '%where s.id = p_student), true)%' as klaar;
