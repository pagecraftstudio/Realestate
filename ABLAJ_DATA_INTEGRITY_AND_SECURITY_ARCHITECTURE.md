# Data integrity and tenancy
Authentication, threats and RLS are in [security](ABLAJ_SECURITY_ARCHITECTURE.md). This file covers correctness.

## Tenancy
- Every tenant table carries `organization_id`; child tables without it (Floor, BuildingChildren, LeadSavedUnit, match results) must be reached only through a scoped parent.
- Add composite foreign keys `(organization_id, id)` on high-value links (unit, customer, deal) so cross-tenant references are impossible.
- Each module gets a test: actor in organization A requests, updates and links an ID from organization B and receives 404.

## Inventory
- One function changes unit status, using a conditional update (`where id=? and status in (...)`) inside the transaction; zero rows means conflict.
- Partial unique indexes prevent two active reservations or deals.
- Holds have an expiry. A daily cron is too coarse: treat expired holds as free at read and write time, and run the sweep more often where the hosting plan allows.
- Each change writes an `inventory_events` row.

## Money
- `Decimal` in storage **and** arithmetic; currency on every amount; no cross-currency sums.
- Payments are immutable. Correct with reversal or refund rows, never edits.
- Lock the installment (`select ... for update`), then allocate; reject or explicitly record overpayment.
- Idempotency key required on payment creation and gateway webhooks.
- Price, discount and commission are computed server-side from stored values.
- Change, audit entry and outbox event commit together.

## General
Check constraints for non-negative amounts and valid date ranges; soft delete for business records; versioned contracts; imports run as validate → preview → apply with a batch ID; background handlers are idempotent. Retention periods need a legal decision (PDPL) and are not set here.
