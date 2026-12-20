-- 014 · Maintenance reminders. Nothing is ever sent automatically: delivery schedules a row, the shop sees it on the
-- day it is due ("تذكيرات النهارده"), and taps a wa.me link. This migration only stores who is due and what happened.
--
-- Needs 011 (is_known_fault, is_warranty).
--
-- Rules:
--  * When a ticket becomes 'delivered', a reminder is created if its fault (the diagnosis chosen on the ticket) has an
--    enabled rule in reminder_rules. No fault chosen = no reminder. Warranty follow-ups never create one. Old deliveries are not back-filled.
--  * due_on is a Cairo calendar date (delivery day + the rule's days).
--  * "Returned" is not stored: the app derives it (the same customer got a new ticket within 14 days of the tap on «تم»).
--
-- Security: all three tables follow the usual pattern: RLS on, staff SELECT only, writes through security definer
-- functions with require_role and `set search_path = public`. Nothing here is reachable by anon.
begin;

create table if not exists reminder_rules (
  fault text primary key check (is_known_fault(fault)),
  days int not null check (days between 1 and 730),
  enabled boolean not null default true
);
-- Starting points that match the examples in the brief; the owner edits or switches them off in Settings.
insert into reminder_rules(fault, days) values ('battery', 180), ('water', 30), ('screen', 7) on conflict (fault) do nothing;

create table if not exists reminders (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null unique references repair_tickets,
  customer_id uuid not null references customers,
  fault text not null,
  due_on date not null,
  status text not null default 'pending' check (status in ('pending', 'done', 'skipped')),
  snoozes int not null default 0,
  handled_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists reminders_due on reminders (status, due_on);

do $$ declare r text; begin
  foreach r in array array['reminder_rules', 'reminders'] loop
    execute format('alter table %I enable row level security', r);
    execute format('revoke all on %I from anon, authenticated', r);
    execute format('grant select on %I to authenticated', r);
    execute format('drop policy if exists staff_read on %I', r);
    execute format('create policy staff_read on %I for select using (is_staff())', r);
  end loop;
end $$;

create or replace function reminder_on_delivery() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.is_warranty or new.fault is null then return new; end if;
  insert into reminders(ticket_id, customer_id, fault, due_on)
    select new.id, new.customer_id, new.fault, (now() at time zone 'Africa/Cairo')::date + r.days
    from reminder_rules r where r.fault = new.fault and r.enabled
    on conflict (ticket_id) do nothing;
  return new;
end $$;
revoke execute on function reminder_on_delivery() from public, anon, authenticated;
drop trigger if exists t_au_reminder on repair_tickets;
create trigger t_au_reminder after update of status on repair_tickets for each row
  when (new.status = 'delivered' and old.status is distinct from 'delivered') execute function reminder_on_delivery();

-- Owner: change how long after delivery a repair type is reminded, or switch it off. p_days null deletes the rule.
create or replace function set_reminder_rule(p_fault text, p_days int, p_enabled boolean default true) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform require_role('owner');
  if not is_known_fault(p_fault) then raise exception 'bad_fault'; end if;
  if p_days is null then delete from reminder_rules where fault = p_fault; return; end if;
  if p_days < 1 or p_days > 730 then raise exception 'bad_days'; end if;
  insert into reminder_rules(fault, days, enabled) values (p_fault, p_days, coalesce(p_enabled, true))
    on conflict (fault) do update set days = excluded.days, enabled = excluded.enabled;
end $$;

-- Staff: «تم» (you sent it), «لاحقًا» (push it p_days forward), «متفعش» (never remind this one).
create or replace function mark_reminder(p_id uuid, p_action text, p_days int default 3) returns void
language plpgsql security definer set search_path = public as $$
declare r reminders;
begin
  perform require_role('receptionist', 'technician');
  select * into strict r from reminders where id = p_id for update;
  if r.status <> 'pending' then raise exception 'reminder_closed'; end if;
  if p_action = 'done' then update reminders set status = 'done', handled_at = now() where id = p_id;
  elsif p_action = 'skip' then update reminders set status = 'skipped', handled_at = now() where id = p_id;
  elsif p_action = 'later' then
    if p_days is null or p_days < 1 or p_days > 60 then raise exception 'bad_days'; end if;
    update reminders set due_on = (now() at time zone 'Africa/Cairo')::date + p_days, snoozes = snoozes + 1 where id = p_id;
  else raise exception 'bad_action'; end if;
end $$;

revoke execute on function set_reminder_rule(text, int, boolean), mark_reminder(uuid, text, int) from public, anon;
grant execute on function set_reminder_rule(text, int, boolean), mark_reminder(uuid, text, int) to authenticated;
commit;
