-- =====================================================================
-- v247 — trial lessons use the teacher's own weekly availability (owner, 31 December 2026: "Trial class moet gewoon ook
-- hetzelfde zijn als beschikbaarheid"). One list of times instead of two.
--   booking_blocks   the normal week now comes from teacher_availability; free days (exceptions) still go first
--   time zone        booking_settings.timezone always follows the time zone the availability was saved in
-- Lessons, Preply and blocked times are still taken off, and the break around a trial lesson stays. The old trial times stay
-- stored in booking_settings.week but are no longer used. No booking or lesson changes.
-- Additive and idempotent. Run after v140.sql. Ends with: klaar = true.
-- =====================================================================
begin;

/** The bookable blocks of one local day: an exception replaces the availability of that weekday (no blocks = closed). */
create or replace function public.booking_blocks(c public.booking_settings, p_day date) returns table(bs time, be time)
language sql stable set search_path = '' as $$
  with x as (select v from jsonb_array_elements(c.exceptions) q(v) where p_day between (v->>'from')::date and (v->>'to')::date limit 1)
  select (o.v->>'s')::time, (o.v->>'e')::time from x, jsonb_array_elements(x.v->'blocks') o(v)
  union all
  select a.start_time, a.end_time from public.teacher_availability a
   where not exists (select 1 from x) and a.teacher_id = c.teacher_id and a.weekday = extract(isodow from p_day);
$$;
revoke all on function public.booking_blocks(public.booking_settings, date) from public, anon, authenticated;

/** Same clock for both: whatever is saved here, the time zone is the one of the availability (when there is any). */
create or replace function public.booking_settings_zone() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.timezone := coalesce((select a.timezone from public.teacher_availability a where a.teacher_id = new.teacher_id limit 1), new.timezone);
  return new;
end; $$;
revoke all on function public.booking_settings_zone() from public, anon, authenticated;
create or replace trigger booking_settings_zone before insert or update on public.booking_settings
  for each row execute function public.booking_settings_zone();

/** And the other way round: a new availability takes its time zone along. */
create or replace function public.availability_zone() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.booking_settings set timezone = new.timezone where teacher_id = new.teacher_id and timezone <> new.timezone;
  return null;
end; $$;
revoke all on function public.availability_zone() from public, anon, authenticated;
create or replace trigger availability_zone after insert or update on public.teacher_availability
  for each row execute function public.availability_zone();

update public.booking_settings b set timezone = a.timezone from public.teacher_availability a where a.teacher_id = b.teacher_id and a.timezone <> b.timezone;

commit;

-- Control: must say klaar = true
select exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'booking_blocks' and p.prosrc like '%teacher_availability%')
  and (select count(*) from pg_trigger where tgname in ('booking_settings_zone', 'availability_zone')) = 2
  and not exists (select 1 from public.booking_settings b join public.teacher_availability a on a.teacher_id = b.teacher_id where a.timezone <> b.timezone) as klaar;
