# ABLAJ — Phase 3.2A Implementation Report: Dashboard & Analytics Localization & RTL

**Stage:** Phase 3.2A — Dashboard, Analytics & Reports Complete Arabic / English Localization & RTL  
**Repository:** `pagecraftstudio/Realestate`  
**Branch Constraint:** `main` (direct workspace edits only; no branch/PR created)  
**Primary References:** `ABLAJ_PHASE_3_AUDIT.md`, `ABLAJ_PHASE_3_1_IMPLEMENTATION_REPORT.md`, `ABLAJ_PHASE_2_IMPLEMENTATION_REPORT.md`  
**Scope:** Frontend-only localization of `/dashboard`, `/analytics`, `/reports`, `apps/web/components/modules/dashboard/**`, supporting dictionaries, period formatters, i18n validation, and unit tests.

---

## 1. Executive Summary & Delivery Classification

Phase 3.2A completes production-grade Arabic/English localization, Modern Standard Arabic (MSA) enterprise real estate terminology, currency-neutral numeric formatting, and RTL/LTR layout & chart fidelity across ABLAJ's executive and agent analytics views (`/dashboard`, `/analytics`, `/reports`) without modifying backend APIs, Prisma schemas, RBAC rules, API contracts, or Phase 3.2B+ business modules.

### Delivery Classification

- **Implemented and verified:**
  - Complete bilingual localization of `/dashboard` (Admin/Manager and Sales Agent views), all 6 dashboard widgets (`AgentKpiGrid`, `AgentLeaderboard`, `LeadSourcesWidget`, `PipelineWidget`, `RevenueChart`, `SalesFunnelWidget`), `/analytics`, and `/reports`, including async localized `generateMetadata()` page titles.
  - Extended `en.json` and `ar.json` with `dashboard`, `analytics`, expanded `reports`, and `leads.sources` (covering all 12 Prisma `LeadSource` enum values) with 100% EN/AR key and placeholder parity (**31 namespaces, 593 EN keys, 593 AR keys, 0 duplicates, 0 issues**).
  - Added locale-aware `formatChartPeriod()` helper in `apps/web/lib/utils.ts` and exposed it via `useFormatters()` for `YYYY-MM`, `YYYY-MM-DD`, and `YYYY-Q#` analytics series buckets.
  - Resolved RTL chart rendering and contrast/alignment issues: `dir="ltr"` Recharts SVG containers with localized `aria-label`s and `dir={dir}` RTL-aware `<Tooltip>` popovers, compact localized Y-axis numbers, localized `getPipelineStageLabel(stage, locale)`, logical alignment (`text-start`/`text-end`, `pe-2`, `tabular-nums`), and dark-mode contrast fix (`hover:bg-muted/50` in `AgentLeaderboard`).
  - Added localized query error recovery banners/states (`errors.loadFailed` + `common.retry`) across Dashboard, Analytics, and Reports.
  - Scoped `apps/web/vitest.config.ts` (`root: __dirname`, `include`) and added `apps/web/lib/__tests__/dashboard-analytics-localization.test.ts`; all 16 web localization tests, `validate-i18n.mjs`, `tsc --noEmit`, `next build --no-lint`, API build/unit tests, static physical CSS audit, and production SSR HTML/title/`lang`/`dir` smoke checks passed.
- **Implemented but not verified:**
  - Live browser visual inspection and DOM interactions (chart hover tooltips, pie label wrapping on narrow screens, horizontal leaderboard table scroll in RTL, theme/language toggle without reload, and responsive breakpoint checks).
- **Not implemented (Out of Scope for Phase 3.2A — Deferred to Phase 3.2B+):**
  - All other CRM, inventory, and finance routes/modules (`/leads`, `/customers`, `/pipeline`, `/buildings`, `/units`, `/projects`, `/viewings`, `/reservations`, `/offers`, `/deals`, `/contracts`, `/installments`, `/payments`, `/commissions`, `/tasks`, `/calendar`, `/communication`, `/marketing`, `/property-matching`, `/team`, `/settings`).
- **Blocked by environment or existing architecture:**
  - **Git commit / push on `main`:** `.git` directory is absent in this container (`fatal: not a git repository`), so changes remain in the workspace without a Git commit or remote push.
  - **ESLint (`next lint`):** Pre-existing repository gap — no `.eslintrc*` file exists at root or in `apps/web/`, causing `next lint` to prompt interactively.
  - **Interactive Browser QA:** No Playwright/Chromium/Chrome/Firefox binaries are available in this container.
  - **Pre-existing App Router warning (`Button` + `not-found.tsx`):** During SSR requests, Next.js logs a warning when `apps/web/app/not-found.tsx` (Server Component) renders `<Button asChild><Link ...>` because `apps/web/components/ui/button.tsx` lacks `'use client'`. Left untouched as out-of-scope for Phase 3.2A.
  - **Organization currency propagation:** `/api/v1/auth/me` does not yet return organization currency/timezone; all revenue/amount displays safely remain currency-neutral via `formatAmount()`.

---

## 2. Routes & Components Localized

### Routes
| Route | Files | Status |
|---|---|---|
| `/dashboard` | `apps/web/app/(app)/dashboard/page.tsx`, `apps/web/app/(app)/dashboard/dashboard-client.tsx` | Localized (`generateMetadata` + Admin & Agent views + error states) |
| `/analytics` | `apps/web/app/(app)/analytics/page.tsx`, `apps/web/app/(app)/analytics/analytics-client.tsx` | Split into Server `page.tsx` (`generateMetadata`) + localized Client `AnalyticsClient` |
| `/reports` | `apps/web/app/(app)/reports/page.tsx`, `apps/web/app/(app)/reports/reports-client.tsx` | Localized (`generateMetadata` + 4 report panels + range switcher + error states) |

### Dashboard & Shared Supporting Modules
| File | Changes |
|---|---|
| `apps/web/components/modules/dashboard/agent-kpis.tsx` | Localized all 6 Agent KPI titles/subtitles (`myLeads`, `dueToday`, `overdue`, `viewingsToday`, `activeDeals`, `myCommission`) and numeric/amount formatting |
| `apps/web/components/modules/dashboard/agent-leaderboard.tsx` | Localized section header, column labels (`deals`, `revenue`), empty/error states; replaced `text-right` with `text-end tabular-nums`, replaced `hover:bg-accent` with `hover:bg-muted/50`, formatted ranks/counts/amounts |
| `apps/web/components/modules/dashboard/lead-sources.tsx` | Localized title, total subtitle, all 12 `leads.sources.*` labels, `dir="ltr"` SVG container + `dir={dir}` custom tooltip, formatted percentages & counts, added error/retry state |
| `apps/web/components/modules/dashboard/pipeline-widget.tsx` | Localized title/subtitle/empty/error states, X-axis & tooltip stages via `getPipelineStageLabel(stage, locale)`, compact Y-axis `formatNumber`, `dir="ltr"` SVG wrapper + `dir={dir}` tooltip |
| `apps/web/components/modules/dashboard/revenue-chart.tsx` | Localized title/subtitle/empty/error states, X-axis & tooltip period via `formatChartPeriod()`, compact Y-axis `formatNumber`, `formatAmount` total/tooltip, `dir="ltr"` SVG wrapper + `dir={dir}` tooltip |
| `apps/web/components/modules/dashboard/sales-funnel.tsx` | Localized title/subtitle/empty/error states, 8 funnel stage names via `leads.statuses.*`, conversion KPIs (`funnelLeadToQualified`, `funnelViewingToOffer`, `funnelOfferToClose`), `text-end tabular-nums` |
| `apps/web/lib/utils.ts` | Added `formatChartPeriod(period, locale)` handling `YYYY-MM`, `YYYY-MM-DD`, and `YYYY-Q#` in UTC |
| `apps/web/lib/hooks/use-formatters.ts` | Exposed `formatChartPeriod` bound to active `useLocale()` |
| `apps/web/scripts/validate-i18n.mjs` | Added `dashboard` and `analytics` to `requiredNamespaces` |
| `apps/web/vitest.config.ts` | Set `root: __dirname` and web-scoped `include` globs so root Vitest runs do not pull in `apps/api` integration tests |
| `apps/web/lib/__tests__/dashboard-analytics-localization.test.ts` | Created 8 unit test suites covering dictionary parity, placeholders, missing-key fallback, KPI/percent/date/period/currency formatting, 12 pipeline stages, 12 lead sources, 8 funnel stages, and RBAC preservation |

---

## 3. Translation Namespaces, Key Parity & Arabic Terminology Decisions

- **Dictionary Totals (`validate-i18n.mjs`):** **31 namespaces**, **593 EN keys**, **593 AR keys**, **0 duplicate keys**, **0 missing/empty/placeholder issues**.
- **New/Expanded Namespaces:**
  - `dashboard`: greetings (`greetingMorning`, `greetingAfternoon`, `greetingEvening`, `greetingNamed`), role-aware subtitles (`orgSubtitle`, `agentSubtitle`), `kpis.*` (Admin + Agent KPI labels & parameterized subtitles), `charts.*` (titles, subtitles, no-data messages, ARIA labels, funnel conversion KPIs), and `leaderboard.*`.
  - `analytics`: `title`, `subtitle`, `kpis.*` (`reservations`, `activeSub`, `overdueInstallments`, `collected`), `charts.*` (`revenueOverTime`, `leadsOverTime`, `salesFunnel`, `leadSources`, `pipelineByStage`, `noData`, series & ARIA labels), and `leaderboard.*` (`title`, `noData`, `cols.*`).
  - `reports`: preserved all pre-existing keys (`title`, `revenue`, `sources`, `funnel`, `agents`, `last30`, `last90`, `thisYear`, `cols.*`) and added `subtitle`, `noData`, `revenueSeriesLabel`, `leadsLabel`, `revenueChartAria`, `sourcesChartAria`.
  - `leads.sources`: added all 12 Prisma `LeadSource` enum keys (`WEBSITE`, `FACEBOOK`, `INSTAGRAM`, `WHATSAPP`, `GOOGLE_ADS`, `PROPERTY_PORTAL`, `REFERRAL`, `PHONE`, `WALK_IN`, `MANUAL`, `IMPORT`, `OTHER`).

### Arabic (MSA) Real Estate Terminology Decisions
All Arabic copy uses Modern Standard Arabic suitable for Gulf/MENA enterprise real estate teams without regional colloquialisms or currency assumptions:
- **Dashboard / Analytics / Reports:** لوحة التحكم / التحليلات / التقارير
- **Pipeline / Stage:** مسار الصفقات / المرحلة
- **Deals Closed / Active Deals:** الصفقات المغلقة / الصفقات النشطة
- **Viewings / Reservations / Offers:** المعاينات / الحجوزات / العروض
- **Overdue Installments / Collected Payments:** الأقساط المتأخرة / المدفوعات المحصلة
- **Conversion Rate / Commission:** معدل التحويل / العمولة
- **Lead Sources:** الموقع الإلكتروني، فيسبوك، إنستغرام، واتساب، إعلانات جوجل، بوابة عقارية، إحالة، هاتف، زيارة مباشرة، إدخال يدوي، استيراد، أخرى

---

## 4. Formatting, RTL & Recharts Decisions

1. **Recharts + RTL Compatibility:** Recharts SVG layout and coordinate calculations break when a chart container inherits `dir="rtl"`. Every `<ResponsiveContainer>` chart in `RevenueChart`, `LeadSourcesWidget`, `PipelineWidget`, `AnalyticsClient`, and `ReportsClient` is wrapped in `<div dir="ltr" role="img" aria-label={...}>` to preserve chronological left-to-right axes and geometry, while every custom `<Tooltip>` explicitly sets `dir={dir}` and `text-start` so Arabic tooltips align right-to-left cleanly.
2. **Chart Period & Axis Formatting:** `formatChartPeriod(period, locale)` formats `YYYY-MM` (UTC short month + year, e.g. `May 2026` / `مايو ٢٠٢٦`), `YYYY-MM-DD` (UTC dateOnly), and `YYYY-Q#` (`Q2 2026` / `الربع ٢ ٢٠٢٦`). Numeric Y-axis ticks use compact locale-aware `formatNumber(v, { compact: true, maximumFractionDigits: 1 })`.
3. **Physical CSS Replacement & Contrast:** Replaced all physical directional utilities (`text-right`, `text-left`, `pr-2`) across scoped files with logical equivalents (`text-end`, `text-start`, `pe-2`, `tabular-nums`), and fixed `AgentLeaderboard` row hover from `hover:bg-accent` to `hover:bg-muted/50` to avoid light-on-sand contrast regressions in dark mode.
4. **Currency Neutrality:** All revenue, average deal value, pipeline value, overdue installment amount, and commission metrics format via `formatAmount()` (localized number formatting without guessing `AED`, `EGP`, or `SAR`).
5. **RBAC & Navigation Parity:** Verified `DashboardClient` continues splitting `user?.role === 'SALES_AGENT'` (`AgentKpiGrid` + `RevenueChart` + `SalesFunnelWidget`) vs Admin/Manager (`AdminDashboard`), and `can()` / `getVisibleNavGroups()` permissions remain untouched.

---

## 5. Verification Results

| Check | Status | Command & Observed Evidence |
|---|---|---|
| Dictionary validation | **PASS** | `node apps/web/scripts/validate-i18n.mjs` — `I18N_NAMESPACES: 31`, `I18N_EN_KEYS: 593`, `I18N_AR_KEYS: 593`, `I18N_DUPLICATES: 0`, `I18N_ISSUES: 0` |
| Web localization tests | **PASS** | `./node_modules/.bin/vitest run --config apps/web/vitest.config.ts` — `2` files (`localization.test.ts` 8 tests, `dashboard-analytics-localization.test.ts` 8 tests), `16/16` passed (`1.65s`) |
| Web TypeScript check | **PASS** | `corepack pnpm --filter web run type-check` (`tsc --noEmit`) — exited `0` (zero errors) |
| Web production build | **PASS** | `timeout 120 env NODE_ENV=production bun run --cwd apps/web next build --no-lint` — exited `0`; `36` routes (`/dashboard` `12.9 kB`, `/analytics` `9.6 kB`, `/reports` `5.35 kB`), `30/30` static pages, `87.2 kB` shared First Load JS |
| Static physical CSS audit | **PASS** | `grep` across `dashboard/`, `analytics/`, `reports/`, `components/modules/dashboard/` returned `ZERO_PHYSICAL_CSS_LEAKS` |
| Production SSR HTTP smoke test (`next start apps/web -p 3011` with `demo-session=true`) | **PASS** | `locale=en`: `/dashboard`, `/analytics`, `/reports` all returned `HTTP 200` with `<html lang="en" dir="ltr">` and titles `Dashboard \| ABLAJ`, `Analytics \| ABLAJ`, `Reports \| ABLAJ`. `locale=ar`: `/dashboard`, `/analytics`, `/reports` all returned `HTTP 200` with `<html lang="ar" dir="rtl">` and titles `لوحة التحكم \| أبلج`, `التحليلات \| أبلج`, `التقارير \| أبلج`. |
| API unit tests regression | **PASS** | `corepack pnpm --filter api run test:unit` — `1` file (`rate-limit.test.ts`), `7/7` passed (`68ms`) |
| API TypeScript & build regression | **PASS** | `corepack pnpm --filter api exec prisma generate && corepack pnpm --filter api run build` and `./apps/api/node_modules/.bin/tsc -p apps/api/tsconfig.json --noEmit` — both exited `0` |
| Web ESLint (`next lint`) | **BLOCKED** | Pre-existing repo gap: no `.eslintrc*` in root or `apps/web/` |
| Interactive Browser QA | **BLOCKED** | Headless browser binaries unavailable in container |
| Git commit / push on `main` | **BLOCKED** | `.git` directory absent in container |

*Note on workspace symlinks:* Earlier container resets removed hoisted root `@types/*` symlinks despite `shamefully-hoist=true` in `.npmrc`. Running `corepack pnpm install --offline --no-lockfile --force --no-optional` and `corepack pnpm --filter api exec prisma generate` restored workspace symlinks inside `node_modules/` cleanly without editing `package.json` or lockfiles.

---

## 6. Manual Browser QA Checklist (For Real Checkout / Browser Verification)

Before merging or moving to Phase 3.2B, spot-check the following in a live browser at `1440px`, `768px`, and `375px` in both **EN (`ltr`)** and **AR (`rtl`)**, Light & Dark modes:
1. `/dashboard` (Admin/Manager & Sales Agent roles): greeting, subtitles, `DateRangeTabs` switching, all KPI cards (`tabular-nums`, no card overflow), `RevenueChart` period ticks & hover tooltip alignment (`dir="rtl"` in AR), `SalesFunnelWidget` bar alignment, `LeadSourcesWidget` pie tooltip & legend truncation, `AgentLeaderboard` hover state & ranking alignment, and `PipelineWidget` stage labels.
2. `/analytics`: 8 KPI cards, all 5 chart tooltips/axes/legends (especially Pie outer labels on narrow Arabic viewports), horizontal table scroll direction in RTL for the Agent Leaderboard, and conversion badge alignment.
3. `/reports`: `last30` / `last90` / `thisYear` group buttons, all 4 report cards, funnel stage label truncation (`text-end`), and Agent Performance table columns.
4. Error recovery: simulate API failure on one analytics endpoint and confirm localized `errors.loadFailed` banner/state renders with working `common.retry` button.

---

## 7. Next Stage

Phase 3.2A is complete and ready for **Phase 3.2B** (CRM modules: Leads, Customers, Pipeline, Viewings, Tasks, Calendar, Communication) after committing these workspace changes on `main` in a connected Git checkout.
