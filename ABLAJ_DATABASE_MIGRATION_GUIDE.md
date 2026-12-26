# ABLAJ Database Migration Guide

## Ownership
- **Prisma** (`apps/api/prisma/migrations`): tables, columns, indexes, constraints.
- **`supabase/security.sql`**: functions, triggers, RLS, policies, grants, storage, realtime. Idempotent; run after every `migrate deploy` that adds tables.
- `supabase/legacy_migrations/`: history only. Do not run.

## New database
```
pnpm --filter api exec prisma migrate deploy
psql "$DIRECT_DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/security.sql
```

## Existing production database (built without migration history)
Do this **before** deploying the new code. The code needs the new columns. Take a backup first and rehearse on a copy.

1. These must each return no rows:
```sql
select unit_id from reservations where status='ACTIVE' group by unit_id having count(*)>1;
select unit_id from deals where status not in ('CANCELLED','COMPLETED') group by unit_id having count(*)>1;
select organization_id, deal_number from deals group by 1,2 having count(*)>1;
select id from payments where amount<=0;
```
   Also check installments for paid amounts outside 0..amount (see `1_integrity/migration.sql`).
2. `pnpm --filter api exec prisma migrate resolve --applied 0_baseline`
3. `pnpm --filter api exec prisma migrate deploy`
4. `psql ... -f supabase/security.sql`

`0_baseline` was generated from the pre-change schema. It has not been diffed against the live database: run `prisma migrate diff` against a copy first.

## Rollback
No down migration. Restore the backup. Re-creating the old `unit_id` unique indexes fails once a unit has history.

## Local test database
`TEST_DATABASE_URL=postgresql://…@localhost:5432/ablaj_test apps/api/test/setup-db.sh` (refuses non-local hosts; drops and rebuilds).
