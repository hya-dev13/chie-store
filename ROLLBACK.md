# Backups and rollback

## Code
1. Before any big change: `./scripts/snapshot.sh "what I'm about to do"` (git commit + tag `snapshot-YYYYMMDD-HHMMSS`).
2. List restore points: `git tag --list "snapshot-*"`
3. Restore everything to a snapshot: `git checkout <tag> -- . && git commit -am "rollback to <tag>"`
4. Undo only the last commit (keeps history): `git revert HEAD`

## Vercel (instant, no code needed)
Dashboard > your project > Deployments > pick a previous good deployment > ... > **Promote to Production**
(or `vercel rollback`). The site is back in seconds.

## Database
- Before schema changes: `SUPABASE_DB_URL=... ./scripts/backup-db.sh` (or Supabase Dashboard > Database > Backups).
- Restore: `psql "$SUPABASE_DB_URL" -f backups/<file>.sql`
- Remove the whole schema (data loss!): run `supabase/001_rollback.sql`.
- Every future schema change goes in a new numbered file: `002_xxx.sql` with a matching `002_rollback.sql`.

## Photos
Supabase Dashboard > Storage > `product-images` (download or delete files there).
