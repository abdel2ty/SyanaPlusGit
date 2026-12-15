-- تكلفة القطعة على الجهاز مباشرة (من غير ما تعدي على المخزن) + إلغاء سطر تكلفة غلط.
-- الربح = السعر للعميل - كل التكاليف، وبعدها بيتقسم بينك وبين المحل (finalize_invoice).
alter table ticket_costs
  add column if not exists idempotency_key uuid unique,
  add column if not exists reverses uuid unique references ticket_costs,
  add column if not exists created_by uuid;

create function add_ticket_cost(p_ticket uuid, p_description text, p_amount numeric, p_key uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform require_role('accountant','receptionist','technician');
  if p_amount is null or p_amount <= 0 then raise exception 'bad_amount'; end if;
  if p_description is null or length(trim(p_description)) = 0 then raise exception 'description_required'; end if;
  perform 1 from repair_tickets where id = p_ticket for update;
  if not found then raise exception 'ticket_not_found'; end if;
  if exists(select 1 from invoices where ticket_id = p_ticket) then raise exception 'ticket_invoiced'; end if;
  if exists(select 1 from ticket_costs where idempotency_key = p_key) then return; end if;
  insert into ticket_costs(ticket_id, description, amount, idempotency_key, created_by)
    values (p_ticket, trim(p_description), round(p_amount, 2), p_key, auth.uid());
end $$;

-- الإلغاء بيتسجل سطر بالسالب (مش بيتمسح حاجة) فالسجل يفضل واضح.
create function remove_ticket_cost(p_cost uuid, p_key uuid)
returns void language plpgsql security definer set search_path = public as $$
declare c ticket_costs;
begin
  perform require_role('accountant','receptionist','technician');
  select * into strict c from ticket_costs where id = p_cost;
  perform 1 from repair_tickets where id = c.ticket_id for update;
  if exists(select 1 from invoices where ticket_id = c.ticket_id) then raise exception 'ticket_invoiced'; end if;
  if exists(select 1 from ticket_costs where idempotency_key = p_key) then return; end if;
  if c.amount <= 0 or exists(select 1 from ticket_costs where reverses = c.id) then raise exception 'already_removed'; end if;
  insert into ticket_costs(ticket_id, description, amount, idempotency_key, reverses, created_by)
    values (c.ticket_id, 'إلغاء: ' || c.description, -c.amount, p_key, c.id, auth.uid());
end $$;

revoke execute on function add_ticket_cost(uuid, text, numeric, uuid) from public, anon;
revoke execute on function remove_ticket_cost(uuid, uuid) from public, anon;
grant execute on function add_ticket_cost(uuid, text, numeric, uuid) to authenticated;
grant execute on function remove_ticket_cost(uuid, uuid) to authenticated;
