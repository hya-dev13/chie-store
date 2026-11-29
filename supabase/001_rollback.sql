-- DANGER: removes everything created by 001_init.sql, including all data.
-- Export your data first (see ROLLBACK.md). Storage files must be deleted from the dashboard.
drop function if exists public.complete_sale(jsonb, text, text, numeric);
drop table if exists public.transaction_items;
drop table if exists public.transactions;
drop table if exists public.products;
drop policy if exists "product-images read" on storage.objects;
drop policy if exists "product-images insert" on storage.objects;
drop policy if exists "product-images update" on storage.objects;
drop policy if exists "product-images delete" on storage.objects;
