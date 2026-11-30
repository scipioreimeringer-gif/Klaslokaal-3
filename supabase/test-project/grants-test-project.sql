-- TeachyRooms TEST PROJECT: give the API roles the same standard table privileges that older Supabase projects
-- (like production) have by default. New projects no longer grant these automatically for tables created in the SQL
-- Editor ("permission denied for table …"). Row Level Security still decides which ROWS each user may see.
-- Functions are left as the migrations defined them (their own revoke/grant rules stay intact).
-- Safe: it only runs in the test project (the fictional test teacher must exist) and can run twice.
do $$ begin
  if not exists (select 1 from auth.users where email = 'docent@teachyrooms.test') then
    raise exception 'Not the TeachyRooms test project: nothing was changed.';
  end if;
end $$;
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to anon, authenticated, service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated, service_role;
alter default privileges in schema public grant usage, select on sequences to anon, authenticated, service_role;
select count(*) as tables_with_api_access from information_schema.role_table_grants
 where grantee = 'authenticated' and table_schema = 'public' and privilege_type = 'SELECT';
