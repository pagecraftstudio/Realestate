# ABLAJ — Phase 3.2B Implementation Report: CRM Modules Arabic/English Localization & RTL

**Stage:** Phase 3.2B — CRM Modules Complete Arabic / English Localization & RTL  
**Repository:** `pagecraftstudio/Realestate`  
**Branch Constraint:** `main` (direct workspace edits only; no branch/PR created)  
**Primary References:** `ABLAJ_PHASE_3_AUDIT.md`, `ABLAJ_PHASE_3_1_IMPLEMENTATION_REPORT.md`, `ABLAJ_PHASE_3_2A_DASHBOARD_ANALYTICS_REPORT.md`  
**Scope:** Frontend-only localization, MSA Arabic copy, locale-aware formatting, and RTL/LTR layout fixes across all 7 CRM modules (9 routes + 15 module/shared components), supporting EN/AR dictionaries, and unit tests.

---

## 1. Executive Summary & Delivery Classification

Phase 3.2B completes production-grade Arabic/English localization, Modern Standard Arabic (MSA) enterprise real estate terminology, currency-neutral numeric and date/time formatting, and RTL/LTR interaction fidelity across ABLAJ's 7 CRM modules (`/leads`, `/leads/[id]`, `/customers`, `/customers/[id]`, `/pipeline`, `/viewings`, `/tasks`, `/calendar`, `/communication`) without altering backend APIs (`apps/api/**`), Prisma schemas, RBAC rules, API contracts/DTOs, workflow transitions, or Phase 3.2C+ modules.

### Delivery Classification

- **Implemented and verified:**
  - Complete bilingual localization and dynamic `generateMetadata()` across all 9 CRM routes (`/leads`, `/leads/[id]`, `/customers`, `/customers/[id]`, `/pipeline`, `/viewings`, `/tasks`, `/calendar`, `/communication`) and all 14 CRM module components plus `StatusBadge`.
  - Extended `en.json` and `ar.json` across `leads`, `customers`, `pipeline`, `viewings`, `tasks`, `communication`, and `calendar` namespaces, including full 6-category Arabic CLDR ICU plural rules (`zero`/`one`/`two`/`few`/`many`/`other`) for `pipeline.summary`, `pipeline.dealsCount`, and `pipeline.unrecognizedWarning` with 100% parity (**31 namespaces, 752 EN keys, 752 AR keys, 0 duplicates, 0 issues**).
  - Aligned frontend status/channel renderers safely with backend/Prisma enum variants without modifying API contracts (`CONFIRMED` & `RESCHEDULED` in `ViewingStatus` + `StatusBadge`, `TODO` & `OPEN` in `TaskStatus`, all 8 `CommunicationChannel` values including `PHONE`, `IN_PERSON`, and `OTHER`, and canonical 12-stage `PipelineStage` ordering via `getPipelineStageLabel()`).
  - Replaced all hardcoded English date/time formatters (`'en-GB'`, `date-fns/formatDistanceToNow`, hardcoded English `WEEKDAYS`/`MONTHS`) with `useFormatters()` (`formatDate`, `formatTime`, `formatDateTime`, `formatRelative`, `formatNumber`, `formatAmount`) and `Intl.DateTimeFormat` (`ar-EG` / `en-GB`).
  - Fixed a subtle UTC date-shift bug on the `/calendar` month grid by introducing `localDayKey()` / `dueDayKey()` instead of `toISOString().split('T')[0]`.
  - Replaced physical directional CSS (`left-`/`right-`, `pl-`/`pr-`, `ml-`/`mr-`, `text-left`/`text-right`, `border-l`) with logical equivalents (`start-`/`end-`, `ps-`/`pe-`, `ms-`/`me-`, `text-start`/`text-end`, `border-s`/`border-e`), isolated technical/LTR fields (`dir="ltr"` on phones, emails, ID numbers, budgets, date/time inputs), and added RTL-aware directional icon transforms (`rtl:rotate-180` on arrows/chevrons, `rtl:-scale-x-100` on outbound/inbound communication icons).
  - Added localized query error recovery banners (`errors.loadFailed` + `common.retry`) across all CRM client views and resolved `tasks-table.tsx` duplicate/empty `<th>` markup (`sr-only` labels).
  - Added `apps/web/lib/__tests__/crm-localization.test.ts` (12 test cases); all 28 web localization tests, `validate-i18n.mjs`, `tsc --noEmit`, `next build --no-lint`, API unit/type-check/build checks, static physical CSS/formatter audits, and production SSR HTTP smoke tests across all 9 CRM routes passed.
- **Implemented but not verified:**
  - Live browser visual inspection and DOM interactions (Kanban drag-and-drop card movement in RTL, slide-over lead drawer animations from the inline-end edge, calendar event density at mobile/tablet breakpoints, and interactive filter/dialog flows).
- **Not implemented (Out of Scope for Phase 3.2B — Deferred to Phase 3.2C+):**
  - Inventory, Finance, Operations, and Admin modules (`/buildings`, `/units`, `/projects`, `/offers`, `/reservations`, `/deals`, `/contracts`, `/payments`, `/installments`, `/commissions`, `/marketing`, `/property-matching`, `/team`, `/settings`).
- **Blocked by environment or existing architecture:**
  - **Git commit / push on `main`:** `.git` directory is absent in this container (`fatal: not a git repository`), so changes remain in the workspace without a Git commit or remote push.
  - **ESLint (`next lint`):** Pre-existing repository gap — no `.eslintrc*` file exists at root or in `apps/web/`, causing `next lint` to prompt interactively.
  - **Interactive Browser QA:** No Playwright/Chromium/Chrome/Firefox binaries are available in this container.
  - **Pre-existing App Router warning (`Button` + `not-found.tsx`):** Carried over from prior phases; left untouched as out-of-scope for Phase 3.2B.

---

## 2. Routes & Components Localized

### CRM Routes (9 Routes)
| Route | Files | Key Changes |
|---|---|---|
| `/leads` | `apps/web/app/(app)/leads/page.tsx`, `apps/web/app/(app)/leads/leads-client.tsx` | Dynamic `generateMetadata()`, localized header/stats with `formatNumber`, safe `KNOWN_STATUSES` chips, localized `EmptyState`, `isError` retry banner |
| `/leads/[id]` | `apps/web/app/(app)/leads/[id]/page.tsx`, `apps/web/app/(app)/leads/[id]/lead-detail-client.tsx` | Dynamic `generateMetadata()`, `rtl:rotate-180` back arrow, `dir="ltr"` on phone/email/budget range, localized pipeline buttons/property types/purposes/financing/sources/`ConfirmDialog`, `text-end` values, `isError` retry state |
| `/customers` | `apps/web/app/(app)/customers/page.tsx`, `apps/web/app/(app)/customers/customers-client.tsx` | Dynamic `generateMetadata()`, `start-2.5` + `ps-8 pe-3` search input, `totalCount` with `formatNumber`, localized `EmptyState`, `isError` retry banner |
| `/customers/[id]` | `apps/web/app/(app)/customers/[id]/page.tsx`, `apps/web/app/(app)/customers/[id]/customer-detail-client.tsx` | Dynamic `generateMetadata()`, `rtl:rotate-180` back arrow, `dir="ltr"` on phone/email/idNumber/budget, `getPipelineStageLabel()`, `formatAmount`, `text-end`, `isError` retry state |
| `/pipeline` | `apps/web/app/(app)/pipeline/page.tsx`, `apps/web/app/(app)/pipeline/pipeline-client.tsx` | Dynamic `generateMetadata()`, ICU plural `pipeline.summary` + `formatAmount`, `isError` retry banner |
| `/viewings` | `apps/web/app/(app)/viewings/page.tsx`, `apps/web/app/(app)/viewings/viewings-client.tsx` | Dynamic `generateMetadata()`, localized page header & schedule CTA |
| `/tasks` | `apps/web/app/(app)/tasks/page.tsx`, `apps/web/app/(app)/tasks/tasks-client.tsx` | Dynamic `generateMetadata()`, localized title, subtitle, and create button |
| `/calendar` | `apps/web/app/(app)/calendar/page.tsx`, `apps/web/app/(app)/calendar/calendar-client.tsx` | Dynamic `generateMetadata()`, `Intl.DateTimeFormat` weekdays/months, local-timezone `localDayKey`/`dueDayKey`, `formatTime`/`formatDate`/`formatNumber`, logical borders/margins, `rtl:rotate-180` prev/next buttons with `aria-label`s, `aria-pressed` toggles, combined `isError` retry banner |
| `/communication` | `apps/web/app/(app)/communication/page.tsx`, `apps/web/app/(app)/communication/communication-client.tsx` | Dynamic `generateMetadata()`, localized title, subtitle, and Send WhatsApp CTA |

### CRM Module & Shared Components (15 Files + 2 Dictionaries + 1 Test Suite)
| File | Changes |
|---|---|
| `apps/web/components/shared/status-badge.tsx` | Added `CONFIRMED` and `RESCHEDULED` viewing statuses to `LEAD_STATUS_STYLES` and `STATUS_KEY_MAP` |
| `apps/web/components/modules/leads/leads-filters.tsx` | Logical icon/input spacing (`start-2.5`, `ps-8 pe-3`), localized placeholders/selects, `aria-pressed` overdue filter, `common.clearFilters` |
| `apps/web/components/modules/leads/lead-form-dialog.tsx` | `end-0 border-s` slide-over drawer with `dir={dir}` and `text-start`, `dir="ltr"` on phone/whatsapp/email/budget/bedrooms/nextFollowupAt, localized labels/enums/actions |
| `apps/web/components/modules/leads/leads-table.tsx` | 8× `text-start` headers, `formatRelative`, localized sources & `whatsappShort`, `dir="ltr"` phones, `ChevronRight` with `rtl:rotate-180` |
| `apps/web/components/modules/leads/lead-timeline.tsx` | `formatRelative`, localized `LOG_TYPES` & `activities.*`, `STATUS_CHANGED` formatted via `leads.statuses.*` + `<span className="inline-block rtl:rotate-180">→</span>` |
| `apps/web/components/modules/customers/customers-table.tsx` | 5× `text-start` headers, `formatRelative`, `dir="ltr"` phone/email, `rtl:rotate-180` chevron |
| `apps/web/components/modules/pipeline/pipeline-board.tsx` | `getPipelineStageLabel(stageKey, locale)`, `pipeline.dealsCount` ICU plural, `formatAmount`, `formatNumber`, `pipeline.unitLine`, `pipeline.dropHere`, `pipeline.unrecognizedWarning` ICU plural, typed link click handler |
| `apps/web/components/modules/viewings/viewing-schedule-dialog.tsx` | `dir={dir}`, `dir="ltr"` on `leadId`/`unitId`/`scheduledAt`, localized labels/placeholders/validation messages (`viewings.fields.*`, `viewings.errors.*`) |
| `apps/web/components/modules/viewings/viewings-list.tsx` | Localized `ViewingStatusBadge` covering all 6 statuses, `Intl.DateTimeFormat` short month + `formatNumber(dt.getDate())` + `formatTime(dt)`, `dir="ltr"` date inputs with `aria-label`, localized `ConfirmDialog`, `isError` retry banner |
| `apps/web/components/modules/tasks/create-task-dialog.tsx` | `dir={dir}`, `dir="ltr"` on `dueAt`, localized fields/priorities/buttons |
| `apps/web/components/modules/tasks/tasks-table.tsx` | Safe `TODO` (Prisma) + `OPEN` (UI filter) status handling, `formatDate(d)` replacing `'en-GB'`, `text-start`/`text-end`, accessible `sr-only` action `<th>` headers, localized `ConfirmDialog`, `isError` retry banner |
| `apps/web/components/modules/communication/comms-list.tsx` | Safe support for all 8 channel variants (`WHATSAPP`, `EMAIL`, `CALL`, `PHONE`, `IN_PERSON`, `SMS`, `NOTE`, `OTHER`), localized `directions.*`, `formatDateTime(comm.sentAt)` replacing `'en-GB'`, `rtl:-scale-x-100` on `ArrowUpRight`/`ArrowDownLeft`, `rtl:rotate-180` on `→`, `isError` retry banner |
| `apps/web/components/modules/communication/whatsapp-dialog.tsx` | `dir={dir}`, `dir="ltr"` phone input, localized labels/placeholders/buttons |
| `apps/web/i18n/en.json`, `apps/web/i18n/ar.json` | Extended `leads`, `customers`, `pipeline`, `viewings`, `tasks`, `communication`, and `calendar` namespaces (752 keys each, 0 parity/placeholder gaps) |
| `apps/web/lib/__tests__/crm-localization.test.ts` | Added 12 unit test suites validating CRM dictionary parity/placeholders, enums, Arabic ICU plurals, pipeline stages, formatters, UTC date-only behavior, currency neutrality, and RBAC preservation |

---

## 3. Translation Namespaces, Enum Alignment & Arabic Terminology

- **Dictionary Totals (`validate-i18n.mjs`):** **31 namespaces**, **752 EN keys**, **752 AR keys**, **0 duplicate keys**, **0 missing/empty/placeholder issues**.
- **ICU Plural Rules:** Full 6-form Arabic CLDR pluralization (`zero`, `one`, `two`, `few`, `many`, `other`) implemented for:
  - `pipeline.summary` (page header total deals & pipeline value)
  - `pipeline.dealsCount` (stage column count)
  - `pipeline.unrecognizedWarning` (fallback warning banner)
- **Backend/Frontend Enum Safety:**
  - `ViewingStatus`: Added `CONFIRMED` (`مؤكدة`) and `RESCHEDULED` (`معاد جدولتها`) alongside `SCHEDULED`, `COMPLETED`, `CANCELLED`, `NO_SHOW`.
  - `TaskStatus`: Safely mapped both `TODO` (Prisma) and `OPEN` (UI filter) alongside `IN_PROGRESS`, `DONE`, `CANCELLED`.
  - `CommunicationChannel`: Mapped all 8 values (`WHATSAPP`, `EMAIL`, `CALL`, `PHONE`, `IN_PERSON`, `SMS`, `NOTE`, `OTHER`).
- **Selected MSA Enterprise Terminology:**
  - Leads / Customers: العملاء المحتملون / العملاء
  - Lead Temperature (Hot / Warm / Cold): ساخن / دافئ / بارد
  - Financing (Cash / Bank Mortgage / Developer Plan): نقدي / تمويل بنكي / خطة المطور
  - Viewings (Scheduled / Confirmed / Rescheduled / Completed / Cancelled / No Show): مجدولة / مؤكدة / معاد جدولتها / مكتملة / ملغاة / لم يحضر
  - Communication Directions (Outbound / Inbound): صادر / وارد

---

## 4. Formatting, Calendar Timezone Fix & RTL Decisions

1. **Locale-Aware Formatting (`useFormatters`):** Removed remaining hardcoded `'en-GB'` `toLocaleDateString` / `toLocaleTimeString` calls and `date-fns` `formatDistanceToNow` across CRM tables, timelines, viewings, tasks, calendar, and communication logs. Relative dates (`formatRelative`) leverage `Intl.RelativeTimeFormat('ar-EG' | 'en-GB', { numeric: 'auto' })` (e.g., `-2 days` → `أول أمس`).
2. **Calendar Local-Day Bugfix:** Replaced `toISOString().split('T')[0]` grouping in `calendar-client.tsx` with `localDayKey()` / `dueDayKey()` so viewings and task due dates near midnight map accurately to the local calendar day cell in non-UTC timezones.
3. **Direction Isolation & Logical CSS:** Applied `dir="ltr"` cleanly to phone numbers, WhatsApp handles, emails, ID numbers, budgets/ranges, bedrooms, and HTML date/datetime-local inputs (`lead-form-dialog`, `viewing-schedule-dialog`, `viewings-list`, `create-task-dialog`, `whatsapp-dialog`, detail views, tables). Converted physical layout classes (`right-0`, `border-l`, `left-2.5`, `pl-8`, `text-left`/`text-right`) to logical equivalents and mirrored directional arrows/chevrons (`rtl:rotate-180`, `rtl:-scale-x-100`).
4. **Currency Neutrality & RBAC Preservation:** All monetary amounts continue using `formatAmount()` with zero hardcoded currency codes (`AED`/`SAR`/`EGP`), and RBAC permissions (`can()`, `getVisibleNavGroups()`, role checks) remain unchanged.

---

## 5. Verification Matrix

| Check | Status | Command & Observed Evidence |
|---|---|---|
| Dictionary validation | **PASS** | `node apps/web/scripts/validate-i18n.mjs` — `I18N_NAMESPACES: 31`, `I18N_EN_KEYS: 752`, `I18N_AR_KEYS: 752`, `I18N_DUPLICATES: 0`, `I18N_ISSUES: 0` |
| Web localization unit tests | **PASS** | `./node_modules/.bin/vitest run --config apps/web/vitest.config.ts` — `3` files (`localization.test.ts` 8, `dashboard-analytics-localization.test.ts` 8, `crm-localization.test.ts` 12), `28/28` passed (`1.67s`) |
| Web TypeScript check | **PASS** | `corepack pnpm --filter web run type-check` (`tsc --noEmit`) — exited `0` |
| Web production build | **PASS** | `timeout 120 env NODE_ENV=production bun run --cwd apps/web next build --no-lint` — exited `0`; `36` routes (`/leads`, `/leads/[id]`, `/customers`, `/customers/[id]`, `/pipeline`, `/viewings`, `/tasks`, `/calendar`, `/communication`, etc.), `30/30` static pages, `87.2 kB` shared First Load JS |
| Static physical CSS & formatter audit | **PASS** | `grep` across all 13 CRM app & module component directories — zero unlocalized physical margins/paddings/alignments, zero `formatDistanceToNow`, zero hardcoded `toLocale*` calls (only the two intentionally viewport-centered modal dialogs `left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2` remain) |
| Production SSR HTTP smoke test (`next start apps/web -p 3011`, `demo-session=true`) | **PASS** | All 9 routes (`/leads`, `/leads/demo-1`, `/customers`, `/customers/demo-1`, `/pipeline`, `/viewings`, `/tasks`, `/calendar`, `/communication`) returned `HTTP 200` with `<html lang="en" dir="ltr">` in EN (`Leads \| ABLAJ`, `Lead Detail \| ABLAJ`, `Customers \| ABLAJ`, `Customer \| ABLAJ`, `Pipeline \| ABLAJ`, `Viewings \| ABLAJ`, `Tasks \| ABLAJ`, `Calendar \| ABLAJ`, `Communications \| ABLAJ`) and `<html lang="ar" dir="rtl">` in AR (`العملاء المحتملون \| أبلج`, `تفاصيل العميل المحتمل \| أبلج`, `العملاء \| أبلج`, `العميل \| أبلج`, `مسار الصفقات \| أبلج`, `المعاينات \| أبلج`, `المهام \| أبلج`, `التقويم \| أبلج`, `التواصل \| أبلج`) |
| API unit tests regression | **PASS** | `corepack pnpm --filter api run test:unit` — `7/7` passed |
| API TypeScript & build regression | **PASS** | `./apps/api/node_modules/.bin/tsc -p apps/api/tsconfig.json --noEmit` & `corepack pnpm --filter api run build` — both exited `0` |
| Web ESLint (`next lint`) | **BLOCKED** | Pre-existing repository gap: no `.eslintrc*` in root or `apps/web/` |
| Interactive Browser QA | **BLOCKED** | Headless browser binaries unavailable in container |
| Git commit / push on `main` | **BLOCKED** | `.git` directory absent in container |

---

## 6. Manual Browser QA Checklist (For Connected Checkout / Browser Verification)

Spot-check the following in a live browser at `1440px`, `768px`, and `375px` in both **EN (`ltr`)** and **AR (`rtl`)**, Light & Dark modes:
1. **`/leads` & `/leads/[id]`:** Status filter chips wrapping cleanly, search icon at inline-start, overdue toggle `aria-pressed`, `LeadFormDialog` drawer sliding cleanly from inline-end edge (`end-0 border-s`) with `dir="ltr"` inputs, `LeadTimeline` relative timestamps & `→` arrow direction, and `ConfirmDialog` delete flow.
2. **`/customers` & `/customers/[id]`:** Search bar padding, customer table RTL column order & LTR phone/email isolation, customer detail `getPipelineStageLabel()` badges, and `formatAmount` budgets.
3. **`/pipeline`:** Pluralized summary header & column deal counts (`0`, `1`, `2`, `3–10`, `11+`), Kanban horizontal scroll & drag-and-drop card dropzone in RTL, and `unrecognizedWarning` plural banner if triggered.
4. **`/viewings`, `/tasks`, `/calendar`, `/communication`:** Viewing calendar badge (`month` + localized day/time) & all 6 viewing statuses, task `TODO`/`OPEN` status badges & due-date formatting, `/calendar` Arabic weekdays/months + `rtl:rotate-180` navigation chevrons + accurate local-day placement, and `/communication` all 8 channel badges + `rtl:-scale-x-100` outbound/inbound icons + WhatsApp dialog.
5. **Error recovery:** Simulate API failures on CRM queries to verify `errors.loadFailed` banners and `common.retry` recovery buttons across all 7 modules.

---

## 7. Next Stage

Phase 3.2B is complete and ready for **Phase 3.2C** (Inventory, Finance & Remaining Modules: Buildings, Units, Projects, Offers, Reservations, Deals, Contracts, Payments, Installments, Commissions, Marketing, Property Matching, Team, and Settings) after committing workspace changes on `main` in a connected Git checkout.
