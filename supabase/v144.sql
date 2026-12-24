-- =====================================================================
-- Lingavio v144 — lesson packages in minutes: "10 lessons of 50 minutes for € 400, paid".
--
-- Run ONCE in the Supabase SQL Editor (after v61.sql and v63.sql). NON-DESTRUCTIVE: new nullable columns and functions;
-- existing packages, lessons and payments are not changed. Idempotent: safe to run twice.
--
-- * The next unpaid lessons are marked paid, each with its share of the package price (25 of 50 minutes = half).
-- * A lesson planned later is taken from the package by itself. Cancelled → the minutes come back.
-- * Other length → the difference is settled. A lesson that no longer fits in the package is open again.
-- * Never touched: lessons already paid or reported paid, and trial lessons booked on the website.
-- =====================================================================
begin;
alter table public.lesson_packages add column if not exists unit_minutes integer check (unit_minutes is null or unit_minutes between 15 and 480);  -- null = package counted in lessons (v61)
alter table public.lesson_packages add column if not exists covers_from timestamptz;
alter table public.lesson_package_uses add column if not exists minutes integer;
alter table public.lesson_package_uses add column if not exists applied boolean not null default false;   -- true = the lesson was marked paid by the package
alter table public.lesson_package_uses add column if not exists price_before integer;
alter table public.lesson_package_uses add column if not exists currency_before text;
alter table public.lesson_package_uses add column if not exists status_before text;

/** Minutes left in one package counted in minutes. */
create or replace function public.package_minutes_left(p_package uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select p.lessons_total * p.unit_minutes - coalesce((select sum(u.minutes) from public.lesson_package_uses u where u.package_id = p.id), 0)::int
  from public.lesson_packages p where p.id = p_package;
$$;

/** Takes one lesson from the oldest package with enough minutes. p_auto: by itself (only from the package's start date on). */
create or replace function public.package_cover(p_lesson uuid, p_by uuid, p_auto boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare l public.lessons; pk public.lesson_packages; mins int; rid uuid; charged boolean;
begin
  select * into l from public.lessons where id = p_lesson;
  if l.id is null or l.payment_status = 'paid' then return false; end if;
  charged := l.status in ('cancelled', 'no_show_teacher');                        -- only by hand: "Toch afschrijven van pakket"
  if p_auto and (charged or l.created_via = 'website' or l.payment_status = 'reported'
     or (l.payment_status = 'na' and not exists (select 1 from public.student_billing b where b.student_id = l.student_id and b.mode = 'package'))) then return false; end if;
  perform 1 from public.lesson_packages p where p.student_id = l.student_id and p.unit_minutes is not null order by p.id for update;   -- two lessons at once never use the same minutes
  if exists (select 1 from public.lesson_package_uses u where u.lesson_id = l.id) then return false; end if;
  mins := round(extract(epoch from l.ends_at - l.starts_at) / 60);
  select p.* into pk from public.lesson_packages p where p.student_id = l.student_id and p.unit_minutes is not null and p.paid_at is not null
     and (not p_auto or l.starts_at >= p.covers_from) and public.package_minutes_left(p.id) >= mins order by p.created_at, p.id limit 1;
  if pk.id is null then return false; end if;
  insert into public.lesson_package_uses(lesson_id, package_id, by_user, minutes, applied, price_before, currency_before, status_before)
  values (l.id, pk.id, p_by, mins, not charged, l.price_cents, l.currency, l.payment_status);
  if not charged then
    select r.id into rid from public.payment_records r where r.package_id = pk.id and r.voided_at is null;
    update public.lessons set payment_status = 'paid', payment_record_id = rid, payment_confirmed_at = now(), payment_confirmed_by = p_by,
      price_cents = round(pk.price_cents::numeric * mins / (pk.lessons_total * pk.unit_minutes)), currency = pk.currency where id = l.id;
  end if;
  return true;
end; $$;

/** The next unpaid lessons of a student, in order, as long as the package has room. */
create or replace function public.package_fill(p_student uuid, p_by uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare r record; n int := 0;
begin
  for r in select l.id from public.lessons l where l.student_id = p_student and l.status not in ('cancelled', 'no_show_teacher') and l.payment_status is distinct from 'paid'
     and l.starts_at >= (select min(p.covers_from) from public.lesson_packages p where p.student_id = p_student and p.unit_minutes is not null) order by l.starts_at loop
    if public.package_cover(r.id, p_by, true) then n := n + 1; end if;
  end loop;
  return n;
end; $$;

/** A lesson leaves the package: its own price and payment status come back. */
create or replace function public.package_use_removed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.applied then
    update public.lessons set price_cents = old.price_before, currency = old.currency_before, payment_record_id = null,
      payment_status = case when payment_status = 'paid' then coalesce(old.status_before, 'open') else payment_status end, payment_confirmed_at = null, payment_confirmed_by = null
     where id = old.lesson_id;
  end if;
  return null;
end; $$;
drop trigger if exists package_use_removed on public.lesson_package_uses;
create trigger package_use_removed after delete on public.lesson_package_uses for each row execute function public.package_use_removed();

create or replace function public.lessons_package_sync() returns trigger
language plpgsql security definer set search_path = '' as $$
declare gone boolean;
begin
  if not exists (select 1 from public.lesson_packages p where p.student_id = new.student_id and p.unit_minutes is not null) then return null; end if;
  if tg_op = 'INSERT' then perform public.package_cover(new.id, (select auth.uid()), true); return null; end if;
  gone := new.status in ('cancelled', 'no_show_teacher');
  if gone and old.status is distinct from new.status then
    delete from public.lesson_package_uses u where u.lesson_id = new.id and u.applied;
    if found then perform public.package_fill(new.student_id, (select auth.uid())); end if;
  elsif not gone and old.status in ('cancelled', 'no_show_teacher') then
    delete from public.lesson_package_uses u where u.lesson_id = new.id and u.minutes is not null;
    perform public.package_cover(new.id, (select auth.uid()), true);
  elsif new.ends_at - new.starts_at <> old.ends_at - old.starts_at then
    delete from public.lesson_package_uses u where u.lesson_id = new.id and u.applied;
    if found then perform public.package_cover(new.id, (select auth.uid()), true); end if;
  elsif old.payment_status = 'paid' and new.payment_status is distinct from 'paid' then
    delete from public.lesson_package_uses u where u.lesson_id = new.id and u.applied;   -- "Terugdraaien" / "Niet van toepassing"
  end if;
  return null;
end; $$;
drop trigger if exists lessons_package_sync on public.lessons;
create trigger lessons_package_sync after insert or update of status, starts_at, ends_at, payment_status on public.lessons for each row execute function public.lessons_package_sync();

/** v61, now also for packages in minutes (these come after the older packages counted in lessons). */
create or replace function public.package_debit_internal(p_lesson uuid, p_by uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare l public.lessons; pk uuid;
begin
  select * into l from public.lessons where id = p_lesson;
  if l.id is null or exists (select 1 from public.lesson_package_uses where lesson_id = p_lesson) then return false; end if;
  select p.id into pk from public.lesson_packages p
   where p.student_id = l.student_id and p.unit_minutes is null and p.lessons_total > (select count(*) from public.lesson_package_uses u where u.package_id = p.id)
   order by p.created_at limit 1 for update;
  if pk is null then return public.package_cover(p_lesson, p_by, false); end if;
  insert into public.lesson_package_uses(lesson_id, package_id, by_user) values (p_lesson, pk, p_by) on conflict (lesson_id) do nothing;
  return found;
end; $$;

/** v61, same columns: a package in minutes counts as the whole lessons that are left. */
create or replace function public.package_balance(sid uuid) returns table(id uuid, lessons_total int, used int, remaining int, price_cents int, currency text, paid_at timestamptz, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.id, p.lessons_total, p.lessons_total - x.n, x.n, p.price_cents, p.currency, p.paid_at, p.created_at
  from public.lesson_packages p cross join lateral (select case when p.unit_minutes is null
      then p.lessons_total - (select count(*)::int from public.lesson_package_uses u where u.package_id = p.id)
      else greatest(0, public.package_minutes_left(p.id)) / p.unit_minutes end as n) x
  where p.student_id = sid and public.can_access_student(sid) order by p.created_at;
$$;

/** Teacher: a paid package. Returns how many lessons were marked paid at once. */
create or replace function public.buy_package(p_student uuid, p_lessons int, p_minutes int, p_total_cents int, p_currency text, p_from timestamptz) returns integer
language plpgsql security definer set search_path = '' as $$
declare pk uuid;
begin
  if not public.is_student_teacher(p_student) then raise exception 'Not authorized'; end if;
  if p_lessons is null or p_lessons not between 1 and 200 or p_minutes is null or p_minutes not between 15 and 480
     or p_total_cents is null or p_total_cents not between 0 and 100000000 or p_currency is null or p_currency !~ '^[A-Z]{3}$' then raise exception 'Invalid package'; end if;
  insert into public.lesson_packages(student_id, lessons_total, unit_minutes, price_cents, currency, paid_at, confirmed_by, covers_from)
  values (p_student, p_lessons, p_minutes, p_total_cents, p_currency, now(), (select auth.uid()), coalesce(p_from, now())) returning id into pk;
  insert into public.payment_records(student_id, amount_cents, currency, credit_lessons, package_id) values (p_student, p_total_cents, p_currency, p_lessons, pk);
  return public.package_fill(p_student, (select auth.uid()));
end; $$;

/** Teacher: the packages in minutes of one student, for the student's page. */
create or replace function public.package_overview(sid uuid) returns table(id uuid, record_id uuid, lessons_total int, unit_minutes int, minutes_left int, price_cents int, currency text, covers_from timestamptz, last_lesson timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.id, (select r.id from public.payment_records r where r.package_id = p.id and r.voided_at is null limit 1), p.lessons_total, p.unit_minutes, public.package_minutes_left(p.id), p.price_cents, p.currency, p.covers_from,
    (select max(l.starts_at) from public.lesson_package_uses u join public.lessons l on l.id = u.lesson_id where u.package_id = p.id)
  from public.lesson_packages p where p.student_id = sid and p.unit_minutes is not null and public.is_student_teacher(sid) order by p.created_at desc;
$$;

revoke all on function public.package_minutes_left(uuid), public.package_cover(uuid, uuid, boolean), public.package_fill(uuid, uuid), public.package_use_removed(), public.lessons_package_sync(),
  public.package_debit_internal(uuid, uuid) from public, anon, authenticated;
revoke all on function public.buy_package(uuid, int, int, int, text, timestamptz), public.package_overview(uuid), public.package_balance(uuid) from public, anon;
grant execute on function public.buy_package(uuid, int, int, int, text, timestamptz), public.package_overview(uuid), public.package_balance(uuid) to authenticated;
commit;

-- Control: must say klaar = true
select to_regprocedure('public.buy_package(uuid,integer,integer,integer,text,timestamptz)') is not null
  and exists (select 1 from pg_catalog.pg_trigger where tgname = 'lessons_package_sync' and not tgisinternal) as klaar;
