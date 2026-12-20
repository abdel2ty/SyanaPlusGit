-- 016 · Referral & loyalty. Needs 011 (is_warranty).
--
-- Flow: every customer gets a short referral code. At intake the shop may type the code a NEW customer was sent with
-- (link_referral). When that customer's FIRST delivered ticket is delivered, the referrer and the referred customer each get
-- a reward worth shop_settings.reward_value (EGP, or points x point_value). Redeeming is a deliberate staff action
-- (redeem_reward) that lowers the ticket's price by writing a new APPROVED quotation version (amount - discount, discount + amount).
--
-- Money model: finalize_invoice (unchanged) reads the latest approved quotation, so revenue = the discounted price and
-- profit = revenue - costs, split by the usual percentage. In other words the reward discount is shared between you and the
-- shop in the same proportion as profit. To make the shop absorb it instead, that is a finalize_invoice change (README §18).
--
-- Abuse rules, all enforced in the database:
--  * one reward per referred customer: unique index reward_once (referred customer, beneficiary) for 'earn' rows;
--  * no self-referral: same customer id, or the same phone number (last 10 digits, so +20 and 0 forms are one phone);
--  * a code can only be linked to a customer with no tickets yet, and only once (referred_by never changes);
--  * the reward needs the referred customer's first delivered job to have revenue > 0 (a free job earns nothing);
--  * the balance is Σ reward_ledger.egp; rows are append-only (no update/delete grants); redeem rows carry an idempotency key.
--
-- Security: customers keeps its RLS; INSERT/UPDATE are narrowed to the four ordinary columns so a client can never
-- write referral_code or referred_by directly. reward_ledger is readable by the accountant role (owner implicitly), like the
-- other money tables. Customers read their own balance through track_reward(ref, token). All functions: security definer,
-- search_path = public; only track_reward is granted to anon.
begin;

alter table shop_settings
  add column if not exists reward_kind text not null default 'discount' check (reward_kind in ('discount', 'points')),
  add column if not exists reward_value numeric(12, 2) not null default 0 check (reward_value >= 0),   -- 0 = referral rewards are off
  add column if not exists point_value numeric(12, 2) not null default 1 check (point_value > 0);       -- EGP per point (points mode only)
grant update (reward_kind, reward_value, point_value) on shop_settings to authenticated;               -- owner_update policy still applies

alter table customers
  add column if not exists referral_code text unique,
  add column if not exists referred_by uuid references customers,
  add column if not exists referral_linked_at timestamptz;

create or replace function gen_referral_code() returns text language plpgsql volatile set search_path = public as $$
declare a constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; c text; i int;
begin
  loop
    c := '';
    for i in 1..6 loop c := c || substr(a, 1 + floor(random() * length(a))::int, 1); end loop;
    exit when not exists(select 1 from customers where referral_code = c);
  end loop;
  return c;
end $$;
create or replace function customer_referral_code() returns trigger language plpgsql security definer set search_path = public as $$
begin if new.referral_code is null then new.referral_code := gen_referral_code(); end if; return new; end $$;
revoke execute on function gen_referral_code(), customer_referral_code() from public, anon, authenticated;
drop trigger if exists t_bi_refcode on customers;
create trigger t_bi_refcode before insert on customers for each row execute function customer_referral_code();
-- Back-fill row by row, so every new code is checked against the ones just written.
do $$ declare r record; begin
  for r in select id from customers where referral_code is null loop
    update customers set referral_code = gen_referral_code() where id = r.id;
  end loop;
end $$;

-- Narrow the broad customers grants from 001 (the app only writes these four columns).
revoke insert, update on customers from authenticated;
grant insert (full_name, phone, email, notes), update (full_name, phone, email, notes) on customers to authenticated;

create table if not exists reward_ledger (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers,                -- whose balance this row changes
  kind text not null check (kind in ('earn', 'redeem')),
  egp numeric(12, 2) not null check ((kind = 'earn' and egp > 0) or (kind = 'redeem' and egp < 0)),
  from_customer_id uuid references customers,                    -- the referred customer (earn rows)
  role text check (role in ('referrer', 'referred')),
  ticket_id uuid references repair_tickets,
  note text, idempotency_key uuid unique,
  created_by uuid, created_at timestamptz not null default now()
);
create unique index if not exists reward_once on reward_ledger (from_customer_id, customer_id) where kind = 'earn';
create index if not exists reward_customer on reward_ledger (customer_id, created_at);
alter table reward_ledger enable row level security;
revoke all on reward_ledger from anon, authenticated;
grant select on reward_ledger to authenticated;
drop policy if exists reward_read on reward_ledger;
create policy reward_read on reward_ledger for select using (has_role('accountant'));

create or replace function last10(p text) returns text language sql immutable set search_path = public as $$
  select right(regexp_replace(coalesce(p, ''), '\D', '', 'g'), 10) $$;

-- Intake: link a NEW customer to the owner of a code.
create or replace function link_referral(p_customer uuid, p_code text) returns void
language plpgsql security definer set search_path = public as $$
declare c customers; r customers;
begin
  perform require_role('receptionist');
  select * into strict c from customers where id = p_customer for update;
  if c.referred_by is not null then raise exception 'already_referred'; end if;
  if exists(select 1 from repair_tickets where customer_id = c.id) then raise exception 'not_new_customer'; end if;
  select * into r from customers where referral_code = upper(trim(p_code));
  if not found then raise exception 'bad_code'; end if;
  if r.id = c.id or last10(r.phone) = last10(c.phone) then raise exception 'self_referral'; end if;
  update customers set referred_by = r.id, referral_linked_at = now() where id = c.id;
end $$;

-- Reward both sides when the referred customer's first job is delivered.
create or replace function reward_on_delivery() returns trigger language plpgsql security definer set search_path = public as $$
declare cu customers; rf customers; s shop_settings; amt numeric; rev numeric;
begin
  if new.is_warranty then return new; end if;
  select * into cu from customers where id = new.customer_id;
  if cu.referred_by is null then return new; end if;
  if exists(select 1 from repair_tickets where customer_id = new.customer_id and id <> new.id and status = 'delivered' and not is_warranty) then return new; end if;
  select revenue into rev from invoices where ticket_id = new.id;
  if coalesce(rev, 0) <= 0 then return new; end if;
  select * into s from shop_settings;
  if s.reward_value <= 0 then return new; end if;
  select * into rf from customers where id = cu.referred_by;
  if rf.id = cu.id or last10(rf.phone) = last10(cu.phone) then return new; end if;
  amt := case when s.reward_kind = 'points' then round(s.reward_value * s.point_value, 2) else s.reward_value end;
  insert into reward_ledger(customer_id, kind, egp, from_customer_id, role, ticket_id, note) values
    (rf.id, 'earn', amt, cu.id, 'referrer', new.id, 'مكافأة إحالة'),
    (cu.id, 'earn', amt, cu.id, 'referred', new.id, 'مكافأة أول جهاز بكود إحالة')
    on conflict do nothing;
  return new;
end $$;
revoke execute on function reward_on_delivery() from public, anon, authenticated;
drop trigger if exists t_au_reward on repair_tickets;
create trigger t_au_reward after update of status on repair_tickets for each row
  when (new.status = 'delivered' and old.status is distinct from 'delivered') execute function reward_on_delivery();

create or replace function reward_balance(p_customer uuid) returns numeric
language sql stable security definer set search_path = public as $$
  select case when is_staff() then coalesce(sum(egp), 0) end from reward_ledger where customer_id = p_customer $$;

-- Staff: use part of the balance as a discount on an open, not-yet-invoiced ticket whose price is approved.
create or replace function redeem_reward(p_ticket uuid, p_amount numeric, p_key uuid) returns void
language plpgsql security definer set search_path = public as $$
declare t repair_tickets; q quotations; bal numeric; paid numeric;
begin
  perform require_role('receptionist');
  if p_amount is null or round(p_amount, 2) <= 0 or p_key is null then raise exception 'bad_amount'; end if;
  p_amount := round(p_amount, 2);
  select * into strict t from repair_tickets where id = p_ticket for update;
  if exists(select 1 from reward_ledger where idempotency_key = p_key) then return; end if;
  if exists(select 1 from invoices where ticket_id = p_ticket) then raise exception 'ticket_invoiced'; end if;
  if t.status in ('delivered', 'cancelled') then raise exception 'ticket_closed'; end if;
  select * into q from quotations where ticket_id = p_ticket order by version desc limit 1;
  if q.status is distinct from 'approved' then raise exception 'quotation_not_approved'; end if;
  if p_amount > q.amount then raise exception 'discount_exceeds_price'; end if;
  perform 1 from customers where id = t.customer_id for update;          -- serialises two redemptions for the same customer
  select coalesce(sum(egp), 0) into bal from reward_ledger where customer_id = t.customer_id;
  if p_amount > bal then raise exception 'insufficient_reward'; end if;
  select coalesce(sum(amount), 0) into paid from payments where ticket_id = p_ticket;
  if q.amount - p_amount < paid then raise exception 'discount_below_paid'; end if;
  insert into quotations(ticket_id, version, amount, discount, status, decided_at)
    values (p_ticket, q.version + 1, q.amount - p_amount, q.discount + p_amount, 'approved', now());
  insert into reward_ledger(customer_id, kind, egp, ticket_id, note, idempotency_key, created_by)
    values (t.customer_id, 'redeem', -p_amount, p_ticket, 'خصم على الفاتورة', p_key, auth.uid());
end $$;

-- Customer page (ref + tracking token): code, balance, what a referral is worth, and whether a reward is still coming.
create or replace function track_reward(p_ref text, p_token uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare t repair_tickets; c customers; s shop_settings;
begin
  select * into t from repair_tickets where ref = p_ref and tracking_token = p_token;
  if not found then return json_build_object('ok', false, 'code', null, 'balance', 0, 'kind', null, 'value', 0, 'point_value', 1, 'redeemed_here', 0, 'waiting', false); end if;
  select * into c from customers where id = t.customer_id;
  select * into s from shop_settings;
  return json_build_object('ok', true, 'code', c.referral_code,
    'balance', (select coalesce(sum(egp), 0) from reward_ledger where customer_id = c.id),
    'kind', s.reward_kind, 'value', s.reward_value, 'point_value', s.point_value,
    'redeemed_here', (select coalesce(-sum(egp), 0) from reward_ledger where ticket_id = t.id and kind = 'redeem'),
    'waiting', c.referred_by is not null and not exists(select 1 from reward_ledger where from_customer_id = c.id and customer_id = c.id and kind = 'earn'));
end $$;

revoke execute on function link_referral(uuid, text), redeem_reward(uuid, numeric, uuid), reward_balance(uuid), last10(text) from public, anon;
grant execute on function link_referral(uuid, text), redeem_reward(uuid, numeric, uuid), reward_balance(uuid), last10(text) to authenticated;
revoke execute on function track_reward(text, uuid) from public;
grant execute on function track_reward(text, uuid) to anon, authenticated;
commit;
