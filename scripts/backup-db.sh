#!/usr/bin/env bash
# Usage: SUPABASE_DB_URL="postgresql://postgres:PASSWORD@db.REF.supabase.co:5432/postgres" ./scripts/backup-db.sh
# Needs pg_dump installed. Saves a timestamped data+schema dump in ./backups/
set -e
: "${SUPABASE_DB_URL:?Set SUPABASE_DB_URL (Supabase > Project Settings > Database > Connection string)}"
mkdir -p backups
OUT="backups/pos-$(date +%Y%m%d-%H%M%S).sql"
pg_dump "$SUPABASE_DB_URL" --schema=public --no-owner --no-privileges -f "$OUT"
echo "Database backup written to $OUT"
echo "Restore with: psql \"\$SUPABASE_DB_URL\" -f $OUT"
