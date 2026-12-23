-- Home page photo (the owner's desk). Run once, after 018.
alter table shop_settings add column desk_url text check (desk_url ~ '^https://res\.cloudinary\.com/');
grant update (desk_url) on shop_settings to authenticated;
