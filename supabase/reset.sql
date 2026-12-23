-- DANGER: deletes EVERY table and ALL data (customers, tickets, money, everything). Take a backup first.
-- Login accounts (Supabase Auth) stay. Staff profiles are set aside so reset_restore_staff.sql can bring them back.
begin;
create schema if not exists reset_keep;
revoke all on schema reset_keep from public;
do $$ begin
  if to_regclass('public.profiles') is not null then
    drop table if exists reset_keep.profiles;
    create table reset_keep.profiles as select id, full_name, role::text as role, active from public.profiles;
  end if;
end $$;
drop schema public cascade;
create schema public;
grant usage on schema public to postgres, anon, authenticated, service_role;
grant all on schema public to postgres, service_role;
alter default privileges in schema public grant all on tables to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to postgres, anon, authenticated, service_role;
commit;
-- Now run migrations 001 to 019 in order, then reset_restore_staff.sql
