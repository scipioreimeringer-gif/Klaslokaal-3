-- v95: word meanings for practice (additive + idempotent; run once in the Supabase SQL Editor — test project first).
-- vocab_items.gloss = {"def": short meaning in the language being learned, "tr_nl": "translation in Dutch", "tr_pt": …}
-- Filled once per word by AI when a learner or teacher opens practice (cached; never overwritten by the client directly).
-- A1: the games show the translation in the learner's explanation language; from A2: the meaning, translation as help.

alter table public.vocab_items add column if not exists gloss jsonb not null default '{}'::jsonb;

-- Only the teacher of the student or the linked student; only gloss changes, only rows of that student.
create or replace function public.vocab_set_gloss(p_student uuid, p_items jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer := 0; e jsonb; add jsonb;
begin
  if not public.can_access_student(p_student) then raise exception 'no access' using errcode = '42501'; end if;
  for e in select * from jsonb_array_elements(case when jsonb_typeof(p_items) = 'array' then p_items else '[]'::jsonb end) limit 100 loop
    add := '{}'::jsonb;
    if coalesce(e->>'def', '') <> '' then add := add || jsonb_build_object('def', left(e->>'def', 160)); end if;
    if coalesce(e->>'lang', '') ~ '^[a-z]{2}$' and coalesce(e->>'tr', '') <> '' then add := add || jsonb_build_object('tr_' || (e->>'lang'), left(e->>'tr', 120)); end if;
    if add = '{}'::jsonb or coalesce(e->>'id', '') !~ '^[0-9a-f-]{36}$' then continue; end if;
    update public.vocab_items v set gloss = v.gloss || add where v.id = (e->>'id')::uuid and v.student_id = p_student;
    if found then n := n + 1; end if;
  end loop;
  return n;
end $$;
revoke all on function public.vocab_set_gloss(uuid, jsonb) from public, anon;
grant execute on function public.vocab_set_gloss(uuid, jsonb) to authenticated;
