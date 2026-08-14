
create type public.app_role as enum ('buyer', 'seller');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text, email text, avatar_url text,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.profiles to authenticated;
grant select on public.profiles to anon;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "profiles readable by all" on public.profiles for select using (true);
create policy "user manages own profile" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "user reads own roles" on public.user_roles for select using (auth.uid() = user_id);

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare _role public.app_role;
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.email), new.email)
  on conflict (id) do nothing;
  _role := coalesce((new.raw_user_meta_data->>'role')::public.app_role, 'buyer');
  insert into public.user_roles (user_id, role) values (new.id, _role) on conflict do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.categories (slug text primary key, name text not null, icon text);
grant select on public.categories to anon, authenticated;
grant all on public.categories to service_role;
alter table public.categories enable row level security;
create policy "categories public read" on public.categories for select using (true);
insert into public.categories (slug, name, icon) values
  ('electronics','Electronics','laptop'),('fashion','Fashion','shirt'),
  ('home','Home & Living','sofa'),('beauty','Beauty','sparkles'),
  ('sports','Sports','dumbbell'),('books','Books','book');

create table public.products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid references auth.users(id) on delete set null,
  name text not null,
  description text not null default '',
  price_cents integer not null check (price_cents >= 0),
  compare_price_cents integer,
  category text not null references public.categories(slug),
  image_url text not null,
  images jsonb not null default '[]'::jsonb,
  stock integer not null default 100,
  rating numeric(2,1) not null default 4.5,
  review_count integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "products public read" on public.products for select using (is_active = true or auth.uid() = seller_id);
create policy "sellers insert own products" on public.products for insert with check (auth.uid() = seller_id and public.has_role(auth.uid(), 'seller'));
create policy "sellers update own products" on public.products for update using (auth.uid() = seller_id) with check (auth.uid() = seller_id);
create policy "sellers delete own products" on public.products for delete using (auth.uid() = seller_id);
create index products_category_idx on public.products(category);
create index products_seller_idx on public.products(seller_id);

create type public.order_status as enum ('placed','packed','shipped','out_for_delivery','delivered','cancelled');

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references auth.users(id) on delete cascade,
  status public.order_status not null default 'placed',
  total_cents integer not null,
  shipping_name text not null, shipping_address text not null,
  shipping_city text not null, shipping_zip text not null, shipping_phone text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.orders to authenticated;
grant all on public.orders to service_role;
alter table public.orders enable row level security;

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  seller_id uuid references auth.users(id) on delete set null,
  quantity integer not null check (quantity > 0),
  price_cents integer not null,
  product_name text not null,
  product_image text not null
);
grant select, insert on public.order_items to authenticated;
grant all on public.order_items to service_role;
alter table public.order_items enable row level security;
create index order_items_order_idx on public.order_items(order_id);
create index order_items_seller_idx on public.order_items(seller_id);

-- Now that both exist, add cross-referencing policies
create policy "buyer/seller reads orders" on public.orders for select
  using (auth.uid() = buyer_id
    or exists (select 1 from public.order_items oi where oi.order_id = orders.id and oi.seller_id = auth.uid()));
create policy "buyer inserts own orders" on public.orders for insert with check (auth.uid() = buyer_id);
create policy "seller updates status on own items" on public.orders for update
  using (exists (select 1 from public.order_items oi where oi.order_id = orders.id and oi.seller_id = auth.uid()));

create policy "read items on own orders" on public.order_items for select
  using (
    exists (select 1 from public.orders o where o.id = order_items.order_id and o.buyer_id = auth.uid())
    or seller_id = auth.uid()
  );
create policy "insert items on own orders" on public.order_items for insert
  with check (exists (select 1 from public.orders o where o.id = order_items.order_id and o.buyer_id = auth.uid()));

create table public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status public.order_status not null,
  note text,
  created_at timestamptz not null default now()
);
grant select, insert on public.order_status_history to authenticated;
grant all on public.order_status_history to service_role;
alter table public.order_status_history enable row level security;
create policy "read status of visible orders" on public.order_status_history for select
  using (exists (
    select 1 from public.orders o where o.id = order_status_history.order_id
    and (o.buyer_id = auth.uid()
      or exists (select 1 from public.order_items oi where oi.order_id = o.id and oi.seller_id = auth.uid()))
  ));
create policy "seller/buyer add status" on public.order_status_history for insert
  with check (exists (
    select 1 from public.orders o where o.id = order_id
    and (o.buyer_id = auth.uid()
      or exists (select 1 from public.order_items oi where oi.order_id = o.id and oi.seller_id = auth.uid()))
  ));

create or replace function public.log_order_status_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (tg_op = 'INSERT') or (old.status is distinct from new.status) then
    insert into public.order_status_history (order_id, status) values (new.id, new.status);
  end if;
  new.updated_at := now();
  return new;
end;
$$;
create trigger orders_status_history after insert or update of status on public.orders
  for each row execute function public.log_order_status_change();

insert into public.products (name, description, price_cents, compare_price_cents, category, image_url, stock, rating, review_count) values
('Aurora Wireless Headphones','Studio-grade over-ear headphones with adaptive noise cancellation and 40h battery.',24900,32900,'electronics','https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80',80,4.7,412),
('Meridian Smartwatch','Titanium-cased smartwatch with always-on OLED, GPS, and health tracking.',34900,39900,'electronics','https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80',60,4.6,287),
('Nimbus 14 Ultrabook','Fanless 14" laptop with 16GB RAM, 1TB SSD, 18-hour battery.',124900,139900,'electronics','https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&q=80',25,4.8,156),
('Orbit Wireless Earbuds','Compact earbuds with spatial audio and wireless charging.',9900,12900,'electronics','https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800&q=80',150,4.5,932),
('Linen Overshirt','Relaxed-fit unstructured overshirt in washed European linen.',7900,9900,'fashion','https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800&q=80',120,4.6,203),
('Merino Crewneck','Fine-gauge merino wool crewneck sweater. Machine washable.',8900,null,'fashion','https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=800&q=80',90,4.7,178),
('Everyday Denim','Selvedge denim, mid-rise straight leg. Made in Japan.',11900,null,'fashion','https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=800&q=80',75,4.4,89),
('Ceramic Pour-over','Hand-thrown ceramic pour-over dripper with matching carafe.',5900,7900,'home','https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800&q=80',110,4.8,341),
('Boucle Lounge Chair','Sculpted boucle armchair with oak legs. Ships flat-packed.',59900,74900,'home','https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=800&q=80',20,4.6,54),
('Linen Bedding Set','European flax linen duvet cover + pillowcases, stone-washed.',18900,22900,'home','https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=800&q=80',65,4.7,412),
('Vitamin C Serum','15% L-ascorbic acid brightening serum with ferulic acid.',4900,null,'beauty','https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=800&q=80',200,4.6,876),
('Hydrating Cleanser','Amino-acid gel cleanser for balanced daily use.',3200,null,'beauty','https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800&q=80',180,4.5,532),
('Trail Runner Pro','Lightweight trail shoe with Vibram outsole and rock plate.',13900,15900,'sports','https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',95,4.7,267),
('Yoga Mat 6mm','Natural rubber studio mat with alignment lines.',5900,7900,'sports','https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=800&q=80',140,4.6,394),
('The Design Reader','Anthology of essays on modern industrial design. Hardcover.',3900,4900,'books','https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=800&q=80',300,4.8,128);
