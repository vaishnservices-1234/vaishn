-- VAISHN — Supabase schema. Run once in Supabase Dashboard → SQL Editor.
create extension if not exists pgcrypto;

-- ───────── Customers & admins ─────────
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,            -- always stored lowercase
  phone text not null,
  password_hash text not null,           -- "salt:scrypt-hash"
  address text, city text, state text, pincode text,
  wallet_balance integer not null default 0 check (wallet_balance >= 0),
  admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admins (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,            -- always stored lowercase
  password_hash text not null,
  created_at timestamptz not null default now()
);

-- ───────── Catalogue ─────────
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  sku text unique,
  name text not null,
  description text not null default '',
  category text not null check (category in ('jewellery','clothing','footwear','daily-essentials','accessories')),
  sub_category text,
  is_gold_plated boolean not null default false,
  gender text not null default 'women' check (gender in ('women','men','unisex')),
  style text not null default 'minimal' check (style in ('kundan','pearl','oxidised','gold-plated','american-diamond','minimal','traditional')),
  material text not null default '',
  colour text not null default '',
  tone text not null default 'gold' check (tone in ('gold','rose','silver','oxidised')),
  price integer not null check (price > 0),
  mrp integer not null check (mrp > 0),
  stock integer not null default 0 check (stock >= 0),
  weight_grams integer not null default 100 check (weight_grams > 0),
  rating numeric(2,1) not null default 4.5 check (rating >= 0 and rating <= 5),
  reviews integer not null default 0 check (reviews >= 0),
  collections text[] not null default '{}',
  is_new boolean not null default false,
  is_bestseller boolean not null default false,
  is_active boolean not null default true,
  images text[] not null default '{}',   -- public URLs, first = cover
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_mrp_gte_price check (mrp >= price),
  constraint products_collections_valid check (collections <@ array['party-wear','daily-wear','festive-collection']::text[])
);
create index if not exists products_category_idx on public.products (category);
create index if not exists products_active_idx on public.products (is_active);
create index if not exists products_collections_idx on public.products using gin (collections);

-- ───────── Coupons, vouchers, wallet ─────────
create table if not exists public.coupons (
  code text primary key,                 -- uppercase
  pct integer check (pct between 1 and 90),
  flat integer check (flat > 0),
  min_subtotal integer not null default 0,
  max_uses integer check (max_uses is null or max_uses > 0),
  used_count integer not null default 0 check (used_count >= 0),
  active boolean not null default true,
  check (pct is not null or flat is not null)
);

create table if not exists public.vouchers (
  code text primary key,                 -- uppercase
  amount integer not null check (amount > 0),
  active boolean not null default true
);

create table if not exists public.voucher_redemptions (
  user_id uuid not null references public.users(id) on delete cascade,
  code text not null references public.vouchers(code),
  created_at timestamptz not null default now(),
  primary key (user_id, code)
);

create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  amount integer not null,               -- + credit, − debit
  type text not null check (type in ('voucher','order_debit','refund')),
  ref text,
  created_at timestamptz not null default now()
);

-- ───────── Orders ─────────
create sequence if not exists public.order_no_seq start 100001;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_no text not null unique default ('VSH-' || nextval('public.order_no_seq')::text),
  user_id uuid references public.users(id) on delete set null,
  status text not null default 'pending' check (status in
    ('pending','confirmed','processing','shipped','out_for_delivery','delivered','cancelled','failed','refunded')),
  payment_method text not null check (payment_method in ('razorpay','cod','wallet')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','paid','failed','refunded')),
  customer_name text not null,
  customer_email text,
  customer_phone text not null,
  ship_address text not null,
  ship_city text not null,
  ship_state text not null,
  ship_pincode text not null,
  subtotal integer not null,
  mrp_total integer not null,
  coupon_code text,
  coupon_discount integer not null default 0,
  wallet_used integer not null default 0,
  shipping_fee integer not null default 0,
  total integer not null,                -- order value after coupon + shipping (before wallet)
  payable integer not null,              -- amount to collect online / on delivery (after wallet)
  razorpay_order_id text unique,
  razorpay_payment_id text,
  shiprocket_order_id text,
  shiprocket_shipment_id text,
  awb text,
  courier text,
  shiprocket_status text,
  shiprocket_error text,
  stock_deducted boolean not null default false,
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_user_idx on public.orders (user_id);
create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_created_idx on public.orders (created_at desc);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  name text not null,                    -- snapshot at purchase time
  slug text,
  sku text,
  image text,
  variant text,
  unit_price integer not null,
  unit_mrp integer not null,
  qty integer not null check (qty > 0)
);
create index if not exists order_items_order_idx on public.order_items (order_id);

create table if not exists public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists order_events_order_idx on public.order_events (order_id, created_at);

-- ───────── Atomic helpers (called only from the server with the service-role key) ─────────
create or replace function public.decrement_stock(p_id uuid, p_qty integer)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  update public.products set stock = stock - p_qty, updated_at = now()
  where id = p_id and stock >= p_qty;
  return found;
end $$;

create or replace function public.increment_stock(p_id uuid, p_qty integer)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.products set stock = stock + p_qty, updated_at = now() where id = p_id;
end $$;

create or replace function public.wallet_debit(p_user uuid, p_amount integer, p_ref text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  update public.users set wallet_balance = wallet_balance - p_amount, updated_at = now()
  where id = p_user and wallet_balance >= p_amount;
  if not found then return false; end if;
  insert into public.wallet_transactions (user_id, amount, type, ref) values (p_user, -p_amount, 'order_debit', p_ref);
  return true;
end $$;

create or replace function public.wallet_credit(p_user uuid, p_amount integer, p_type text, p_ref text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.users set wallet_balance = wallet_balance + p_amount, updated_at = now() where id = p_user;
  insert into public.wallet_transactions (user_id, amount, type, ref) values (p_user, p_amount, p_type, p_ref);
end $$;

-- returns credited amount, 0 = invalid/inactive code, -1 = already redeemed by this user
create or replace function public.redeem_voucher(p_user uuid, p_code text)
returns integer language plpgsql security definer set search_path = public as $$
declare v_amount integer;
begin
  select amount into v_amount from public.vouchers where code = upper(trim(p_code)) and active;
  if v_amount is null then return 0; end if;
  begin
    insert into public.voucher_redemptions (user_id, code) values (p_user, upper(trim(p_code)));
  exception when unique_violation then
    return -1;
  end;
  update public.users set wallet_balance = wallet_balance + v_amount, updated_at = now() where id = p_user;
  insert into public.wallet_transactions (user_id, amount, type, ref) values (p_user, v_amount, 'voucher', upper(trim(p_code)));
  return v_amount;
end $$;

create or replace function public.increment_coupon_usage(p_code text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  update public.coupons
  set used_count = used_count + 1
  where code = upper(trim(p_code))
    and active = true
    and (max_uses is null or used_count < max_uses);
  return found;
end $$;

create or replace function public.decrement_coupon_usage(p_code text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.coupons
  set used_count = greatest(0, used_count - 1)
  where code = upper(trim(p_code));
end $$;

revoke all on function public.decrement_stock(uuid, integer) from public, anon, authenticated;
revoke all on function public.increment_stock(uuid, integer) from public, anon, authenticated;
revoke all on function public.wallet_debit(uuid, integer, text) from public, anon, authenticated;
revoke all on function public.wallet_credit(uuid, integer, text, text) from public, anon, authenticated;
revoke all on function public.redeem_voucher(uuid, text) from public, anon, authenticated;
revoke all on function public.increment_coupon_usage(text) from public, anon, authenticated;
revoke all on function public.decrement_coupon_usage(text) from public, anon, authenticated;
grant execute on function public.decrement_stock(uuid, integer) to service_role;
grant execute on function public.increment_stock(uuid, integer) to service_role;
grant execute on function public.wallet_debit(uuid, integer, text) to service_role;
grant execute on function public.wallet_credit(uuid, integer, text, text) to service_role;
grant execute on function public.redeem_voucher(uuid, text) to service_role;
grant execute on function public.increment_coupon_usage(text) to service_role;
grant execute on function public.decrement_coupon_usage(text) to service_role;

-- ───────── Row Level Security: deny everything to anon/authenticated; server uses service_role ─────────
alter table public.users enable row level security;
alter table public.admins enable row level security;
alter table public.products enable row level security;
alter table public.coupons enable row level security;
alter table public.vouchers enable row level security;
alter table public.voucher_redemptions enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;

-- ───────── Storage bucket for product photos (public read, writes only via server-issued signed URLs) ─────────
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

-- ───────── Starter data ─────────
insert into public.coupons (code, pct, flat, min_subtotal) values
  ('VAISHN10', 10, null, 0), ('WELCOME15', 15, null, 0), ('FLAT200', null, 200, 0)
on conflict (code) do nothing;

insert into public.vouchers (code, amount) values
  ('VAISHN500', 500), ('WELCOME250', 250), ('FESTIVE1000', 1000)
on conflict (code) do nothing;