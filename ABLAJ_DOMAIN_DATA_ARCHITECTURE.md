# Domain and data architecture

## Recommendation
Keep a **modular monolith** (Fastify + Prisma + Postgres). The API already has per-domain modules; no load or team-scaling reason justifies microservices. Add boundaries, not services.

## Domains and ownership
Only the owning module writes its tables. Others call its service or read through a published query. Dependencies point downward: Identity → Property → Inventory → (CRM, Marketplace) → Sales → Contracts → Finance. Analytics and AI only read.

| Domain | Owns | State | Change |
|---|---|---|---|
| Identity & tenancy | Organization, User, Team | extend | add memberships, branches, legal entities, invitations; split platform operators |
| Property | Project, Building, Floor, Unit | extend | standalone assets and land (project optional), locations, phases, media |
| Inventory | unit status, PriceList | extend | holds, status events, price history |
| Marketplace | Listing | new | |
| CRM | Lead, Customer, activities | extend | contacts, consent |
| Marketing | Campaign | extend | forms, attribution |
| Customer portal | CustomerAccount, favorites, searches | new | separate from CRM `Customer` |
| Sales | Offer, Reservation, Deal, Viewing | extend | EOI, approvals |
| Contracts | Contract, Document | extend | versions, templates, amendments |
| Finance | PaymentPlan, Installment, Payment, Commission | extend | allocations, refunds, reversals |
| Platform | AuditLog | extend | plans, entitlements, moderation, operators |
| Leasing, Operations, Broker | none | future | |

## Four concepts that stay separate
**Asset** (the physical thing) → **Inventory unit** (what can be sold or leased) → **Listing** (a channel's representation) → **Transaction** (reservation, deal, lease). Today `Unit` covers asset and inventory; keep that until resale or leasing needs one asset with several inventory lives, then add `assetId`. Never add publication fields to `Unit`.

## Recommended core model
```mermaid
erDiagram
  ORGANIZATION ||--o{ MEMBERSHIP : has
  AUTH_IDENTITY ||--o{ MEMBERSHIP : holds
  AUTH_IDENTITY ||--o| CUSTOMER_ACCOUNT : is
  AUTH_IDENTITY ||--o| PLATFORM_OPERATOR : is
  ORGANIZATION ||--o| MARKETPLACE_ENROLLMENT : has
  ORGANIZATION ||--o{ PROJECT : owns
  ORGANIZATION ||--o{ UNIT : owns
  PROJECT ||--o{ BUILDING : contains
  BUILDING ||--o{ FLOOR : contains
  PROJECT |o--o{ UNIT : groups
  FLOOR |o--o{ UNIT : places
  UNIT ||--o{ INVENTORY_EVENT : history
  UNIT ||--o{ LISTING : represented_by
  LISTING ||--o{ LISTING_TRANSLATION : localised
  LISTING ||--o{ MODERATION_ACTION : reviewed
  LISTING ||--o{ INQUIRY : receives
  CUSTOMER_ACCOUNT |o--o{ INQUIRY : sends
  INQUIRY |o--o| LEAD : creates
  ORGANIZATION ||--o{ LEAD : owns
  LEAD |o--o| CUSTOMER : converts
  CUSTOMER ||--o{ RESERVATION : makes
  UNIT ||--o{ RESERVATION : history
  RESERVATION |o--o| DEAL : becomes
  UNIT ||--o{ DEAL : history
  DEAL ||--o| CONTRACT : has
  DEAL ||--o{ PAYMENT_PLAN : versions
  PAYMENT_PLAN ||--o{ INSTALLMENT : schedules
  PAYMENT ||--o{ PAYMENT_ALLOCATION : splits
  INSTALLMENT ||--o{ PAYMENT_ALLOCATION : settled_by
```

## Required changes to existing models
| Model | Change | Constraint / index | Migration note |
|---|---|---|---|
| Reservation | drop unique on unitId | partial unique `(unit_id) where status='ACTIVE'` | forward-only; check existing rows first |
| Deal | drop unique on unitId | partial unique `(unit_id) where status<>'CANCELLED'` | same |
| Payment | idempotency key, reversal link | unique `(organization_id, idempotency_key)` | nullable, then enforce |
| Unit | optional project; version column | index `(organization_id,status)` | additive |
| User | becomes membership; operator split | unique `(auth_user_id, organization_id)` | staged with dual read |
| AuditLog | actor type | index `(organization_id, created_at)` | additive |

## New tables, first wave
`marketplace_enrollments`, `listings`, `listing_translations`, `listing_slugs`, `moderation_actions`, `inquiries`, `customer_accounts`, `favorites`, `saved_searches`, `platform_operators`, `inventory_events`. Leasing, maintenance, broker and accounting entities are deliberately not designed to column level yet; they are added when their stage starts. Accounting tables (chart of accounts, journals) wait for approval of that scope.

## Relationship graph
Use relational links (inquiry, lead, customer, deal, communication). No graph database: no query pattern today needs one.
