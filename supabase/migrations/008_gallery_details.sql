-- Free text written by the workshop, shown when a customer opens a before/after job "in detail".
alter table repair_tickets add column if not exists gallery_details text
  check (gallery_details is null or char_length(gallery_details) <= 2000);
grant insert (gallery_details), update (gallery_details) on repair_tickets to authenticated;

drop function if exists public_gallery();
create function public_gallery() returns table(id uuid, device text, before_url text, after_url text, work text, done_at timestamptz, details text)
language sql stable security definer set search_path = public as $$
  select t.id, t.brand||' '||t.model, t.photo_before, t.photo_after, t.work_done,
    coalesce((select max(h.changed_at) from status_history h where h.ticket_id = t.id and h.to_status = 'delivered'), t.received_at),
    t.gallery_details
  from repair_tickets t
  where t.show_in_gallery and t.photo_before is not null and t.photo_after is not null and t.status in ('ready','delivered')
  order by 6 desc limit 30 $$;
revoke execute on function public_gallery() from public;
grant execute on function public_gallery() to anon, authenticated;
