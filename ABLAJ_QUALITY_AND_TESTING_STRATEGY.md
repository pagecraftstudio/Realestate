# Quality and testing
Baseline is in the [audit](ABLAJ_CURRENT_STATE_AUDIT.md).

## Layers
| Layer | Scope | Tool |
|---|---|---|
| Unit | rules, calculations, permissions, state machines | Vitest |
| Integration | API + real Postgres, transactions, concurrency, migrations from empty | Vitest + local Postgres |
| Security | cross-tenant, escalation, publication, public field allowlist, RLS as anon/authenticated | Vitest + SQL |
| E2E | journeys below, ar/en, RTL/LTR, light/dark, three widths | Playwright |
| Performance | seeded load on search and reservation | k6 or similar |

## First actions
1. Triage the 32 failing API tests. 2. Keep type checks passing (fixed in `678a9b9`). 3. Real Prisma engines in CI. 4. CI runs frozen install, type check, lint, all tests, build, i18n parity, migration apply.

## Journeys
Developer: project → unit → listing → inquiry → lead → viewing → reservation → deal → contract → installments → collection → handover. Brokerage: lead → matching → viewing → registration → reservation → commission. Management: property → lease → rent → maintenance → statement. Customer: search → favourite → inquiry → viewing → reservation → portal. Platform: register → verify → subscribe → enrol → review → publish → moderate.

## Definition of done by surface
- [ ] **Business OS:** developer, brokerage and management journeys pass; every money action audited.
- [ ] **Marketplace:** visibility rule proven by tests; no preview data; indexable pages correct.
- [ ] **Customer portal:** separate identity; a customer sees only their own records.
- [ ] **Broker portal:** shares are explicit and revocable; no customer data crosses organizations.
- [ ] **Owner/tenant portal:** statements reconcile with finance.
- [ ] **Control plane:** operator identity separate with MFA; every action audited.
- [ ] **All:** cross-tenant tests, ar/en parity, accessibility check, performance targets measured, restore drill done.
