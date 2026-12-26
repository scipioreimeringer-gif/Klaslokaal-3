-- =====================================================================
-- Lingavio v168 — the day a payment was really made, and refunds.
--
-- Run ONCE in the Supabase SQL Editor (TEST project first), after v144.sql. ADDITIVE and idempotent: two new nullable/default
-- columns and new functions. Running this file changes no existing payment.
--   * set_paid_on: the teacher corrects the day of a registered payment (and of its package and lessons).
--   * set_lesson_paid_on: the same for one lesson that was marked paid.
--   * buy_package_on: a paid package with the day it was paid.
--   * record_refund: money paid back; it stays in the history and counts minus on its own day.
-- =====================================================================
begin;
alter table public.payment_records add column if not exists refund boolean not null default false;
alter table public.payment_records add column if not exists refund_of uuid references public.payment_records(id) on delete set null;

create or replace function public.set_paid_on(p_record uuid, p_day date) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.payment_records;
begin
  select * into r from public.payment_records where id = p_record;
  if r.id is null or not public.is_student_teacher(r.student_id) then raise exception 'Not authorized'; end if;
  if p_day is null or p_day > current_date + 1 or p_day < date '2000-01-01' then raise exception 'Invalid date'; end if;
  update public.payment_records set paid_on = p_day where id = r.id;
  if r.refund then return; end if;
  update public.lesson_packages set paid_at = (p_day + time '12:00') at time zone 'UTC' where id = r.package_id;     -- noon: the same day in (almost) every time zone
  update public.lessons set payment_confirmed_at = (p_day + time '12:00') at time zone 'UTC' where payment_record_id = r.id and payment_status = 'paid';
end; $$;

create or replace function public.set_lesson_paid_on(p_lesson uuid, p_day date) returns void
language plpgsql security definer set search_path = '' as $$
declare l public.lessons;
begin
  select * into l from public.lessons where id = p_lesson;
  if l.id is null or not public.is_student_teacher(l.student_id) then raise exception 'Not authorized'; end if;
  if l.payment_status is distinct from 'paid' then raise exception 'Not paid'; end if;
  if l.payment_record_id is not null then perform public.set_paid_on(l.payment_record_id, p_day); return; end if;
  if p_day is null or p_day > current_date + 1 or p_day < date '2000-01-01' then raise exception 'Invalid date'; end if;
  update public.lessons set payment_confirmed_at = (p_day + time '12:00') at time zone 'UTC' where id = l.id;
end; $$;

create or replace function public.buy_package_on(p_student uuid, p_lessons int, p_minutes int, p_total_cents int, p_currency text, p_from timestamptz, p_paid_on date) returns integer
language plpgsql security definer set search_path = '' as $$
declare n int; rid uuid;
begin
  n := public.buy_package(p_student, p_lessons, p_minutes, p_total_cents, p_currency, p_from);                       -- checks who is asking
  select r.id into rid from public.payment_records r join public.lesson_packages p on p.id = r.package_id
   where r.student_id = p_student and r.voided_at is null and not r.refund and p.unit_minutes is not null order by r.created_at desc limit 1;
  perform public.set_paid_on(rid, p_paid_on);
  return n;
end; $$;

create or replace function public.record_refund(p_student uuid, p_amount_cents int, p_currency text, p_day date, p_note text, p_of uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare rid uuid; o public.payment_records;
begin
  if not public.is_student_teacher(p_student) then raise exception 'Not authorized'; end if;
  if p_amount_cents is null or p_amount_cents not between 1 and 100000000 or p_currency is null or p_currency !~ '^[A-Z]{3}$' then raise exception 'Invalid amount'; end if;
  if p_day is null or p_day > current_date + 1 or p_day < date '2000-01-01' then raise exception 'Invalid date'; end if;
  if p_of is not null then
    select * into o from public.payment_records where id = p_of for update;
    if o.id is null or o.student_id <> p_student or o.voided_at is not null or o.refund then raise exception 'Invalid payment'; end if;
    if o.amount_cents is not null and (o.currency <> p_currency
       or p_amount_cents + coalesce((select sum(x.amount_cents) from public.payment_records x where x.refund_of = o.id and x.voided_at is null), 0) > o.amount_cents) then raise exception 'Refund too high'; end if;
  end if;
  insert into public.payment_records(student_id, paid_on, amount_cents, currency, note, refund, refund_of)
  values (p_student, p_day, p_amount_cents, p_currency, nullif(left(coalesce(p_note, ''), 500), ''), true, p_of) returning id into rid;
  return rid;
end; $$;

/** v63, plus: refunds of a payment that is corrected are corrected with it. */
create or replace function public.void_payment(p_record uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.payment_records;
begin
  select * into r from public.payment_records where id = p_record;
  if r.id is null or not public.is_student_teacher(r.student_id) then raise exception 'Not authorized'; end if;
  if r.voided_at is not null then return; end if;
  update public.lessons set payment_status = 'open', payment_record_id = null, payment_confirmed_at = null, payment_confirmed_by = null where payment_record_id = r.id;
  if r.package_id is not null then
    delete from public.lesson_package_uses where package_id = r.package_id;
    delete from public.lesson_packages where id = r.package_id;
  end if;
  update public.payment_records set voided_at = now(), voided_by = (select auth.uid()) where (id = r.id or refund_of = r.id) and voided_at is null;
end; $$;

/** v63, same columns: a refund shows as a negative amount. */
create or replace function public.my_payment_history(sid uuid) returns table(id uuid, paid_on date, amount_cents int, currency text, lessons int, credit_lessons int, voided boolean)
language sql stable security definer set search_path = '' as $$
  select r.id, r.paid_on, case when r.refund then -r.amount_cents else r.amount_cents end, r.currency, (select count(*)::int from public.lessons l where l.payment_record_id = r.id), r.credit_lessons, r.voided_at is not null
  from public.payment_records r where r.student_id = sid and public.can_access_student(sid) order by r.paid_on desc, r.created_at desc limit 100;
$$;

revoke all on function public.set_paid_on(uuid, date), public.set_lesson_paid_on(uuid, date), public.buy_package_on(uuid, int, int, int, text, timestamptz, date), public.record_refund(uuid, int, text, date, text, uuid),
  public.void_payment(uuid), public.my_payment_history(uuid) from public, anon;
grant execute on function public.set_paid_on(uuid, date), public.set_lesson_paid_on(uuid, date), public.buy_package_on(uuid, int, int, int, text, timestamptz, date), public.record_refund(uuid, int, text, date, text, uuid),
  public.void_payment(uuid), public.my_payment_history(uuid) to authenticated;
commit;

-- Control: must say klaar = true
select to_regprocedure('public.record_refund(uuid,integer,text,date,text,uuid)') is not null and to_regprocedure('public.buy_package_on(uuid,integer,integer,integer,text,timestamptz,date)') is not null as klaar;
