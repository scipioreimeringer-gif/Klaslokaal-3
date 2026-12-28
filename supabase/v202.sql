-- =====================================================================
-- Lingavio v202 — Apple Calendar (and any other calendar app): a private, read-only link to the own lessons.
--
-- Run ONCE in the Supabase SQL Editor AFTER v197.sql. NON-DESTRUCTIVE: one new table and three new functions; no lesson,
-- student or account is changed. Idempotent: safe to run twice.
--
-- The calendar app has no Lingavio login, so the long random code in the link is the key. It only opens the lessons of
-- that one account: time and language, and names only when the owner switched that on. Unlinking removes the code.
-- =====================================================================
create table if not exists public.calendar_feeds (
  user_id uuid primary key references auth.users(id) on delete cascade,
  token text not null unique check (token ~ '^[0-9a-f]{64}$'),
  with_names boolean not null default false,
  read_at timestamptz,                                   -- when a calendar app last fetched the lessons
  created_at timestamptz not null default now()
);
alter table public.calendar_feeds enable row level security;
revoke all on public.calendar_feeds from public, anon, authenticated;      -- only through the functions below

create or replace function public.my_calendar_feed() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object('on', true, 'token', f.token, 'names', f.with_names, 'read_at', f.read_at)
    from public.calendar_feeds f where f.user_id = (select auth.uid())), jsonb_build_object('on', false));
$$;

/** On = make the link (or keep the one there is) with or without names; off = forget it: the link stops at once. */
create or replace function public.set_calendar_feed(p_on boolean, p_names boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid());
begin
  if me is null then raise exception 'Not authorized'; end if;
  if coalesce(p_on, false) then
    insert into public.calendar_feeds(user_id, token, with_names)
    values (me, replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), coalesce(p_names, false))
    on conflict (user_id) do update set with_names = excluded.with_names;
  else delete from public.calendar_feeds where user_id = me; end if;
  return public.my_calendar_feed();
end; $$;

/** What a calendar app gets. null = unknown or withdrawn link. Without names: only time, language and an id. */
create or replace function public.calendar_feed(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare f public.calendar_feeds;
begin
  select * into f from public.calendar_feeds c where c.token = p_token;
  if not found then return null; end if;
  if f.read_at is null or f.read_at < now() - interval '1 minute' then
    update public.calendar_feeds set read_at = now() where user_id = f.user_id; end if;
  return jsonb_build_object('names', f.with_names, 'items', coalesce((
    select jsonb_agg(jsonb_build_object('kind', x.kind, 'item_id', x.id, 'starts_at', x.starts_at, 'ends_at', x.ends_at,
        'language', x.language, 'curriculum_subject', x.curriculum_subject, 'lesson_language', x.lesson_language)
      || case when not f.with_names then '{}'::jsonb
         when x.kind = 'teach' then jsonb_build_object('student_id', x.student_id, 'student_name', coalesce(
           (select o.name from public.students o where o.id = x.only_student),
           -- brothers and sisters in the same lesson (v183): all names
           (select string_agg(b.name, ' & ' order by b.name) from (select distinct btrim(o.name) as name from public.students o
              where o.teacher_id = x.teacher_id and lower(o.email) = lower(x.email) and (o.id = x.student_id or o.archived_at is null)
                and public.relation_language(o.curriculum_subject, o.subject, o.lesson_language) = public.relation_language(x.curriculum_subject, x.subject, x.lesson_language)) b)))
         else jsonb_build_object('student_id', x.student_id, 'teacher_name', x.teacher_name) end
      order by x.starts_at)
    from (
      select case when l.teacher_id = f.user_id then 'teach' else 'learn' end as kind, l.id, l.starts_at, l.ends_at, l.language, l.teacher_id,
        l.only_student, s.id as student_id, s.email, s.subject, s.curriculum_subject, s.lesson_language,
        coalesce(nullif(p.full_name, ''), split_part(p.email, '@', 1)) as teacher_name
      from public.lessons l join public.students s on s.id = l.student_id left join public.profiles p on p.id = l.teacher_id
      where (l.teacher_id = f.user_id or s.user_id = f.user_id) and l.status <> 'cancelled'
        and l.ends_at > now() - interval '30 days' and l.starts_at < now() + interval '365 days'
    ) x), '[]'::jsonb));
end; $$;

revoke all on function public.my_calendar_feed(), public.set_calendar_feed(boolean, boolean), public.calendar_feed(text) from public, anon, authenticated;
grant execute on function public.my_calendar_feed(), public.set_calendar_feed(boolean, boolean) to authenticated;
grant execute on function public.calendar_feed(text) to anon, authenticated;

notify pgrst, 'reload schema';
select to_regclass('public.calendar_feeds') is not null and to_regprocedure('public.calendar_feed(text)') is not null as klaar;
