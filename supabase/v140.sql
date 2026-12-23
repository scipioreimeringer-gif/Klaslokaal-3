-- =====================================================================
-- Lingavio v140 — a real break around every trial lesson booked on the website, BEFORE and AFTER it.
--
-- booking_settings.buffer_minutes now means "break before and after": within that time there may be nothing in the
-- agenda (lessons, Preply copies, blocking appointments, other trial lessons). Only the lesson itself has to fit inside
-- a bookable block, so a break may fall outside the block. Standard: 30 minutes (was 5, and only after the lesson).
--
-- Run ONCE in the Supabase SQL Editor AFTER v130.sql. NON-DESTRUCTIVE: three functions replaced (same names and
-- arguments), one default changed, and settings still on the old standard of 5 minutes become 30.
-- No lesson, booking or student is changed; bookings already made stay as they are. Idempotent: safe to run twice.
-- =====================================================================
begin;

/** Nothing at [s, e): lessons given or followed, blocking appointments (Preply copies too). The break is in s and e. */
create or replace function public.booking_clear(c public.booking_settings, s timestamptz, e timestamptz, p_except uuid) returns boolean
language sql stable set search_path = '' as $$
  select not exists (select 1 from public.lessons l left join public.students x on x.id = l.student_id
      where l.id is distinct from p_except and l.status <> 'cancelled' and (l.teacher_id = c.teacher_id or x.user_id = c.teacher_id)
        and l.starts_at < e and l.ends_at > s)
    and not exists (select 1 from public.personal_events p where p.owner_id = c.teacher_id and p.blocks_lessons and p.starts_at < e and p.ends_at > s);
$$;
create or replace function public.booking_allowed(c public.booking_settings, s timestamptz, p_except uuid) returns boolean
language sql stable set search_path = '' as $$
  select s >= now() + make_interval(hours => c.min_notice_hours) and s <= now() + make_interval(days => c.max_days)
    and public.booking_fits(c, s, s + make_interval(mins => c.minutes))
    and public.booking_clear(c, s - make_interval(mins => c.buffer_minutes), s + make_interval(mins => c.minutes + c.buffer_minutes), p_except);
$$;
/** Free start times only: never who or what is in the agenda. p_except_token = moving the own booking. */
create or replace function public.booking_pub_slots(p_slug text, p_except_token text default null) returns timestamptz[]
language plpgsql security definer set search_path = '' as $$
declare c public.booking_settings; today date; ex uuid;
begin
  select * into c from public.booking_settings where slug = p_slug and enabled;
  if c.teacher_id is null then raise exception 'NOT_FOUND'; end if;
  perform public.booking_expire(c.teacher_id);
  select lesson_id into ex from public.website_bookings where token_hash = p_except_token and teacher_id = c.teacher_id;
  today := (now() at time zone c.timezone)::date;
  return (select coalesce(array_agg(z.s order by z.s), '{}') from (
    select distinct g.s at time zone c.timezone as s
    from generate_series(0, c.max_days + 1) n, lateral public.booking_blocks(c, today + n) b,
      lateral generate_series(today + n + b.bs, today + n + b.be - make_interval(mins => c.minutes), make_interval(mins => c.step_minutes)) g(s)
    ) z where public.booking_allowed(c, z.s, ex));
end; $$;

alter table public.booking_settings alter column buffer_minutes set default 30;
update public.booking_settings set buffer_minutes = 30, updated_at = now() where buffer_minutes = 5;

commit;

-- Control: must say klaar = true
select exists (select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname = 'booking_allowed' and p.prosrc like '%s - make_interval(mins => c.buffer_minutes)%')
  and not exists (select 1 from public.booking_settings where buffer_minutes < 30) as klaar;
