-- Smart booking + shop location and photo. Run once, after 017.
alter table shop_settings
  add column address text check (char_length(address) <= 200),
  add column map_url text check (map_url ~ '^https://'),
  add column photo_url text check (photo_url ~ '^https://res\.cloudinary\.com/'),
  add column open_hour int not null default 12 check (open_hour between 0 and 23),
  add column close_hour int not null default 21 check (close_hour between 1 and 24),
  add column present_on date;
grant update (address, map_url, photo_url, open_hour, close_hour) on shop_settings to authenticated;

create function set_presence(p_here boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_staff() then raise exception 'forbidden'; end if;
  update shop_settings set present_on = case when p_here then (now() at time zone 'Africa/Cairo')::date end where id;
end $$;

create function booking_board() returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'open', open_hour, 'close', close_hour,
    'present', coalesce(present_on = (now() at time zone 'Africa/Cairo')::date, false),
    'working', (select count(*) from repair_tickets where status in ('in_progress','testing')),
    'taken', (select coalesce(json_agg(day::text || ' ' || slot), '[]'::json) from bookings
              where status <> 'cancelled' and day >= (now() at time zone 'Africa/Cairo')::date))
  from shop_settings where id $$;

create or replace function book_visit(p_name text, p_phone text, p_device text, p_issue text, p_day date, p_slot text)
returns void language plpgsql security definer set search_path = public as $$
declare now_c timestamp := now() at time zone 'Africa/Cairo'; s shop_settings; h int;
begin
  select * into s from shop_settings where id;
  if p_day is null or p_day < now_c::date or p_day > now_c::date + 13 then raise exception 'bad_day'; end if;
  if p_slot is null or p_slot !~ '^[0-9]{2}:00$' then raise exception 'bad_slot'; end if;
  h := left(p_slot, 2)::int;
  if h < s.open_hour or h >= s.close_hour then raise exception 'bad_slot'; end if;
  if p_day = now_c::date and (h <= extract(hour from now_c) or s.present_on is distinct from now_c::date) then raise exception 'bad_slot'; end if;
  perform pg_advisory_xact_lock(hashtext(p_day::text || p_slot));
  if exists(select 1 from bookings where day = p_day and slot = p_slot and status <> 'cancelled') then raise exception 'taken'; end if;
  if (select count(*) from bookings where phone = p_phone and created_at > now() - interval '1 day') >= 2
     or (select count(*) from bookings where created_at > now() - interval '1 hour') >= 30 then raise exception 'too_many'; end if;
  insert into bookings(name, phone, device, issue, day, slot) values (trim(p_name), p_phone, trim(p_device), coalesce(trim(p_issue), ''), p_day, p_slot);
end $$;

revoke all on function set_presence(boolean), booking_board() from public;
grant execute on function set_presence(boolean) to authenticated;
grant execute on function booking_board() to anon, authenticated;
