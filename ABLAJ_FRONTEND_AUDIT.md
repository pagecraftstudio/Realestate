# ABLAJ (أبلج) — Phase 0 Frontend Architecture & Design Audit

> **Status:** Audit Only — No source files, configurations, dependencies, database schemas, migrations, or application behaviors were modified during this phase.
> **Prepared for:** MALAKY Studio — ABLAJ Real Estate Operating System
> **Target Markets:** Egypt & GCC (Bilingual Arabic RTL / English LTR)
> **Scope:** Frontend architecture, all 21 required product modules (+ 3 additional existing modules), design system, localization, responsiveness, RBAC/multi-tenancy alignment, and phased implementation roadmap.

---

## 1. Executive Summary

ABLAJ has a **strong, genuinely functional foundation** — 29 App Router page files across 24 authenticated feature routes, 20 TanStack Query data-hook modules, 24 Fastify API route modules, a thorough 35-table Supabase PostgreSQL Row Level Security (RLS) policy file (`supabase/migrations/00004_rls_policies.sql`), and a clear 8-role RBAC permission matrix (`apps/api/src/lib/rbac.ts`).

However, the **frontend visual layer, design system, localization wiring, and UI consistency are heavily fragmented** across sequential build phases (evidenced by `types.ts`, `types-20b.ts`, `types-20c.ts`, mixed `zinc-*` vs semantic CSS token usage, and conflicting `EGP` vs `AED` currencies). Transforming ABLAJ into an enterprise-grade, MALAKY Studio-caliber Real Estate Operating System is **low architectural risk and high visual impact** because the underlying data hooks and API contracts already exist — provided the team resolves key structural gaps (localization consumption, RTL directional classes, missing UI primitives, duplicate dialogs, and stage/currency mismatches) before reskinning pages.

### Headline Metrics (Verified by Codebase Inspection)

| Metric | Verified Count | Impact |
|---|---:|---|
| Authenticated feature routes (`apps/web/app/(app)/**/page.tsx`) | **24 modules** (29 route files incl. `[id]` detail pages) | Exceeds the 21 named modules (`marketing`, `contracts`, `property-matching` also exist) |
| Data-hook modules (`apps/web/lib/hooks/*.ts`) | **20 files** | Strong API integration layer already built |
| Shared UI primitives (`apps/web/components/ui/*.tsx`) | **4 files** | **No shadcn/ui primitives scaffolded** despite Radix deps installed |
| `useTranslations` / `getTranslations` usages in `apps/web` | **0** | Translation files exist (`ar.json`, `en.json`), but **0% wired** |
| Hardcoded `indigo-*` / `#6366f1` / `#8b5cf6` occurrences | **127** | Generic SaaS blue-violet styling throughout |
| Physical directional Tailwind classes (`ml-`, `mr-`, `pl-`, `pr-`, `left-`, `right-`, `text-left`, `text-right`, `border-l/r`, `rounded-l/r`) | **249** | Breaks Arabic RTL layout mirroring |
| `<table>` elements vs `overflow-x-auto` wrappers | **16 tables / 7 wrappers** | Over half of tables risk horizontal overflow on tablet/mobile |
| Native browser dialogs (`confirm()` / `alert()`) | **4 occurrences** | Bypasses existing `ConfirmDialog` component |
| Legacy brand references (`RE CRM`, `.recrm.io`) | **5 occurrences** | Must be replaced with ABLAJ / أبلج branding |
| Supabase Realtime hook imports in UI | **0** | `apps/web/lib/realtime/` exists but is **unwired** |
| Frontend role-check sites | **2 files** (`sidebar.tsx`, `dashboard-client.tsx`) | Action buttons render unconditionally across 22 other modules |
| Responsive breakpoint class hits (`sm:`, `md:`, `lg:`, `xl:`, `2xl:`) | **39 occurrences** | Minimal tablet/mobile adaptation |

### Top 5 Priority Findings

1. **Zero Active Localization & Broken RTL Foundations:** Both `apps/web/i18n/ar.json` and `apps/web/i18n/en.json` (367 lines each) exist and `NextIntlClientProvider` is mounted, yet **zero components call `useTranslations` or `getTranslations`**. Combined with **249 physical directional Tailwind classes** and hardcoded English dates/currencies, Arabic RTL is not yet operational in the UI.
2. **No Actual shadcn/ui Primitive Library:** Although 10 `@radix-ui/*` packages and `class-variance-authority` are installed in `apps/web/package.json`, `apps/web/components/ui/` contains only 4 bespoke components (`stat-card.tsx`, `date-range-tabs.tsx`, `section-header.tsx`, `toaster.tsx`). Pages fall back to raw HTML `<button>`, `<input>`, `<select>`, `<table>`, and custom modal divs — and **8 installed Radix packages are unused**.
3. **Conflicting Domain & Formatting Logic in the UI:**
   - **Currency drift:** `units-table.tsx`, `unit-heatmap.tsx`, `unit-detail-client.tsx`, `project-detail-client.tsx`, `contracts-client.tsx`, `property-matching-client.tsx`, and both `i18n/*.json` files hardcode **AED**, whereas `lib/utils.ts`, `lead-detail-client.tsx`, `customer-detail-client.tsx`, `pipeline-board.tsx`, `deals-table.tsx`, `payments-table.tsx`, `installments-table.tsx`, `commissions-table.tsx`, and `reports-client.tsx` default to **EGP**.
   - **Deal stage enum mismatch:** `pipeline-board.tsx` defines 8 stages (`NEW_INQUIRY`, `QUALIFICATION`, `VIEWING`, `OFFER`, `NEGOTIATION`, `CONTRACT`, `WON`, `LOST`), while `deals-table.tsx` defines 9 different stages (`INITIAL_CONTACT`, `NEEDS_ANALYSIS`, `SITE_VISIT`, `PROPOSAL`, `NEGOTIATION`, `CONTRACT_SIGNED`, `PAYMENT_PLAN`, `CLOSED_WON`, `CLOSED_LOST`).
4. **Navigation, Shell & Brand Gaps:** `Buildings` (`/buildings`) is missing from the sidebar (`NAV_GROUPS`); `marketing`, `contracts`, and `property-matching` are missing from `topbar.tsx` `BREADCRUMBS`; the topbar lacks a language toggle, org switcher, user menu, live notifications dropdown, and mobile drawer trigger; and legacy `RE CRM` branding still appears in 5 places.
5. **Typography & Brand Identity Drift:** `tailwind.config.ts` references `--font-geist-sans` / `--font-geist-mono`, but no font is actually loaded in `apps/web/app/layout.tsx`. Attached brand assets specify **`Tajawal` (Arabic)** and **`Inter` (Latin)**. Additionally, the two attached brand boards contain slightly different hex values (Image 1 matches the official `#24182F` / `#9275AA` / `#F7F3ED` / `#EADBCB` / `#A49AAA` palette; Image 2 drifts to `#1F1236` / `#8B7AA8` / `#6B7280`).

---

## 2. Verified Technology Stack

The table below compares the prompt's baseline assumptions against what is **actually verified in the repository**.

| Layer | Assumed in Prompt | Verified in Repository | Status / Notes |
|---|---|---|---|
| Frontend Framework | Next.js 14 App Router | `next` 14.2.3 App Router (`apps/web/app/`) | **Verified** |
| UI Runtime & Lang | React + TypeScript | `react`, `react-dom`, TypeScript (`apps/web/package.json`) | **Verified** |
| Styling | Tailwind CSS | `tailwindcss` + `tailwindcss-animate` (`apps/web/tailwind.config.ts`, `globals.css`) | **Verified** |
| UI Components | shadcn/ui | `@radix-ui/*` (10 pkgs) + `cva` + `clsx` + `tailwind-merge` installed, **but only `@radix-ui/react-dialog` and `@radix-ui/react-toast` are used**; no `components/ui/button.tsx`, `input.tsx`, `card.tsx`, etc. | **Discrepancy — Partial** |
| State Management | Zustand | `zustand` (`apps/web/stores/auth.store.ts`, `toast.store.ts`) | **Verified** |
| Server State | TanStack Query | `@tanstack/react-query` + devtools (20 hook files in `apps/web/lib/hooks/`) | **Verified** |
| Forms & Validation | React Hook Form + Zod | `react-hook-form`, `@hookform/resolvers`, `zod` installed; only **10 references** across `apps/web` (many dialogs/forms use raw `useState`) | **Partially Adopted** |
| Charts | Recharts | `recharts` used in 5 files (`dashboard/revenue-chart.tsx`, `lead-sources.tsx`, `pipeline-widget.tsx`, `reports-client.tsx`, `analytics/page.tsx`) | **Verified** |
| Localization | next-intl | `next-intl` configured (`apps/web/i18n/request.ts`, `en.json`, `ar.json`), **0 component usages** | **Partially Implemented** |
| Icons & Utilities | lucide-react | `lucide-react`, `date-fns`, `axios`, `next-themes` | **Verified** |
| Backend Framework | Node.js 20+ / Fastify 4 | `fastify` 4 + TS (`apps/api/src/main.ts`); embedded in Next.js via catch-all `/apps/web/app/api/v1/[...path]/route.ts` using `app.inject()` | **Verified (Serverless Catch-All Pattern)** |
| Database & ORM | Supabase PostgreSQL + Prisma 5 | `@prisma/client`, `@supabase/supabase-js`, `@supabase/ssr`, SQL migrations + `supabase/migrations/00004_rls_policies.sql` | **Verified** |
| Auth | Supabase Auth + JWT | Supabase Auth + Bearer token forwarded by Axios; legacy `@fastify/jwt` and `refresh_tokens` table still present | **Verified (Transitioning)** |
| Storage | S3-compatible / Supabase | `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`, `@fastify/multipart` | **Verified** |
| Redis / Cache | Redis | `@upstash/redis` + `@upstash/ratelimit` (`apps/api/src/lib/upstash.ts`). `apps/api/src/lib/redis.ts` is a compatibility stub commenting *"ioredis is NOT installed"* | **Discrepancy — Upstash HTTP, not ioredis** |
| Job Queues | BullMQ | **Not found** in any `package.json` or source file (`grep` returned 0 hits) | **Discrepancy — Missing** |
| Package Manager | pnpm workspaces | Originally `pnpm` (`pnpm-workspace.yaml` + `bun.lock`); **migrated to `npm` workspaces** (`workspaces: ["apps/*", "packages/*"]` in `/package.json`) for preview compatibility | **Environment Note** |
| Infra / Cron | Docker / Compose | `apps/api/Dockerfile`, `.dockerignore`, `apps/api/api/cron/expire-reservations.ts` | **Verified** |

> **Preview Migration Note (AI Studio Environment):** During the prior environment startup fix (before this audit), the workspace was converted from `pnpm`/`bun` to `npm` workspaces, `apps/web/next.config.mjs` was adjusted for iframe preview (`output: 'standalone'`, removed `X-Frame-Options`), and offline preview fallbacks (`demo-session`, `demo-token`, `demo-user-1`, guarded Upstash/Prisma stubs) were added so the app can run without external Supabase/DB credentials. Those shims are clearly distinguished in **Section 8 (Security & Permission Considerations)** and should be removed or strictly gated behind a dev-only flag before production deployment.

---

## 3. Existing Architecture

### 3.1 Workspace Layout

```text
/
├── package.json                  # npm workspaces root ("apps/*", "packages/*")
├── apps/
│   ├── web/                      # Next.js 14 App Router frontend
│   │   ├── app/
│   │   │   ├── layout.tsx        # RootLayout (NextIntlClientProvider, fonts missing)
│   │   │   ├── globals.css       # Tailwind + CSS custom properties
│   │   │   ├── (auth)/           # Public auth layout (login, register)
│   │   │   ├── (app)/            # Authenticated shell (AuthGuard, Sidebar, Topbar)
│   │   │   │   └── <24 modules>/ # Server page.tsx + *-client.tsx pairs
│   │   │   └── api/v1/[...path]/ # Catch-all Fastify app.inject() bridge
│   │   ├── components/
│   │   │   ├── ui/               # 4 custom UI components (no shadcn primitives)
│   │   │   ├── shared/           # 9 shell/shared components (sidebar, topbar, etc.)
│   │   │   └── modules/          # 16 module component subdirectories (32 files)
│   │   ├── i18n/                 # request.ts, ar.json (367 lines), en.json (367 lines)
│   │   ├── lib/
│   │   │   ├── api.ts            # Axios instance + Bearer auth header
│   │   │   ├── auth.ts           # Auth API helpers
│   │   │   ├── utils.ts          # cn(), formatCurrency(), formatDate(), formatRelative()
│   │   │   ├── types*.ts         # Fragmented types: types.ts, types-20b.ts, types-20c.ts
│   │   │   ├── hooks/            # 20 TanStack Query hook modules
│   │   │   ├── supabase/         # browser + server Supabase clients
│   │   │   └── realtime/         # subscriptions.ts, hooks.ts (currently UNUSED in UI)
│   │   ├── stores/               # auth.store.ts, toast.store.ts
│   │   └── middleware.ts         # Cookie-presence route guard
│   └── api/                      # Fastify 4 API (24 module routes)
│       ├── prisma/               # schema.prisma, seed.ts
│       └── src/
│           ├── main.ts           # Fastify bootstrap + Upstash rate limit
│           ├── lib/              # prisma, rbac, supabase, upstash, redis stub, whatsapp/
│           ├── middleware/       # authenticate.ts, rbac.ts, audit.ts
│           └── modules/          # 24 route/schema/service modules
└── supabase/migrations/
    └── 00004_rls_policies.sql    # 1,397 lines of RLS policies across 35 tables
```

### 3.2 Layout & Shell Architecture

| File | Current Implementation | Reusable? | Key Issues Found |
|---|---|---|---|
| `apps/web/app/layout.tsx` | Wraps app in `NextIntlClientProvider`, sets legacy `<title>`/`description` (`RE CRM`) | **Improve** | Does **not** load `Tajawal` or `Inter` via `next/font/google`; legacy brand metadata |
| `apps/web/app/(auth)/layout.tsx` | Split/centered auth layout | **Redesign** | Contains legacy `RE CRM` branding (line 19) |
| `apps/web/app/(auth)/login/page.tsx` | Email/password login calling Supabase Auth + `useAuthStore.setUser` | **Redesign** | Needs ABLAJ architectural visual language, Arabic/English toggle, error polish |
| `apps/web/app/(auth)/register/page.tsx` | Registration page | **Redesign** | Contains legacy `.recrm.io` domain copy (line 105) |
| `apps/web/app/(app)/layout.tsx` | `AuthGuard` + flex shell with `Sidebar`, `Topbar`, `<div className="p-6 max-w-screen-2xl mx-auto">` | **Improve** | Child pages duplicate `p-6` and impose conflicting widths (`max-w-7xl`, `max-w-5xl`, `max-w-4xl`) |
| `apps/web/components/shared/auth-guard.tsx` | Calls `getMe()` on mount and populates `useAuthStore` | **Improve** | Does **not** call `auth.store.ts`'s `initialize()` (which registers `onAuthStateChange`), leaving auth listeners unused |
| `apps/web/components/shared/sidebar.tsx` | Collapsible (`w-[220px]` / `w-[60px]`) dark/light sidebar with 6 `NAV_GROUPS` and role filtering | **Redesign** | Missing `Buildings` route; no mobile drawer; hardcoded English; physical `border-r` / `ml-2.5`; un-mirrored `ChevronLeft`/`ChevronRight`; legacy `RE CRM` mark (line 129) |
| `apps/web/components/shared/topbar.tsx` | Static breadcrumb map, notification bell with fake dot, user role text, logout button | **Redesign** | Missing `marketing`, `contracts`, `property-matching` breadcrumbs; fake notification indicator (no dropdown/data); **no AR/EN language switch**; **no org switcher**; **no user menu**; **no mobile menu trigger**; hardcoded English |

### 3.3 State, API & Realtime Flow

- **Server State:** 20 clean TanStack Query hook modules in `apps/web/lib/hooks/` mirror nearly every Fastify module (`use-analytics`, `use-campaigns`, `use-commissions`, `use-comms`, `use-contracts`, `use-customers`, `use-deals`, `use-installments`, `use-leads`, `use-offers`, `use-payments`, `use-pipeline`, `use-projects`, `use-property-matching`, `use-reservations`, `use-settings`, `use-tasks`, `use-team`, `use-units`, `use-viewings`).
- **Missing Hook Modules:** No frontend hooks exist for `audit-logs`, `documents`, `notifications`, `buildings` (check `buildings/page.tsx` — direct API calls or local hooks), `floors`, or `payment-plans`.
- **Client State:** Minimal Zustand footprint (`auth.store.ts`, `toast.store.ts`) — healthy separation from server state.
- **Realtime:** `apps/web/lib/realtime/subscriptions.ts` and `hooks.ts` exist but are **imported nowhere** in `apps/web/app` or `apps/web/components`.
- **Type Fragmentation:** Types are split across `lib/types.ts`, `lib/types-20b.ts`, and `lib/types-20c.ts` (artifacts of incremental milestone additions), making cross-module imports harder to maintain.

---

## 4. Current Design Assessment

### 4.1 Brand & Attached Visual Identity Analysis

Two brand reference boards were provided:

- **Image 1 (Master Logo Sheet):** Horizontal and vertical stacked ABLAJ / أبلج wordmarks, geometric "A" roof/chevron mark, light & dark app icons, tagline *"SMARTER OPERATIONS. GREATER GROWTH."*, and official palette matching the user prompt:
  - Deep Indigo `#24182F`
  - Muted Lavender `#9275AA`
  - Warm Ivory `#F7F3ED`
  - Light Champagne / Sand `#EADBCB`
  - Muted Lavender Grey / Slate `#A49AAA`
- **Image 2 (Brand Identity System):** Defines **Typography (`Tajawal` for Arabic, `Inter` for Latin)**, app icon with subtle lavender inner facet, presentation mockups, and business card direction.
  - **Hex Drift Flag:** Image 2 prints `#1F1236`, `#8B7AA8`, `#F7F3ED`, and `#6B7280` — slightly drifted from Image 1 and the prompt's official palette. **Standardize strictly on the official hex table** (`#24182F`, `#9275AA`, `#F7F3ED`, `#EADBCB`, `#A49AAA`).
  - **Arabic Wordmark QA Flag:** In the bottom-left stacked logo variation on Image 2, the `ج` dot placement visually renders close to `أبلح` (missing/obscured lower diacritic). Verify the production vector SVG with the brand designer before exporting assets to `apps/web/public/brand/`.

### 4.2 Visual & Token Inconsistencies in Current Codebase

| Area | Current State | Assessment |
|---|---|---|
| **Color Palette** | 127 hardcoded `indigo-*`, `#6366f1`, `#8b5cf6` usages across pages, charts, active states, focus rings, and buttons. Mixed with `zinc-*` neutrals. | **Generic SaaS look.** Does not reflect ABLAJ's deep indigo (`#24182F`) + muted lavender (`#9275AA`) + warm ivory (`#F7F3ED`) identity. |
| **Typography** | `tailwind.config.ts` expects `--font-geist-sans` / `--font-geist-mono`; neither is loaded in `layout.tsx`. Browser falls back to system fonts. | **Broken font stack.** Must load `Tajawal` (Arabic) and `Inter` (Latin) via `next/font/google`. |
| **Surface System** | Split between semantic tokens (`bg-card`, `border-border`, `text-foreground` in newer pages like `leads`, `deals`, `dashboard`) and raw `bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800` (in `projects`, `units`, `viewings`, `offers`, `reservations`, `calendar`, `payments`, `installments`, `commissions`, `reports`, `settings`). | **Inconsistent dark/light theming.** Reskinning tokens alone will miss raw `zinc-*` pages. |
| **Spacing & Containers** | `app/(app)/layout.tsx` applies `p-6 max-w-screen-2xl mx-auto`, yet `offers`, `reservations`, `projects/[id]`, and `units/[id]` add duplicate `p-6` and restrict width to `max-w-7xl`, `max-w-5xl`, or `max-w-4xl`. | **Uneven page margins** across routes. |
| **Border Radii** | Mixes `rounded`, `rounded-md`, `rounded-lg`, `rounded-xl`, `rounded-2xl`, and `rounded-full` unpredictably on cards, buttons, and modals (`rounded-2xl` on project detail card vs `rounded-lg` on lead detail cards). | Needs disciplined geometric radius scale aligned to ABLAJ's architectural aesthetic. |
| **Page Headers** | Two competing styles: older `text-xl font-semibold text-zinc-900` (`offers`, `reservations`) vs newer `text-2xl font-semibold text-foreground tracking-tight` with `text-indigo-500` icon + subtitle (`deals`, `payments`, `installments`, `commissions`, `tasks`, `team`, `settings`, `reports`, `communication`). | Needs single shared `<PageHeader />` component. |
| **Modals & Dialogs** | 6 files use `@radix-ui/react-dialog`; 4 files hand-roll `<div className="fixed inset-0 z-50...">` (`project-detail-client.tsx`, `buildings/page.tsx`, `record-payment-dialog.tsx`, `viewing-schedule-dialog.tsx`); 4 places still call native `confirm()`/`alert()`. | Accessibility (focus trap, Esc key, ARIA) and z-index (`z-40` vs `z-50`) inconsistencies. |
| **Badges** | Shared `StatusBadge` (`components/shared/status-badge.tsx`) exists, yet `unit-status-badge.tsx`, `deals-table.tsx`, `offers-table.tsx`, `installments-table.tsx`, `commissions-table.tsx`, `marketing-client.tsx`, and `contracts-client.tsx` each redefine local badge color maps. | High maintenance cost; inconsistent semantic colors. |
| **Data Visualization** | Recharts charts use generic `#6366f1`, `#8b5cf6`, `#ec4899`, `#f59e0b` rainbow palettes (`reports-client.tsx:19`) and inline HSL gradients (`reports-client.tsx:106`). | Needs cohesive ABLAJ chart color palette derived from `#24182F` / `#9275AA` / `#EADBCB` / `#A49AAA`. |

---

## 5. Module-by-Module Audit

Status Legend:
- **Verified (Functional):** Route, UI, and TanStack Query hook integration confirmed.
- **Partial:** Core view exists, but key actions, forms, UX polish, or consistency elements are missing/broken.
- **Missing:** Dedicated frontend route/UI does not exist.

### 5.1 Core 21 Named Modules

| # | Module | Route(s) & Key Files | Data Integration | Verified Functionality | Visual Quality | Missing Frontend Elements / Bugs | Status |
|---|---|---|---|---|---|---|---|
| 1 | **Dashboard** | `/dashboard`<br>`app/(app)/dashboard/dashboard-client.tsx` (171L)<br>`components/modules/dashboard/*` (6 files) | `use-analytics.ts` | Role-branched view (`SALES_AGENT` vs manager/admin); KPI cards, revenue chart, lead sources pie, pipeline widget, sales funnel, leaderboard | Good semantic layout; hardcoded indigo accents | No RTL chart alignment, no date-range localization, only `isAgent` role branch (no dedicated `ACCOUNTANT`, `PROPERTY_MANAGER`, or `MARKETING_MANAGER` widgets) | **Verified (Needs Redesign)** |
| 2 | **Leads** | `/leads`, `/leads/[id]`<br>`leads-client.tsx` (111L), `lead-detail-client.tsx` (269L)<br>`components/modules/leads/*` (4 files) | `use-leads.ts` | Table + filters + pagination, create/edit dialog (`LeadFormDialog`), detail page with quick contact (tel/WA/email), status bar, activity timeline (`LeadTimeline`), saved units, archive via `ConfirmDialog` | Strongest module structurally; semantic tokens used mostly | No bulk actions/CSV import UI, `EGP` hardcoded locally (`lead-detail-client.tsx:17`), physical `text-right`/`text-left` classes, no i18n | **Verified (Best Reference)** |
| 3 | **Customers** | `/customers`, `/customers/[id]`<br>`customers-client.tsx` (63L), `customer-detail-client.tsx` (122L)<br>`components/modules/customers/customers-table.tsx` | `use-customers.ts` | Searchable list, detail profile with contact links, nationality/ID/budget info, origin lead link, linked deals list | Clean semantic cards | No customer create/edit dialog observed in `components/modules/customers/`, hardcoded `EGP` formatter | **Partial** |
| 4 | **Pipeline** | `/pipeline`<br>`pipeline-client.tsx` (39L)<br>`components/modules/pipeline/pipeline-board.tsx` (126L) | `use-pipeline.ts` (`useMoveDeal`) | 8-column Kanban board with deal counts, stage value totals, card links to `/deals/[id]` | Functional but generic; uses emoji (`Won ✅`, `Lost ❌`) | **Critical:** Raw HTML5 drag-and-drop (no touch/mobile or keyboard support); **stage enum mismatch** vs `deals-table.tsx`; local `fmt()` duplicates `utils.ts`; hardcoded indigo hover | **Partial (Bug Risk)** |
| 5 | **Projects** | `/projects`, `/projects/[id]`<br>`projects-client.tsx` (69L), `project-detail-client.tsx` (176L)<br>`components/modules/projects/*` (`project-card.tsx`, `unit-heatmap.tsx`) | `use-projects.ts` | Grid cards, project detail with metadata/amenities, tabbed Availability Map (`UnitHeatmap`) + `UnitsTable`, unit quick-view modal + schedule viewing | Raw `zinc-*` styling, `rounded-2xl` drift, duplicate `p-6` | **Bug:** "New Project" button in `projects-client.tsx:22` has **no `onClick` handler**; unit quick-view uses hand-rolled modal div; **AED** hardcoded (`project-detail-client.tsx:146`, `unit-heatmap.tsx:46`) | **Partial (Broken CTA)** |
| 6 | **Buildings** | `/buildings`<br>`app/(app)/buildings/page.tsx` (166L) | Direct API / inline state | Page exists with CRUD modal and delete confirmation | Raw `zinc-*` + custom modal div | **Missing from `sidebar.tsx` `NAV_GROUPS`**; uses native `confirm()` (line 148); no dedicated `use-buildings.ts` hook or `components/modules/buildings/` folder | **Partial (Orphan Route)** |
| 7 | **Units** | `/units`, `/units/[id]`<br>`units-client.tsx` (20L), `unit-detail-client.tsx` (123L)<br>`components/modules/units/*` (2 files) | `use-units.ts` | Multi-filter table (search, status, type, beds), detail page with specs grid, schedule viewing, reservation banner, linked deal link | Raw `zinc-*` styling | **No `overflow-x-auto`** on `units-table.tsx`; **no Create/Edit Unit UI**; **AED** hardcoded (`units-table.tsx:70`, `unit-detail-client.tsx:60`) | **Partial** |
| 8 | **Viewings** | `/viewings`<br>`viewings-client.tsx` (26L)<br>`components/modules/viewings/*` (2 files) | `use-viewings.ts` | List view, schedule dialog (`ViewingScheduleDialog`), cancel/status via `ConfirmDialog` | Raw `zinc-*` styling | `ViewingScheduleDialog` uses hand-rolled modal div instead of Radix Dialog; no calendar view toggle directly inside module | **Verified (Needs Polish)** |
| 9 | **Offers** | `/offers`<br>`offers-client.tsx` (17L)<br>`components/modules/offers/offers-table.tsx` (140L) | `use-offers.ts` | Status filter, table showing client/unit/original/offered/discount/status/expiry, status mutation hook imported | Raw `zinc-*` + older header style, duplicate `p-6`, `max-w-7xl` | **No `overflow-x-auto`** on table; **no Create Offer dialog** (empty state says *"Create an offer"* with no button!); local badge map duplicates `StatusBadge` | **Partial** |
| 10 | **Reservations** | `/reservations`<br>`reservations-client.tsx` (17L)<br>`components/modules/reservations/reservations-list.tsx` (129L) | `use-reservations.ts` | List view with `ConfirmDialog` for destructive actions | Raw `zinc-*`, older header style, duplicate `p-6`, `max-w-5xl` | No Create Reservation dialog visible in module folder; countdown/expiry UX needs refinement | **Partial** |
| 11 | **Deals** | `/deals`, `/deals/[id]`<br>`deals-client.tsx` (21L), `deal-detail-client.tsx` (55L)<br>`components/modules/deals/*` (`deals-table.tsx` 151L, `deal-detail-panel.tsx` 271L) | `use-deals.ts` | Table with filters, rich detail panel, Record Payment CTA opening `RecordPaymentDialog` | Semantic header + raw `zinc-*` table | **Stage enum mismatch** vs `pipeline-board.tsx`; no `overflow-x-auto` confirmed on `deals-table.tsx`; no Create Deal form; local `fmt()` and badge maps; hardcoded indigo | **Partial (Bug Risk)** |
| 12 | **Payments** | `/payments`<br>`payments-client.tsx` (19L)<br>`components/modules/payments/*` (`payments-table.tsx` 111L, `record-payment-dialog.tsx` 128L) | `use-payments.ts` | Filter by method + date range, receipt links, record payment dialog (launched from Deal Detail) | Semantic header + raw `zinc-*` table | **No `overflow-x-auto`** on table; no "Record Payment" CTA on `/payments` page itself; `RecordPaymentDialog` uses custom modal div; local `fmt()`/`fmtDate()` | **Partial** |
| 13 | **Installments** | `/installments`<br>`installments-client.tsx` (19L)<br>`components/modules/installments/installments-table.tsx` (147L) | `use-installments.ts` | Status-tinted rows (overdue red, due amber), inline "Mark Paid" mutation button | Semantic header + raw `zinc-*` table | **No `overflow-x-auto`**; no bulk mark-paid or payment plan template editor UI (`payment-plans` backend API has no dedicated page); local `fmt()`/`STATUS_STYLES` | **Partial** |
| 14 | **Commissions** | `/commissions`<br>`commissions-client.tsx` (19L)<br>`components/modules/commissions/commissions-table.tsx` (187L) | `use-commissions.ts` | Status filter, row selection checkboxes + bulk approve, inline Approve / Mark Paid actions | Semantic header + raw `zinc-*` table | **No `overflow-x-auto`**; no frontend role guard on Approve / Mark Paid buttons; no Commission Rules config UI; local `fmt()`/`STATUS_STYLES` | **Partial** |
| 15 | **Tasks** | `/tasks`<br>`tasks-client.tsx` (35L)<br>`components/modules/tasks/*` (`tasks-table.tsx` 179L, `create-task-dialog.tsx`) | `use-tasks.ts` | Create dialog (Radix Dialog), table with `ConfirmDialog` delete, status/priority tracking | Clean header + consistent CTA | Needs unified shadcn Table/Dialog/Input primitives, RTL fixes, and i18n | **Verified (Needs Redesign)** |
| 16 | **Calendar** | `/calendar`<br>`calendar-client.tsx` (206L) | `use-viewings.ts`, `use-tasks.ts` | Month/week grid combining Viewings and Tasks, Prev/Next/Today controls, color legend | Raw `zinc-*` grid, hardcoded indigo/amber | Hardcoded English weekday/month arrays (`WEEKDAYS`, `MONTHS`); no click-to-view/create event modal; no RTL chevron mirroring; week/month grid unreadable on mobile widths; `>3` overflow text static | **Partial** |
| 17 | **Communication** | `/communication`<br>`communication-client.tsx` (34L)<br>`components/modules/communication/*` (`comms-list.tsx`, `whatsapp-dialog.tsx`) | `use-comms.ts` | Activity log list + Radix `WhatsAppDialog` composer | Clean header + emerald WhatsApp CTA | No unified threaded inbox/conversation view; no call/email logging form directly surfaced; relies on backend WhatsApp provider config | **Partial** |
| 18 | **Reports** | `/reports`<br>`reports-client.tsx` (228L) | `use-analytics.ts` | Date range selector (30d/90d/Year), 4 panels: Revenue bar chart, Lead Sources pie chart, Conversion Funnel bars, Agent Performance table | Mixed `zinc-*` + inline HSL funnel + rainbow chart colors | **No CSV/PDF export**, **imports unused `DateRangeTabs` & `AgentAvatar`**, local `fmt()`, physical `text-right`/`pr-2`/`mr-1` classes, hardcoded English | **Verified (Needs Redesign)** |
| 19 | **Analytics** | `/analytics`<br>`app/(app)/analytics/page.tsx` (183L) | `use-analytics.ts` | Separate route rendering Recharts analytics panels | Overlaps conceptually with `/reports` | Needs clear IA distinction vs `/reports` (e.g., Executive Intelligence vs Exportable Operational Reports) or consolidation | **Partial (IA Overlap)** |
| 20 | **Team** | `/team`<br>`team-client.tsx` (34L)<br>`components/modules/team/*` (`team-members-table.tsx` 134L, `invite-member-dialog.tsx`) | `use-team.ts` | Member list with role filter, Radix `InviteMemberDialog`, `ConfirmDialog` actions | Clean header + solid module pattern | Missing dedicated Teams/Departments management tab, role permission preview, and frontend role gating on invite/deactivate actions | **Verified (Needs Redesign)** |
| 21 | **Settings** | `/settings`<br>`settings-client.tsx` (168L) | `use-settings.ts` | Org Profile form (name, currency EGP/USD/EUR/SAR/AED, timezone Cairo/Riyadh/Dubai/UTC, notification toggles), Lead Scoring Rules table + add form | Mixed `zinc-*` + semantic tokens; clean sections | **No delete/edit** for scoring rules (imports unused `Trash2`!); no tabs for Lead Status Configs, Pipeline Stage Configs, Assignment Rules, Commission Rules, or Audit Logs (tables exist in DB/RLS!); org currency isn't propagated globally | **Partial** |

### 5.2 Additional Existing Modules (Beyond the 21 Named)

These 3 routes are the **largest client files in the repository** and are actively linked in `sidebar.tsx`, so they **must** be included in the design transformation scope:

| Module | Route & File | Data Integration | Verified Functionality & Issues |
|---|---|---|---|
| **Marketing** | `/marketing`<br>`marketing-client.tsx` (394L) | `use-campaigns.ts` | Campaign CRUD (Radix Dialog + React Hook Form), active toggle, stats chip. Issues: uses native `confirm()` (line 361), local `sourceBadge()`, hardcoded colors, missing from `topbar.tsx` `BREADCRUMBS` |
| **Contracts** | `/contracts`<br>`contracts-client.tsx` (385L) | `use-contracts.ts` | Contract CRUD (Radix Dialog + RHF), 7-status workflow with valid transition map. Issues: **requires manually pasting a raw `dealId` string** (`placeholder="Paste deal ID from the Deals module"`), defaults to **AED**, uses native `confirm()` (line 357), local `StatusBadge()`, missing from `topbar.tsx` `BREADCRUMBS` |
| **Property Matching** | `/property-matching`<br>`property-matching-client.tsx` (410L) | `use-property-matching.ts` | AI/rule-based match runner form (RHF), score bars, expandable match reasons, shortlist toggle. Issues: **AED** hardcoded (line 77), uses native `confirm()` (line 214), missing from `topbar.tsx` `BREADCRUMBS` |

### 5.3 Backend Modules Without Dedicated Frontend Pages

Verified in `apps/api/src/modules/`:
- **`audit-logs`** — Read endpoint + RBAC + RLS exist; **no UI page**.
- **`documents`** — Upload/presigned URL endpoints + RBAC + RLS exist; **no UI module**.
- **`notifications`** — API + RLS exist; **topbar bell icon is static** with no dropdown or live feed.
- **`payment-plans`** — API + RLS exist; **no template/plan builder UI**.
- **`floors`** — Managed indirectly inside project detail heatmap; **no standalone management UI**.

---

## 6. Component Reusability

| Category | Component / File | Recommendation | Rationale |
|---|---|---|---|
| **Keep & Restyle** | `components/shared/empty-state.tsx` (41L) | **Reuse** | Clean API; swap colors to semantic ABLAJ tokens and add i18n props |
| **Keep & Restyle** | `components/shared/pagination.tsx` (58L) | **Reuse** | Good reusable pagination; fix RTL chevron mirroring & i18n labels |
| **Keep & Restyle** | `components/shared/agent-avatar.tsx` (50L) | **Reuse** | Wrap with `@radix-ui/react-avatar` (already installed) and ABLAJ palette |
| **Keep & Restyle** | `components/shared/score-badge.tsx` (23L) | **Reuse** | Replace colors with semantic tokens |
| **Keep & Restyle** | `components/shared/confirm-dialog.tsx` (67L) | **Reuse & Enforce** | Uses Radix Dialog properly; replace the **4 native `confirm()`/`alert()` calls** with this |
| **Keep & Restyle** | `components/ui/stat-card.tsx` (67L) | **Reuse & Refine** | Good KPI card; align border/radius/typography to ABLAJ spec |
| **Keep & Restyle** | `components/ui/date-range-tabs.tsx` (43L) | **Reuse** | Already built; wire into `reports-client.tsx` (which duplicates inline tabs!) |
| **Keep & Restyle** | `components/ui/section-header.tsx` (18L) | **Reuse** | Expand or pair with a canonical `<PageHeader />` |
| **Keep & Restyle** | `components/ui/toaster.tsx` (55L) | **Reuse** | Uses `@radix-ui/react-toast`; align styling & RTL positioning (`start`/`end`) |
| **Consolidate** | `components/shared/status-badge.tsx` (59L) | **Refactor into Canonical Badge** | Absorb 7 duplicate local status/source badge maps (`unit-status-badge`, `deals-table`, `offers-table`, `installments-table`, `commissions-table`, `marketing`, `contracts`) |
| **Refactor** | `components/shared/sidebar.tsx` (190L) | **Redesign** | Add `Buildings`, mobile drawer sheet, i18n, RTL logical classes, ABLAJ brand mark |
| **Refactor** | `components/shared/topbar.tsx` (132L) | **Redesign** | Add missing breadcrumbs, language switch, live notifications popover, org context, user menu, mobile trigger |
| **Replace Custom Modals** | `project-detail-client.tsx:133`, `buildings/page.tsx:53`, `record-payment-dialog.tsx:40`, `viewing-schedule-dialog.tsx:50` | **Migrate to Radix `<Dialog />`** | Eliminates missing focus traps, Escape handling, and inconsistent z-indexes |
| **Scaffold New Primitives** | `apps/web/components/ui/` | **Build Standard Set** | Create `button`, `input`, `textarea`, `select`, `label`, `card`, `badge`, `table`, `data-table`, `dialog`, `sheet`, `dropdown-menu`, `tabs`, `tooltip`, `separator`, `skeleton`, `page-header`, `currency-text`, `date-text` — leveraging already-installed `@radix-ui/*` + `cva` |
| **Consolidate Formatters** | `lib/utils.ts` + 5 local `fmt()`/`fmtDate()` helpers | **Centralize** | Read currency, locale, and timezone from org settings + active `next-intl` locale |
| **Consolidate Types** | `lib/types.ts`, `lib/types-20b.ts`, `lib/types-20c.ts` | **Merge / Barrel Export** | Eliminate milestone-named type files and resolve the Deal Stage enum mismatch |

---

## 7. Localization & Responsive Audit

### 7.1 Localization (`next-intl`) & Arabic RTL Readiness

| Dimension | Current Verified State | Severity |
|---|---|---|
| Message Catalogs | `apps/web/i18n/en.json` and `apps/web/i18n/ar.json` exist (367 lines each) | Baseline exists |
| Missing Catalog Sections | Neither JSON file contains keys for **`buildings`**, **`marketing`**, **`contracts`**, **`propertyMatching`**, **`dashboard`**, or **`analytics`** | **High** |
| Component Consumption | **0 calls** to `useTranslations` or `getTranslations` across all `.ts`/`.tsx` files in `apps/web` | **Critical** |
| HTML `lang` / `dir` | Wired in `i18n/request.ts` / layout, but no user-facing AR/EN switcher exists in Topbar or Settings | **High** |
| Physical Directional CSS | **249 occurrences** of `ml-`, `mr-`, `pl-`, `pr-`, `left-`, `right-`, `text-left`, `text-right`, `border-l`, `border-r`, `rounded-l`, `rounded-r` | **Critical** |
| Icon Mirroring | `ArrowLeft`, `ChevronLeft`, `ChevronRight` are not mirrored with `rtl:rotate-180` | **Medium** |
| Currency & Date Strings | `utils.ts` hardcodes `'en-EG'` / `'EGP'`; `i18n/*.json` say `"Price (AED)"` / `"السعر (AED)"`; 6 inventory/contract files hardcode `'AED'`; calendar arrays (`WEEKDAYS`, `MONTHS`) are English-only; `formatRelative()` hardcodes `'en'` | **Critical** |
| Typography | `Tajawal` (Arabic) and `Inter` (Latin) are **not loaded**; system fallback fonts degrade Arabic legibility | **High** |
| Charts & Kanban | Recharts axes/tooltips and `PipelineBoard` horizontal scroll order are LTR-assumed | **Medium** |

### 7.2 Responsive Audit (Desktop / Tablet / Mobile)

| Area | Current Verified State | Risk |
|---|---|---|
| Sidebar & App Shell | Fixed always-visible sidebar (`w-[220px]` / `w-[60px]`). **No mobile drawer or hamburger trigger.** | **High** — unusable on `< 768px` |
| Data Tables | **16 `<table>` elements, only 7 `overflow-x-auto` wrappers.** Tables in `units-table`, `offers-table`, `deals-table`, `payments-table`, `installments-table`, `commissions-table` risk clipping on tablets/phones | **High** |
| Breakpoint Density | Only **39 responsive utility hits** (`sm:`, `md:`, `lg:`, `xl:`, `2xl:`) across the entire frontend | **Medium–High** |
| Calendar Grid | 7-column `min-h-[90px]` grid has no mobile agenda/list fallback | **Medium** |
| Kanban Pipeline | Horizontal scroll works on desktop, **but raw HTML5 drag-and-drop fails on touch screens** | **High** |
| Dialogs | Fixed centered widths (`max-w-lg`) lack responsive side margins / bottom-sheet behavior on narrow screens | **Medium** |

---

## 8. Security & Permission Considerations

> **Core Principle:** Hiding navigation items or disabling buttons in the frontend improves UX only — **it never replaces backend authorization or database RLS**. Do not weaken, remove, or bypass existing security controls during frontend redesign.

### 8.1 Original Production Security Model (Verified Strong)

1. **Multi-Tenancy & Organization Isolation:**
   - Every tenant-owned table carries `organization_id`.
   - `supabase/migrations/00004_rls_policies.sql` (1,397 lines) enables RLS on **all 35 tables**, using `security definer` helpers (`current_org_id()`, `current_user_role()`, `current_user_id()`) anchored to `auth.uid()` where `users.status = 'ACTIVE'`.
   - `SALES_AGENT` rows are scoped to own assigned records across `leads`, `lead_activities`, `customers`, `viewings`, `offers`, `reservations`, `deals`, `payment_plans`, `installments`, `payments`, `commissions`, `tasks`, and `communications`.
   - Cross-org isolation on `documents` is enforced by RLS, with polymorphic entity-level scoping deferred to Fastify (explicitly commented in SQL lines 1302–1304).
2. **Backend RBAC Matrix (`apps/api/src/lib/rbac.ts` + `apps/api/src/middleware/rbac.ts`):**
   - Deny-by-default matrix covering all **8 roles** (`SUPER_ADMIN`, `COMPANY_ADMIN`, `SALES_MANAGER`, `SALES_AGENT`, `MARKETING_MANAGER`, `ACCOUNTANT`, `PROPERTY_MANAGER`, `VIEWER`) across 26 resources.
   - Sample verified route check: `property-matching.routes.ts` correctly enforces `[authenticate, requirePermission('units', 'read')]`; `campaigns.routes.ts` enforces `campaigns` CRUD; `contracts.routes.ts` enforces `contracts` CRUD.
   - `audit.ts` provides a fire-and-forget `onSend` hook writing immutable audit logs for mutating actions (`statusCode < 400`).
3. **Important RBAC Nuances to Reflect in Frontend UI:**
   - **`SUPER_ADMIN` scope:** In `rbac.ts` (lines 39–45), `SUPER_ADMIN` is intentionally restricted to platform-level resources (`orgs`, `users`, `settings`, `audit-logs`, `analytics`) — **not** tenant operational modules like `leads`, `deals`, `projects`, `units`. However, `sidebar.tsx` currently shows *all* operational links to `SUPER_ADMIN`! Align frontend nav/CTA gating with the actual matrix.
   - **Frontend action gating gap:** Only `sidebar.tsx` and `dashboard-client.tsx` check `user.role`. Every other page exposes Create/Edit/Delete/Approve/Mark Paid/Invite buttons to roles like `VIEWER` or `SALES_AGENT`, causing avoidable 403 errors. Recommend creating a thin frontend `useCan(resource, action)` helper mirroring `apps/api/src/lib/rbac.ts` strictly for UX clarity.
   - **`apps/web/middleware.ts`:** Checks cookie *presence* only (`/^sb-.+-auth-token$/`), not cryptographic JWT verification. Actual authentication relies on Fastify's `authenticate` middleware (`apps/api/src/middleware/authenticate.ts`) validating the Bearer token. Keep server-side enforcement authoritative.

### 8.2 AI Studio Preview Migration Shims (Separate Action Before Production)

During the previous environment-startup task (not part of this audit), offline demo fallbacks were introduced so the imported repo could run inside the preview container without live Supabase/PostgreSQL/Upstash credentials:
- `demo-session` cookie accepted in `apps/web/middleware.ts`
- `demo-token` / `demo-user-1` fallback handling in auth flow
- Guarded Prisma / Upstash offline stubs

**Action Required (Production Checklist):** Before deploying ABLAJ to staging or production, remove these preview-only fallbacks or strictly gate them behind an explicit non-production environment flag (`NODE_ENV !== 'production' && process.env.ENABLE_DEMO_MODE === 'true'`). Never ship cookie-bypass or mock-token fallbacks to production.

---

## 9. ABLAJ Design System Proposal

### 9.1 Design Direction & Aesthetic Guardrails

ABLAJ should feel **architectural, geometric, refined, minimal, strong, precise, and trustworthy** — like an institutional PropTech command center for leading Egyptian and GCC developers and brokerages.

- **DO:** High-contrast typography hierarchy, generous negative space, crisp 1px borders (`#EADBCB` / muted slate equivalents), tabular numerals (`tabular-nums`) for prices/installments/areas, disciplined monochrome-indigo + warm-ivory surfaces, restrained lavender accents for active states and focus rings.
- **AVOID:** Generic blue-indigo CRM templates, loud purple gradients, excessive glassmorphism/blur cards, oversized rounded bubbles (`rounded-2xl` everywhere), rainbow pie charts, emojis in stage labels (`Won ✅`), and cliché real estate graphics.

### 9.2 Official Brand Color Tokens (Standardized on Image 1 / Prompt Spec)

| Token Name | Hex | HSL (for Tailwind CSS vars) | Recommended Usage |
|---|---|---|---|
| **Deep Indigo** | `#24182F` | `271 32% 14%` | Primary brand color, dark sidebar surface, primary buttons (light mode), headings emphasis |
| **Muted Lavender** | `#9275AA` | `273 24% 56%` | Accent, active indicators, focus rings, interactive links, primary chart series |
| **Warm Ivory** | `#F7F3ED` | `36 38% 95%` | App canvas background (light mode), primary inverted text (dark surfaces) |
| **Light Champagne** | `#EADBCB` | `31 44% 86%` | Subtle structural borders, warm highlights, active row/callout washes, secondary chart fill |
| **Muted Lavender Grey** | `#A49AAA` | `266 8% 64%` | Secondary text, muted icons, inactive nav labels, axis labels |

> **Recommended Neutral Extensions (Derived strictly from the 5 official tokens for WCAG AA readability):**
> - Light Surface Card: `#FFFFFF` (subtle elevation above `#F7F3ED` canvas)
> - Light Border: `#E3D9CD` (refined hairline derived from `#EADBCB`)
> - Light Body Ink: `#24182F` (Deep Indigo) / Secondary Ink: `#5A4F63` (accessible muted indigo-grey; `#A49AAA` alone fails AA contrast for small body text on white/ivory!)
> - Dark Canvas: `#160F1D` / Dark Surface: `#1E1526` / Dark Border: `#332541`
> - Semantic Status Palette (desaturated, architectural — never neon):
>   - Available / Won / Paid: `#1F6E57` (deep architectural emerald)
>   - Reserved / Info / Active: `#3B5E8A` (slate sapphire)
>   - On Hold / Due / Pending: `#A36B1F` (muted amber-bronze)
>   - Overdue / Lost / Cancelled: `#9E3434` (restrained crimson)

### 9.3 Proposed CSS Variables (`apps/web/app/globals.css`)

```css
:root {
  --background: 36 38% 95%;          /* #F7F3ED Warm Ivory */
  --foreground: 271 32% 14%;         /* #24182F Deep Indigo */
  --card: 0 0% 100%;                 /* #FFFFFF Crisp surface */
  --card-foreground: 271 32% 14%;
  --popover: 0 0% 100%;
  --popover-foreground: 271 32% 14%;
  --primary: 271 32% 14%;            /* #24182F Deep Indigo */
  --primary-foreground: 36 38% 95%;  /* #F7F3ED Warm Ivory */
  --secondary: 31 44% 86%;           /* #EADBCB Light Champagne */
  --secondary-foreground: 271 32% 14%;
  --muted: 34 26% 91%;
  --muted-foreground: 270 11% 38%;   /* Accessible muted indigo-grey */
  --accent: 273 24% 56%;             /* #9275AA Muted Lavender */
  --accent-foreground: 36 38% 95%;
  --border: 32 25% 84%;
  --input: 32 25% 84%;
  --ring: 273 24% 56%;               /* #9275AA Focus ring */
  --radius: 0.5rem;                  /* 8px disciplined base radius */
  --sidebar: 271 32% 14%;            /* #24182F Deep Indigo shell */
  --sidebar-foreground: 36 38% 95%;
  --sidebar-muted: 266 8% 64%;       /* #A49AAA */
}

.dark {
  --background: 272 32% 9%;          /* #160F1D */
  --foreground: 36 38% 95%;          /* #F7F3ED */
  --card: 271 29% 12%;               /* #1E1526 */
  --card-foreground: 36 38% 95%;
  --popover: 271 29% 12%;
  --popover-foreground: 36 38% 95%;
  --primary: 273 24% 56%;            /* #9275AA Muted Lavender */
  --primary-foreground: 271 32% 14%;
  --secondary: 271 24% 18%;
  --secondary-foreground: 36 38% 95%;
  --muted: 271 24% 16%;
  --muted-foreground: 266 8% 64%;    /* #A49AAA */
  --accent: 31 44% 86%;              /* #EADBCB Champagne accent */
  --accent-foreground: 271 32% 14%;
  --border: 271 27% 20%;
  --input: 271 27% 20%;
  --ring: 273 24% 56%;
}
```

### 9.4 Typography System (Image 2 Spec)

Load both fonts cleanly in `apps/web/app/layout.tsx` via `next/font/google`:
- **Arabic (`dir="rtl"`):** **`Tajawal`** (weights `400`, `500`, `700`, `800`) — variable `--font-tajawal`
- **Latin (`dir="ltr"`):** **`Inter`** (weights `400`, `500`, `600`, `700`) — variable `--font-inter`
- **Stacking:** Bind `font-sans` dynamically to `dir`: `Inter` first for English, `Tajawal` first for Arabic; always enable `tabular-nums` on financial figures, scores, unit areas, dates, and table IDs.

| Scale | Size / Line-Height | Weight | Usage |
|---|---|---|---|
| Display / Auth Title | `28px / 1.2` | 700 | Login/register brand hero |
| Page Title | `22px / 1.25` | 600–700 | Single `<PageHeader />` H1 |
| Section Heading | `15px / 1.35` | 600 | Card headers, settings sections, drawers |
| KPI Figure | `26px / 1.1` | 600 (`tabular-nums`) | Dashboard `StatCard` primary values |
| Body / Table Cell | `13–14px / 1.5` | 400–500 | Default UI text, dense enterprise rows |
| Micro / Column Label | `11–12px / 1.4` | 500 | Table headers, uppercase labels (LTR only — avoid letter-spacing on Arabic!) |

### 9.5 Geometry, Elevation, Tables & Forms Standards

- **Radii:** Inputs/Buttons `6px–8px` (`rounded-md`/`lg`); Cards/Tables `8px–10px` (`rounded-lg`); Modals/Drawers `12px` (`rounded-xl`); Status indicators `4px–6px` (`rounded-md`) — reserve `rounded-full` for avatars and dot indicators only (avoid pill soup).
- **Elevation:** Prefer crisp `1px` hairline borders over heavy drop shadows. Reserve soft shadow exclusively for floating popovers, dropdown menus, and dialogs.
- **Tables:** Mandatory `overflow-x-auto` wrapper, sticky subtle Warm Ivory / muted header, compact `44px–48px` row height, `text-start` / `text-end` logical alignment, `tabular-nums` right/end-aligned currency columns, skeleton loading rows (replacing `"Loading…"` strings).
- **Forms:** Standardized React Hook Form + Zod + Radix `<Dialog />` / `<Sheet />` pattern; consistent inline field error messages; searchable comboboxes (fixing `contracts`' raw `dealId` paste field!).
- **Data Visualization Palette:** `['#24182F', '#9275AA', '#C4B1D3', '#EADBCB', '#A49AAA', '#1F6E57', '#3B5E8A', '#A36B1F']` (replaces rainbow `#6366f1` / `#ec4899` palette).

---

## 10. Implementation Roadmap (Phases 1–6)

Each phase is scoped to be independently shippable, testable, and safe against breaking API or RBAC contracts.

### Phase 1 — Design Foundation & Core UI Primitives
- Finalize official SVG logo assets (after QA on the `أبلج` stacked mark diacritic).
- Load `Tajawal` and `Inter` in `apps/web/app/layout.tsx`; update metadata from `RE CRM` to `ABLAJ | أبلج`.
- Replace `globals.css` and `tailwind.config.ts` with official ABLAJ semantic tokens (light + dark).
- Scaffold reusable UI primitives in `apps/web/components/ui/` (`button`, `input`, `textarea`, `select`, `label`, `card`, `badge`, `table`, `dialog`, `sheet`, `dropdown-menu`, `tabs`, `tooltip`, `separator`, `skeleton`, `page-header`).
- Merge `lib/types*.ts` into clean domain exports; centralize `formatCurrency`/`formatDate`/`formatRelative` respecting org settings + active locale; resolve Deal Stage enum mismatch between Pipeline and Deals.
- **Exit Criteria:** Zero changes to business logic; Storybook/showcase route or visual smoke test confirms light/dark tokens + fonts render properly.

### Phase 2 — Application Shell, Navigation & Auth Experience
- Redesign `apps/web/app/(auth)/layout.tsx`, `login/page.tsx`, and `register/page.tsx` with ABLAJ architectural aesthetic (remove `RE CRM` / `.recrm.io`).
- Redesign `sidebar.tsx`: Deep Indigo `#24182F` surface, ABLAJ logo mark, add `Buildings` link, align `SUPER_ADMIN` nav visibility with `rbac.ts`, add responsive mobile `<Sheet />` drawer, convert to RTL logical properties.
- Redesign `topbar.tsx`: complete `BREADCRUMBS` (`marketing`, `contracts`, `property-matching`), add AR/EN locale switcher, organization display badge, user account dropdown menu, mobile drawer trigger, and wire notifications popover (or cleanly hide fake dot until connected).
- Update `auth-guard.tsx` to align with `auth.store.ts` `initialize()` session listener; standardize `app/(app)/layout.tsx` container padding (remove duplicate `p-6` from child pages).
- **Exit Criteria:** Full shell works seamlessly in Light/Dark, Desktop/Tablet/Mobile, and EN-LTR/AR-RTL.

### Phase 3 — Localization (AR/EN) & Full RTL Sweep
- Add missing translation namespaces to `apps/web/i18n/en.json` and `ar.json` (`buildings`, `marketing`, `contracts`, `propertyMatching`, `dashboard`, `analytics`, shared statuses, calendar weekdays/months).
- Fix currency labels in `i18n/*.json` (remove hardcoded `"AED"`).
- Wire `useTranslations` / `getTranslations` across shell, shared components, and all 24 modules.
- Convert all **249 physical directional classes** to CSS logical properties (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`, `text-end`, `border-s`, `border-e`, `rounded-s`, `rounded-e`) and add `rtl:rotate-180` to directional icons.
- **Exit Criteria:** Complete AR/EN switching with zero clipped icons, reversed tables, or hardcoded English strings.

### Phase 4 — Core Sales & Inventory Modules Redesign
- **CRM & Pipeline:** Redesign `dashboard`, `leads` (+ `[id]`), `customers` (+ `[id]`, add Create/Edit dialog), `pipeline` (replace raw HTML5 DnD with accessible pointer/touch-friendly DnD library or move controls + remove emojis + align stages with `deals`).
- **Inventory:** Redesign `projects` (+ wire broken "New Project" button!), `buildings` (replace custom modal & `confirm()`), `units` (+ add Create/Edit dialog & `overflow-x-auto`), `unit-heatmap`, `property-matching` (replace `confirm()` & AED hardcode).
- **Sales Execution:** Redesign `viewings` (Radix dialog), `offers` (add Create Offer dialog + `overflow-x-auto`), `reservations`, `deals` (+ `[id]`), `contracts` (replace raw `dealId` paste input with searchable Deal selector + replace `confirm()`).
- **Exit Criteria:** All 12 core sales/inventory modules share unified `<PageHeader />`, `<StatusBadge />`, `<DataTable />`, Radix dialogs, and org-aware currency formatting.

### Phase 5 — Finance, Operations, Analytics & Admin Modules Redesign
- **Finance:** Redesign `payments` (Radix dialog, add page-level CTA), `installments` (`overflow-x-auto`), `commissions` (add `useCan` UX gating on approve/pay + `overflow-x-auto`).
- **Work & Collaboration:** Redesign `tasks`, `calendar` (localized dates + mobile agenda view + event click modal), `communication` (elevate WhatsApp composer & conversation UX).
- **Intelligence & Admin:** Clarify `analytics` vs `reports` IA; apply ABLAJ Recharts palette; wire `DateRangeTabs` & `AgentAvatar` into `reports`; add CSV export option (client-side first); redesign `team` and `settings` (tabbed config layout + scoring rule delete/edit).
- **Marketing:** Redesign `marketing` (replace `confirm()`, canonical badges).
- **Utility UX:** Implement `useCan(resource, action)` frontend permission helper mirroring `apps/api/src/lib/rbac.ts`; replace remaining 4 native `confirm()` calls; optionally wire `apps/web/lib/realtime/` into Leads, Viewings, and Notifications.
- **Exit Criteria:** Zero `indigo-*`, zero raw `zinc-*` surfaces, zero native `confirm()`/`alert()`, 100% tables wrapped in `overflow-x-auto`.

### Phase 6 — QA, Accessibility, Performance & Production Readiness
- Cross-viewport verification (1440px, 1280px, 1024px, 768px, 390px) in both EN-LTR and AR-RTL, Light and Dark modes.
- WCAG AA contrast audit (verify `#A49AAA` is never used for small body text on `#FFFFFF`/`#F7F3ED`).
- Keyboard navigation & focus-trap checks across all Radix dialogs, dropdowns, and Kanban controls.
- Remove unused Radix/import dead code; audit bundle size (`next build`).
- Production security checklist: remove/gate AI Studio preview demo shims (`demo-session`, `demo-token`, offline stubs), verify RLS & RBAC against live Supabase + PostgreSQL.

---

## 11. Risks & Recommendations

### 11.1 Key Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| **Pipeline vs Deals stage enum mismatch breaks stage updates or filters** | High | High | Verify canonical enum in `apps/api/prisma/schema.prisma` before Phase 4 and generate shared frontend constants from it |
| **Hardcoded `AED` vs `EGP` confuses Egypt & GCC customers** | High | High | Introduce org-level `currency` context hydrated from `/settings` (`org.settings.currency`) and pass it to a single `formatCurrency()` helper |
| **Contrast failures using `#A49AAA` for text on `#F7F3ED` / `#FFFFFF`** | High | Medium | Reserve `#A49AAA` for dark surfaces, borders, and muted icons; use darker `#5A4F63` for readable body text on light surfaces |
| **Arabic RTL regressions during visual rewrite** | High | High | Enforce logical Tailwind classes (`ms-`, `me-`, `ps-`, `pe-`, `text-start`) via PR checklist and test every component in `dir="rtl"` immediately as it is built |
| **Stacked logo Arabic diacritic misread (`أبلح` vs `أبلج`)** | Medium | High | Confirm production vector SVG files with MALAKY Studio brand designer before integrating logo assets |
| **Over-engineering frontend without backend support** | Medium | Medium | Do not invent fake UI widgets for unbuilt endpoints; keep backend additions in a separate backlog (below) |
| **Preview demo fallbacks accidentally shipped to production** | Low | Critical | Track AI Studio migration shims (`demo-session`, `demo-token`, stubs) explicitly in deployment checklist |

### 11.2 Separate Backend Recommendations (Out of Scope for Frontend Phases)

These improvements require backend/API changes and should be scheduled independently from the frontend redesign:
1. **Unify Deal/Pipeline Stage Enums & Document Canonical Values** across API schemas, Prisma, and frontend types.
2. **Add Dedicated Frontend-Facing Endpoints / Views** for existing DB modules that currently lack UI: `audit-logs` viewer, `documents` manager, `payment-plans` template builder, and `settings` tabs (`lead_status_configs`, `pipeline_stage_configs`, `assignment_rules`, `commission_rules`).
3. **Wire Real Notification Delivery** (connecting `notifications` API + Supabase Realtime channel to Topbar bell dropdown).
4. **Resolve Legacy Auth Remnants** (`@fastify/jwt`, `refresh_tokens` table) if fully standardized on Supabase Auth.
5. **Confirm Async Job Queue Strategy** (Upstash QStash / Vercel Cron vs BullMQ) since `bullmq` and `ioredis` are not present in the current codebase despite appearing in architecture docs.
6. **Add Server-Side Export Endpoints** (CSV/PDF) for Reports, Deals, Payments, and Installment schedules if large datasets exceed client-side export limits.
