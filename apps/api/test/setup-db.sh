#!/usr/bin/env bash
# Build a throwaway database from scratch: stubs -> Prisma migrations -> security.sql (twice).
# Usage: TEST_DATABASE_URL=postgresql://user:pass@localhost:5432/ablaj_test test/setup-db.sh
set -euo pipefail
url=${TEST_DATABASE_URL:?set TEST_DATABASE_URL}
case "$url" in *localhost*|*127.0.0.1*) ;; *) echo "Refusing to reset a non-local database" >&2; exit 1 ;; esac
cd "$(dirname "$0")/.."
p() { psql "$url" -X -q -v ON_ERROR_STOP=1 "$@"; }
p -c 'drop schema if exists public cascade; drop schema if exists auth cascade; drop schema if exists storage cascade; drop publication if exists supabase_realtime; create schema public;'
p -c "do \$\$ declare r text; begin foreach r in array array['anon','authenticated','service_role'] loop
  if not exists (select 1 from pg_roles where rolname=r) then execute format('create role %I', r); end if; end loop; end \$\$;"
p -f test/supabase-stubs.sql
p -c 'grant usage on schema public to anon, authenticated, service_role;'
p -c 'alter default privileges in schema public grant all on tables to anon, authenticated, service_role;'
for f in prisma/migrations/*/migration.sql; do p -f "$f"; done
p -f ../../supabase/security.sql
p -f ../../supabase/security.sql
echo "database ready"
