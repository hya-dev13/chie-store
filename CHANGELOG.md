# Changelog (update on every major change, tag a snapshot first)

## 1.0.0
- Initial release: POS checkout, inventory with photo upload, transaction history with utang tracking.
- Atomic `complete_sale` database function (stock check + deduction + transaction in one step).
- Supabase schema in `supabase/001_init.sql`; rollback in `supabase/001_rollback.sql`.
