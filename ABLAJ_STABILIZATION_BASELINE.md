# ABLAJ Stabilization Baseline

Baseline: `main` at `17fcf98`, clean tree. `vitest run src` had 32 failures in 284 tests, and several suites did not start at all. Production Supabase was not touched by this work.
Paths are relative to `apps/api/src` unless stated. Status: C = confirmed, P = partial, N = not reproducible.

| # | Issue | Where | Status | Impact | Correction | Proof |
|---|---|---|---|---|---|---|
|1|`unitId` permanently unique on reservations and deals|`prisma/schema.prisma`|C|A unit could never be reserved or sold again after a cancel|Partial unique indexes on active rows only (`1_integrity`)|`integrity.int` history and cancel tests|
|2|Weak reservation availability check|`modules/reservations`|C|Sold or unavailable units reservable|Only AVAILABLE and ON_HOLD|test per status|
|3|Concurrent reservation / deal creation|reservations, `modules/deals`|C|Double sale; duplicate deal numbers|Conditional update and row locks; advisory lock for numbers|5-way and 2-way concurrency tests|
|4|Payment arithmetic and concurrency|`modules/payment-plans`|C|Lost cents, overpayment|Decimal, locked deal row|split and concurrent overpay tests|
|5|No payment idempotency|same, web `record-payment-dialog`|C|Retry recorded twice|`idempotency_key` with unique index|concurrent retry test|
|6|Invalid SQL in `00004` (`CREATE POLICY IF NOT EXISTS`)|`supabase/`|C|Fresh setup fails|Replaced by idempotent `supabase/security.sql`|`test/setup-db.sh` applies it twice|
|7|`00009` security behaviour|`supabase/`|P|Intent sound (browser read-only); it depended on the broken chain|Folded into `security.sql`|RLS test|
|8|Two migration systems|`prisma/`, `supabase/`|C|No reproducible database|Prisma owns tables, `security.sql` owns Supabase objects|fresh database build|
|9|Invitations made accounts that could not sign in|`modules/users`, `modules/auth`|C|Staff onboarding broken; temporary password in API|Provider invite and accept page|invitation tests (provider faked)|
|10|Audit log had readers, no writers|`middleware/audit.ts` (never attached)|C|No trace of critical actions|`lib/audit.ts`, written inside the transaction|audit test|
|11|Marketplace preview adapters|web `lib/marketplace-data.ts`|C|No backend or tables|Not built; actions disabled in production|browser check|
|12|Customer portal in localStorage|web `lib/hooks/use-customer.ts`|C|Data is not real|Not built; disabled in production|browser check (register); portal not opened|
|13|Publishing not integrated|web `use-marketplace-publishing.ts`|C|Admins could believe units were published|Not built; disabled in production|type check and build only|
|14|Superadmin not integrated; any user could "simulate" it|web `superadmin-guard.tsx`|C|Fake control plane visible|Simulation removed from production; actions disabled|build; `/admin` redirects when signed out|
|15|API test failures|`modules/*/__tests__`|C|No safety net|See the testing report|346 tests pass|
|16|TypeScript / build|both apps|C|`paymentPlan.status` and `agent.userProfile` selects broke every deal and reservation query at runtime|Fixed; `satisfies Prisma.*Select` guards all selects|`routes.int` calls every list route|
|17|No integration / E2E tests|`apps/api/test`|C|—|Integration added; **E2E still missing**|—|
|18|Tenant isolation and RLS|services, `security.sql`|P|Suspended organizations kept access|Blocked in `middleware/authenticate.ts`|isolation and RLS tests (not every table)|
|19|Currency / timezone defaults AED / Asia/Dubai|`schema.prisma`, `contracts.schema.ts`|C|Wrong for non-UAE tenants|Payments use organization currency; defaults unchanged (your decision)|—|
|20|Leaked credentials|Git history|C|Still readable in history|Rotation required|—|
|21|Found: expired reservations left units RESERVED; web cron open when secret unset|web `api/cron`|C|Inventory stuck; unauthenticated writes|One `expireReservations()`; secret required|expiry test|
|22|Found: demo credentials prefilled on production login|web `(auth)/login`|C|Confusing, unprofessional|Demo builds only|browser check|
