# ABLAJ — Public Platform Frontend Implementation Report

**Date:** 2026-12-24  
**Scope:** Frontend-only completion across all four product surfaces under `apps/web`  
**Backend Boundary:** Zero modifications made to `apps/api/**`, Prisma schema, migrations, Supabase RLS policies, server authentication, server authorization, or production deployment configs.

---

## 1. Product Surfaces Completed

1. **Public Marketing Website (`/[locale]/**`)** — Complete
   - Routes: `/en`, `/ar`, `/[locale]/features`, `/[locale]/solutions`, `/[locale]/pricing`, `/[locale]/contact`
   - Updated `MarketingHeader` to include localized **Marketplace** and **My Account** navigation links.
2. **Public Real Estate Marketplace (`/[locale]/marketplace/**`)** — Complete
   - Routes:
     - `/[locale]/marketplace` (search hero, featured listings, explore by city, featured developments, recently published)
     - `/[locale]/marketplace/search` (URL-synced search state, desktop sticky filter rail, mobile slide-in filter drawer, active filter chips, sort, grid/list toggle, `SaveSearchDialog`, pagination, empty state)
     - `/[locale]/marketplace/properties/[slug]` (interactive gallery + keyboard-accessible lightbox, explicit currency + price/m², specs, amenities, project card, public organization card, Share button, `FavoriteButton`, tabbed Inquiry/Viewing panel, similar properties, JSON-LD `RealEstateListing`)
     - `/[locale]/marketplace/projects/[slug]` (gallery, overview, handover, amenities, developer card, available published units)
     - `/[locale]/marketplace/organizations/[slug]` (cover hero, trusted verification badge, public bio, approved public contact channels only, published listings & projects)
   - Strict visibility invariant enforced in `apps/web/lib/marketplace-data.ts`: sentinel non-published `DRAFT` records are filtered out everywhere.
3. **Standalone Customer Portal & Buyer Auth (`/[locale]/account`, `/[locale]/login`, `/[locale]/register`)** — Complete
   - Isolated outside the tenant CRM `(app)` shell.
   - All marked `robots: { index: false, follow: false }` and added to `robots.ts` `disallow`.
   - Reuses `CustomerPortalClient`, `FavoriteButton`, and `SaveSearchDialog` with honest preview notices until contracts `17.2`–`17.3` connect.
4. **Organization Marketplace Publishing UI (inside Tenant CRM `(app)`)** — Complete
   - Fixed misplaced `%28app%29/marketplace-listings` route (now live at `apps/web/app/(app)/marketplace-listings/` returning HTTP 200) and removed corrupted empty `%28app%29/` folder.
   - Wired `MarketplaceSettingsSection` into `/settings?tab=marketplace` (`Suspense`-wrapped).
   - Wired `UnitPublishingPanel` into `/units/[id]`.
   - Added localized Marketplace publishing summary panel inside `/projects/[id]`.
5. **MALAKY Studio Superadmin Control Plane (`(superadmin)/admin/**`)** — Complete
   - All 13 routes implemented and returning HTTP 200 under isolated `AdminShell` with `SuperadminGuard`:
     `/admin`, `/admin/organizations`, `/admin/organizations/[id]`, `/admin/moderation`, `/admin/moderation/[listingId]`, `/admin/trusted-organizations`, `/admin/listings`, `/admin/subscriptions`, `/admin/analytics`, `/admin/featured`, `/admin/support`, `/admin/audit-logs`, `/admin/settings`.
   - All sensitive actions require mandatory audit reason via `ReasonConfirmDialog`.
   - Administrative trust remains explicitly decoupled from subscription tiers.
6. **Hardening & Quality (Workstream F)** — Complete
   - Production security gate (`apps/web/lib/demo-mode.ts`): disables `demo-session`, `demo-token`, and forged `sb-demo-auth-token` in production builds unless `NEXT_PUBLIC_ALLOW_DEMO_SESSION=true` is explicitly set.
   - Removed 3 unused dependencies from `apps/web/package.json`: `@radix-ui/react-avatar`, `@tanstack/react-query-devtools`, `date-fns`.
   - Fixed physical RTL utility (`mr-1.5` → `me-1.5`) in `customer-portal-client.tsx`.
   - Fixed `marketplace-listings-client.tsx` preview unit types and `customer-portal-client.tsx` `formatDateTime` call.

---

## 2. SEO Implementation

- `apps/web/app/sitemap.ts`: includes static marketing pages, `/marketplace`, and all published property, project, and public organization URLs in both `en` and `ar` with `hreflang` alternates.
- `apps/web/app/robots.ts`: disallows all private CRM routes, `/marketplace-listings`, `/admin`, `/account`, `/en/account`, `/ar/account`, `/en/login`, `/ar/login`, `/en/register`, `/ar/register`, `/login`, `/register`, and `/api/`.
- `noindex, nofollow` applied on `(app)`, `(auth)`, `(superadmin)`, `/[locale]/marketplace/search`, `/[locale]/account`, `/[locale]/login`, and `/[locale]/register`.
- JSON-LD emitted on marketing (`Organization`, `SoftwareApplication`, `FAQPage`), marketplace home (`ItemList`), and property detail pages (`RealEstateListing`).

---

## 3. Verification Status & Honest Limitations

- **i18n Validation:** `node apps/web/scripts/validate-i18n.mjs` passed (`40` namespaces, `2,003` EN keys, `2,003` AR keys, `0` duplicates, `0` issues).
- **Vitest Suite:** `6 passed (6)`, `64 passed (64)` including new `apps/web/lib/__tests__/marketplace.test.ts`.
- **TypeScript:** `0` non-Recharts errors across the entire `apps/web` project (legacy Recharts v2 + `@types/react` mismatch remains in pre-existing CRM chart widgets).
- **RTL Logical CSS Check:** `0` physical direction classes across all newly built marketing, marketplace, customer portal, and superadmin modules.
- **Live HTTP Smoke Checks:** All public marketing, marketplace, project, organization, buyer auth/account, `sitemap.xml`, `robots.txt`, CRM publishing (`/marketplace-listings`, `/settings?tab=marketplace`, `/units/[id]`, `/projects/[id]`), and all 13 `/admin/**` routes returned HTTP `200` (unauthenticated private routes redirect `307 -> /login`).
- **Browser Visual QA:** Automated headless browser screenshot capture is not installed in this container environment; route rendering and HTML status codes were verified via live `curl` HTTP smoke tests against `localhost:3000`. Interactive browser QA across `1440px`–`360px` viewports and EN/AR Light/Dark modes should be executed prior to public launch.
- **Git Status:** Workspace container has no `.git` metadata; no commits or pushes were performed from this environment.
- **External Remaining Items:**
  - Connect preview adapters to live backend contracts documented in `ABLAJ_BACKEND_INTEGRATION_REQUIREMENTS.md`.
  - Add repository ESLint configuration file for automated CI linting.
  - Resolve pre-existing Recharts JSX type mismatch in legacy CRM `analytics`/`reports`/`dashboard` widgets.
