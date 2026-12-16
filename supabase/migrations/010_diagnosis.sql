-- Diagnosis: the technician picks the fault, the customer sees it on the 3D phone (lib/diagnosis.ts).
begin;
alter table repair_tickets add column if not exists fault text;
alter table repair_tickets drop constraint if exists fault_known;
alter table repair_tickets add constraint fault_known check (fault is null or fault in ('screen', 'battery', 'charging', 'water', 'power', 'sound', 'mic', 'camera', 'selfie', 'buttons', 'sim', 'network', 'vibration', 'wireless', 'body', 'software', 'bootloop', 'lock', 'data', 'virus'));
grant insert (fault), update (fault) on repair_tickets to authenticated;

-- Public queue: add the fault slug (nothing private: it is only a label such as 'screen').
drop function if exists public_queue();
create function public_queue() returns table(ref text, no int, device text, work text, status repair_status,
  received_at timestamptz, price numeric, turn bigint, fault text)
language sql stable security definer set search_path = public as $$
  select t.ref, t.no, t.brand||' '||t.model, t.public_work, t.status, t.received_at,
    (select q.amount from quotations q where q.ticket_id = t.id order by q.version desc limit 1),
    case when t.status <> 'ready' then
      row_number() over (partition by t.status = 'ready' order by t.priority, t.received_at) end,
    t.fault
  from repair_tickets t where t.status not in ('delivered','cancelled')
  order by t.status = 'ready', t.priority, t.received_at $$;
revoke execute on function public_queue() from public;
grant execute on function public_queue() to anon, authenticated;

create or replace function track_repair(p_ref text, p_token uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('ref',t.ref,'no',t.no,'device',t.brand||' '||t.model,'status',t.status,'fault',t.fault,
    'received_at',t.received_at,'expected_at',t.expected_at,
    'quotation',(select json_build_object('id',id,'amount',amount,'status',status)
       from quotations where ticket_id=t.id order by version desc limit 1),
    'paid',(select coalesce(sum(amount),0) from payments where ticket_id=t.id),
    'timeline',(select json_agg(json_build_object('status',to_status,'at',changed_at) order by id)
       from status_history where ticket_id=t.id))
  from repair_tickets t where t.ref=p_ref and t.tracking_token=p_token $$;
commit;
