-- 002: expiry dates, low-stock thresholds, restock logs. Additive and safe to re-run.
alter table public.products
  add column if not exists expiry_date date,
  add column if not exists low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0);

create index if not exists idx_products_expiry on public.products (expiry_date) where expiry_date is not null;

create table if not exists public.restock_logs (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  quantity_added integer not null check (quantity_added > 0),
  stock_before integer not null,
  stock_after integer not null,
  unit_cost numeric(10,2) check (unit_cost is null or unit_cost >= 0),
  expiry_date date,
  supplier text,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists idx_restock_created on public.restock_logs (created_at desc);
create index if not exists idx_restock_product on public.restock_logs (product_id);

-- Atomic restock: adds stock, keeps the earliest expiry while old stock remains (first expired, first out), writes the log.
create or replace function public.restock_product(
  p_product_id uuid, p_quantity integer, p_unit_cost numeric default null,
  p_expiry date default null, p_supplier text default null, p_note text default null
) returns uuid
language plpgsql
as $$
declare
  prod public.products%rowtype;
  v_id uuid;
  v_expiry date;
begin
  if p_quantity is null or p_quantity <= 0 then
    raise exception 'Quantity must be greater than zero';
  end if;
  select * into prod from public.products where id = p_product_id for update;
  if not found then raise exception 'Product not found'; end if;

  v_expiry := case
    when p_expiry is null then prod.expiry_date
    when prod.stock > 0 and prod.expiry_date is not null then least(prod.expiry_date, p_expiry)
    else p_expiry
  end;

  update public.products set stock = stock + p_quantity, expiry_date = v_expiry where id = prod.id;

  insert into public.restock_logs
    (product_id, product_name, quantity_added, stock_before, stock_after, unit_cost, expiry_date, supplier, note)
  values
    (prod.id, prod.name, p_quantity, prod.stock, prod.stock + p_quantity, p_unit_cost, p_expiry,
     nullif(trim(p_supplier), ''), nullif(trim(p_note), ''))
  returning id into v_id;
  return v_id;
end;
$$;

alter table public.restock_logs enable row level security;
drop policy if exists "open restock_logs" on public.restock_logs;
create policy "open restock_logs" on public.restock_logs for all to anon, authenticated using (true) with check (true);
grant all on public.restock_logs to anon, authenticated;
grant execute on function public.restock_product(uuid, integer, numeric, date, text, text) to anon, authenticated;
