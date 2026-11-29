-- Sari-Sari POS: run this whole file in Supabase > SQL Editor > New query.
-- Safe to re-run.

create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  price numeric(10,2) not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  category text not null default 'Snacks',
  image_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  total numeric(10,2) not null default 0,
  cash_tendered numeric(10,2) not null default 0,
  change_amount numeric(10,2) not null default 0,
  payment_method text not null check (payment_method in ('cash','gcash','utang')),
  customer_name text,
  is_paid boolean not null default true,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.transaction_items (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  unit_price numeric(10,2) not null,
  quantity integer not null check (quantity > 0)
);

create index if not exists idx_transactions_created on public.transactions (created_at desc);
create index if not exists idx_items_tx on public.transaction_items (transaction_id);

-- Atomic checkout: validates stock, deducts it, saves the sale. All or nothing.
create or replace function public.complete_sale(
  p_items jsonb, p_payment text, p_customer text, p_tendered numeric
) returns uuid
language plpgsql
as $$
declare
  v_id uuid;
  v_total numeric := 0;
  it jsonb;
  prod public.products%rowtype;
  qty int;
begin
  if p_payment = 'utang' and coalesce(trim(p_customer), '') = '' then
    raise exception 'Customer name is required for utang';
  end if;
  if jsonb_array_length(p_items) = 0 then
    raise exception 'Cart is empty';
  end if;

  insert into public.transactions (payment_method, customer_name, is_paid, paid_at)
  values (p_payment, nullif(trim(p_customer), ''), p_payment <> 'utang',
          case when p_payment <> 'utang' then now() end)
  returning id into v_id;

  for it in select * from jsonb_array_elements(p_items) loop
    qty := (it->>'quantity')::int;
    select * into prod from public.products where id = (it->>'product_id')::uuid for update;
    if not found then raise exception 'Product no longer exists'; end if;
    if prod.stock < qty then raise exception 'Not enough stock for %', prod.name; end if;
    update public.products set stock = stock - qty where id = prod.id;
    insert into public.transaction_items (transaction_id, product_id, product_name, unit_price, quantity)
    values (v_id, prod.id, prod.name, prod.price, qty);
    v_total := v_total + prod.price * qty;
  end loop;

  if p_payment = 'cash' and p_tendered < v_total then
    raise exception 'Cash tendered is less than the total';
  end if;

  update public.transactions set
    total = v_total,
    cash_tendered = case when p_payment = 'cash' then p_tendered else v_total end,
    change_amount = case when p_payment = 'cash' then p_tendered - v_total else 0 end
  where id = v_id;

  return v_id;
end;
$$;

-- Row Level Security (simple: anon key can read/write everything).
alter table public.products enable row level security;
alter table public.transactions enable row level security;
alter table public.transaction_items enable row level security;

drop policy if exists "open products" on public.products;
drop policy if exists "open transactions" on public.transactions;
drop policy if exists "open transaction_items" on public.transaction_items;
create policy "open products" on public.products for all to anon, authenticated using (true) with check (true);
create policy "open transactions" on public.transactions for all to anon, authenticated using (true) with check (true);
create policy "open transaction_items" on public.transaction_items for all to anon, authenticated using (true) with check (true);

grant usage on schema public to anon, authenticated;
grant all on public.products, public.transactions, public.transaction_items to anon, authenticated;
grant execute on function public.complete_sale(jsonb, text, text, numeric) to anon, authenticated;

-- Storage bucket for product photos (public read + upload).
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "product-images read" on storage.objects;
drop policy if exists "product-images insert" on storage.objects;
drop policy if exists "product-images update" on storage.objects;
drop policy if exists "product-images delete" on storage.objects;
create policy "product-images read" on storage.objects for select to public using (bucket_id = 'product-images');
create policy "product-images insert" on storage.objects for insert to public with check (bucket_id = 'product-images');
create policy "product-images update" on storage.objects for update to public using (bucket_id = 'product-images');
create policy "product-images delete" on storage.objects for delete to public using (bucket_id = 'product-images');
