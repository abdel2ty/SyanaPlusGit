-- Online booking, customer reviews, accessory shop. Safe to run once, after 016.
create table bookings (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 2 and 60),
  phone text not null check (phone ~ '^01[0125][0-9]{8}$'),
  device text not null check (char_length(device) between 2 and 60),
  issue text not null default '' check (char_length(issue) <= 300),
  day date not null, slot text not null,
  status text not null default 'new' check (status in ('new','confirmed','done','cancelled')),
  created_at timestamptz not null default now()
);
create table reviews (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 2 and 40),
  stars int not null check (stars between 1 and 5),
  body text not null check (char_length(body) between 3 and 300),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);
create table products (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 2 and 80),
  price numeric(10,2) not null check (price >= 0),
  image_url text,
  active boolean not null default true
);
alter table bookings enable row level security;
alter table reviews enable row level security;
alter table products enable row level security;

create policy bookings_staff on bookings for all using (is_staff()) with check (is_staff());
create policy reviews_public on reviews for select using (approved);
create policy reviews_staff on reviews for all using (is_staff()) with check (is_staff());
create policy products_public on products for select using (active);
create policy products_staff on products for all using (is_staff()) with check (is_staff());

-- Visitors never insert directly: these functions validate and limit spam.
create function book_visit(p_name text, p_phone text, p_device text, p_issue text, p_day date, p_slot text)
returns void language plpgsql security definer set search_path = public as $$
declare today date := (now() at time zone 'Africa/Cairo')::date;
begin
  if p_day is null or p_day < today or p_day > today + 14 then raise exception 'bad_day'; end if;
  if p_slot is null or p_slot not in ('12-3','3-6','6-9') then raise exception 'bad_slot'; end if;
  if (select count(*) from bookings where phone = p_phone and created_at > now() - interval '1 day') >= 2
     or (select count(*) from bookings where created_at > now() - interval '1 hour') >= 30 then raise exception 'too_many'; end if;
  insert into bookings(name, phone, device, issue, day, slot) values (trim(p_name), p_phone, trim(p_device), coalesce(trim(p_issue), ''), p_day, p_slot);
end $$;
create function add_review(p_name text, p_stars int, p_body text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from reviews where not approved and created_at > now() - interval '1 day') >= 40 then raise exception 'too_many'; end if;
  insert into reviews(name, stars, body) values (trim(p_name), p_stars, trim(p_body));
end $$;
revoke all on function book_visit(text,text,text,text,date,text), add_review(text,int,text) from public;
grant execute on function book_visit(text,text,text,text,date,text), add_review(text,int,text) to anon, authenticated;
