-- Run after 001..019: gives your existing logins their roles back.
insert into public.profiles (id, full_name, role, active)
select id, full_name, role::app_role, active from reset_keep.profiles on conflict (id) do nothing;
drop schema reset_keep cascade;
