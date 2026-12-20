-- 011 · Warranty: a countdown that starts at delivery, a one-tap claim, and a zero-price follow-up ticket.
--
-- Rules (also in README §20):
--  * The warranty starts by itself when a ticket becomes 'delivered' (trigger t_bu_warranty). Nothing is back-filled:
--    tickets delivered before this migration have no warranty, because no warranty was ever promised on them.
--  * Duration = the ticket's own warranty_days, else the per-fault default (warranty_defaults), else the shop default
--    (shop_settings.warranty_days). A default of 0 means "no warranty" until the owner sets one in Settings.
--  * Cover text is whatever the owner writes in shop_settings.warranty_cover. The app invents no other terms.
--  * A warranty follow-up (is_warranty = true) never starts a new warranty: the original one keeps running.
--  * Money: the follow-up has an approved quotation of 0, so finalize_invoice (unchanged) produces revenue 0 and
--    profit = -costs. It shows up under "فين بخسر؟" and adds nothing to revenue. Nothing in the money model changes.
--
-- Security model for everything below:
--  * Tables: RLS on, all rights revoked from anon/authenticated, then only SELECT for staff. Writes go through
--    security definer functions that call require_role(...) (same approach as 001/009).
--  * Every function is `security definer` with `set search_path = public` (no search_path hijacking), then
--    `revoke ... from public, anon` and an explicit grant. Only claim_warranty and track_warranty are granted to anon.
--  * Public functions need the unguessable tracking_token (122 random bits) AND the reference. Every failure
--    returns the same JSON shape ({ok:false,state:'unavailable'}) so a wrong token cannot be told from a wrong ref.
begin;

alter table shop_settings
  add column if not exists warranty_days int not null default 0 check (warranty_days between 0 and 3650),
  add column if not exists warranty_soon_days int not null default 14 check (warranty_soon_days between 1 and 365),
  add column if not exists warranty_cover text not null default 'نفس العطل ونفس القطعة'
    check (char_length(trim(warranty_cover)) between 1 and 200);
-- shop_settings is readable by anon (003), so only non-sensitive values may live in it. These three are shown to customers anyway.
-- Update stays owner-only through the existing owner_update policy.
grant update (warranty_days, warranty_soon_days, warranty_cover) on shop_settings to authenticated;

-- The fault slugs the shop knows (same list as the fault_known check in 010). Add a slug here AND in 010's constraint when you add a fault.
create or replace function is_known_fault(f text) returns boolean language sql immutable set search_path = public as $$
  select f = any(array['screen','battery','charging','water','power','sound','mic','camera','selfie','buttons','sim',
    'network','vibration','wireless','body','software','bootloop','lock','data','virus']) $$;
grant execute on function is_known_fault(text) to anon, authenticated; -- harmless: returns true/false for a string

-- Per-repair-type default (for example battery 180 days, screen 90). Optional.
create table if not exists warranty_defaults (
  fault text primary key check (is_known_fault(fault)),
  days int not null check (days between 0 and 3650)
);
alter table warranty_defaults enable row level security;
revoke all on warranty_defaults from anon, authenticated;
grant select on warranty_defaults to authenticated;
drop policy if exists wd_read on warranty_defaults;
create policy wd_read on warranty_defaults for select using (is_staff());

alter table repair_tickets
  add column if not exists warranty_days int check (warranty_days between 0 and 3650),
  add column if not exists warranty_start timestamptz,
  add column if not exists warranty_ends timestamptz,
  add column if not exists warranty_void boolean not null default false,
  add column if not exists warranty_void_reason text check (warranty_void_reason is null or char_length(warranty_void_reason) <= 200),
  add column if not exists is_warranty boolean not null default false;
-- No column grants for these on purpose: they change only through the functions below and the delivery trigger.

-- 'none' | 'active' | 'soon' | 'expired' | 'void'   (the client mirrors this in lib/warranty.ts)
create or replace function warranty_state(p_days int, p_ends timestamptz, p_void boolean, p_soon int default 14) returns text
language sql stable set search_path = public as $$
  select case when coalesce(p_days, 0) = 0 or p_ends is null then 'none'
    when p_void then 'void'
    when p_ends <= now() then 'expired'
    when p_ends <= now() + make_interval(days => p_soon) then 'soon'
    else 'active' end $$;
revoke execute on function warranty_state(int, timestamptz, boolean, int) from public, anon;
grant execute on function warranty_state(int, timestamptz, boolean, int) to authenticated;

-- Starts the warranty at delivery. BEFORE UPDATE so it can fill NEW; fires only when `status` is in the UPDATE's SET list.
create or replace function warranty_on_delivery() returns trigger language plpgsql security definer set search_path = public as $$
declare d int;
begin
  if new.status = 'delivered' and old.status is distinct from 'delivered' then
    if new.is_warranty then d := 0;
    else d := coalesce(new.warranty_days, (select days from warranty_defaults where fault = new.fault),
                       (select warranty_days from shop_settings), 0);
    end if;
    new.warranty_days := d;
    if d > 0 then new.warranty_start := now(); new.warranty_ends := now() + make_interval(days => d); end if;
  end if;
  return new;
end $$;
revoke execute on function warranty_on_delivery() from public, anon, authenticated;
drop trigger if exists t_bu_warranty on repair_tickets;
create trigger t_bu_warranty before update of status on repair_tickets for each row execute function warranty_on_delivery();

-- Owner/staff: set (or, after delivery, extend) the duration of one ticket.
create or replace function set_warranty_days(p_ticket uuid, p_days int) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform require_role('receptionist', 'technician');
  if p_days is null or p_days < 0 or p_days > 3650 then raise exception 'bad_days'; end if;
  perform 1 from repair_tickets where id = p_ticket for update;
  if not found then raise exception 'ticket_not_found'; end if;
  update repair_tickets set warranty_days = p_days,
    warranty_start = case when status = 'delivered' and p_days > 0 then coalesce(warranty_start, now()) else warranty_start end,
    warranty_ends  = case when status = 'delivered' and p_days > 0 then coalesce(warranty_start, now()) + make_interval(days => p_days)
                          when status = 'delivered' then null else warranty_ends end
  where id = p_ticket;
end $$;

-- Owner/staff: cancel (or restore) a warranty, for example after water damage or a broken seal. The reason stays internal.
create or replace function set_warranty_void(p_ticket uuid, p_void boolean, p_reason text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform require_role('receptionist', 'technician');
  perform 1 from repair_tickets where id = p_ticket and coalesce(warranty_days, 0) > 0 for update;
  if not found then raise exception 'no_warranty'; end if;
  update repair_tickets set warranty_void = coalesce(p_void, false),
    warranty_void_reason = case when coalesce(p_void, false) then left(nullif(trim(p_reason), ''), 200) end
  where id = p_ticket;
end $$;

-- Owner only: per-fault default duration. p_days null removes the row.
create or replace function set_warranty_default(p_fault text, p_days int) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform require_role('owner');
  if not is_known_fault(p_fault) then raise exception 'bad_fault'; end if;
  if p_days is null then delete from warranty_defaults where fault = p_fault; return; end if;
  if p_days < 0 or p_days > 3650 then raise exception 'bad_days'; end if;
  insert into warranty_defaults(fault, days) values (p_fault, p_days)
    on conflict (fault) do update set days = excluded.days;
end $$;

create table if not exists warranty_claims (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references repair_tickets,      -- the ORIGINAL repair that is under warranty
  claim_ticket_id uuid references repair_tickets,         -- the zero-price follow-up, once accepted
  source text not null default 'customer' check (source in ('customer', 'shop')),
  note text check (note is null or char_length(note) <= 300),
  status text not null default 'new' check (status in ('new', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  decided_at timestamptz, decided_by uuid
);
-- One open claim per repair: repeated taps (or a hostile client) cannot fill the table.
create unique index if not exists warranty_one_open on warranty_claims (ticket_id) where status = 'new';
create index if not exists warranty_claims_status on warranty_claims (status, created_at);
alter table warranty_claims enable row level security;
revoke all on warranty_claims from anon, authenticated;
grant select on warranty_claims to authenticated;
drop policy if exists claims_read on warranty_claims;
create policy claims_read on warranty_claims for select using (is_staff());

-- Customer: "عندي نفس المشكلة تاني". Needs ref + token. Same JSON shape for every outcome.
create or replace function claim_warranty(p_ref text, p_token uuid, p_note text default null) returns json
language plpgsql security definer set search_path = public as $$
declare t repair_tickets; st text;
begin
  select * into t from repair_tickets where ref = p_ref and tracking_token = p_token;
  if not found or t.is_warranty or t.status <> 'delivered' then return json_build_object('ok', false, 'state', 'unavailable'); end if;
  st := warranty_state(t.warranty_days, t.warranty_ends, t.warranty_void, coalesce((select warranty_soon_days from shop_settings), 14));
  if st not in ('active', 'soon') then return json_build_object('ok', false, 'state', st); end if;
  insert into warranty_claims(ticket_id, note) values (t.id, left(nullif(trim(p_note), ''), 300))
    on conflict (ticket_id) where status = 'new' do nothing;
  return json_build_object('ok', true, 'state', 'open');
end $$;

-- Customer page: countdown data. Contains no names, phones, money or internal notes.
create or replace function track_warranty(p_ref text, p_token uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare t repair_tickets; b repair_tickets; s shop_settings; st text; d int;
begin
  select * into t from repair_tickets where ref = p_ref and tracking_token = p_token;
  if not found then return json_build_object('ok', false, 'state', 'unavailable'); end if;
  select * into s from shop_settings;
  select * into b from repair_tickets where id = coalesce(case when t.is_warranty then t.parent_ticket_id end, t.id);
  st := warranty_state(b.warranty_days, b.warranty_ends, b.warranty_void, s.warranty_soon_days);
  if b.status <> 'delivered' and not t.is_warranty then
    -- not delivered yet: tell the customer what will start at delivery (only if a duration is configured)
    d := coalesce(b.warranty_days, (select days from warranty_defaults where fault = b.fault), s.warranty_days, 0);
    return json_build_object('ok', true, 'state', case when d > 0 and b.status <> 'cancelled' then 'pending' else 'none' end,
      'days', d, 'ends_at', null, 'soon_days', s.warranty_soon_days, 'cover', s.warranty_cover, 'followup', false, 'claim', null);
  end if;
  return json_build_object('ok', true, 'state', st, 'days', b.warranty_days, 'ends_at', b.warranty_ends,
    'soon_days', s.warranty_soon_days, 'cover', s.warranty_cover, 'followup', t.is_warranty,
    'claim', (select c.status from warranty_claims c where c.ticket_id = b.id order by c.created_at desc limit 1));
end $$;

-- Staff: accept a claim (or register a walk-in one with p_claim = null) and open the zero-price follow-up ticket.
create or replace function create_warranty_ticket(p_ticket uuid, p_claim uuid default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare t repair_tickets; c warranty_claims; n uuid;
begin
  perform require_role('receptionist');
  select * into strict t from repair_tickets where id = p_ticket for update;
  if t.is_warranty or t.status <> 'delivered' or coalesce(t.warranty_days, 0) = 0 then raise exception 'no_warranty'; end if;
  if t.warranty_void then raise exception 'warranty_void'; end if;
  if p_claim is not null then
    select * into strict c from warranty_claims where id = p_claim and ticket_id = p_ticket for update;
    if c.status <> 'new' then raise exception 'claim_closed'; end if;
  end if;
  -- the normal ticket triggers run: status 'received', profit-split snapshot, short number (and the device link from 012)
  insert into repair_tickets(customer_id, parent_ticket_id, brand, model, imei, complaint, condition_in, accessories,
                             priority, fault, public_work, is_warranty, warranty_days)
    values (t.customer_id, t.id, t.brand, t.model, t.imei, 'ضمان: ' || coalesce(nullif(c.note, ''), t.complaint),
            null, null, 1, t.fault, 'ضمان', true, 0)
    returning id into n;
  insert into quotations(ticket_id, version, amount, discount, status, decided_at) values (n, 1, 0, 0, 'approved', now());
  if p_claim is null then
    insert into warranty_claims(ticket_id, claim_ticket_id, source, status, decided_at, decided_by)
      values (p_ticket, n, 'shop', 'accepted', now(), auth.uid());
  else
    update warranty_claims set status = 'accepted', claim_ticket_id = n, decided_at = now(), decided_by = auth.uid() where id = p_claim;
  end if;
  return n;
end $$;

create or replace function reject_warranty_claim(p_claim uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform require_role('receptionist');
  update warranty_claims set status = 'rejected', decided_at = now(), decided_by = auth.uid() where id = p_claim and status = 'new';
  if not found then raise exception 'claim_closed'; end if;
end $$;

-- Phone notification for the shop (same pattern as 007; any failure is swallowed so a claim is never lost).
create or replace function push_on_claim() returns trigger language plpgsql security definer set search_path = public as $$
declare c push_config; subs jsonb; device text;
begin
  select * into c from push_config;
  select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)) into subs
    from push_subs s join profiles p on p.id = s.user_id and p.active;
  if c.url is null or subs is null then return new; end if;
  select brand || ' ' || model into device from repair_tickets where id = new.ticket_id;
  perform net.http_post(url := c.url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', c.secret),
    body := jsonb_build_object('subs', subs, 'tag', new.id, 'data', '/tickets/' || new.ticket_id,
      'title', 'طلب ضمان جديد', 'body', device));
  return new;
exception when others then return new;
end $$;
revoke execute on function push_on_claim() from public, anon, authenticated;
drop trigger if exists t_claim_push on warranty_claims;
create trigger t_claim_push after insert on warranty_claims for each row when (new.source = 'customer') execute function push_on_claim();

revoke execute on function set_warranty_days(uuid, int), set_warranty_void(uuid, boolean, text), set_warranty_default(text, int),
  create_warranty_ticket(uuid, uuid), reject_warranty_claim(uuid) from public, anon;
grant execute on function set_warranty_days(uuid, int), set_warranty_void(uuid, boolean, text), set_warranty_default(text, int),
  create_warranty_ticket(uuid, uuid), reject_warranty_claim(uuid) to authenticated;
revoke execute on function claim_warranty(text, uuid, text), track_warranty(text, uuid) from public;
grant execute on function claim_warranty(text, uuid, text), track_warranty(text, uuid) to anon, authenticated;
commit;
