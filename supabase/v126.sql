-- =====================================================================
-- Lingavio v126 — what a Preply lesson earns, in the owner's own agenda.
--
-- One small table with the teacher's own prices: per Preply student (from a date on), or for one lesson (own price or
-- "trial lesson" = 0). Lingavio takes the commission off itself. Private to the owner (RLS); nothing goes to Google or Preply.
-- Run ONCE in the Supabase SQL Editor AFTER v124.sql. ADDITIVE: one new table, two new functions. No existing data is
-- read, changed or removed. Idempotent: safe to run twice.
-- =====================================================================
create table if not exists public.preply_prices (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  student text not null default '' check (length(student) <= 200),            -- name as in the Preply title, lower case ('' = one lesson)
  external_id text not null default '' check (length(external_id) <= 1100),   -- Google event id of one lesson ('' = the student's price)
  valid_from timestamptz not null default 'epoch',
  price_cents int check (price_cents between 0 and 10000000),                 -- price on Preply, before commission
  minutes int not null default 50 check (minutes between 1 and 1440),         -- for a lesson of this length
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  fee_pct numeric(5,2) not null default 18 check (fee_pct between 0 and 100),
  trial boolean,
  updated_at timestamptz not null default now(),
  check ((student = '') <> (external_id = '')),
  unique (owner_id, student, external_id, valid_from)
);
alter table public.preply_prices enable row level security;
drop policy if exists preply_prices_own on public.preply_prices;
create policy preply_prices_own on public.preply_prices for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
revoke all on public.preply_prices from public, anon;
grant select, insert, update, delete on public.preply_prices to authenticated;

/** p_scope: 'all' = every lesson of this student · 'from' = this lesson and later ones · 'one' = only this lesson.
 *  Runs with the caller's own rights (RLS: own prices only). */
create or replace function public.set_preply_price(p_scope text, p_student text, p_external text, p_start timestamptz, p_price int, p_minutes int, p_currency text, p_fee numeric) returns void
language plpgsql security invoker set search_path = '' as $$
declare me uuid := (select auth.uid()); s text := lower(btrim(coalesce(p_student, ''))); since timestamptz := case when p_scope = 'all' then 'epoch'::timestamptz else p_start end;
begin
  if me is null then raise exception 'Not authorized'; end if;
  if p_price is null or coalesce(p_scope, '') not in ('all', 'from', 'one') or (since is null and p_scope <> 'one') then raise exception 'Invalid price'; end if;
  if p_scope = 'one' then
    insert into public.preply_prices as x (owner_id, external_id, price_cents, minutes, currency, fee_pct, trial) values (me, p_external, p_price, p_minutes, p_currency, p_fee, false)
    on conflict (owner_id, student, external_id, valid_from) do update set price_cents = excluded.price_cents, minutes = excluded.minutes, currency = excluded.currency,
      fee_pct = excluded.fee_pct, trial = false, updated_at = now();
    return;
  end if;
  delete from public.preply_prices x where x.owner_id = me and x.student = s and x.external_id = '' and x.valid_from > since;   -- replaced by this price
  insert into public.preply_prices as x (owner_id, student, valid_from, price_cents, minutes, currency, fee_pct) values (me, s, since, p_price, p_minutes, p_currency, p_fee)
  on conflict (owner_id, student, external_id, valid_from) do update set price_cents = excluded.price_cents, minutes = excluded.minutes, currency = excluded.currency,
    fee_pct = excluded.fee_pct, updated_at = now();
  update public.preply_prices x set price_cents = null, updated_at = now() where x.owner_id = me and x.external_id = p_external and p_external <> '';
end; $$;

create or replace function public.set_preply_trial(p_external text, p_trial boolean) returns void
language sql security invoker set search_path = '' as $$
  insert into public.preply_prices as x (owner_id, external_id, trial) values ((select auth.uid()), p_external, p_trial)
  on conflict (owner_id, student, external_id, valid_from) do update set trial = excluded.trial, updated_at = now();
$$;
revoke all on function public.set_preply_price(text, text, text, timestamptz, int, int, text, numeric) from public, anon;
revoke all on function public.set_preply_trial(text, boolean) from public, anon;
grant execute on function public.set_preply_price(text, text, text, timestamptz, int, int, text, numeric) to authenticated;
grant execute on function public.set_preply_trial(text, boolean) to authenticated;
