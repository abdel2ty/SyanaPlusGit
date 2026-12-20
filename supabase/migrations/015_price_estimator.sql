-- 015 · Honest price estimator (public, before the visit). Needs 011 (is_known_fault).
--
-- Prices are a range per model + fault + quality tier, entered by the owner. Nothing is seeded: with an empty table
-- every estimate answers "هنقولك السعر بعد ما نشوف الجهاز".
--
-- Security:
--  * price_table: RLS on, staff SELECT only, writes only through set_price / remove_price (owner). The public never reads the table:
--    price_estimate() answers for ONE model + fault per call, price_models() returns model names only (no prices).
--  * estimate_stats is an ANONYMOUS counter: one row per day + model + fault with a hit count. No IP, no user agent, no
--    phone, no token. Staff can read it, nobody else; only the two security definer functions below write to it.
--    Text is trimmed to 40/60 characters; because anon can create new combinations, keep a rate limit at the CDN/Supabase
--    level (README §17) and prune old rows if you ever see growth: delete from estimate_stats where day < current_date - 120;
--  * Every anon function has search_path = public and returns the same JSON shape for every outcome.
begin;

-- "Samsung" + "Galaxy A52" and "samsung" + "galaxy a 52" must be the same model: lower-case, keep only letters/digits,
-- and drop the brand when the customer typed it inside the model.
create or replace function squash(s text) returns text language sql immutable set search_path = public as $$
  select regexp_replace(lower(coalesce(s, '')), '[^a-z0-9ء-ي]+', '', 'g') $$;
create or replace function model_key(p_brand text, p_model text) returns text language plpgsql immutable set search_path = public as $$
declare b text := squash(p_brand); m text := squash(p_model);
begin
  if b <> '' and left(m, length(b)) = b then m := substr(m, length(b) + 1); end if;
  return b || ':' || m;
end $$;

create table if not exists price_table (
  id uuid primary key default gen_random_uuid(),
  brand text not null check (char_length(trim(brand)) between 1 and 40),
  model text not null check (char_length(trim(model)) between 1 and 60),
  fault text not null check (is_known_fault(fault)),
  tier text not null check (tier in ('original', 'premium', 'standard')),
  price_min numeric(12, 2) not null check (price_min >= 0),
  price_max numeric(12, 2) not null check (price_max >= price_min),
  model_key text not null,
  updated_at timestamptz not null default now(),
  unique (model_key, fault, tier)
);
create table if not exists estimate_stats (
  day date not null default (now() at time zone 'Africa/Cairo')::date,
  model_key text not null,
  brand text not null, model text not null,
  fault text not null check (is_known_fault(fault)),
  found boolean not null default false,
  hits int not null default 1,
  wa int not null default 0,
  primary key (day, model_key, fault)
);
do $$ declare r text; begin
  foreach r in array array['price_table', 'estimate_stats'] loop
    execute format('alter table %I enable row level security', r);
    execute format('revoke all on %I from anon, authenticated', r);
    execute format('grant select on %I to authenticated', r);
    execute format('drop policy if exists staff_read on %I', r);
    execute format('create policy staff_read on %I for select using (is_staff())', r);
  end loop;
end $$;

-- Owner: add or change one price range.
create or replace function set_price(p_brand text, p_model text, p_fault text, p_tier text, p_min numeric, p_max numeric) returns void
language plpgsql security definer set search_path = public as $$
declare k text := model_key(p_brand, p_model);
begin
  perform require_role('owner');
  if k is null or right(k, 1) = ':' then raise exception 'bad_model'; end if;
  if not is_known_fault(p_fault) or p_tier not in ('original', 'premium', 'standard') then raise exception 'bad_price'; end if;
  if p_min is null or p_max is null or p_min < 0 or p_max < p_min then raise exception 'bad_price'; end if;
  insert into price_table(brand, model, fault, tier, price_min, price_max, model_key)
    values (trim(p_brand), trim(p_model), p_fault, p_tier, round(p_min, 2), round(p_max, 2), k)
    on conflict (model_key, fault, tier) do update
      set price_min = excluded.price_min, price_max = excluded.price_max, brand = excluded.brand, model = excluded.model, updated_at = now();
end $$;
create or replace function remove_price(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
begin perform require_role('owner'); delete from price_table where id = p_id; end $$;

-- Public: model names that have at least one price (names only), optionally for one brand. For the suggestions list.
create or replace function price_models(p_brand text default null) returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('brand', m.brand, 'model', m.model) order by m.brand, m.model), '[]'::json)
  from (select distinct on (model_key) brand, model, model_key from price_table
        where p_brand is null or squash(brand) = squash(p_brand) order by model_key, updated_at desc limit 300) m $$;

-- Public: the honest range per quality tier, or found:false. Counts the request anonymously.
create or replace function price_estimate(p_brand text, p_model text, p_fault text) returns json
language plpgsql security definer set search_path = public as $$
declare b text := left(trim(coalesce(p_brand, '')), 40); m text := left(trim(coalesce(p_model, '')), 60); k text; tiers json;
begin
  k := model_key(b, m);
  if b = '' or m = '' or right(k, 1) = ':' or not is_known_fault(p_fault) then return json_build_object('ok', false, 'found', false, 'tiers', '[]'::json); end if;
  select coalesce(json_agg(json_build_object('tier', tier, 'min', price_min, 'max', price_max)
    order by case tier when 'original' then 1 when 'premium' then 2 else 3 end), '[]'::json) into tiers
    from price_table where model_key = k and fault = p_fault;
  insert into estimate_stats(model_key, brand, model, fault, found) values (k, b, m, p_fault, json_array_length(tiers) > 0)
    on conflict (day, model_key, fault) do update set hits = estimate_stats.hits + 1, found = excluded.found;
  return json_build_object('ok', true, 'found', json_array_length(tiers) > 0, 'tiers', tiers);
end $$;

-- Public: the customer tapped the WhatsApp button (so the dashboard can show estimates that turned into a conversation).
create or replace function estimate_wa(p_brand text, p_model text, p_fault text) returns void
language sql security definer set search_path = public as $$
  update estimate_stats set wa = wa + 1
  where day = (now() at time zone 'Africa/Cairo')::date and model_key = model_key(left(trim(coalesce(p_brand, '')), 40), left(trim(coalesce(p_model, '')), 60)) and fault = p_fault $$;

revoke execute on function set_price(text, text, text, text, numeric, numeric), remove_price(uuid) from public, anon;
grant execute on function set_price(text, text, text, text, numeric, numeric), remove_price(uuid) to authenticated;
revoke execute on function price_models(text), price_estimate(text, text, text), estimate_wa(text, text, text) from public;
grant execute on function price_models(text), price_estimate(text, text, text), estimate_wa(text, text, text) to anon, authenticated;
revoke execute on function squash(text), model_key(text, text) from public, anon;
grant execute on function squash(text), model_key(text, text) to authenticated;
commit;
