-- Removes the 002 feature. Restock history and expiry dates are lost; export first if needed.
drop function if exists public.restock_product(uuid, integer, numeric, date, text, text);
drop table if exists public.restock_logs;
drop index if exists public.idx_products_expiry;
alter table public.products drop column if exists expiry_date, drop column if exists low_stock_threshold;
