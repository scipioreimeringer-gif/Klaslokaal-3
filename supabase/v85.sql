-- v85: error reports from the app and the classroom, so the owner sees when something breaks for others.
-- Additive and idempotent. Every logged-in user may only ADD own reports; only an admin can read or delete them.
-- No lesson content: message, stack (shortened), page path and browser only. Old reports are removed after 30 days.
create table if not exists public.client_errors (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  source text not null default 'app' check (source in ('app', 'classroom')),
  path text check (char_length(path) <= 300),
  message text not null check (char_length(message) between 1 and 500),
  stack text check (char_length(stack) <= 2000),
  ua text check (char_length(ua) <= 300)
);
create index if not exists client_errors_created_idx on public.client_errors (created_at desc);
alter table public.client_errors enable row level security;

drop policy if exists client_errors_insert_own on public.client_errors;
create policy client_errors_insert_own on public.client_errors for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists client_errors_admin_read on public.client_errors;
create policy client_errors_admin_read on public.client_errors for select to authenticated
  using (public.is_admin());
drop policy if exists client_errors_admin_delete on public.client_errors;
create policy client_errors_admin_delete on public.client_errors for delete to authenticated
  using (public.is_admin());

-- keep the table small: when a report is added, reports older than 30 days are removed (no cron needed)
create or replace function public.client_errors_trim() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.client_errors where created_at < now() - interval '30 days';
  return null;
end $$;
revoke all on function public.client_errors_trim() from public;
drop trigger if exists client_errors_trim on public.client_errors;
create trigger client_errors_trim after insert on public.client_errors for each statement execute function public.client_errors_trim();

grant select, insert, delete on public.client_errors to authenticated;
