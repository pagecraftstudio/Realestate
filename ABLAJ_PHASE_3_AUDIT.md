# ABLAJ (أبلج) — Phase 3 Audit Report
## Complete Arabic / English Localization & RTL Readiness Audit

> **Status:** Audit Only — Zero application source files, configurations, schemas, API routes, or dictionaries were modified.  
> **Repository:** `pagecraftstudio/Realestate`  
> **Phase:** Phase 3 — Complete Arabic / English Localization & RTL Implementation  
> **Requested Branch:** `feat/phase-3-arabic-english-rtl` *(Blocked in sandbox — `.git` directory is absent; see Section 8)*

---

## 1. Executive Summary & Existing Implementation

Following Phase 1 (Design Foundation, Tokens, `Inter`/`Tajawal` Webfonts, UI Primitives, Pipeline Contract, `currency.ts`) and Phase 2 (Application Shell, RBAC Sidebar, Topbar, Language Switcher, Auth Pages, Branded 404/Error Boundaries), the **infrastructure** for bilingual localization and RTL/LTR directionality is in place, **but business-module adoption is minimal**:

| Metric / Dimension | Verified Repository State | Assessment |
|---|---|---|
| **Framework & Setup** | `next-intl` configured in `apps/web/i18n/request.ts` (`locale` cookie `'en' \| 'ar'`, default `'en'`) | Solid foundation; lacks `getMessageFallback` / `onError` / formatting defaults |
| **Root Layout & Typography** | `apps/web/app/layout.tsx` sets `<html lang={locale} dir={dir}>`, loads `Inter` (`--font-inter`) and `Tajawal` (`--font-tajawal`), wraps app in `NextIntlClientProvider` | Operational in SSR (`dir="ltr"` / `dir="rtl"`) |
| **Language Switcher** | `apps/web/components/shared/language-switcher.tsx` writes cookie `locale` (`SameSite=Lax`, 1-year `max-age`) and invokes `router.refresh()` | Preserves route & auth cookies; no server/user-profile persistence |
| **Locale Dictionaries** | `apps/web/i18n/en.json` and `apps/web/i18n/ar.json`: **370 keys** across **22 namespaces** (`0` missing keys, `0` interpolation mismatches) | Missing entire namespaces (`dashboard`, `analytics`, `buildings`, `marketing`, `contracts`, `propertyMatching`, `validation`, `errors`, `notifications`); `units.price` still hardcodes `AED` |
| **Component Translation Adoption** | **11 of 132 `.tsx` files (8.3%)** call `useTranslations` / `getTranslations` (all in Shell, Auth, Error, and 404) | **121 `.tsx` files** (100% of business modules, detail views, charts, tables, dialogs, and shared data widgets) are hardcoded in English |
| **Physical CSS Directional Classes** | **74 verified occurrences across 33 files** (`ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right`, `border-l`, `border-r`) | Causes broken RTL alignment in tables, search inputs, drawers, forms, and reports |
| **Unmirrored Directional Icons** | **9 files** use `ArrowLeft`, `ChevronLeft`, or `ChevronRight` without `rtl:rotate-180` | Back arrows and table/pagination/calendar chevrons point the wrong direction in Arabic RTL |
| **Locale-Blind Date & Currency Calls** | **17 files** call `.toLocaleDateString` / `.toLocaleTimeString` / `.toLocaleString` with hardcoded `'en-GB'`, `'en-US'`, or default locale; `formatAmount` / `formatCurrency` callers omit active `locale` | Dates, times, weekday/month labels, and numeric separators fail to switch to Arabic (`ar-*`) |
| **Native Browser Dialogs** | **4 calls** (`3× confirm()`, `1× alert()`) in `buildings`, `contracts`, `marketing`, `property-matching` | Unstyled, unlocalized, and inconsistent with Radix `ConfirmDialog` |
| **Backend Org Currency / Locale Contract** | `/api/v1/auth/me` returns `{ id, name, slug, plan }` (**omits `currency` and `timezone`**); `/api/v1/settings/org` has no Fastify handler | Pre-existing backend gap; frontend must preserve contracts and display neutral `formatAmount` (with active `locale`) unless org currency is provided |

---

## 2. Current Localization Architecture & Gaps

### 2.1 Existing `next-intl` Setup
- **`apps/web/i18n/request.ts`**: Uses `cookies().get('locale')?.value`, validates against `['en', 'ar']` (falling back to `'en'`), and dynamically imports `./en.json` or `./ar.json`.
- **`apps/web/app/layout.tsx`**: Server-rendered `RootLayout` reads `getLocale()` + `getMessages()`, sets `<html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'}>`, applies `${inter.variable} ${tajawal.variable}`, and passes `messages` to `NextIntlClientProvider`. Because `<html dir>` is rendered on the server, **zero initial-render flicker or hydration mismatch** occurs on page load.
- **`apps/web/components/shared/language-switcher.tsx`**: Updates the `locale` cookie on the client and triggers `router.refresh()`. Because Next.js App Router keeps client state and route params on refresh, switching EN ↔ AR preserves the active route and authenticated session without touching auth tokens (`sb-*-auth-token` / `demo-session`).

### 2.2 Identified Architectural Gaps
1. **No Missing-Key Fallback Handler:** `apps/web/i18n/request.ts` / `NextIntlClientProvider` does not define `onError` / `getMessageFallback`, meaning missing or malformed runtime keys would emit uncaught warnings or ugly `namespace.key` strings in production if any key is missing.
2. **Client `<html lang/dir>` Sync Risk on Soft Refresh:** While `router.refresh()` re-renders Server Components (`RootLayout`), explicit verification and defensive synchronization of `document.documentElement.lang` and `document.documentElement.dir` on client locale change ensures client-portaled Radix overlays (`Dialog`, `DropdownMenu`, `Tooltip`, `Select`) and CSS `[dir="rtl"]` font selectors update instantaneously with zero lag.
3. **Hardcoded Metadata (`metadata` in `apps/web/app/layout.tsx`):** Page `<title>` / `<meta description>` currently use static English strings (`ABLAJ — Real Estate Operating System`) instead of locale-aware `generateMetadata()`.
4. **User / Organization Language Preference:** Neither Prisma `User` / `Organization` models nor `/api/v1/auth/me` expose a saved user language preference; language choice lives strictly in the browser `locale` cookie. *(Do not change backend schema/contracts without approval; document and expose/retain cookie persistence across sessions.)*

---

## 3. Translation Dictionary Coverage Audit

Existing dictionaries (`apps/web/i18n/en.json` & `apps/web/i18n/ar.json`) contain **370 identical leaf keys** across **22 namespaces** with `0` missing keys and `0` interpolation variable mismatches:

- `auth` (47), `nav` (32), `shell` (31), `tasks` (22), `team` (24), `leads` (22), `deals` (19), `communication` (17), `units` (17), `common` (16), `reports` (16), `settings` (14), `projects` (13), `payments` (12), `installments` (12), `commissions` (11), `viewings` (11), `offers` (10), `reservations` (8), `calendar` (7), `customers` (5), `pipeline` (4).

### Missing / Deficient Dictionary Coverage
1. **Unrepresented Modules (0 keys currently):**
   - `dashboard` (agent & manager KPIs, revenue chart, lead sources chart, pipeline widget, sales funnel, leaderboard)
   - `analytics` (`/analytics` metrics, headers, charts)
   - `buildings` (`/buildings` CRUD table, filters, form modal, delete confirmation)
   - `marketing` (`/marketing` campaigns CRUD, status toggles, budget/metrics, native confirm migration)
   - `contracts` (`/contracts` CRUD, 7-status transitions, signature/document labels, currency labels, delete confirmation)
   - `propertyMatching` (`/property-matching` search/match criteria form, match score badges, reasons, shortlist actions)
2. **Under-covered Namespaces:**
   - `customers` (5 keys — lacks detail profile cards, origin lead, nationality/ID/budget labels, search placeholder, empty states)
   - `pipeline` (4 keys — lacks 12-stage contract labels or consumption of `labelAr`, deal counts, unrecognized stage warning, board column headers)
   - `calendar` (7 keys — lacks month/week toggle labels, filter chips, empty day state, overflow `+N more`)
   - `settings` (14 keys — lacks timezone display names, scoring rules table/form labels, notification toggle descriptions)
   - `common` / `validation` / `errors` / `notifications` — lacks shared pagination (`Previous`, `Next`, `Page X of Y`, `Showing X–Y of Z`), confirm dialog defaults, Zod form validation templates, API toast success/error feedback, and access-denied states.
3. **Hardcoded Currency Defect Inside Dictionaries:**
   - `units.price` is `"Price (AED)"` in `en.json` and `"السعر (AED)"` in `ar.json` — violates multi-currency org neutrality. Must change to `"Price"` / `"السعر"` (with dynamic currency label only where explicit).

---

## 4. Modules Requiring Localization (All 24 App Routes + Shared UI)

Only the 11 Shell/Auth/404 files currently use `next-intl`. All **24 authenticated routes** and their module components require full localization:

| Domain | Route(s) & Module Files | Current Localization | Primary Gaps |
|---|---|---|---|
| **Shell & Shared** | `page-header.tsx` (breadcrumbs fallback), `pagination.tsx`, `empty-state.tsx`, `confirm-dialog.tsx`, `status-badge.tsx`, `score-badge.tsx`, `unit-status-badge.tsx`, `agent-avatar.tsx`, `lib/contracts/pipeline-stages.ts` | Partial (`sidebar`, `topbar`, `brand-mark`, `auth-guard` done) | Shared pagination/empty/confirm defaults hardcoded English; `pipeline-stages.ts` defines `labelAr` but callers only invoke `getPipelineStageLabel(stage)` without passing `locale` |
| **Dashboard & BI** | `/dashboard` (`dashboard-client.tsx`, `agent-kpis.tsx`, `agent-leaderboard.tsx`, `lead-sources.tsx`, `pipeline-widget.tsx`, `revenue-chart.tsx`, `sales-funnel.tsx`), `/analytics` (`analytics/page.tsx`), `/reports` (`reports-client.tsx`, `date-range-tabs.tsx`) | 0% localized | Hardcoded English titles, chart axes/tooltips, KPI titles, table headers, `Loading…`; `revenue-chart` / `agent-leaderboard` / `sales-funnel` have `text-right` & locale-blind currency |
| **Core CRM** | `/leads`, `/leads/[id]` (`leads-client.tsx`, `lead-detail-client.tsx`, `leads-table.tsx`, `leads-filters.tsx`, `lead-form-dialog.tsx`, `lead-timeline.tsx`), `/customers`, `/customers/[id]` (`customers-client.tsx`, `customer-detail-client.tsx`, `customers-table.tsx`) | 0% localized | Hardcoded English filters, dialog drawer (`right-0 border-l`), `left-2.5 pl-8 pr-3` search inputs, `text-left`/`text-right` cells, unmirrored `ArrowLeft`/`ChevronRight`, `tel:`/`mailto:` need `dir="ltr"` isolation |
| **Pipeline & Deals** | `/pipeline` (`pipeline-client.tsx`, `pipeline-board.tsx`), `/deals`, `/deals/[id]` (`deals-client.tsx`, `deal-detail-client.tsx`, `deals-table.tsx`, `deal-detail-panel.tsx`) | 0% localized | 12 pipeline stage names unlocalized in UI despite `labelAr` existing; local `fmt()`/`fmtDate()` ignore locale; unmirrored `ArrowLeft`; physical `text-left`/`text-right` |
| **Inventory & Real Estate Ops** | `/projects`, `/projects/[id]` (`projects-client.tsx`, `project-detail-client.tsx`, `project-card.tsx`, `unit-heatmap.tsx`), `/buildings` (`buildings/page.tsx`), `/units`, `/units/[id]` (`units-client.tsx`, `unit-detail-client.tsx`, `units-table.tsx`), `/property-matching` (`property-matching-client.tsx`) | 0% localized | Raw English unit/project specs (`m²`), native `confirm()`/`alert()`, hand-rolled modals in `buildings`/`project-detail`, raw `toLocaleString()` in `units-table`, unmirrored `ArrowLeft`, `left-3 pl-8 pr-3` in `buildings` |
| **Sales Operations** | `/viewings` (`viewings-client.tsx`, `viewings-list.tsx`, `viewing-schedule-dialog.tsx`), `/offers` (`offers-client.tsx`, `offers-table.tsx`), `/reservations` (`reservations-client.tsx`, `reservations-list.tsx`) | 0% localized | Hardcoded `'en-US'` months/times (`viewings-list`), raw `toLocaleString()` (`offers-table`), physical `ml-1`/`text-left`/`text-right` |
| **Tasks, Calendar & Comms** | `/tasks` (`tasks-client.tsx`, `tasks-table.tsx`, `create-task-dialog.tsx`), `/calendar` (`calendar-client.tsx`), `/communication` (`communication-client.tsx`, `comms-list.tsx`, `whatsapp-dialog.tsx`) | 0% localized | Hardcoded English `WEEKDAYS`/`MONTHS` & `border-r`/`mr-1`/`pl-1` & unmirrored `ChevronLeft`/`ChevronRight` in `calendar-client.tsx`; hardcoded `'en-GB'` in `tasks-table`/`comms-list` |
| **Marketing** | `/marketing` (`marketing-client.tsx`) | 0% localized | Hardcoded English form/table/badges, native `confirm()`, `left-1/2` & `text-left` physical CSS |
| **Finance & Contracts** | `/payments` (`payments-client.tsx`, `payments-table.tsx`, `record-payment-dialog.tsx`), `/installments` (`installments-client.tsx`, `installments-table.tsx`), `/commissions` (`commissions-client.tsx`, `commissions-table.tsx`), `/contracts` (`contracts-client.tsx`) | 0% localized | Hardcoded `'en-GB'` dates, contracts form defaults to `'AED'`, native `confirm()` in `contracts`, physical `ml-1.5`/`text-left`/`text-right` |
| **Team & Settings** | `/team` (`team-client.tsx`, `team-members-table.tsx`, `invite-member-dialog.tsx`), `/settings` (`settings-client.tsx`) | 0% localized | Hardcoded English headings/forms/roles/scoring rules table; physical `text-left`/`text-right` & `left-1/2` |

*(Note: Routes mentioned generically in project briefs such as `/contacts`, `/activities`, `/properties`, `/invoices`, `/expenses`, `/organization-settings`, `/user-management` do not exist as separate App Router routes; their functionality resides within `/customers`, `/leads/[id]`, `/projects`+`/buildings`+`/units`, `/payments`+`/installments`, `/settings`, and `/team`.)*

---

## 5. RTL / LTR Defects & Directional Risks

### 5.1 Physical CSS Directional Audit (`74` verified hits across `33` files)
1. **Slide-Over Drawer (`apps/web/components/modules/leads/lead-form-dialog.tsx`):** Uses `right-0` and `border-l`, pinning the drawer to the physical right edge with a left border instead of `end-0` + `border-s`.
2. **Search Input Icon Adornments (`buildings/page.tsx`, `customers/customers-client.tsx`, `leads/leads-filters.tsx`):** Use `left-2.5` / `left-3` + `pl-8 pr-3`, overlapping Arabic placeholder text on the right side in RTL. Must become `start-2.5` / `start-3` + `ps-8 pe-3`.
3. **Table Header & Numeric Cell Alignment (`18` files):** Over 35 `<th>` and `<td>` elements use `text-left` or `text-right`. Headings and labels should use `text-start`; trailing action columns should use `text-end`. Numeric/monetary cells should use `text-end tabular-nums` with `dir="ltr"` isolation where mixed signs/currencies appear.
4. **Calendar Grid & Inline Spacing (`calendar-client.tsx`, `offers-table.tsx`, `installments-table.tsx`, `reports-client.tsx`, `unit-heatmap.tsx`, `score-badge.tsx`):** Use `border-r`, `mr-1`, `pl-1`, `ml-1`, `ml-1.5`, `pr-2`, and `border-r` instead of `border-e`, `me-1`, `ps-1`, `ms-1`, `ms-1.5`, `pe-2`.
5. **Centered Modals (`left-1/2` + `-translate-x-1/2`):** Found in `dialog.tsx`, `confirm-dialog.tsx`, `contracts-client.tsx`, `marketing-client.tsx`, `whatsapp-dialog.tsx`, `create-task-dialog.tsx`, `invite-member-dialog.tsx`. *Note:* Centered horizontally with `left-1/2 -translate-x-1/2` is physically centered in both LTR and RTL (whereas `start-1/2 -translate-x-1/2` breaks in RTL unless paired with `rtl:translate-x-1/2`!). Any hand-rolled modal should be migrated to shared Radix `<Dialog />`, and intentional centering should be preserved cleanly without breaking RTL positioning.

### 5.2 Unmirrored Directional Icons (`9` files)
- `ChevronLeft` / `ChevronRight` in `components/shared/pagination.tsx` and `app/(app)/calendar/calendar-client.tsx` lack `rtl:rotate-180`.
- `ChevronRight` row navigation arrows in `leads-table.tsx` and `customers-table.tsx` lack `rtl:rotate-180`.
- `ArrowLeft` back buttons in all 5 detail clients (`leads/[id]`, `customers/[id]`, `deals/[id]`, `projects/[id]`, `units/[id]`) lack `rtl:rotate-180`.

### 5.3 Bidirectional Isolation (`dir="ltr"`) Gaps
Only `(auth)/login/page.tsx` and `(auth)/register/page.tsx` isolate technical fields with `dir="ltr"`. Throughout the app modules, phone numbers (`tel:`), WhatsApp numbers, emails (`mailto:`), URLs, deal/contract/unit codes, scoring signal keys (`HAS_WHATSAPP`), and numeric/ISO date inputs lack `dir="ltr"` isolation in RTL views.

### 5.4 Charts & Kanban Data Order
- **Recharts (`revenue-chart.tsx`, `lead-sources.tsx`, `pipeline-widget.tsx`, `reports-client.tsx`, `analytics/page.tsx`):** Tooltips, legends, and Y-axis padding need RTL alignment checks while keeping underlying time-series chronological semantics intact.
- **Kanban (`pipeline-board.tsx`):** Uses logical `PipelineStage` progression (`1` to `12`); horizontal scroll flows naturally from start to end in CSS `dir="rtl"` without altering stage order metadata.

---

## 6. Formatting & Typography Inconsistencies

### 6.1 Date, Time, Number & Percentage Formatting
1. **17 files bypass `@/lib/utils` date formatters:** Direct calls to `toLocaleDateString('en-GB', ...)`, `toLocaleDateString('en-US', ...)`, `toLocaleTimeString('en-US', ...)`, and bare `toLocaleDateString()`/`toLocaleString()` ignore the active `next-intl` locale.
2. **Hardcoded English Calendar Arrays:** `calendar-client.tsx` renders static `WEEKDAYS` and `MONTHS` arrays instead of `Intl.DateTimeFormat(locale, ...)` weekday/month formatting.
3. **Timezone Date-Shift Risk:** Date-only fields (`deliveryDate`, `completionDate`, `dueDate`, `expiresAt`) parsed with `new Date(iso)` without date-only or org-timezone handling can shift by ±1 day depending on browser timezone.
4. **Hardcoded Area Units:** `m²` / `sqft` suffixes (e.g., `unit-detail-client.tsx`, `units-table.tsx`, `property-matching-client.tsx`) are unlocalized instead of localized `م²` / `m²`.
5. **Locale-Blind `formatAmount` / `formatCurrency` Calls:** Even where Phase 1 replaced `'EGP'`/`'AED'` with `formatAmount` or `formatCurrency`, callers pass only `(val)` — omitting `{ locale }` — causing Arabic UI views to render Western `1,234` grouping/separators via `'en-US'` fallback instead of active locale formatting.

### 6.2 Currency Inconsistency Audit
- **`apps/web/lib/currency.ts`** already provides explicit-currency `formatMoney`, neutral `formatAmount`, and optional `formatMoneyOptional` (`EGP`, `AED`, `SAR`, `QAR`, `KWD`, `BHD`, `OMR`, `USD`, `EUR`).
- **Remaining Currency Defects:**
  1. `en.json` / `ar.json` `units.price` hardcodes `(AED)`.
  2. `contracts-client.tsx` form state defaults new contract creation currency to `'AED'` while `settings-client.tsx` defaults fallback UI state to `'EGP'`.
  3. **Backend Gap (Preserved):** `/api/v1/auth/me` does not return `organization.currency` or `organization.timezone`, and `/api/v1/settings/org` has no Fastify handler. Therefore, unless an individual record carries an explicit `currency` field (such as `Contract.currency`), the frontend must continue using locale-aware `formatAmount(val, { locale })` and never invent or silently convert currencies.

### 6.3 Typography
- `Inter` and `Tajawal` are properly loaded in `apps/web/app/layout.tsx` and mapped in `apps/web/app/globals.css` (`[dir="rtl"]` selects `Tajawal` first with `Inter` fallback for embedded Latin numbers/IDs).
- **Gaps:** Older `zinc-*` pages (`buildings`, `calendar`, `offers`, `reservations`, `units`, `projects`, `reports`, `settings`) bypass `.typo-*` hierarchy utilities and omit `tabular-nums` on monetary/table columns, risking jagged numeric alignment and tight Arabic line-heights on small `text-xs` badges.

---

## 7. Proposed Implementation Strategy & Likely Files

### Execution Plan (Incremental, Frontend-Only)
1. **Translation Infrastructure & Dictionary Expansion:**
   - Configure `onError` and `getMessageFallback` in `apps/web/i18n/request.ts` (`getRequestConfig`); add locale-aware `generateMetadata()` in `apps/web/app/layout.tsx`.
   - Sync `document.documentElement.lang` & `dir` inside `language-switcher.tsx` alongside the `locale` cookie + `router.refresh()`.
   - Remove hardcoded `(AED)` from `units.price` and expand `apps/web/i18n/en.json` & `apps/web/i18n/ar.json` across clean namespaces covering all 24 modules, shared components, form labels, placeholders, Zod validation errors, toast notifications, empty states, pagination, and calendar labels.
   - Add an automated parity check verifying key equality, nested shape parity, non-empty translations, and `{variable}` / plural placeholder parity.
2. **Centralized Locale Formatting & Typography Helpers:**
   - Enhance `apps/web/lib/utils.ts` and `apps/web/lib/currency.ts` (safe date-only UTC parsing, localized `formatDate`, `formatDateTime`, `formatTime`, `formatNumber`, `formatPercent`, `formatArea`, `formatRelative`) and add a React helper/hook reading `useLocale()`.
   - Update `getPipelineStageLabel(stage, locale)` callers across `pipeline`, `deals`, `dashboard`, and `customers/[id]` to pass active `locale` so `labelAr` is rendered automatically in Arabic.
3. **Shared Components & RTL Primitives Sweep:**
   - Localize and fix RTL alignment/icon mirroring (`rtl:rotate-180`) in `page-header.tsx`, `pagination.tsx`, `empty-state.tsx`, `confirm-dialog.tsx`, `status-badge.tsx`, `score-badge.tsx`, `unit-status-badge.tsx`, `date-range-tabs.tsx`, `toast.store.ts` / toast call sites, and `dialog.tsx` / Radix overlays.
4. **Module-by-Module Localization & RTL Sweep (Zero Backend Changes):**
   - **Dashboard & BI:** `dashboard/*`, `analytics/page.tsx`, `reports-client.tsx`
   - **Core CRM:** `leads/*`, `customers/*` (incl. drawer `end-0 border-s`, `dir="ltr"` on phone/email/IDs)
   - **Pipeline & Deals:** `pipeline/*`, `deals/*`
   - **Real Estate Ops:** `projects/*`, `buildings/page.tsx` (replace `confirm()` with `ConfirmDialog`), `units/*`, `property-matching/*` (replace `alert()` with localized UI feedback)
   - **Sales Ops & Tasks/Calendar/Comms:** `viewings/*`, `offers/*`, `reservations/*`, `tasks/*`, `calendar/calendar-client.tsx` (localized weekdays/months via `Intl`), `communication/*`
   - **Marketing, Finance, Contracts, Team & Settings:** `marketing/marketing-client.tsx` (replace `confirm()`), `payments/*`, `installments/*`, `commissions/*`, `contracts/contracts-client.tsx` (replace `confirm()`, explicit currency contract), `team/*`, `settings/settings-client.tsx`
5. **Verification:** Build + TypeScript (API & Web), automated i18n parity + placeholder parity + untranslated-string audit, physical CSS audit (`0` physical directional leaks), HTTP SSR route checks across all 24+ routes in both EN & AR, and browser QA checklist/execution.

### Likely Files to Modify (Strictly Frontend `apps/web/`)
- `apps/web/i18n/request.ts`, `apps/web/i18n/en.json`, `apps/web/i18n/ar.json`
- `apps/web/app/layout.tsx`
- `apps/web/lib/utils.ts`, `apps/web/lib/currency.ts`, and a client formatting hook (e.g. `apps/web/lib/hooks/use-formatters.ts`)
- `apps/web/components/shared/*` (`language-switcher.tsx`, `page-header.tsx`, `pagination.tsx`, `empty-state.tsx`, `confirm-dialog.tsx`, `status-badge.tsx`, `score-badge.tsx`)
- `apps/web/components/ui/date-range-tabs.tsx`
- All module page/client/component files under `apps/web/app/(app)/**` and `apps/web/components/modules/**`
- *(Zero changes to `apps/api/**`, Prisma schema/migrations, Supabase RLS, `middleware.ts`, auth/RBAC rules, or deployment configs.)*

---

## 8. Git Workflow Blocker (Why Implementation Is Paused After Audit)

Per Section 13 of the Phase 3 instructions:
> *"Create a dedicated branch: `feat/phase-3-arabic-english-rtl` based on the latest approved `main`. If branch creation is unavailable, stop and report the limitation. Do not silently edit `main`."*

Verification in this container:
- `git rev-parse --show-toplevel` → `fatal: not a git repository (or any of the parent directories): .git`
- `git status` → `fatal: not a git repository`
- `ls -la .git` → `No such file or directory`

Because `.git` is unavailable in the sandbox container, `feat/phase-3-arabic-english-rtl` cannot be created or verified against `main`. **Per strict Phase 3 workflow rules, Phase 3 code edits have not been started so `main`/untracked workspace state is not silently modified without the required branch.**
