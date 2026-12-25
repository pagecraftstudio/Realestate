# Implementation roadmap
Effort is relative (S, M, L, XL); no dates. Each stage ends with its tests green.

| Stage | Depends on | Schema | API / UI | Integrations | Main risk | Acceptance | Effort | Value |
|---|---|---|---|---|---|---|---|---|
| 0a Production baseline | owner access | reconcile repo with production; apply 00009; one migration source | none | Supabase | lockout, unknown drift | secrets rotated; fresh database builds from repo; production matches | M | critical |
| 0b Core integrity | 0a | partial unique indexes, idempotency, events | reservation and payment services; error messages | none | existing bad rows | concurrency tests pass | M | critical |
| 0c Audit and operators | 0a | operators, audit | audit writer; superadmin auth | MFA | migration of roles | every sensitive action logged; tenant tests | M | critical |
| 0d Quality gates | 0a | none | noindex preview pages; fix failing tests | CI | hidden defects | CI green including build | M | high |
| 1 Marketplace | 0 | enrolment, listings, moderation, inquiries | public and publishing APIs; replace two adapters; moderation screens | email, storage | data leakage | publication and allowlist tests; SEO rules | L | high |
| 2 Customer portal | 1 | accounts, favourites, searches | auth, portal APIs; replace customer adapter | email | identity mixing | customer isolation tests | L | medium |
| 3 Control plane | 0c, 1 | plans, entitlements, usage | replace superadmin adapter | none at first | privilege | operator-only tests | L | high |
| 4 Developer operations | 0b | assets, phases, price lists, media | masterplan, imports, handover | maps | import quality | unit history complete | L | high |
| 5 CRM and marketing | 0 | consent, forms, attribution | automation, routing | WhatsApp, Meta | consent law | attribution traceable | L | high |
| 6 Sales, contracts, finance | 0b, 4 | EOI, approvals, versions, allocations | workflows | gateway, e-sign | money errors | reconciliation balances | XL | high |
| 7 Broker network | 1, 6 | sharing, registrations, agreements | partner portal | none | cross-tenant exposure | exposure tests | XL | high |
| 8 Leasing and operations | 4, 6 | leases, work orders, owners | portals | gateway | scope size | management journey passes | XL | later |
| 9 Accounting | 6, approval | ledger or ERP link | reports | ERP | correctness | balanced entries | XL | later |
| 10 AI | clean data | embeddings, usage | assistant | LLM | wrong answers | evaluation set | L | differentiating |
| 11 Scale readiness | continuous | indexes | SEO, caching, observability | monitoring | late discovery | targets measured, restore tested | M | high |

SEO, performance, privacy and security work starts inside each stage; stage 11 is verification, not the first attempt.

## Immediate slice: 0a
Read-only inspection of the production schema, policies and migration state (needs the Supabase project connected), then a reconciled baseline and a reviewed plan for applying `00009`. Nothing is applied without your approval.

## Decisions needed
1. First customer segment (proposal: developers). 2. Re-review rule for edits to published listings. 3. Sold-listing page lifetime (proposal: 90 days). 4. Accounting: integrate or build. 5. Legal review for PDPL.
