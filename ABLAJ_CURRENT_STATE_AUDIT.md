# ABLAJ current state audit
> **Update, 2026-12-26:** the security commits are pushed and deployed (`678a9b9`), production uses a new, empty Supabase project, the type errors and the wide CORS rule are fixed, and the old project was deleted by the owner. The database was built from the Prisma schema plus corrected policies, not from `supabase/migrations`, which are still outdated. Sign-up on the live site has not been verified. Tests below were not re-run.

Date: 2026-12-26. Scope: local `main`, 3 commits ahead of `origin/main` (`c451b90` brand, `bfaba0e` lockfile, `deda652` security). Production was not inspected in this audit.

Status key: **V** implemented and verified, **U** implemented, not independently verified, **P** partial, **M** mock or preview, **X** missing, **B** blocked by external configuration, **?** unknown.

## Architecture as built
pnpm monorepo. `apps/web`: Next.js 14.2.3, React 18, next-intl, TanStack Query. `apps/api`: Fastify 4, Prisma 5, served on Vercel as functions. Supabase Auth, Postgres and Storage; Upstash REST for rate limiting. **No BullMQ or queue library is installed**; the only scheduled job is a daily reservation-expiry cron.

## Implementation matrix
| Area | State | Evidence and notes |
|---|---|---|
| CRM: leads, customers, pipeline, tasks, viewings, offers | U | API modules and pages exist; no end-to-end run |
| Inventory: projects, buildings, floors, units | U / P | Modules exist; integrity defects below |
| Reservations, deals | P | One reservation and one deal per unit for all time |
| Payment plans, installments, payments, commissions | P | Not concurrency-safe; no idempotency |
| Contracts, documents, communications, campaigns, matching, analytics | U | API modules exist |
| Audit log | P | Model and read API exist; no code writes entries |
| Team invitations | P | Creates a staff row, no auth account |
| Authentication, tenant roles | V (local) | Hardened in `deda652`, unit-tested with mocks; deployed, sign-in not yet verified |
| RLS | P | See Security |
| Public marketplace pages | M | `lib/marketplace-data.ts` |
| Customer portal | M | `lib/hooks/use-customer.ts` |
| Org publishing | M | `lib/hooks/use-marketplace-publishing.ts` |
| Superadmin (12 pages) | M | `lib/hooks/use-superadmin.ts` |
| Demo, inquiry, viewing forms | M | no backend endpoints |
| Subscriptions, billing, entitlements | X | only an `Organization.plan` enum |
| Leasing, maintenance, owner/tenant, broker network, accounting, AI | X | no models |
| Branches, legal entities, departments | X | `Team` only |
| Sitemap, canonical, hreflang, robots | P | sitemap lists preview listings |
| Arabic/English, RTL, themes | V (partial pages) | 2003 keys each; browser check covered public, auth, dashboard shell only |

## Data model
38 Prisma models. Money uses `Decimal` (49 fields, no `Float`), but services convert to JavaScript `Number` for arithmetic. No marketplace, listing, customer-account, subscription, lease, maintenance or broker models. Two schema sources: `prisma/schema.prisma` and hand-written SQL in `supabase/migrations`; no Prisma migration history. Whether they match production is **?**.

## Defects found by reading the code
| Severity | Defect | Location |
|---|---|---|
| High | `Reservation.unitId` and `Deal.unitId` are `@unique`: after a cancellation or expiry the unit can never be reserved or sold again | schema.prisma |
| High | Payment reads the installment outside the transaction, so concurrent payments can overwrite each other; no idempotency key; no overpayment check seen | payment-plans.service.ts |
| High | Reservation blocks only SOLD and RESERVED; ON_HOLD, CONTRACTED, RENTED and UNAVAILABLE units pass | reservations.service.ts |
| High | `SUPER_ADMIN` is a value on the organization-scoped user; platform and tenant identity are not separated | schema, rbac |
| High | Sensitive actions leave no audit trail | no writers |
| High | `00004_rls_policies.sql` is invalid Postgres (`create policy if not exists`) | migrations |
| Medium | Sitemap publishes preview (fictional) listings | app/sitemap.ts |
| Medium | Internal error text returned by `/auth/register` and `/api/v1`; CORS (since narrowed) | API |

Ranked risks and security detail: [security](ABLAJ_SECURITY_ARCHITECTURE.md).

## Checks
| Check | Result |
|---|---|
| API vitest | 252 passed, 32 failed (284). Same 32 failed before the security commit |
| Web vitest | 64 / 64 |
| API type check | passes (fixed in `678a9b9`) |
| Web type check | passes (fixed in `678a9b9`) |
| ESLint | not run (configuration gap previously reported; not re-checked) |
| Integration, E2E | not run; no E2E suite found |
| Production build | succeeds on Vercel |
| CI | one workflow: API rate-limit unit test only |

API tests use a Prisma client generated with placeholder engines: no real query has been exercised.

## Unknown, needs access
Production schema, RLS policies and data; whether secrets were rotated; Supabase auth settings; storage policies; Vercel environment variables; WhatsApp and email delivery.
