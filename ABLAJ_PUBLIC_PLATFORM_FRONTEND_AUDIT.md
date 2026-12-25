# ABLAJ — Public Platform Expansion: Frontend Architecture & UI/UX Audit

**Repository:** `pagecraftstudio/Realestate`  
**Branch Target:** `main` (Note: `.git` directory is absent in this container; commit hash cannot be queried — see Section 20)  
**Scope:** Read-only frontend architecture, UI/UX, localization, SEO, security, performance, and API-integration blueprint  
**Backend Ownership:** Separate Claude workflow (no backend code, schema, migrations, RBAC, or endpoints designed/modified here)

### Evidence Classification Legend
- **Verified:** Confirmed directly in the current frontend source files inspected in this session.
- **Proposed:** Recommended frontend architecture, route, component, or UX pattern (not yet implemented).
- **Backend Dependency:** Capability not present in the current frontend contracts/API module list; requires separate backend design and implementation by Claude (`BACKEND REQUIREMENT — TO BE DESIGNED AND IMPLEMENTED SEPARATELY`).
- **Unknown:** Requires product, brand, or cross-team decision before implementation begins.

---

## 1. Executive Summary

ABLAJ currently operates as a **private, authenticated real-estate CRM** (`apps/web`, Next.js `14.2.3` App Router) with a mature bilingual (English LTR / Arabic RTL) design system, disciplined brand tokens (`#24182F`, `#9275AA`, `#F7F3ED`, `#EADBCB`, `#A49AAA`), Inter + Tajawal typography, Radix UI primitives, `1,193` EN/AR translation keys across `35` namespaces, and `30` localized `generateMetadata()` routes.

Expanding ABLAJ into a **four-surface ecosystem** — **(1) Public Marketing Website**, **(2) Public Real Estate Marketplace**, **(3) Existing Tenant CRM** (with opt-in publishing controls), and **(4) MALAKY Studio Superadmin Control Plane** — can reuse the core design tokens, typography, formatters, `BrandMark`, `LanguageSwitcher`, `DataTable`, `Pagination`, `EmptyState`, `ConfirmDialog`, and Radix primitives, while **strictly separating layouts, auth guards, API clients, and SEO indexing rules**.

### Headline Findings
1. **Verified — Root & middleware lock down everything:** `apps/web/app/page.tsx` redirects `/` to `/dashboard`, and `apps/web/middleware.ts` treats only `/login`, `/register`, and `/api/` as public paths. All other routes redirect unauthenticated visitors to `/login?from=<pathname>`.
2. **Verified — Cookie-only locale routing blocks multilingual SEO:** `apps/web/i18n/request.ts` resolves `en` vs `ar` strictly from the `locale` cookie. Public marketing and marketplace pages require URL-prefix locale routing (`/en/...`, `/ar/...`) so search engines can crawl distinct canonical and `hreflang` URLs.
3. **Verified — Auth-bound Axios client cannot serve public visitors:** `apps/web/lib/api.ts` attaches Supabase tokens (or `demo-token`) and redirects the browser to `/login` on any unrecoverable `401`. Public surfaces require a separate unauthenticated fetch layer (`publicApi` / native `fetch` in Server Components).
4. **Verified — Property media is typed but never rendered:** `Project.imageUrls` and `Unit.imageUrls` exist in `apps/web/lib/types-20b.ts`, yet `imageUrls` has `0` references across `apps/web/app` and `apps/web/components`, and `next/image` has `0` usages (only 2 raw `<img>` tags exist for avatars).
5. **Verified — No existing backend modules for marketplace, subscriptions, settings, or platform admin:** `apps/api/src/modules` contains CRM/inventory/finance modules only (no `marketplace`, `settings`, `subscriptions`, `admin`, or `public` module). Frontend publishing, marketplace, customer accounts, and MALAKY Studio UIs are therefore **100% Backend Dependencies**.
6. **Verified — No SEO infrastructure for public discovery:** There is no `sitemap.ts`, `robots.ts`, `metadataBase`, `alternates.canonical`, `hreflang`, `twitter` card metadata, JSON-LD structured data, or explicit `noindex` on `(app)`/`(auth)` layouts.

---

## 2. Verified Existing Frontend Architecture

### 2.1 Stack & Configuration (**Verified**)
- **Framework:** Next.js `14.2.3` (`output: 'standalone'`, `reactStrictMode: true`, `productionBrowserSourceMaps: false`) via `apps/web/next.config.mjs`.
- **Styling:** Tailwind CSS `3.4.3` with `darkMode: ['class']`, `tailwindcss-animate`, CSS custom properties in `apps/web/app/globals.css`, and config in `apps/web/tailwind.config.ts`.
- **Fonts:** `Inter` (`400, 500, 600, 700`) and `Tajawal` (`400, 500, 700, 800`, `arabic` + `latin` subsets) loaded via `next/font/google` in `apps/web/app/layout.tsx` and bound to `[dir="ltr"]` / `[dir="rtl"]` in `apps/web/app/globals.css`.
- **State & Data Fetching:** TanStack Query `^5.29.2` (`QueryProvider`), Zustand `^4.5.2` (`apps/web/stores/auth.store.ts`, `apps/web/stores/toast.store.ts`), Axios `^1.6.8` (`apps/web/lib/api.ts`), Supabase JS/SSR (`@supabase/supabase-js`, `@supabase/ssr`).
- **Forms & Validation:** `react-hook-form` `^7.51.4`, `@hookform/resolvers` `^3.3.4`, `zod` `^3.23.8` (`15` references across `login`, `register`, `contracts`, `marketing`, `property-matching`, `customer-form-dialog`, `lead-form-dialog`, `project-form-dialog`, `unit-form-dialog`).
- **Charts & Icons:** `recharts` `^2.12.6`, `lucide-react` `^0.376.0`.
- **Image Allowlist:** `apps/web/next.config.mjs` permits `*.supabase.co/storage/v1/object/**` and `http://localhost:54321`.

### 2.2 Existing Route Groups & Shell (**Verified**)
- `apps/web/app/layout.tsx`: Root HTML shell setting `lang`, `dir`, font CSS variables, `ThemeProvider`, `AblajIntlProvider`, `QueryProvider`, and `Toaster`.
- `apps/web/app/page.tsx`: Redirects `/` -> `/dashboard`.
- `apps/web/app/not-found.tsx`: 404 screen displaying `BrandMark` and `<Button asChild><Link href="/dashboard">` (note: sends unauthenticated visitors to `/dashboard` -> `/login`).
- `apps/web/app/(auth)/layout.tsx`: Split-screen branded layout with `BrandMark`, `LanguageSwitcher`, and `420px` form column. Contains `/login` and `/register`.
- `apps/web/app/(app)/layout.tsx`: Private workspace wrapped in client-side `<AuthGuard>`, `<TooltipProvider>`, `<ShellProvider>`, `<Sidebar />`, `<Topbar />`, skip-to-content link, and `<PageContainer />`. Hosts 24 app modules (29 pages including `[id]` detail routes: `/dashboard`, `/analytics`, `/reports`, `/leads`, `/leads/[id]`, `/customers`, `/customers/[id]`, `/pipeline`, `/viewings`, `/offers`, `/reservations`, `/deals`, `/deals/[id]`, `/contracts`, `/projects`, `/projects/[id]`, `/buildings`, `/units`, `/units/[id]`, `/property-matching`, `/payments`, `/installments`, `/commissions`, `/tasks`, `/calendar`, `/communication`, `/marketing`, `/team`, `/settings`).
- `apps/web/app/api/cron/expire-reservations/route.ts`: Only Next.js Route Handler under `apps/web/app/api/`.

### 2.3 Verification of Prior Report Claims (**Verified**)
Compared against `ABLAJ_PHASE_3_2A_DASHBOARD_ANALYTICS_REPORT.md` and `ABLAJ_PHASE_3_2B_CRM_LOCALIZATION_REPORT.md`:

| Report Claim | Current Source Verification |
|---|---|
| Localized `generateMetadata()` on Dashboard, Analytics, Reports & 9 CRM routes | **Verified** — `30` files under `apps/web/app` now export `generateMetadata`. |
| Dictionary expanded beyond Phase 3.2A (`593`) / 3.2B (`752`) | **Verified** — now `35` namespaces, **`1,193`** EN keys and **`1,193`** AR keys. |
| `apps/web/components/ui/button.tsx` lacked `'use client'` (Phase 3.2A warning) | **Resolved in current source** — line 1 now contains `'use client'`. |
| Recharts RTL wrapper (`dir="ltr"` SVG + `dir={dir}` tooltip) & currency neutrality via `formatAmount()` | **Verified** in `apps/web/lib/currency.ts` and dashboard/analytics modules. |
| No `.eslintrc*` and no `.git` in container | **Verified** — both remain absent in this environment. |
| `/api/v1/auth/me` lacks org `currency`; `/api/v1/settings/org` has no Fastify route | **Verified** — explicitly documented in `apps/web/lib/currency.ts:6-8` and `apps/api/src/modules` listing. |

### 2.4 Existing RBAC & Navigation Model (**Verified**)
- `apps/web/lib/rbac.ts` defines `8` roles: `SUPER_ADMIN`, `COMPANY_ADMIN`, `SALES_MANAGER`, `SALES_AGENT`, `MARKETING_MANAGER`, `ACCOUNTANT`, `PROPERTY_MANAGER`, `VIEWER`.
- `SUPER_ADMIN` already exists in the frontend mirror (`orgs`, `users`, `settings`, `audit-logs`, `analytics`), though no platform admin UI routes exist yet.
- There is **no `CUSTOMER` / public buyer role** in `UserRole`; `/customers` currently represents internal CRM records owned by an organization.
- `apps/web/lib/hooks/use-can.ts` exposes `useCan()` strictly for progressive UI disclosure.
- `apps/web/lib/navigation.ts` defines `NAV_GROUPS` (7 groups: `overview`, `sales`, `inventory`, `finance`, `operations`, `marketing`, `admin`) and `ROUTE_LABEL_KEYS`.

---

## 3. Existing Reusable Components & Design System

### 3.1 Official Brand Tokens & Typography (**Verified** — `apps/web/app/globals.css`, `apps/web/tailwind.config.ts`)
- **Official Brand Palette:**
  - Deep Indigo: `#24182F` (`--brand-indigo: 271 32% 14%`)
  - Muted Lavender: `#9275AA` (`--brand-lavender: 273 24% 56%`)
  - Warm Ivory: `#F7F3ED` (`--brand-ivory: 36 38% 95%`)
  - Light Champagne: `#EADBCB` (`--brand-champagne: 31 42% 86%`)
  - Muted Lavender Grey: `#A49AAA` (`--brand-lavender-grey: 278 9% 64%`, **dark-mode muted ink & chart slice fill only — never light-mode body text**)
- **Light Mode Semantic Ink/Surfaces:** `--background` `#F7F3ED`, `--surface`/`--card` `#FFFFFF`, `--foreground`/`--primary` `#24182F`, `--muted-foreground` `#5A4F63` (`6.92:1` vs Ivory), `--destructive` `#9E3434`, `--success` `#1F6E57`, `--warning` `#8F5A12`, `--info` `#3B5E8A`, `--border` `31 24% 83%`, `--ring` `#9275AA`.
- **Dark Mode Semantic Ink/Surfaces:** `--background` `#160F1D`, `--surface`/`--card` `#1E1526`, `--foreground` `#F7F3ED`, `--primary` `273 28% 66%` (`5.99:1` vs `#24182F`), `--destructive` `0 65% 66%` (`5.61:1` vs `#1E1526`), `--accent` `#EADBCB`, `--muted-foreground` `#A49AAA` (`6.56:1` vs `#1E1526`).
- **Radii & Spacing:** `--radius: 0.5rem` (`8px` base; `md: 6px`, `sm: 4px`); `PageContainer` uses `p-4 sm:p-6`, `max-w-screen-2xl` (or `max-w-[1600px]` when `wide`).
- **Typography Scale (`globals.css`):** `.typo-display` (`28px` bold), `.typo-page-title` (`22px` semibold), `.typo-section-title` (`15px` semibold), `.typo-card-title` (`14px` semibold), `.typo-body` (`14px`), `.typo-body-secondary` (`13px` muted), `.typo-caption` (`12px` muted), `.typo-label` (`12px` medium muted), `.typo-numeric` (`tabular-nums`).
- **Shadows & Motion:** Minimal architectural elevation (`shadow-sm` cards, `shadow-xl` modals/drawers); `fade-in` (`150ms`), `accordion-down`/`up` (`200ms`), global `@media (prefers-reduced-motion: reduce)` rule.

### 3.2 Primitive & Shared Component Inventory (**Verified**)

| Category | Existing Components (`apps/web/components/...`) | Reuse Potential |
|---|---|---|
| **Form Controls (`ui/`)** | `Button`, `Input`, `Textarea`, `Label`, `Checkbox`, `Switch`, `FormField`, `Select` (Radix) | Reuse across all 4 surfaces directly. |
| **Feedback & Overlays (`ui/`)** | `Badge`, `Alert`, `Tooltip`, `Spinner`, `LoadingState`, `Skeleton`, `Dialog`, `DropdownMenu`, `Popover`, `Toaster` | Reuse across all 4 surfaces; add `Sheet`/`Drawer` & `Tabs` primitives. |
| **Layout & Data (`ui/` + `shared/`)** | `Card`, `Separator`, `StatCard`, `SectionHeader`, `DateRangeTabs`, `PageHeader`, `PageContainer`, `Breadcrumbs`, `DataTableCard`/`Head`/`HeaderCell`/`Body`/`Skeleton`, `LoadErrorBanner`, `EmptyState`, `Pagination`, `ConfirmDialog`, `SearchableSelect`, `StatusBadge`, `AgentAvatar` | Reuse in CRM & MALAKY Studio; `Breadcrumbs`, `Pagination`, `EmptyState`, `LoadErrorBanner`, `StatusBadge` also fit Marketplace. |
| **Chrome & Brand (`shared/`)** | `BrandMark` (`tone`: `on-dark`/`on-light`/`auto`), `LanguageSwitcher`, `AblajIntlProvider`, `QueryProvider`, `ShellProvider`, `Sidebar`, `Topbar`, `AuthGuard` | Reuse `BrandMark` & `LanguageSwitcher` everywhere; keep `Sidebar`/`Topbar`/`AuthGuard` exclusive to `(app)`. |
| **Domain Helpers (`lib/`)** | `currency.ts` (`formatMoney`, `formatAmount`, `formatMoneyOptional`), `use-formatters.ts`, `utils.ts`, `use-can.ts`, `csv.ts`, `contracts/pipeline-stages.ts`, `contracts/deal-statuses.ts` | Reuse universally (especially currency-neutral formatting!). |

### 3.3 Missing Primitives (**Proposed** — build on existing Radix/Tailwind, no new UI library needed)
- **`Tabs`:** Currently hand-rolled in `settings-client.tsx` and `project-detail-client.tsx`. Promote to a reusable keyboard-navigable primitive for Marketplace details, Tenant publishing settings, and Superadmin detail pages.
- **`Sheet` / `Drawer`:** Currently hand-rolled in `lead-form-dialog.tsx`. Promote to Radix Dialog-based inline-end (`end-0`) drawer for Marketplace mobile filters, inquiry drawer, and Superadmin quick-review pane.
- **`Accordion`:** For Marketing FAQ sections and collapsible Marketplace filter groups.
- **`ImageGallery` + `Lightbox`:** For Marketplace property & project photos (lazy-loaded thumbnails, keyboard left/right/Escape navigation, RTL-aware controls, fallback architectural placeholder).
- **`RangeFilter`:** Dual min/max numeric inputs (and optional accessible slider) for Marketplace price and area filters.
- **`ListingStatusBadge`:** Dedicated extension of `StatusBadge` for marketplace moderation & publication states (`DRAFT`, `PENDING_REVIEW`, `APPROVED`, `PUBLISHED`, `REJECTED`, `SUSPENDED`, `ARCHIVED`, `RESUBMISSION_REQUIRED`) so they never collide with internal CRM `UnitStatus` (`AVAILABLE`, `ON_HOLD`, `RESERVED`, etc.).

---

## 4. Existing Localization & RTL/LTR Capabilities

### 4.1 Current Setup (**Verified**)
- **Library:** `next-intl` `^3.12.2` configured in `apps/web/i18n/config.ts` and `apps/web/i18n/request.ts`.
- **Locales:** `'en'` (default, `ltr`) and `'ar'` (`rtl`), persisted in `locale` cookie (`max-age=31536000; SameSite=Lax`) by `apps/web/components/shared/language-switcher.tsx`.
- **Safety:** `handleIntlError` suppresses production crashes on missing keys; `getIntlMessageFallback` returns `'—'` instead of leaking raw translation paths.
- **Dictionaries (`apps/web/i18n/en.json`, `ar.json`):** **`35` namespaces**, **`1,193` leaf keys** each, `0` duplicates, `0` parity issues:
  `auth`, `nav`, `shell`, `common`, `validation`, `errors`, `notifications`, `pagination`, `dialogs`, `formatting`, `accessibility`, `leads`, `customers`, `pipeline`, `projects`, `buildings`, `units`, `propertyMatching`, `viewings`, `offers`, `reservations`, `deals`, `contracts`, `payments`, `installments`, `commissions`, `tasks`, `team`, `communication`, `marketing`, `settings`, `dashboard`, `analytics`, `reports`, `calendar`.
- **Formatting:** `useFormatters()` wraps `Intl.NumberFormat`, `Intl.DateTimeFormat` (`ar-EG`/`en-GB`), `Intl.RelativeTimeFormat`, `formatChartPeriod()`, `formatArea()`, and `currency.ts` helpers.
- **RTL Hygiene:** Logical CSS classes (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`, `text-end`, `border-s`, `border-e`) and `rtl:rotate-180` / `rtl:-scale-x-100` are consistently enforced across `apps/web`.

### 4.2 Expansion Localization Strategy (**Proposed**)
- **CRM & Superadmin:** Continue using the existing `locale` cookie approach (private, non-indexed routes).
- **Public Marketing & Marketplace:** Adopt **URL-prefix locale routing (`/en/...` and `/ar/...`)** for SEO crawlability, `canonical` URLs, and `hreflang` alternates. Sync the `locale` cookie when switching language on public pages so transitioning into `/login` or `/dashboard` preserves user preference.
- **New Namespaces Required (Proposed):**

| Namespace | Target Surface | Est. Keys | Content Scope |
|---|---|---|---|
| `marketingSite` | Public Website | 140–180 | Hero, pillars, feature grids, solution tracks, pricing tiers/FAQ, demo request form, header/footer nav, SEO meta |
| `marketplace` | Public Marketplace | 160–220 | Hero search, filters, sort options, property/project card specs, gallery labels, amenities, similar listings, inquiry & viewing forms, org profile, SEO meta |
| `customerPortal` | Customer Account | 70–95 | Customer auth, profile, favorites, saved searches, submitted inquiries, viewing requests, empty/error states |
| `publishing` | Tenant CRM Publishing | 65–85 | Opt-in participation card, pause/withdraw dialogs, publication toggles, 8 moderation statuses, feedback banner, trust status badge, preview button |
| `superadmin` | MALAKY Studio Admin | 180–240 | Platform nav, KPI overview, tenant table/detail, moderation queue, review checklist, trust controls, subscriptions, analytics, featured listings, announcements, audit viewer, platform settings |

- **Estimated Total New Translation Scope:** ~615–820 keys per language (EN + MSA AR).
- **Critical Currency Rule:** Reuse `formatMoneyOptional(amount, record.currency)` on Marketplace cards/details so prices never guess `AED` or `EGP` when currency is omitted; display currency-neutral numbers only if the record has no explicit ISO 4217 code.

---

## 5. Four-Surface Frontend Architecture

```mermaid
flowchart TB
    Root["apps/web/app/layout.tsx<br/>Fonts (Inter + Tajawal), ThemeProvider, IntlProvider, QueryProvider, Toaster"]

    Root --> Marketing["Surface A: (marketing)<br/>Public Website<br/>MarketingHeader + MarketingFooter<br/>SSR/SSG · Indexable · publicApi"]
    Root --> Market["Surface B: (marketplace)<br/>Public Marketplace & Customer Portal<br/>MarketplaceHeader + Footer<br/>SSR/ISR · Indexable listings · publicApi / customerApi"]
    Root --> Tenant["Surface C: (app)<br/>Existing Tenant CRM + Publishing Controls<br/>AuthGuard + Sidebar + Topbar<br/>CSR/Auth · noindex · api (tenant token)"]
    Root --> Admin["Surface D: (superadmin)<br/>MALAKY Studio Control Plane<br/>PlatformAuthGuard + AdminSidebar + AdminTopbar<br/>CSR/Auth · noindex · adminApi (platform token)"]
    Root --> Auth["(auth)<br/>Login / Register<br/>Existing Split Shell · noindex"]

    Market -. "Inquiry / Viewing submission<br/>(Backend creates lead in tenant org)" .-> Tenant
    Tenant -. "Opt-in + Listing submission<br/>(Backend workflow)" .-> Admin
    Admin -. "Approve / Reject / Suspend / Trust<br/>(Backend enforces rules)" .-> Market
```

### Architectural Separation Principles (**Proposed**)
1. **Separate Route Groups, Shared Design System:** Keep all four experiences in `apps/web/app/` initially using distinct Next.js route groups (`(marketing)`, `(marketplace)`, `(app)`, `(superadmin)`, `(auth)`). This enables single-repo component reuse without duplicating tokens or build tooling.
2. **Separate Shells & Navigation:** Never render CRM `Sidebar` or `Topbar` inside public pages or MALAKY Studio. Give each surface its own shell:
   - `(marketing)`: Editorial header (brand, Features, Solutions, Pricing, Marketplace link, Contact, Language/Theme toggle, Sign In + Request Demo CTAs) and multi-column footer.
   - `(marketplace)`: Discovery header (brand, Buy/Rent quick links, search trigger, Favorites, Saved Searches, Customer Sign In, "List with ABLAJ" link) and compact marketplace footer.
   - `(app)`: **Unchanged** existing CRM shell (`Sidebar` + `Topbar`).
   - `(superadmin)`: Distinct **MALAKY Studio Control Plane** shell (darker neutral-indigo rail with explicit "PLATFORM ADMIN" context label and champagne accent border, separate `ADMIN_NAV_GROUPS`, global tenant search slot, **never** showing an organization selector that implies tenant scope).
3. **Separate API Clients:**
   - `api` (`apps/web/lib/api.ts`): Existing tenant CRM client (kept untouched).
   - `publicFetch` (`apps/web/lib/public-api.ts` — **Proposed**): Cookie-free, zero-auth-redirect fetch wrapper for Server Components & public client queries (supports Next.js `revalidate` caching).
   - `customerApi` (**Proposed**): Customer-session-scoped client that never redirects to tenant CRM `/dashboard` or attaches tenant demo tokens.
   - `adminApi` (**Proposed**): Dedicated client for MALAKY Studio endpoints; handles `403` cleanly with a localized "Platform Access Required" state rather than redirecting to `/dashboard`.
4. **Middleware Split (`apps/web/middleware.ts`):** Update `PUBLIC_PATHS` to allow marketing routes, `/marketplace/**`, `/en/**`, `/ar/**`, `/sitemap.xml`, and `/robots.txt` without a session cookie, while keeping `(app)` and `(superadmin)` gated. (**Note:** Middleware cookie checks remain convenience routing only, never security enforcement.)

---

## 6. Proposed Route Structure

| Route Path | Surface | Page Purpose | Target Audience | Layout | Navigation Context | Auth Expectation | Indexability | Status |
|---|---|---|---|---|---|---|---|---|
| `/` (redirects to locale or renders default) | Marketing | Entry / redirect to `/{locale}` | All visitors | `(marketing)` | Marketing header | Public | `index, follow` | Existing (`redirect('/dashboard')`) -> **Change Required** |
| `/[locale]` | Marketing | ABLAJ OS Homepage | Real estate executives, agencies, developers | `(marketing)` | Marketing header/footer | Public | `index, follow` | **Proposed** |
| `/[locale]/features` | Marketing | Full platform capabilities (CRM, Inventory, Finance, Analytics, Marketplace) | Evaluators, Ops/Sales leaders | `(marketing)` | Marketing header/footer | Public | `index, follow` | **Proposed** |
| `/[locale]/solutions` | Marketing | Role & business-model solutions (Developers, Brokerages, Property Managers) | Buyers by segment | `(marketing)` | Marketing header/footer | Public | `index, follow` | **Proposed** |
| `/[locale]/pricing` | Marketing | Plans, comparison matrix, FAQ | Decision makers | `(marketing)` | Marketing header/footer | Public | `index, follow` | **Proposed** |
| `/[locale]/contact` | Marketing | Contact / Request a Demo form | Prospects | `(marketing)` | Marketing header/footer | Public | `index, follow` | **Proposed** |
| `/[locale]/marketplace` | Marketplace | Marketplace homepage (hero search, featured, cities, projects) | Property seekers | `(marketplace)` | Marketplace header/footer | Public | `index, follow` | **Proposed** |
| `/[locale]/marketplace/search` | Marketplace | Search results, filters, sort, pagination, list/map slot | Property seekers | `(marketplace)` | Marketplace header/footer | Public | `index, follow` (clean base; `noindex` on combinatorial filter queries) | **Proposed** |
| `/[locale]/marketplace/properties/[slug]` | Marketplace | Property detail, gallery, specs, inquiry & viewing forms, similar units | Property seekers | `(marketplace)` | Marketplace header/footer | Public | `index, follow` | **Proposed** |
| `/[locale]/marketplace/projects/[slug]` | Marketplace | Project detail, amenities, overview, published units list | Property seekers | `(marketplace)` | Marketplace header/footer | Public | `index, follow` | **Proposed** |
| `/[locale]/marketplace/organizations/[slug]` | Marketplace | Public org profile (verified/trusted badge, bio, published portfolio) | Property seekers | `(marketplace)` | Marketplace header/footer | Public | `index, follow` | **Proposed** |
| `/[locale]/account/login` & `/[locale]/account/register` | Customer | Customer sign-in / sign-up (separate from tenant `/login`) | Property seekers | `(marketplace)` compact auth | Marketplace header | Public | `noindex, nofollow` | **Proposed** |
| `/[locale]/account` | Customer | Customer profile & communication preferences | Signed-in customer | `(marketplace)` + Account tabs | Account sub-nav | Customer auth | `noindex, nofollow` | **Proposed** |
| `/[locale]/account/favorites` | Customer | Saved properties | Signed-in customer | `(marketplace)` + Account tabs | Account sub-nav | Customer auth | `noindex, nofollow` | **Proposed** |
| `/[locale]/account/saved-searches` | Customer | Saved search alerts & one-click re-run | Signed-in customer | `(marketplace)` + Account tabs | Account sub-nav | Customer auth | `noindex, nofollow` | **Proposed** |
| `/[locale]/account/inquiries` | Customer | Submitted inquiries & viewing requests status | Signed-in customer | `(marketplace)` + Account tabs | Account sub-nav | Customer auth | `noindex, nofollow` | **Proposed** |
| `/login`, `/register` | Auth (Tenant) | Organization user sign-in / registration | Tenant CRM staff | `(auth)` | Auth split layout | Public | `noindex, nofollow` | **Existing** |
| `/dashboard`, `/analytics`, `/reports`, `/leads`, `/leads/[id]`, `/customers`, `/customers/[id]`, `/pipeline`, `/viewings`, `/offers`, `/reservations`, `/deals`, `/deals/[id]`, `/contracts`, `/projects`, `/projects/[id]`, `/buildings`, `/units`, `/units/[id]`, `/property-matching`, `/payments`, `/installments`, `/commissions`, `/tasks`, `/calendar`, `/communication`, `/marketing`, `/team`, `/settings` | Tenant CRM | Private organization operating system (29 routes) | Tenant org users | `(app)` | CRM `Sidebar` + `Topbar` | Tenant auth + RBAC | `noindex, nofollow` (explicit meta to be added) | **Existing** |
| `/settings?tab=marketplace` | Tenant CRM | Opt-in marketplace participation, pause/withdraw, public profile, trust status | `COMPANY_ADMIN` | `(app)` | Settings tabs | Tenant auth + `settings` | `noindex, nofollow` | **Proposed** (new tab in existing `/settings`) |
| `/marketplace-listings` | Tenant CRM | Centralized list of org's marketplace submissions, moderation feedback, preview links | `COMPANY_ADMIN`, `PROPERTY_MANAGER`, `MARKETING_MANAGER` | `(app)` | CRM `Sidebar` (`inventory` or `marketing` group) | Tenant auth + publishing perm | `noindex, nofollow` | **Proposed** |
| `/units/[id]` (new tab/panel) & `/projects/[id]` (new tab/panel) | Tenant CRM | Individual unit/project publish toggle, submission status, feedback, preview | Authorized org roles | `(app)` | Detail page tabs | Tenant auth + publishing perm | `noindex, nofollow` | **Proposed** (enhancement) |
| `/admin` | Superadmin | Platform overview (KPIs, pending queue preview, health summary) | MALAKY Studio platform admins | `(superadmin)` | Admin rail | Platform admin auth | `noindex, nofollow` | **Proposed** |
| `/admin/organizations` | Superadmin | Tenants list (plan, status, marketplace opt-in, trust badge, search/filter) | Platform admins | `(superadmin)` | Admin rail | Platform admin auth | `noindex, nofollow` | **Proposed** |
| `/admin/organizations/[id]` | Superadmin | Organization detail (overview, trust toggle, subscription, published listings, activity) | Platform admins | `(superadmin)` | Admin rail | Platform admin auth | `noindex, nofollow` | **Proposed** |
| `/admin/moderation` | Superadmin | Marketplace moderation queue (SLA age, status tabs, org trust context) | Platform moderators | `(superadmin)` | Admin rail | Platform admin auth | `noindex, nofollow` | **Proposed** |
| `/admin/moderation/[listingId]` | Superadmin | Full listing review (gallery, copy, pricing, checklist, approve/reject/request-changes) | Platform moderators | `(superadmin)` | Admin rail | Platform admin auth | `noindex, nofollow` | **Proposed** |
| `/admin/listings` | Superadmin | Published listings management (search, suspend, archive, feature toggle) | Platform admins | `(superadmin)` | Admin rail | Platform admin auth | `noindex, nofollow` | **Proposed** |
| `/admin/trusted-organizations` | Superadmin | Dedicated trusted-org roster (grant/revoke administrative trust + reason) | Platform admins | `(superadmin)` | Admin rail | Platform admin auth | `noindex, nofollow` | **Proposed** |
| `/admin/subscriptions` | Superadmin | Subscription & plan overview across tenants (read-only until billing backend exists) | Platform admins | `(superadmin)` | Admin rail | Platform admin auth | `noindex, nofollow` | **Proposed** |
| `/admin/analytics` | Superadmin | Platform-wide marketplace & tenant adoption metrics | Platform admins | `(superadmin)` | Admin rail | Platform admin auth | `noindex, nofollow` | **Proposed** |
| `/admin/featured` | Superadmin | Featured listings & placement ordering UI | Platform admins | `(superadmin)` | Admin rail | Platform admin auth | `noindex, nofollow` | **Proposed** |
| `/admin/support` | Superadmin | Platform announcements & tenant support inbox | Platform admins | `(superadmin)` | Admin rail | Platform admin auth | `noindex, nofollow` | **Proposed** |
| `/admin/audit-logs` | Superadmin | Administrative & moderation audit activity viewer (filters, diffs) | Platform admins | `(superadmin)` | Admin rail | Platform admin auth | `noindex, nofollow` | **Proposed** |
| `/admin/settings` | Superadmin | Platform-level defaults & moderation policy display | Platform admins | `(superadmin)` | Admin rail | Platform admin auth | `noindex, nofollow` | **Proposed** |

---

## 7. Public Website UX & Page Structure (**Proposed**)

**Positioning:** ABLAJ is an **enterprise Real Estate Operating System** — unifying CRM, inventory, sales execution, finance, analytics, and an opt-in marketplace — **not** a generic lead-list CRM.

**Visual Language:** Full-width Warm Ivory (`#F7F3ED`) and crisp White (`#FFFFFF`) alternating editorial bands, Deep Indigo (`#24182F`) high-contrast hero/CTA sections with Light Champagne (`#EADBCB`) architectural hairline grids (inspired by the existing `apps/web/app/(auth)/layout.tsx` backdrop), generous whitespace, zero neon gradients, Inter/Tajawal typographic contrast.

### Page Blueprints
1. **Homepage (`/[locale]`):**
   - Hero band: clear value prop, primary CTA ("Request a Demo"), secondary CTA ("Explore Marketplace"), polished UI showcase frame of the real CRM dashboard (light/dark preview tabs).
   - Ecosystem strip: Developers · Brokerages · Property Managers · Buyers (4 concise pillars).
   - Operating System Lifecycle band: 4 interactive tabs mirroring real modules — *Capture & Qualify*, *Manage Inventory*, *Close & Collect*, *Publish to Marketplace*.
   - Localization & Trust highlight: Built for Arabic (RTL) & English (LTR) with currency-neutral multi-market workflows.
   - Metrics/Proof band (only verified or clearly flagged placeholder figures pending marketing copy approval).
   - Conversion footer CTA + structured links.
2. **Features (`/[locale]/features`):** Categorized capability matrix with real module screenshots/mockups mapped 1:1 to existing CRM routes (Sales, Inventory, Finance, Operations, Analytics, Opt-in Marketplace).
3. **Solutions (`/[locale]/solutions`):** Three tailored tracks — *Real Estate Developers* (unit heatmaps, installments, projects), *Brokerage Teams* (pipeline, commissions, matching), *Multi-Branch Portfolios* (RBAC, analytics, marketplace publishing).
4. **Pricing (`/[locale]/pricing`):** Monthly/annual toggle (UI state only until pricing is finalized), 3-tier comparison cards (`Starter`, `Growth`, `Enterprise` — **Unknown:** final prices & entitlements), clear note that **Marketplace Trust is administrative, never a paid feature**, expandable FAQ Accordion.
5. **Contact / Request a Demo (`/[locale]/contact`):** Two-column layout (demo value summary + validated `react-hook-form` + `zod` form: name, work email, phone `dir="ltr"`, company, role, team size, market, message, honeypot field, localized inline errors, success confirmation card).

### Reusable Marketing Components (`apps/web/components/marketing/`)
`MarketingHeader`, `MarketingFooter`, `HeroSection`, `SectionShell`, `FeatureShowcaseTabs`, `BentoCapabilityGrid`, `SolutionTrackCard`, `PricingTierCard`, `FaqAccordion`, `DemoRequestForm`, `CtaBand`.

---

## 8. Marketplace UX & Page Structure (**Proposed**)

### Product Privacy & Publication Guarantees (UI Level)
- **Public projections only:** Components accept strictly `PublicListing`, `PublicProject`, and `PublicOrganization` view models — never internal CRM types (`Unit` with `deal`, `reservation`, `notes`, or `Project` with `unitStatusSummary` internal counts unless explicitly approved as public).
- **Zero private leaks:** Never render internal agent IDs, deal numbers, reservation expiry, customer names, commissions, internal notes, or draft/rejected/suspended listings on public routes.

### Page Blueprints
1. **Marketplace Homepage (`/[locale]/marketplace`):**
   - Clean architectural search hero: Sale/Rent intent toggle, Location input, Property Type select, Price range trigger, Search CTA.
   - Featured Published Listings grid (3 columns desktop, 2 tablet, 1 mobile).
   - Browse by Property Type (Apartment, Villa, Townhouse, Penthouse, Duplex, Studio, Office, Shop).
   - Featured Projects carousel/grid (links to `/marketplace/projects/[slug]`).
   - Verified/Trusted Organizations spotlight (clearly distinguishing administrative Trust badge).
   - Subtle "Are you a developer or brokerage? List with ABLAJ" conversion band.
2. **Search Results (`/[locale]/marketplace/search`):**
   - Sticky filter bar on desktop + `Sheet` filter drawer on mobile with active removable filter chips + "Clear all".
   - Filters: Listing purpose (Sale/Rent), City/District, Property Type, Finishing, Price min/max, Area min/max (sqm), Bedrooms, Bathrooms, Project, Organization, Amenities, Trusted orgs only.
   - Sort dropdown: Recommended/Featured, Newest, Price Low->High, Price High->Low, Area Largest.
   - Results header: localized ICU plural count (`N properties found`), optional Map view slot (**Unknown:** map provider decision).
   - Property Cards: `aspect-[4/3]` `next/image` with graceful placeholder, Favorite heart toggle (prompts customer login modal if signed out), Featured/Trusted badges (subtle, restrained), Price (`formatMoneyOptional`), Title, Location, specs (`Bed`/`Bath`/`Area`), Published Org badge.
   - Reuse `<Pagination />`, `<EmptyState />` (with "Reset filters" + "Save this search"), `<LoadErrorBanner />`, and matching card Skeleton grid.
3. **Property Detail (`/[locale]/marketplace/properties/[slug]`):**
   - Breadcrumbs (`Marketplace > City > Property Title`).
   - Photo gallery hero (1 primary + 4 thumbnails on desktop; swipeable strip on mobile) opening keyboard-navigable Lightbox.
   - Two-column body:
     - *Main column:* Title, address/district, Price (explicit currency via `formatMoneyOptional`), key specs strip (Type, Area, Built-up, Bedrooms, Bathrooms, Parking, Finishing, Delivery Date), sanitized plain-text description, Amenities grid, Project link card (if belonging to a project), Similar Published Properties rail.
     - *Sticky inline-end sidebar:* Organization card (logo, name, Trusted badge if applicable, link to public org profile), primary **"Request a Viewing"** CTA, secondary **"Send Inquiry"** form (name, email, phone `dir="ltr"`, message, preferred contact channel), Favorite & Share link buttons. Mobile uses a sticky bottom CTA bar opening the Inquiry/Viewing `Sheet`.
4. **Project Detail (`/[locale]/marketplace/projects/[slug]`):**
   - Hero gallery, developer & organization attribution, completion date, status badge (public-safe subset), location summary, description, amenities, and paginated grid of **only published units** belonging to that project.
5. **Public Organization Profile (`/[locale]/marketplace/organizations/[slug]`):**
   - Banner/header with logo, organization name, optional **Trusted Organization** badge (with tooltip explaining administrative verification), public bio, cities served, public contact channels, Tabs for *Published Properties* and *Published Projects*.

### Marketplace Components (`apps/web/components/marketplace/`)
`MarketplaceHeader`, `MarketplaceFooter`, `PropertyCard`, `PropertyCardSkeleton`, `PropertyGallery`, `PropertyLightbox`, `SearchBar`, `SearchFiltersPanel`, `SearchFiltersDrawer`, `ActiveFilterChips`, `SortSelect`, `InquiryForm`, `ViewingRequestDialog`, `FavoriteButton`, `SaveSearchDialog`, `OrganizationPublicCard`, `TrustedOrgBadge`, `ListingStatusBadge`.

---

## 9. Organization Publishing UX (Inside Existing Tenant CRM) (**Proposed**)

Preserves all existing CRM workflows without altering Sales, Inventory, or Finance screens.

### Confirmed Product Rules Reflected in UI
- **Publishing is OPT-IN** (disabled by default; enabling participation **never** auto-publishes properties).
- **Moderation is HYBRID** (Trusted organizations publish eligible listings directly; non-trusted organizations submit for MALAKY Studio review; Trust is administrative, never paid).

### Opt-In Lifecycle & Hybrid Moderation State Machine

```mermaid
stateDiagram-v2
    [*] --> NotEnrolled: Org default
    NotEnrolled --> EnrolledActive: Admin activates Opt-In
    EnrolledActive --> Paused: Admin pauses participation
    Paused --> EnrolledActive: Admin resumes
    EnrolledActive --> Withdrawn: Admin withdraws (ConfirmDialog)
    Paused --> Withdrawn: Admin withdraws (ConfirmDialog)

    state "Per-Property Publication State (requires EnrolledActive)" as Prop {
        [*] --> DRAFT
        DRAFT --> PENDING_REVIEW: Submit (Non-Trusted Org)
        DRAFT --> PUBLISHED: Publish (Trusted Org, eligible)
        PENDING_REVIEW --> APPROVED: MALAKY approves
        APPROVED --> PUBLISHED: System/Admin publishes
        PENDING_REVIEW --> REJECTED: MALAKY rejects (reason shown)
        PENDING_REVIEW --> RESUBMISSION_REQUIRED: MALAKY requests changes
        RESUBMISSION_REQUIRED --> PENDING_REVIEW: Org edits & resubmits
        REJECTED --> DRAFT: Org revises draft
        PUBLISHED --> SUSPENDED: MALAKY suspends (reason shown)
        PUBLISHED --> ARCHIVED: Org unpublishes / unit sold
        SUSPENDED --> PENDING_REVIEW: Org appeals/resubmits
    }
```

### Status Presentation Matrix (**Proposed**)

| Status | Visual Tone (`ListingStatusBadge`) | Visible to Public? | Tenant Org UX & Available Action | Superadmin UX & Available Action |
|---|---|---|---|---|
| `DRAFT` | Neutral (`bg-muted text-muted-foreground`) | No | Editable; shows readiness checklist (photos, price, description) + Submit/Publish CTA | Hidden from queue |
| `PENDING_REVIEW` | Info (`bg-info/10 text-info`) | No | Read-only banner "Under MALAKY Studio review" + Withdraw submission | Appears in moderation queue with SLA age |
| `APPROVED` | Info/Primary (`bg-primary/10 text-primary`) | Conditional* | "Approved — awaiting go-live" notice | Confirm publish / schedule |
| `PUBLISHED` | Success (`bg-success/10 text-success`) | **Yes** | Live badge, public preview link, Edit (note: may re-trigger review), Unpublish/Archive | View live, Feature toggle, Suspend |
| `RESUBMISSION_REQUIRED` | Warning (`bg-warning/10 text-warning`) | No | Prominent Alert showing moderator feedback + checklist + "Edit & Resubmit" | Awaiting tenant update |
| `REJECTED` | Destructive (`bg-destructive/10 text-destructive`) | No | Prominent Alert showing rejection reason + "Return to Draft" | Read-only archive + appeal note |
| `SUSPENDED` | Destructive (`bg-destructive/10 text-destructive`) | No (removed) | High-visibility Alert explaining suspension reason & policy contact | Lift suspension / Archive |
| `ARCHIVED` | Neutral muted (`border-border bg-muted/60`) | No | History record; "Duplicate to Draft" / "Republish" if unit eligible | Read-only record |

*\*Exact transition between `APPROVED` and `PUBLISHED` to be confirmed with backend.*

### Placement Inside Existing CRM
1. **`/settings?tab=marketplace`:** New tab inside `apps/web/app/(app)/settings/settings-client.tsx` (visible to authorized admins):
   - Participation card showing current state (`Not Enrolled`, `Active`, `Paused`, `Withdrawn`) with clear plain-language statement: *"Activating marketplace participation does not automatically publish your units."*
   - Trust status card (read-only informational display: `Standard Review` vs `Trusted Organization`, with clear note that trust is granted administratively by MALAKY Studio).
   - Public Organization Profile form (public display name, logo, bio EN/AR, public phone/email, cities served).
   - Destructive `ConfirmDialog` for **Pause** (hides live listings temporarily) and **Withdraw** (unpublishes org portfolio from public search).
2. **`/marketplace-listings` (new sidebar route):** Overview table (`DataTableCard`) with KPI counts by status, filter tabs (`All`, `Published`, `Pending Review`, `Action Required`, `Draft`, `Archived`), moderation feedback preview, and quick links to unit edit / public preview.
3. **`/units/[id]` & `/projects/[id]` enhancement:** Add a clean **"Marketplace"** tab inside existing detail pages displaying the readiness checklist (cover image, title, description, price, valid currency, location), explicit Publish/Submit button, `ListingStatusBadge`, moderation feedback `Alert`, and **"Open Public Preview"** link (opens in safe read-only preview mode).

---

## 10. MALAKY Studio Superadmin UX (**Proposed**)

A **distinct platform-level control plane** under `/admin/**` — visually coherent with ABLAJ (`Inter`/`Tajawal`, Deep Indigo `#24182F`, Champagne `#EADBCB`, semantic tokens) yet unmistakably separated from tenant CRMs via:
- Dedicated sidebar header displaying **MALAKY Studio** + `"PLATFORM CONTROL PLANE"` eyebrow badge.
- Hairline Champagne inline-start accent indicator and neutral slate-tinted workspace chrome in light mode (higher information density: `13px` dense tables, compact KPI strip).
- Zero tenant-level CRM menu items (`Leads`, `Pipeline`, `Deals`, etc. never appear in `/admin`).

### Proposed Admin Modules & Navigation (`ADMIN_NAV_GROUPS`)
1. **Overview (`/admin`):** Platform KPI strip (Total Tenants, Active Marketplace Orgs, Trusted Orgs, Pending Reviews, Published Listings, Platform Inquiries 30d), urgent Moderation Queue preview, recent platform audit activity, adoption trend chart (Recharts with RTL wrapper).
2. **Organizations (`/admin/organizations` & `[id]`):** Filterable `DataTableCard` (plan, org status, marketplace opt-in, trust badge, listings count, created date). Detail page with tabs: *Overview*, *Marketplace & Trust* (grant/revoke administrative trust with mandatory reason via `ConfirmDialog`), *Listings*, *Subscription* (read-only view), *Audit Activity*.
3. **Moderation Queue (`/admin/moderation` & `[listingId]`):** Split/queue table ordered by submission age (`oldest first`), filterable by status (`PENDING_REVIEW`, `RESUBMISSION_REQUIRED`, `APPEALED`), org trust badge, city, and type. Review screen shows full photo gallery, raw EN/AR listing copy, pricing & currency check, side-by-side **Org Trust & History** card, moderation checklist, and action bar (`Approve`, `Request Changes` with required note, `Reject` with required reason, `Suspend`).
4. **Published Listings (`/admin/listings`):** Platform-wide inventory table with bulk/single `Feature`, `Suspend`, and `Archive` actions (`ConfirmDialog` with mandatory reason).
5. **Trusted Organizations (`/admin/trusted-organizations`):** Dedicated view to review, grant, or revoke administrative trust status (explicitly decoupled from paid plans), showing who granted trust, when, and why.
6. **Subscriptions (`/admin/subscriptions`):** Read-only overview of tenant plan tiers, billing status, and renewal dates (no payment/checkout mutations invented on frontend).
7. **Platform Analytics (`/admin/analytics`):** Marketplace views/inquiries funnel, top cities, moderation turnaround SLA, tenant opt-in adoption chart.
8. **Featured Listings (`/admin/featured`):** Curate homepage/search featured placements with start/end dates and display order controls.
9. **Support & Announcements (`/admin/support`):** Create/schedule platform-wide tenant banners/announcements (EN/AR) and view support queue.
10. **Audit Activity Viewer (`/admin/audit-logs`):** Filterable immutable table (actor, action, target entity, org, timestamp, expandable before/after field diff).
11. **Platform Settings (`/admin/settings`):** Display/manage platform defaults (review checklist items, prohibited-content guidelines, default pagination, maintenance banner — pending backend contract).

---

## 11. Customer Experience (**Proposed**)

Customer accounts (`/account/**`) are **completely distinct** from Tenant CRM staff accounts (`/login`, `UserRole`):
- **Authentication UI:** `/[locale]/account/login` and `/[locale]/account/register` (compact centered card inside Marketplace shell — email/password + optional phone/social provider placeholders pending backend decision). Returning from a property Favorite/Save Search action restores the exact URL and resumes the intended prompt.
- **Guest browsing:** Viewing search results, properties, projects, org profiles, and submitting basic inquiries/viewing requests should work seamlessly for guests (**Backend Dependency:** anti-spam protection required).
- **Favorites (`/[locale]/account/favorites`):** Grid of saved `PropertyCard` items with remove action, sold/unpublished graceful banner (*"This listing is no longer available"*), and empty state linking back to `/marketplace/search`.
- **Saved Searches (`/[locale]/account/saved-searches`):** Cards summarizing saved filter chips, alert frequency toggle (if supported by backend), one-click "Run Search", and delete (`ConfirmDialog`).
- **Inquiries & Viewing Requests (`/[locale]/account/inquiries`):** Two tabs (`Inquiries`, `Viewing Requests`) showing property thumbnail, organization name, submitted date, preferred slot, and safe customer-facing status (never exposing internal CRM lead scores, agent notes, or pipeline stages!).
- **Profile (`/[locale]/account`):** Name, email, phone (`dir="ltr"`), preferred language (`en`/`ar`), communication preferences, sign out, and account deletion request CTA (`ConfirmDialog`).

---

## 12. Frontend Design System Recommendations

- **Preserve & Extend, Do Not Fragment:** Reuse `apps/web/app/globals.css` CSS tokens across all four surfaces. Never introduce a second brand color palette or third-party UI kit (no MUI/Ant/Chakra alongside Radix + Tailwind).
- **Surface-Specific Density Tokens (Proposed):**
  - *Marketing:* Relaxed section padding (`py-16 lg:py-24`), display scale `36px–52px` (`.typo-marketing-display`), max container `max-w-7xl`.
  - *Marketplace:* Balanced discovery rhythm (`max-w-7xl`, `gap-5 lg:gap-6`), `aspect-[4/3]` photo ratios, crisp single-border cards.
  - *Tenant CRM:* Unchanged (`p-4 sm:p-6`, `max-w-screen-2xl`).
  - *Superadmin:* Dense operational layout (`max-w-[1600px]`, compact table rows `py-2`, explicit `"PLATFORM"` badge).
- **Contrast Discipline:** Maintain verified WCAG AA contrast ratios (`>= 4.5:1`). Use `text-primary` (`16.81:1`) for light-mode inline text links instead of `text-accent` (`3.97:1`). Never use `#A49AAA` for light-mode body text.
- **Asset Readiness (**Unknown**):** `apps/web/public` does not currently exist; only `public/assets/aistudio/` exists at repo root. Final production ABLAJ SVG wordmarks (confirming Arabic diacritic `أبلج` vs `أبلح` flagged in `ABLAJ_FRONTEND_AUDIT.md`) and MALAKY Studio lockup SVGs should be added to `apps/web/public/brand/` before Marketing launch.

---

## 13. Frontend SEO Requirements

### Current State Audit (**Verified**)
- `apps/web/app/layout.tsx`: Exports `generateMetadata()` with `title` template, `description`, and basic `openGraph` (`title`, `description`, `siteName`, `locale`, `type`).
- `apps/web/app/sitemap.ts` & `apps/web/app/robots.ts`: **Absent.**
- `metadataBase`, `alternates.canonical`, `alternates.languages` (`hreflang`), `twitter` card, JSON-LD (`application/ld+json`), and `robots: { index: false, follow: false }` on `(app)`/`(auth)`: **Absent.**
- `apps/web/i18n/request.ts`: Cookie-only locale resolution — incompatible with distinct indexable EN/AR URLs.

### Required Frontend SEO Implementation (**Proposed**)
1. **URL-Prefix Locale Routing:** Introduce `/en/...` and `/ar/...` for `(marketing)` and `(marketplace)` so every public page has a unique, crawlable URL per language.
2. **`metadataBase` & Dynamic Metadata:** Set `metadataBase` in root layout from `NEXT_PUBLIC_APP_URL`. Generate localized `title`, `description`, `openGraph` (including dynamic OG image URLs), and `twitter: { card: 'summary_large_image' }` on every public page.
3. **Canonical & `hreflang`:** Every public page emits `alternates.canonical` pointing to itself, `alternates.languages` for `en`, `ar`, and `x-default`. Combinatorial search query pages (`/marketplace/search?...`) canonicalize to clean category/city paths or emit `noindex, follow` to prevent duplicate-content bloat.
4. **JSON-LD Structured Data (serialized safely, never raw unescaped HTML):**
   - Homepage: `Organization` + `SoftwareApplication`
   - Property Detail: `RealEstateListing` / `SingleFamilyResidence` or `Apartment` with `Offer` (`price`, `priceCurrency`, `availability`) + `BreadcrumbList`
   - Project Detail: `Residence` / `Place` + `BreadcrumbList`
   - FAQ (Pricing): `FAQPage`
5. **Sitemap & Robots:**
   - `apps/web/app/robots.ts`: Allow `/` (`en`/`ar` marketing & marketplace), disallow `/dashboard`, `/leads`, `/customers`, `/pipeline`, `/settings`, `/admin`, `/account`, `/login`, `/register`, `/api/`.
   - `apps/web/app/sitemap.ts`: Static marketing routes + paginated dynamic published properties, projects, and public organizations (**Backend Dependency:** public slug + `updatedAt` feed).
6. **Private Route `noindex`:** Add `robots: { index: false, follow: false }` in `apps/web/app/(app)/layout.tsx`, `apps/web/app/(auth)/layout.tsx`, `apps/web/app/(superadmin)/layout.tsx`, and customer `/account/**` layouts.
7. **Stable Slugs & Image Metadata:** Require immutable/redirect-safe localized slugs for properties, projects, and organizations (**Backend Dependency**); render descriptive localized `alt` text on every property photo.

---

## 14. Frontend Security Considerations

> **CRITICAL PRINCIPLE: Frontend visibility restrictions are NOT authorization controls.**  
> Hiding buttons via `useCan()`, guarding routes in `middleware.ts`, or splitting UI groups never protects data. The backend must independently enforce authentication, tenant isolation, customer ownership, publication state, and platform-admin RBAC on every request.

| Risk Area | Verified Current State / Expansion Exposure | Frontend Mitigation (**Proposed**) | Required Backend Protection (**Backend Dependency**) |
|---|---|---|---|
| **XSS / Untrusted property copy** | Currently `0` `dangerouslySetInnerHTML`/`innerHTML` sinks in `apps/web` | Render all user-generated listing descriptions, org bios, and moderation notes as **plain React text nodes** (`whitespace-pre-line`). Never inject raw HTML or markdown without strict allowlist sanitization. | Input validation & sanitization on write. |
| **Private data leakage in RSC props** | Public pages don't exist yet; CRM types (`Unit`, `Project`) contain internal fields (`deal`, `reservation`, `notes`) | Pass strictly typed `PublicListing` / `PublicProject` / `PublicOrg` projections to public Client Components — never serialize raw CRM objects in Server Component props. | Dedicated public read endpoints returning strictly whitelisted fields for published items only. |
| **Preview demo shims & mock Supabase keys** | **Verified:** `demo-session` / `demo-token` in `apps/web/lib/auth.ts`, `api.ts`, `middleware.ts`; mock URL/key fallbacks in `apps/web/lib/supabase/client.ts` & `server.ts` | Ensure `demo-session` is completely disabled in production builds and never accepted by `customerApi` or `adminApi`. | Remove/gate demo middleware bypass in `apps/api` before production launch. |
| **Unsafe image URLs & SVG uploads** | `next.config.mjs` allows `*.supabase.co/storage/v1/object/**`; `imageUrls` not yet rendered | Restrict rendered image URLs to HTTPS + configured CDN/storage origins via `next/image`. Never render user-uploaded SVGs inline. | Signed/validated upload pipeline rejecting executable content & SVGs. |
| **Insecure `localStorage` usage** | **Verified:** Only sidebar collapsed state (`localStorage`) is stored currently | Never store tokens, customer PII, favorites cache with private notes, or admin role flags in `localStorage`. | `HttpOnly; Secure; SameSite` cookies / Supabase session lifecycle. |
| **Public form abuse & spam** | Contact/Demo, Inquiry, Viewing Request forms accept unauthenticated input | Include honeypot field, disable double-submit, surface clear localized `429` rate-limit messages. | Rate limiting, CAPTCHA/bot verification, payload validation, CSRF protection. |
| **Information-exposing errors** | `getErrorMessage()` (`apps/web/lib/api.ts:76`) forwards raw `response.data.error` | Map HTTP status codes (`401`, `403`, `404`, `422`, `429`, `5xx`) to friendly localized dictionary messages on public and admin surfaces. | Sanitize backend error payloads (no stack traces, SQL, or tenant existence leaks). |
| **Environment variables** | Verified only `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY` used client-side (`CRON_SECRET` server-only) | Never prefix secrets with `NEXT_PUBLIC_`; validate required public URLs (`NEXT_PUBLIC_APP_URL`) cleanly. | Keep service-role keys, webhooks, and admin secrets strictly server-side. |

---

## 15. Responsive Design & Accessibility Requirements

### Responsive Behavior Matrix (**Proposed**)
- **Desktop (`>= 1024px` / `1280px` / `1440px`):** Multi-column marketing bands, horizontal Marketplace filter bar, 3-column listing grid, sticky Property Detail inquiry rail, full CRM & Superadmin sidebars, horizontal `overflow-x-auto` data tables.
- **Tablet (`768px–1023px`):** 2-column listing grids, collapsible navigation drawer (reusing Radix `mobile-nav-drawer` pattern), stacked 2-column spec grids, filter drawer toggle.
- **Mobile (`390px`):** Single-column stacked cards, horizontal-scrolling thumbnail/gallery strip with swipe support, full-height filter `Sheet`, sticky bottom CTA bar on Property Detail (`Request Viewing` / `Inquire`), compact mobile agenda/card alternatives for Superadmin moderation queue rows, `min-h-[44px]` touch targets on primary interactive controls.

### Accessibility Checklist (**Proposed** — extending verified Phase 6 baseline of `115` `focus-visible:` / `314` `aria-*` / `49` `role=`)
- Semantic landmarks (`<header>`, `<nav aria-label>`, `<main id="main-content">`, `<footer>`, skip-to-content link on every shell).
- One `<h1>` per page, sequential heading hierarchy (`h1` -> `h2` -> `h3`).
- Keyboard-complete Radix `Dialog`, `Sheet`, `DropdownMenu`, `Tabs`, `Accordion`, and Lightbox (`ArrowLeft`/`ArrowRight` mirrored properly in RTL, `Escape` closes and restores focus to trigger).
- Explicit `<label htmlFor>` + `aria-invalid` + `aria-describedby` pointing to localized field error text (`role="alert"` for form summary errors).
- `aria-pressed` on Favorite/filter toggle buttons; `aria-live="polite"` status announcements when search result counts update or filters clear.
- WCAG AA contrast (`>= 4.5:1` normal text, `>= 3:1` large text/UI boundaries) in both Light & Dark modes.
- Direction-aware icon mirroring (`rtl:rotate-180` on arrows/chevrons) and `dir="ltr"` isolation on phone numbers, emails, slugs, and numeric inputs.
- Full compliance with `@media (prefers-reduced-motion: reduce)`.

---

## 16. Performance Recommendations (**Proposed**)

1. **Server Components by Default on Public Surfaces:** Render Marketing pages, Marketplace search results, Property Detail, Project Detail, and Org Profile as Server Components so zero unnecessary JS (no Recharts, no Zustand, no Axios, no CRM hooks) ships to public visitors. Isolate only interactive islands (`SearchBar`, `FavoriteButton`, `PropertyGallery`, `InquiryForm`, `LanguageSwitcher`, `Sheet` drawer) as `'use client'`.
2. **Rendering & Caching Strategy:**
   - Marketing pages: Static / ISR (`revalidate: 3600` or on-demand).
   - Marketplace homepage & detail pages: Dynamic SSR or short ISR (`revalidate: 60–300`) coordinated with backend cache-invalidation webhooks on unpublish/suspend so removed listings don't linger publicly.
   - CRM & Superadmin: Authenticated dynamic client rendering via TanStack Query (existing pattern).
3. **Image Optimization:** Replace future property `<img>` usage with `next/image` (`sizes`, `priority` on hero/first gallery image only, lazy load below-the-fold cards, fixed `aspect-[4/3]` / `aspect-[16/9]` containers to prevent CLS).
4. **Route-Level Code Splitting & Bundle Hygiene:** Keep Recharts out of `(marketing)` and `(marketplace)` completely; lazy-load Lightbox modal and any future interactive Map widget via `next/dynamic`. Remove the 3 unused dependencies already audited in Phase 6 (`@radix-ui/react-avatar`, `@tanstack/react-query-devtools`, `date-fns`).
5. **Search & Table Performance:** URL-driven search params (`?city=...&page=2`) for shareable, cacheable SSR results and debounced (`300ms`) filter updates; server-side pagination (`12–24` cards/page in Marketplace, `25` rows/page in Superadmin) rather than fetching full lists into the browser.

---

## 17. Backend Integration Requirements for Claude

> **All items below are `BACKEND REQUIREMENT — TO BE DESIGNED AND IMPLEMENTED SEPARATELY`.**  
> None of these endpoints currently exist in `apps/api/src/modules` or `apps/web/lib/hooks/`. Conceptual shapes below express **frontend UI needs only** — exact URLs, HTTP verbs, storage, and security implementation belong to Claude.

### 17.1 Public Marketplace Read Operations
| Operation | Purpose | Expected Inputs | Conceptual Output | Auth Context | Frontend Usage |
|---|---|---|---|---|---|
| **List / Search Published Listings** | Search & paginate published properties only | `locale`, `purpose`, `city`, `district`, `type`, `finishing`, `minPrice`, `maxPrice`, `minArea`, `maxArea`, `bedrooms`, `bathrooms`, `projectSlug`, `orgSlug`, `amenities[]`, `featured`, `trustedOnly`, `sort`, `page`, `limit` | `{ items: PublicListingSummary[], total, page, totalPages, availableFacets }` (strictly public fields + explicit `currency`) | Public (no token) | `/[locale]/marketplace`, `/search` |
| **Get Published Listing by Slug** | Property detail + similar listings | `slug`, `locale` | `PublicListingDetail` (gallery URLs, specs, sanitized copy, amenities, project summary, org public card, `currency`, `updatedAt`, `redirectSlug?`) + `similarListings[]` | Public | `/[locale]/marketplace/properties/[slug]` |
| **List Published Projects / Get by Slug** | Featured projects & project detail page | `slug`, `city`, `featured`, `page`, `limit`, `locale` | `PublicProjectDetail` + paginated `PublicListingSummary[]` (published units only) | Public | `/[locale]/marketplace`, `/projects/[slug]` |
| **Get Public Organization Profile** | Public agency/developer page | `slug`, `locale` | `{ name, slug, logoUrl, bio, cities, publicContact, isTrusted, featuredProjects[], publishedListingsCount }` (no internal org/user/billing data) | Public | `/[locale]/marketplace/organizations/[slug]` |
| **Public Sitemap Index Feed** | Build XML sitemap | `cursor`, `limit` | Paginated `{ type: 'property'|'project'|'org', slug, updatedAt, locales[] }` | Public / build-time | `apps/web/app/sitemap.ts` |

*UI States:* Skeleton grids on load; `EmptyState` with reset-filters CTA on zero results; `LoadErrorBanner` with retry on failure; `404` for unpublished/suspended/missing slugs (or `308` redirect if slug changed).

### 17.2 Customer Account Operations
| Operation | Purpose | Expected Inputs | Conceptual Output | Auth Context | Frontend Usage |
|---|---|---|---|---|---|
| **Customer Sign-Up / Sign-In / Sign-Out / Session Me** | Separate buyer identity (distinct from tenant CRM roles) | `name`, `email`, `password`, `phone?`, `preferredLocale` | `{ id, name, email, phone, preferredLocale, emailVerified }` | Customer auth | `/[locale]/account/login`, `register`, header state |
| **Update Profile / Request Account Deletion** | Manage buyer profile & privacy | `name`, `phone`, `preferredLocale`, `marketingOptIn` | Updated profile / deletion confirmation | Customer auth | `/[locale]/account` |
| **Favorites CRUD (List / Add / Remove)** | Save & unsave published properties | `listingId`, `page`, `limit` | Paginated `PublicListingSummary[]` (with `isAvailable` flag if later unpublished/sold) | Customer auth | `FavoriteButton`, `/[locale]/account/favorites` |
| **Saved Searches CRUD (List / Create / Toggle Alert / Delete)** | Store & re-run filter sets | `name`, `filters`, `alertFrequency` | Saved search items with `id`, `filters`, `lastMatchedAt` | Customer auth | `SaveSearchDialog`, `/[locale]/account/saved-searches` |

### 17.3 Customer Inquiry, Viewing Request & Marketing Lead Operations
| Operation | Purpose | Expected Inputs | Conceptual Output | Auth Context | Frontend Usage |
|---|---|---|---|---|---|
| **Submit Public Property Inquiry** | Buyer contacts org about a published listing | `listingId`, `name`, `email`, `phone`, `message`, `preferredChannel`, `locale`, anti-spam token | `{ referenceId, status: 'RECEIVED' }` (never expose internal CRM lead ID) | Public (guest) or Customer auth | Property Detail `InquiryForm` |
| **Submit Public Viewing Request** | Buyer requests property tour slot | `listingId`, `name`, `email`, `phone`, `preferredDate`, `preferredSlot`, `notes`, anti-spam token | `{ referenceId, status: 'REQUESTED' }` | Public (guest) or Customer auth | Property Detail `ViewingRequestDialog` |
| **List Customer's Own Inquiries & Viewing Requests** | Buyer tracks submitted requests | `type`, `page`, `limit` | Safe buyer-facing status summary + listing & org summary (no internal CRM notes/scores) | Customer auth | `/[locale]/account/inquiries` |
| **Submit Marketing Demo / Contact Form** | Capture B2B SaaS sales lead | `name`, `email`, `phone`, `company`, `role`, `teamSize`, `market`, `message`, `locale`, anti-spam token | `{ referenceId, submittedAt }` | Public (rate-limited) | `/[locale]/contact` |

### 17.4 Organization Marketplace Settings (Tenant)
| Operation | Purpose | Expected Inputs | Conceptual Output | Auth Context | Frontend Usage |
|---|---|---|---|---|---|
| **Get Marketplace Participation Status** | Render opt-in state & trust status | — | `{ participationStatus: 'NOT_ENROLLED'|'ACTIVE'|'PAUSED'|'WITHDRAWN', trustStatus: 'STANDARD'|'TRUSTED', publicProfile, completenessChecklist }` | Tenant `COMPANY_ADMIN` / authorized roles | `/settings?tab=marketplace`, `/marketplace-listings` |
| **Activate / Pause / Resume / Withdraw Participation** | Manage explicit opt-in lifecycle | `action`, `reason?`, `publicProfile?` | Updated participation status + affected live listing count | Tenant `COMPANY_ADMIN` | `/settings?tab=marketplace` (`ConfirmDialog`) |
| **Update Public Organization Profile** | Edit public branding, bio EN/AR, public contact | `displayName`, `logoUrl`, `bioEn`, `bioAr`, `publicEmail`, `publicPhone`, `cities[]` | Updated `publicProfile` | Tenant `COMPANY_ADMIN` | `/settings?tab=marketplace` |
| **Resolve Existing `/api/v1/settings/org` Gap** | Provide org `currency` & `timezone` to frontend (noted in `apps/web/lib/currency.ts`) | — | `{ id, name, slug, currency, timezone, ... }` | Tenant auth | `OrgSettings`, currency formatting across CRM & publishing |

### 17.5 Property Publication Operations (Tenant)
| Operation | Purpose | Expected Inputs | Conceptual Output | Auth Context | Frontend Usage |
|---|---|---|---|---|---|
| **List Organization's Marketplace Submissions** | Centralized management table | `status`, `entityType`, `search`, `page`, `limit` | Paginated submissions with `status`, `moderationFeedback`, `updatedAt`, `publicSlug?`, `readinessChecks` | Tenant authorized roles | `/marketplace-listings` |
| **Get Listing Readiness & Publication State** | Per-unit/project publishing panel | `entityType` (`unit`|`project`), `entityId` | `{ publicationStatus, readinessChecks[], latestFeedback, previewToken?, publicUrl? }` | Tenant authorized roles | `/units/[id]`, `/projects/[id]` Marketplace tab |
| **Save Draft / Submit / Publish / Edit / Unpublish / Archive** | Individual explicit publication workflow | `entityType`, `entityId`, `publicTitleEn/Ar`, `publicDescEn/Ar`, `purpose`, `price`, `currency`, `mediaIds[]`, `action` | Updated submission with server-determined status (`PENDING_REVIEW` vs `PUBLISHED` per hybrid moderation) | Tenant authorized roles | `/units/[id]`, `/projects/[id]`, `/marketplace-listings` |
| **Property Media Upload / Ordering** | Enable real gallery images (`imageUrls` currently unused) | `entityType`, `entityId`, signed file upload, `order[]`, `altTextEn/Ar` | Ordered media array with validated CDN URLs | Tenant authorized roles | Unit/Project form & Marketplace tab |

### 17.6 Moderation & Trust-Status Operations
| Operation | Purpose | Expected Inputs | Conceptual Output | Auth Context | Frontend Usage |
|---|---|---|---|---|---|
| **Get Moderation Queue** | Platform review backlog | `status`, `orgTrust`, `city`, `type`, `sortByAge`, `page`, `limit` | Paginated queue items with `submittedAt`, `slaAgeHours`, `orgSummary`, `listingSummary` | Platform admin / moderator | `/admin/moderation` |
| **Get Moderation Listing Detail** | Full review view with history | `listingId` | Listing copy/media/currency + org history + previous moderation decisions | Platform admin / moderator | `/admin/moderation/[listingId]` |
| **Submit Moderation Decision** | Approve / Request Changes / Reject / Suspend / Archive | `listingId`, `decision`, `reasonCode?`, `feedbackMessage` | Updated listing status + recorded audit entry | Platform admin / moderator | `/admin/moderation/[listingId]`, `/admin/listings` |
| **Update Organization Trust Status** | Grant/revoke administrative trust (non-paid) | `organizationId`, `isTrusted`, `reason` | Updated org trust status + audit metadata | Platform admin | `/admin/organizations/[id]`, `/admin/trusted-organizations` |

### 17.7 MALAKY Studio Administrative Operations
| Operation | Purpose | Expected Inputs | Conceptual Output | Auth Context | Frontend Usage |
|---|---|---|---|---|---|
| **Platform Overview KPIs & Analytics** | Executive control plane metrics | `dateRange` | Totals (tenants, opted-in orgs, trusted orgs, pending reviews, published listings, 30d inquiries), time series, top cities, SLA stats | Platform admin | `/admin`, `/admin/analytics` |
| **List / Inspect Organizations (Tenants)** | Cross-tenant directory & detail | `search`, `plan`, `status`, `participationStatus`, `isTrusted`, `page`, `limit` | Paginated org summaries & org detail object | Platform admin | `/admin/organizations`, `/admin/organizations/[id]` |
| **Manage Published & Featured Listings** | Global catalog + featured ordering | `filters`, `listingId`, `featured`, `featuredFrom/To`, `sortOrder`, `action` | Updated listing/featured configuration | Platform admin | `/admin/listings`, `/admin/featured` |
| **Platform Announcements & Support Items** | Broadcast tenant notices / support view | `titleEn/Ar`, `bodyEn/Ar`, `severity`, `target`, `startsAt`, `endsAt` | Announcement/ticket lists | Platform admin | `/admin/support` |
| **Platform Defaults / Moderation Guidelines** | Read/edit configurable checklist | Checklist items, guidelines | Platform settings object | Platform admin | `/admin/settings` |

### 17.8 Subscription & Entitlement Data Required by the UI
| Operation | Purpose | Expected Inputs | Conceptual Output | Auth Context | Frontend Usage |
|---|---|---|---|---|---|
| **List Tenant Subscriptions (Admin)** | Read-only billing/plan visibility | `plan`, `status`, `page`, `limit` | `{ orgId, orgName, planName, billingStatus, renewalDate, seatsUsed, listingQuotaUsed? }` | Platform admin | `/admin/subscriptions`, `/admin/organizations/[id]` |
| **Tenant Current Plan & Entitlements Summary** | Show plan limits gracefully (UI only) | — | `{ planName, status, features: { canUseMarketplace, maxPublishedListings? } }` | Tenant `COMPANY_ADMIN` | `/settings?tab=marketplace` |

### 17.9 Audit Activity Data Required by the UI
| Operation | Purpose | Expected Inputs | Conceptual Output | Auth Context | Frontend Usage |
|---|---|---|---|---|---|
| **Query Platform & Moderation Audit Logs** | Compliance & accountability viewer | `actorId`, `actionType`, `entityType`, `entityId`, `organizationId`, `dateFrom`, `dateTo`, `page`, `limit` | Paginated `{ id, actorName, actorRole, action, targetType, targetLabel, orgName, reason?, before?, after?, createdAt }` | Platform admin | `/admin/audit-logs`, `/admin/organizations/[id]` |

---

## 18. Frontend Implementation Roadmap

```mermaid
flowchart LR
    WS_A["Workstream A<br/>Public Website & SEO"] --> WS_F["Workstream F<br/>Integration & QA"]
    WS_B["Workstream B<br/>Marketplace Experience"] --> WS_D["Workstream D<br/>Customer Experience"]
    WS_C["Workstream C<br/>Org Publishing UI"] --> WS_E["Workstream E<br/>MALAKY Studio Admin"]
    WS_D --> WS_F
    WS_E --> WS_F
```

### Recommended Safest Implementation Order
1. **Workstream A — Public Website & SEO** *(Lowest backend risk; unblocks middleware/URL-prefix locale foundation & marketing launch immediately.)*
2. **Workstream C — Organization Publishing Experience** *(Builds inside existing authenticated CRM; feeds real listings once backend ships.)*
3. **Workstream E — MALAKY Studio Superadmin UI** *(Enables moderation & trust controls before opening the public catalog.)*
4. **Workstream B — Marketplace Experience** *(Public discovery consumes already-moderated listings from C + E.)*
5. **Workstream D — Customer Experience** *(Enhances B with accounts, favorites, saved searches, and inquiry tracking.)*
6. **Workstream F — Integration & Quality** *(Continuous end-to-end contract wiring, visual QA, a11y, SEO, and production security sign-off.)*

| Workstream | Scope & Key Components | Proposed Routes | Backend Dependencies | Localization & Testing | Acceptance Criteria | Key Risks |
|---|---|---|---|---|---|---|
| **A — Public Website & SEO** | URL-prefix locale setup, `MarketingHeader`/`Footer`, hero/tabs/bento/pricing/FAQ/demo form, `robots.ts`, `sitemap.ts`, `noindex` on private layouts | `/[locale]`, `/features`, `/solutions`, `/pricing`, `/contact` | Demo lead submission (`17.3`) | `marketingSite` ns (~160 keys); metadata/hreflang unit tests + EN/AR SSR checks | Public pages SSR cleanly without session, valid JSON-LD & `hreflang`, zero CRM bundle leak | Switching public routes to `/en`/`/ar` while keeping CRM cookie-based; missing final brand SVGs |
| **B — Marketplace Experience** | `publicFetch`, `PropertyCard`, `PropertyGallery`/`Lightbox`, `SearchFiltersPanel`/`Drawer`, `InquiryForm`, `ViewingRequestDialog`, `OrganizationPublicCard` | `/[locale]/marketplace`, `/search`, `/properties/[slug]`, `/projects/[slug]`, `/organizations/[slug]` | Public read APIs (`17.1`), guest inquiry/viewing (`17.3`), media URLs (`17.5`) | `marketplace` ns (~190 keys); currency-neutral tests, RTL gallery/keyboard tests, empty/error states | Only public DTOs rendered, `next/image` optimized, mobile filter `Sheet` & sticky CTA usable in RTL/LTR | Slug collision/changes; missing `currency` or photos on early listings; map provider undecided |
| **C — Organization Publishing Experience** | `ListingStatusBadge`, shared `Tabs`, Opt-in card, Public Profile form, Readiness checklist, Publishing tab on Units/Projects, centralized table | `/settings?tab=marketplace`, `/marketplace-listings`, tabs in `/units/[id]` & `/projects/[id]` | Org settings (`17.4`), publishing & media upload (`17.5`), entitlements (`17.8`) | `publishing` ns (~75 keys); state-matrix unit tests for all 8 statuses + `ConfirmDialog` flows | Opt-in defaults OFF, enabling never auto-publishes, clear feedback on rejected/resubmission/suspended | Users confusing CRM `UnitStatus` with `ListingStatus`; missing media upload UX blocking readiness |
| **D — Customer Experience** | `customerApi`, compact auth pages, `FavoriteButton`, `SaveSearchDialog`, account tabs & status tracker | `/[locale]/account/**` | Customer auth, favorites, saved searches (`17.2`), buyer inquiry history (`17.3`) | `customerPortal` ns (~85 keys); auth-guard isolation tests (never redirects to CRM `/login`) | Seamless return-to-listing after sign-in, zero internal CRM fields exposed | Session collision between Supabase tenant session and buyer session in same browser |
| **E — MALAKY Studio Superadmin UI** | Distinct `(superadmin)` shell, `adminApi`, dense tables, Moderation Review split view, Trust manager, Subscriptions/Analytics/Featured/Support/Audit views | `/admin`, `/admin/organizations/**`, `/admin/moderation/**`, `/admin/listings`, `/admin/trusted-organizations`, `/admin/subscriptions`, `/admin/analytics`, `/admin/featured`, `/admin/support`, `/admin/audit-logs`, `/admin/settings` | Moderation & trust (`17.6`), admin ops (`17.7`), subscriptions (`17.8`), audit logs (`17.9`) | `superadmin` ns (~210 keys); RBAC gating tests (`403` state), mandatory-reason dialogs | Visually distinct control plane, destructive actions guarded by reason + `ConfirmDialog`, zero tenant nav bleed | High table density on mobile; concurrent moderator collisions (optimistic conflict handling) |
| **F — Integration & Quality** | Swap mock/contract stubs for live APIs, remove 3 unused deps, full Lighthouse/CWV + a11y + cross-viewport QA, production security gate | All routes | All `17.1–17.9` contracts live on staging | Full `validate-i18n.mjs`, Vitest, `tsc --noEmit`, `next build`, Playwright visual matrix (`1440/1280/1024/768/390`, EN/AR, Light/Dark) | Zero P0/P1 a11y/contrast/RTL defects, `demo-session` disabled in prod, verified `robots`/`sitemap`/`noindex` | Environment RAM limits for `next build`; missing ESLint config in repo |

---

## 19. Risks & Unresolved Decisions (**Unknown**)

1. **URL Structure for Public vs Private Apps:** Confirm whether `/en` & `/ar` URL prefixes apply **only** to `(marketing)` + `(marketplace)` (keeping CRM at `/dashboard`, `/leads`, etc.) or whether separate subdomains are preferred (`ablj.com`, `market.ablj.com`, `app.ablj.com`, `admin.ablj.com`).
2. **Customer vs Tenant Auth Isolation:** Decide whether buyers and CRM staff share a single Supabase project/session cookie domain (requiring careful frontend session separation) or separate auth contexts.
3. **Final Brand SVG Assets & Copy:** Confirm production ABLAJ bilingual SVG logo (verifying Arabic diacritic `أبلج` vs `أبلح`) and MALAKY Studio control-plane logo, plus final Pricing tier names, prices, and Marketing metrics.
4. **Map Provider for Marketplace Search:** Decide whether Phase 1 Marketplace launches list-only (recommended for speed) or integrates Google Maps / Mapbox.
5. **Listing Multilingual Copy Policy:** Decide whether published listings require both EN and AR title/description, or allow single-language entries with a subtle language indicator.
6. **Multi-Currency Display Policy:** Decide whether Marketplace displays prices strictly in each listing's source ISO currency (recommended with `formatMoneyOptional`) or supports an informational buyer currency filter.
7. **`APPROVED` vs `PUBLISHED` Transition:** Confirm whether moderator approval automatically publishes immediately or pauses in `APPROVED` pending an org/admin "Go Live" click.
8. **ESLint & CI Environment:** Repository currently lacks `.eslintrc*`; adding one should be approved separately before Workstream F.
9. **Production Security Blocker:** Existing `demo-session` / `demo-token` preview shims and mock Supabase fallbacks must be gated/removed prior to launching any public or admin surface.

---

## 20. Exact Inspected File Paths & Verification Evidence

### Environment Metadata (**Verified**)
- `git rev-parse HEAD` -> `fatal: not a git repository (or any of the parent directories): .git` (no Git metadata present in container; working directory reflects latest synced `main` snapshot).
- Application files modified during this audit: **None** (only this audit document created).

### Core Files Inspected
- Reports: `ABLAJ_PHASE_3_2A_DASHBOARD_ANALYTICS_REPORT.md`, `ABLAJ_PHASE_3_2B_CRM_LOCALIZATION_REPORT.md`, `ABLAJ_PHASE_6_QA_REPORT.md` (prior context), `ABLAJ_FRONTEND_AUDIT.md` (prior context).
- Config & Env: `apps/web/next.config.mjs`, `apps/web/tailwind.config.ts`, `apps/web/middleware.ts`, `apps/web/package.json`, `.env.example`.
- Layouts & Root Routes: `apps/web/app/layout.tsx`, `apps/web/app/page.tsx`, `apps/web/app/not-found.tsx`, `apps/web/app/globals.css`, `apps/web/app/(app)/layout.tsx`, `apps/web/app/(auth)/layout.tsx`, `apps/web/app/(app)/dashboard/page.tsx`, `apps/web/app/(app)/settings/settings-client.tsx`, `apps/web/app/(app)/units/[id]/unit-detail-client.tsx`, `apps/web/app/(app)/projects/[id]/project-detail-client.tsx`.
- Shared & UI Components: `apps/web/components/ui/index.ts`, `apps/web/components/ui/button.tsx`, `apps/web/components/shared/brand-mark.tsx`, `apps/web/components/shared/language-switcher.tsx`, `apps/web/components/shared/page-header.tsx`, `apps/web/components/shared/sidebar.tsx`, `apps/web/components/shared/topbar.tsx`, `apps/web/components/shared/auth-guard.tsx`, `apps/web/components/shared/status-badge.tsx`, `apps/web/components/shared/data-table.tsx`, `apps/web/components/shared/confirm-dialog.tsx`, `apps/web/components/shared/pagination.tsx`, `apps/web/components/shared/empty-state.tsx`, `apps/web/components/modules/projects/project-card.tsx`.
- State, Auth, RBAC, i18n, Hooks & Types: `apps/web/i18n/config.ts`, `apps/web/i18n/request.ts`, `apps/web/i18n/en.json`, `apps/web/i18n/ar.json`, `apps/web/lib/api.ts`, `apps/web/lib/rbac.ts`, `apps/web/lib/hooks/use-can.ts`, `apps/web/lib/hooks/use-settings.ts`, `apps/web/lib/navigation.ts`, `apps/web/lib/currency.ts`, `apps/web/lib/types-20b.ts`, `apps/web/stores/auth.store.ts`, `apps/web/lib/supabase/client.ts` (env refs), `apps/web/lib/supabase/server.ts` (env refs).
- Read-only module existence check: `apps/api/src/modules/` directory listing (`22` CRM/inventory/finance modules; `0` public/marketplace/admin/subscription/settings modules).

### Quantitative Source Verification Evidence
- `apps/web/i18n/en.json` & `ar.json`: `35` namespaces, `1,193` EN leaf keys, `1,193` AR leaf keys.
- `generateMetadata` exports under `apps/web/app`: `30` files.
- `next/image` imports: `0` | raw `<img>` tags: `2` (`topbar.tsx:131`, `agent-avatar.tsx:31`).
- `imageUrls` references in `apps/web/app` + `apps/web/components`: `0`.
- `react-hook-form` / `zodResolver` / `zod` usage lines: `15` across `9` files.
- `localStorage` / `sessionStorage` usage: `2` lines (`shell-provider.tsx` sidebar collapse preference only).
- `sitemap.*` / `robots.*` / `application/ld+json` / `hreflang` / `canonical` / `twitter:` / `robots:` metadata: `0` occurrences.
- `apps/web/components/ui/button.tsx` line 1: `'use client'` present.
- `apps/web/public`: does not exist (`public/assets/aistudio` only at repo root).
