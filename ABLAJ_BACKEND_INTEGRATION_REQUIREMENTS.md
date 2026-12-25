# ABLAJ — Backend Integration Requirements (Frontend Handoff)

**Target Consumer:** Backend Engineering (Claude)  
**Scope:** Frontend-to-backend contracts required to replace isolated development/preview adapters under `apps/web`.  
**Constraint:** No backend code, Prisma schemas, migrations, Fastify endpoints, RLS policies, or authentication handlers were modified by the frontend team.

---

## 1. Public Marketplace Discovery & Search (`17.1`)

| Capability | Frontend Entry | Input | Expected Output | Auth / Authz | Error Cases | Existing Backend? |
|---|---|---|---|---|---|---|
| List / search published listings | `/[locale]/marketplace`, `/[locale]/marketplace/search` (`marketplace-search-client.tsx`) | `q`, `city`, `type`, `transaction`, `bedrooms`, `currency`, `minPrice`, `maxPrice`, `project`, `org`, `sort`, `page`, `pageSize` | `{ items: PublicListing[], total, page, pageSize, totalPages }` — strictly `status === 'PUBLISHED'` | Public (no session) | `400` invalid filter param, `500` search error | **No** (currently preview adapter `apps/web/lib/marketplace-data.ts`) |
| Featured listings | `/[locale]/marketplace` | `limit`, `slot?` | `PublicListing[]` | Public | `500` | **No** |
| Available cities facet | `/[locale]/marketplace`, `/[locale]/marketplace/search` | none | `Array<{ value, labelAr, count }>` | Public | `500` | **No** |
| Property detail by slug | `/[locale]/marketplace/properties/[slug]` | `slug` | `PublicListing` (excluding all internal CRM fields) | Public | `404` if missing or not `PUBLISHED` | **No** |
| Similar listings | `/[locale]/marketplace/properties/[slug]` | `slug`, `limit` | `PublicListing[]` | Public | `404` | **No** |
| Project detail & list | `/[locale]/marketplace`, `/[locale]/marketplace/projects/[slug]` | `slug` / `featured` | `PublicProject` + published unit list | Public | `404` | **No** |
| Public organization profile | `/[locale]/marketplace/organizations/[slug]` | `slug` | `PublicOrganizationProfile` (approved public email/phone/bio/trust flag only) | Public | `404` | **No** |

**Security invariant:** Backend MUST enforce `status === 'PUBLISHED'`, organization `participationStatus === 'ACTIVE'`, and strip all internal CRM fields (owner contacts, commissions, lead notes, unit costs, policy strikes).

---

## 2. Customer Authentication & Portal (`17.2`)

| Capability | Frontend Entry | Input | Expected Output | Auth / Authz | Error Cases | Existing Backend? |
|---|---|---|---|---|---|---|
| Buyer sign up | `/[locale]/register` (`customer-auth-form.tsx`) | `fullName`, `email`, `phone?`, `password` | Buyer session (strictly isolated from tenant CRM staff sessions) | Public | `409` duplicate email, `400` validation | **No** |
| Buyer sign in / out / refresh | `/[locale]/login` (`customer-auth-form.tsx`) | `email`, `password` | Buyer session cookie/token | Public / Buyer | `401` invalid credentials | **No** |
| Get / update buyer profile | `/[locale]/account` (`customer-portal-client.tsx`) | `fullName`, `email`, `phone` | `CustomerProfile` | Buyer session | `401`, `400` | **No** |
| Favorites list / toggle | `FavoriteButton`, `/[locale]/account` | `unitId` / `listingId` | `SavedFavoriteProperty[]` | Buyer session | `401`, `404` | **No** (currently `localStorage` preview in `use-customer.ts`) |
| Saved searches CRUD | `SaveSearchDialog`, `/[locale]/account` | `name`, criteria JSON | `SavedSearchAlert[]` | Buyer session | `401`, `400` | **No** (currently `localStorage` preview) |

---

## 3. Public Inquiries, Viewing Requests & Demo Leads (`17.3`)

| Capability | Frontend Entry | Input | Expected Output | Auth / Authz | Error Cases | Existing Backend? |
|---|---|---|---|---|---|---|
| Submit marketing demo request | `/[locale]/contact` (`demo-form.tsx`) | `name`, `company`, `email`, `phone?`, `teamSize?`, `message` | `{ id, receivedAt }` | Public (rate-limited + anti-spam) | `400`, `429` | **No** |
| Submit property/project inquiry | `InquiryViewingPanel` | `listingId` or `projectSlug`, `name`, `email`, `phone?`, `message` | `{ id, status }` | Public or Buyer | `400`, `404`, `429` | **No** |
| Request private viewing | `InquiryViewingPanel` | Same + `preferredDate` | `{ id, status }` | Public or Buyer | `400`, `404`, `429` | **No** |
| Buyer inquiry history | `/[locale]/account` | Pagination | `CustomerInquiry[]` (status, assigned agent public name, viewing date) | Buyer session | `401` | **No** |

---

## 4. Organization Marketplace Publishing (`17.4` & `17.5`)

| Capability | Frontend Entry | Input | Expected Output | Auth / Authz | Error Cases | Existing Backend? |
|---|---|---|---|---|---|---|
| Get/update participation & public profile | `/settings?tab=marketplace` (`marketplace-settings-section.tsx`) | `participationStatus` (`ACTIVE` \| `PAUSED` \| `WITHDRAWN`), `displayName`, `bioEn`, `bioAr`, `publicEmail`, `publicPhone`, `cities` | `OrganizationMarketplaceProfile` (read-only `isTrusted`) | Tenant `COMPANY_ADMIN` | `403`, `400` | **No** (currently `use-marketplace-publishing.ts` preview) |
| List org marketplace submissions | `/marketplace-listings` (`marketplace-listings-client.tsx`) | `status?`, `search?`, `page?` | `MarketplaceListingSummary[]` | Tenant publishing role | `403` | **No** |
| Submit / publish / resubmit unit | `/units/[id]` (`unit-publishing-panel.tsx`), `/marketplace-listings` | `unitId` | Updated listing status (`PUBLISHED` if trusted org, `PENDING_REVIEW` if standard) | Tenant publishing role + active opt-in | `409` readiness incomplete, `403` | **No** |
| Unpublish unit | `/units/[id]`, `/marketplace-listings` | `unitId` | Updated status (`ARCHIVED` / `DRAFT`) | Tenant publishing role | `403`, `404` | **No** |
| Public property media URLs / upload | Publishing readiness & gallery | Multipart image upload | Verified signed/public URLs | Tenant publishing role | `413`, `415` | **Partial** (Supabase storage buckets exist in env; public listing media endpoint pending) |

**Policy invariants:**
1. Organization opt-in defaults to `NOT_ENROLLED` (OFF).
2. Opting in NEVER auto-publishes existing inventory.
3. Trust status is strictly read-only to tenants and never tied to subscription plans.

---

## 5. MALAKY Studio Superadmin Control Plane (`17.6`–`17.9`)

All endpoints MUST enforce server-side `SUPER_ADMIN` role authorization (never rely on frontend `SuperadminGuard`).

| Group | Frontend Route(s) | Capabilities Required | Mandatory Audit Reason? |
|---|---|---|---|
| **17.6 Moderation & Trust** | `/admin/moderation`, `/admin/moderation/[listingId]`, `/admin/trusted-organizations`, `/admin/organizations/[id]` | Oldest-first queue with SLA age, Approve/Publish, Request Changes, Reject, Suspend, Archive/Restore; Grant/Revoke `isTrusted` independent of plan tier | **YES** (min 10 chars, stored immutably) |
| **17.7 Admin Ops** | `/admin`, `/admin/organizations`, `/admin/listings`, `/admin/featured`, `/admin/support`, `/admin/settings` | Cross-tenant org directory, platform catalog controls, featured slot ordering & date windows, bilingual announcements, support ticket queue, platform defaults & maintenance banner | Yes for destructive actions |
| **17.8 Subscriptions** | `/admin/subscriptions`, `/admin/organizations/[id]` | Read-only plan tier, billing status, seat usage, listing quota, renewal dates | N/A (read-only) |
| **17.9 Audit & Analytics** | `/admin/audit-logs`, `/admin/analytics`, `/admin` | Filterable immutable audit log stream with `before`/`after` field diffs; discovery funnel, city breakdown, SLA turnaround buckets, monthly adoption series | N/A (read-only) |

---

## 6. Production Preview Adapters to Replace

| File | Current Status | Replace With |
|---|---|---|
| `apps/web/lib/marketplace-data.ts` | Static preview catalog (strictly `PUBLISHED` filtered) | Contract `17.1` |
| `apps/web/lib/hooks/use-customer.ts` | `localStorage` preview adapter | Contracts `17.2` & `17.3` |
| `apps/web/lib/hooks/use-marketplace-publishing.ts` | `localStorage` preview adapter | Contracts `17.4` & `17.5` |
| `apps/web/lib/hooks/use-superadmin.ts` | `localStorage` preview adapter | Contracts `17.6`–`17.9` |
| `apps/web/components/marketing/demo-form.tsx` | Validated local state | Contract `17.3` |
| `apps/web/components/public-marketplace/inquiry-viewing-panel.tsx` | Validated local state | Contract `17.3` |
| `apps/web/components/modules/customer/customer-auth-form.tsx` | Validated local state | Contract `17.2` |
