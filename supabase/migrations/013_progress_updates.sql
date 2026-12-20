-- 013 · Progress updates: a one-line note + up to 3 photos attached to the step a device is at.
-- Photos are only https links (Cloudinary), exactly like before/after (006): nothing is stored in Supabase.
--
-- Security:
--  * ticket_updates: RLS on, SELECT for staff only, no direct writes. add_ticket_update / delete_ticket_update
--    (security definer, search_path = public, require_role) are the only way in.
--  * The customer reads them through track_updates(ref, token): both are required; a wrong pair returns {ok:false,updates:[]}
--    (same shape as a ticket without updates, so nothing leaks). The text is what the shop wrote for the customer:
--    the composer says so, and no internal field is joined in.
begin;

create or replace function all_https(a text[]) returns boolean language sql immutable set search_path = public as $$
  select coalesce(bool_and(u ~* '^https://[^[:space:]]+$' and char_length(u) <= 600), true) from unnest(a) u $$;
grant execute on function all_https(text[]) to anon, authenticated;

create table if not exists ticket_updates (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references repair_tickets on delete cascade,
  at_status repair_status not null,                         -- the step the device was at
  note text not null check (char_length(trim(note)) between 1 and 200),
  photos text[] not null default '{}' check (cardinality(photos) <= 3 and all_https(photos)),
  idempotency_key uuid unique,
  created_by uuid, created_at timestamptz not null default now()
);
create index if not exists ticket_updates_ticket on ticket_updates (ticket_id, created_at desc);
alter table ticket_updates enable row level security;
revoke all on ticket_updates from anon, authenticated;
grant select on ticket_updates to authenticated;
drop policy if exists updates_read on ticket_updates;
create policy updates_read on ticket_updates for select using (is_staff());

create or replace function add_ticket_update(p_ticket uuid, p_note text, p_photos text[] default '{}', p_key uuid default null) returns void
language plpgsql security definer set search_path = public as $$
declare t repair_tickets;
begin
  perform require_role('receptionist', 'technician');
  if p_key is not null and exists(select 1 from ticket_updates where idempotency_key = p_key) then return; end if;
  select * into t from repair_tickets where id = p_ticket;
  if not found then raise exception 'ticket_not_found'; end if;
  if p_note is null or length(trim(p_note)) = 0 then raise exception 'note_required'; end if;
  insert into ticket_updates(ticket_id, at_status, note, photos, idempotency_key, created_by)
    values (p_ticket, t.status, trim(p_note), coalesce(p_photos, '{}'), p_key, auth.uid());
end $$;

create or replace function delete_ticket_update(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform require_role('receptionist', 'technician');
  delete from ticket_updates where id = p_id;
end $$;

create or replace function track_updates(p_ref text, p_token uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('ok', exists(select 1 from repair_tickets where ref = p_ref and tracking_token = p_token),
    'updates', coalesce((select json_agg(json_build_object('id', u.id, 'status', u.at_status, 'note', u.note, 'photos', u.photos, 'at', u.created_at)
        order by u.created_at desc)
      from ticket_updates u join repair_tickets t on t.id = u.ticket_id where t.ref = p_ref and t.tracking_token = p_token), '[]'::json)) $$;

revoke execute on function add_ticket_update(uuid, text, text[], uuid), delete_ticket_update(uuid) from public, anon;
grant execute on function add_ticket_update(uuid, text, text[], uuid), delete_ticket_update(uuid) to authenticated;
revoke execute on function track_updates(text, uuid) from public;
grant execute on function track_updates(text, uuid) to anon, authenticated;
commit;
