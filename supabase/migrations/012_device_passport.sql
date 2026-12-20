-- 012 · Device Passport: one permanent record per physical phone, built from the tickets you already have.
--
-- Identity: a device is the IMEI (digits only, 14-16 of them) when there is one, otherwise customer + brand + model.
-- A phone that is sold and later repaired for its new owner keeps its history (the passport follows the phone);
-- the passport's `customer_id` is always the CURRENT owner.
--
-- PRIVACY (the point of this migration):
--  * public_passport() returns brand/model, the last 4 IMEI digits, service dates, what was done, part and part quality,
--    warranty state, and before/after photos ONLY for jobs where show_in_gallery is true. It never returns
--    the customer's name, phone, address, full IMEI, prices, costs, profit, complaint, or any internal note.
--    It is also the only anon-reachable way to read `devices`: the table itself has RLS on and no anon policy at all.
--  * The URL secret is passport_token (random UUID, 122 bits). Invalid token, switched-off passport and unknown token
--    all return the identical JSON, so nobody can tell which tokens exist. Turning the passport off or rotating the token
--    is done by the current owner with the ticket's tracking token (set_passport_public), or by staff.
--  * track_passport() hands the passport token only to someone who holds the ref + tracking_token of a ticket of that
--    device AND whose ticket belongs to the device's current owner (an old tracking link cannot toggle a phone that was sold).
--  * Grants: security definer + `set search_path = public`; public_passport / track_passport / set_passport_public are the
--    only anon functions here; everything else is authenticated-only.
begin;

alter table repair_tickets
  add column if not exists part_tier text check (part_tier is null or part_tier in ('original', 'premium', 'standard')),
  add column if not exists part_used text check (part_used is null or char_length(part_used) <= 120);
-- Same column-grant style as `fault` (010): the existing t_upd/t_ins policies still require receptionist/technician.
grant insert (part_tier, part_used), update (part_tier, part_used) on repair_tickets to authenticated;

create table if not exists devices (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers,        -- current owner
  brand text not null, model text not null,
  imei text check (imei is null or imei ~ '^[0-9]{14,16}$'),
  passport_token uuid not null unique default gen_random_uuid(),
  passport_public boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index if not exists devices_imei_uq on devices (imei) where imei is not null;
create index if not exists devices_customer_idx on devices (customer_id);
alter table devices enable row level security;
revoke all on devices from anon, authenticated;
grant select on devices to authenticated;
drop policy if exists devices_read on devices;
create policy devices_read on devices for select using (is_staff());   -- staff only; no anon policy

alter table repair_tickets add column if not exists device_id uuid references devices;
create index if not exists tickets_device_idx on repair_tickets (device_id);

create or replace function norm_imei(s text) returns text language sql immutable set search_path = public as $$
  select case when length(d) between 14 and 16 then d end from (select regexp_replace(coalesce(s, ''), '\D', '', 'g') d) x $$;
create or replace function norm_txt(s text) returns text language sql immutable set search_path = public as $$
  select lower(regexp_replace(trim(coalesce(s, '')), '\s+', ' ', 'g')) $$;

-- Finds the device a ticket belongs to, or creates it. The advisory lock keeps two simultaneous intakes of the same phone from creating two devices.
create or replace function resolve_device(p_customer uuid, p_brand text, p_model text, p_imei text) returns uuid
language plpgsql security definer set search_path = public as $$
declare i text := norm_imei(p_imei); d uuid;
begin
  perform pg_advisory_xact_lock(hashtext('resolve_device'));
  if i is not null then
    select id into d from devices where imei = i;
    if found then
      update devices set customer_id = p_customer where id = d and customer_id <> p_customer;  -- changed hands
      return d;
    end if;
    -- recorded before without an IMEI (same customer, same model): adopt it and keep its history
    select id into d from devices where customer_id = p_customer and imei is null
      and norm_txt(brand) = norm_txt(p_brand) and norm_txt(model) = norm_txt(p_model) order by created_at desc limit 1;
    if found then update devices set imei = i where id = d; return d; end if;
    insert into devices(customer_id, brand, model, imei) values (p_customer, trim(p_brand), trim(p_model), i) returning id into d;
    return d;
  end if;
  select id into d from devices where customer_id = p_customer
    and norm_txt(brand) = norm_txt(p_brand) and norm_txt(model) = norm_txt(p_model) order by created_at desc limit 1;
  if found then return d; end if;
  insert into devices(customer_id, brand, model) values (p_customer, trim(p_brand), trim(p_model)) returning id into d;
  return d;
end $$;
revoke execute on function resolve_device(uuid, text, text, text) from public, anon, authenticated;

create or replace function ticket_device() returns trigger language plpgsql security definer set search_path = public as $$
begin new.device_id := resolve_device(new.customer_id, new.brand, new.model, new.imei); return new; end $$;
revoke execute on function ticket_device() from public, anon, authenticated;
drop trigger if exists t_bi_device on repair_tickets;
create trigger t_bi_device before insert on repair_tickets for each row execute function ticket_device();

-- Back-fill, oldest first so the newest ticket decides the current owner. Re-running it only touches tickets without a device.
do $$ declare r record; begin
  for r in select id, customer_id, brand, model, imei from repair_tickets where device_id is null order by received_at, id loop
    update repair_tickets set device_id = resolve_device(r.customer_id, r.brand, r.model, r.imei) where id = r.id;
  end loop;
end $$;

-- ---------- public side ----------
-- Customer (ref + tracking token): the state of their device's passport and the secret link token.
create or replace function track_passport(p_ref text, p_token uuid) returns json
language sql stable security definer set search_path = public as $$
  select coalesce((select json_build_object('ok', true, 'public', d.passport_public, 'token', d.passport_token,
      'repairs', (select count(*) from repair_tickets r where r.device_id = d.id and r.status = 'delivered'))
    from repair_tickets t join devices d on d.id = t.device_id
    where t.ref = p_ref and t.tracking_token = p_token and d.customer_id = t.customer_id),
    json_build_object('ok', false, 'public', null, 'token', null, 'repairs', 0)) $$;

-- Customer: switch the public passport on/off, and optionally rotate the link (kills links already shared).
create or replace function set_passport_public(p_ref text, p_token uuid, p_on boolean, p_rotate boolean default false) returns json
language plpgsql security definer set search_path = public as $$
declare d devices;
begin
  select dv.* into d from repair_tickets t join devices dv on dv.id = t.device_id
    where t.ref = p_ref and t.tracking_token = p_token and dv.customer_id = t.customer_id for update of dv;
  if found then
    update devices set passport_public = coalesce(p_on, passport_public),
      passport_token = case when coalesce(p_rotate, false) then gen_random_uuid() else passport_token end where id = d.id;
  end if;
  return track_passport(p_ref, p_token);
end $$;

-- Anyone with the passport link (a buyer). Constant shape on failure.
create or replace function public_passport(p_token uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare d devices; soon int;
begin
  select * into d from devices where passport_token = p_token and passport_public;
  if not found then return json_build_object('ok', false, 'device', null, 'since', null, 'repairs', '[]'::json); end if;
  select warranty_soon_days into soon from shop_settings;
  return json_build_object('ok', true,
    'device', json_build_object('brand', d.brand, 'model', d.model, 'imei_last4', right(d.imei, 4)),
    'since', (select min(r.received_at) from repair_tickets r where r.device_id = d.id and r.status = 'delivered'),
    'repairs', coalesce((select json_agg(json_build_object(
        'done_at', x.done_at, 'fault', x.fault, 'work', x.work_done, 'part', x.part_used, 'tier', x.part_tier,
        'followup', x.is_warranty,
        'before', case when x.show_in_gallery then x.photo_before end, 'after', case when x.show_in_gallery then x.photo_after end,
        'warranty', json_build_object('state', warranty_state(x.warranty_days, x.warranty_ends, x.warranty_void, coalesce(soon, 14)),
                                      'days', x.warranty_days, 'ends_at', x.warranty_ends)) order by x.done_at desc)
      from (select r.*, coalesce((select max(h.changed_at) from status_history h where h.ticket_id = r.id and h.to_status = 'delivered'), r.received_at) as done_at
            from repair_tickets r where r.device_id = d.id and r.status = 'delivered') x), '[]'::json));
end $$;

-- Staff: switch a passport on/off from the ticket page.
create or replace function set_device_passport(p_device uuid, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform require_role('receptionist');
  update devices set passport_public = coalesce(p_on, passport_public) where id = p_device;
  if not found then raise exception 'device_not_found'; end if;
end $$;

revoke execute on function set_device_passport(uuid, boolean) from public, anon;
grant execute on function set_device_passport(uuid, boolean) to authenticated;
revoke execute on function track_passport(text, uuid), set_passport_public(text, uuid, boolean, boolean), public_passport(uuid) from public;
grant execute on function track_passport(text, uuid), set_passport_public(text, uuid, boolean, boolean), public_passport(uuid) to anon, authenticated;
revoke execute on function norm_imei(text), norm_txt(text) from public, anon;
grant execute on function norm_imei(text), norm_txt(text) to authenticated;
commit;
