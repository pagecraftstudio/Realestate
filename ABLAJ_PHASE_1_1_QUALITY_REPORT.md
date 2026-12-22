# ABLAJ (أبلج) — Phase 1.1 Quality Fixes & Verification Report

> **Scope:** Quality fixes & contract alignment verification prior to Phase 2 (Frontend Only)
> **Status:** Complete — Type Check & Production Build Passing (ESLint blocked due to missing config; documented below)
> **Boundaries Preserved:** Zero backend source, Prisma schema, migration, Supabase/RLS, auth, JWT, middleware, RBAC, API contract, or application-shell files modified. Zero new npm dependencies added. No `.eslintrc*` generated.

---

## A. Executive Summary

Phase 1.1 completes targeted quality fixes across the Phase 1 foundation without redesigning the application shell or altering backend contracts.

### Completed in Phase 1.1
- **Workstream A — `Button` `asChild` Disabled/Loading Fix:** Fixed `apps/web/components/ui/button.tsx` so `asChild` elements (such as `<a>` / `<Link>`) rendered with `disabled` or `loading` are non-interactable by pointer and keyboard, display `aria-disabled="true"` (and `aria-busy="true"` when loading), receive `tabIndex={-1}`, show the loading spinner inside the slotted element, and apply `aria-disabled:pointer-events-none aria-disabled:opacity-50` styling. Verified with both SSR markup checks and direct handler interception tests.
- **Workstream B — `DealStatus` Contract Alignment:** Created the canonical frontend contract at `apps/web/lib/contracts/deal-statuses.ts` matching Prisma `enum DealStatus` and backend Zod `DEAL_STATUSES` verbatim (`DRAFT`, `RESERVED`, `CONTRACTED`, `PARTIALLY_PAID`, `COMPLETED`, `CANCELLED`). Removed invalid legacy values (`ACTIVE`, `ON_HOLD`) from `apps/web/lib/types.ts`, `DealsTable`, `PipelineClient`, `use-deals.ts`, and `use-pipeline.ts`, and aligned `useUpdateDealStatus` to target the real backend endpoint `PATCH /api/v1/deals/:id/status`.
- **Workstream C — Currency Integration Readiness:** Audited every `AED`, `EGP`, `formatCurrency`, `formatAmount`, and `formatMoney` occurrence across `apps/web/`. Eliminated unjustified hardcoded `AED` and `EGP` display assumptions across 13 remaining frontend modules/pages so amounts without a backend-supplied currency render safely via currency-neutral `formatAmount()`. Preserved explicit record-level `c.currency` on `contracts-client.tsx` and only applied a summary currency when all listed contracts share the same unique currency.
- **Workstream D — Accessibility & Component Regression Checks:** Audited core Phase 1 primitives (`Input`, `Textarea`, `Select`, `FormField`, `Dialog`, `DropdownMenu`, `Popover`, `Tooltip`, `Badge`, `Alert`). Confirmed semantic focus rings, ARIA wiring, and RTL logical positioning (`ps-`, `pe-`, `start-`, `end-`).
- **Workspace Recovery & Import Hygiene:** Detected and removed a stale 0-byte snapshot artifact directory (`apps/web/app/%28app%29`), restored all currency and pipeline updates cleanly into the canonical `apps/web/app/(app)/` routes, and moved mid-file `formatAmount` imports to the top level across all touched files.

---

## B. Git & Repository Baseline

- `.git` metadata is not present in the runtime container (`git log` unavailable with exit code 128), so commit `27b88b9` could not be inspected via git history.
- File-level verification confirmed all Phase 1 deliverables from `ABLAJ_PHASE_1_IMPLEMENTATION_REPORT.md` are present in the workspace:
  - Official ABLAJ design tokens and typography (`globals.css`, `tailwind.config.ts`, `layout.tsx`).
  - Reusable UI primitives under `apps/web/components/ui/`.
  - Canonical 12-stage `PipelineStage` contract (`apps/web/lib/contracts/pipeline-stages.ts`).
  - Explicit-currency formatting utilities (`apps/web/lib/currency.ts`).

---

## C. Files Changed

### Created Files (2)
| File | Purpose |
|---|---|
| `apps/web/lib/contracts/deal-statuses.ts` | Canonical 6-value `DealStatus` contract mirroring Prisma/Zod (`DRAFT`, `RESERVED`, `CONTRACTED`, `PARTIALLY_PAID`, `COMPLETED`, `CANCELLED`), EN/AR labels, semantic badge classes, ordering, and type guards |
| `ABLAJ_PHASE_1_1_QUALITY_REPORT.md` | This Phase 1.1 quality-fix and verification report |

### Modified Files (19)
| File | Summary of Change |
|---|---|
| `apps/web/components/ui/button.tsx` | Added `aria-disabled:pointer-events-none aria-disabled:opacity-50` variants; intercepted `onClick` and `onKeyDown` (`Enter`/`Space`) when `asChild` + `disabled`/`loading`; enforced `tabIndex={-1}`, `aria-disabled`, `aria-busy`; prepended `Loader2` spinner inside slotted child when `loading` |
| `apps/web/lib/types.ts` | Imported and re-exported canonical `DealStatus` and `DEAL_STATUSES` from `@/lib/contracts/deal-statuses` (removed `ACTIVE \| ON_HOLD` mismatch) |
| `apps/web/lib/types-20c.ts` | Typed `DealDetail.status` as canonical `DealStatus` (replacing `string`) and re-exported `DealStatus` |
| `apps/web/lib/hooks/use-deals.ts` | Narrowed `DealsFilter.status` to `DealStatus`; aligned `useUpdateDealStatus` mutation to `PATCH /api/v1/deals/:id/status` with `{ status, reason? }` payload and invalidated `['pipeline']` cache |
| `apps/web/lib/hooks/use-pipeline.ts` | Narrowed `PipelineFilter.status` to `DealStatus` |
| `apps/web/components/modules/deals/deals-table.tsx` | Replaced hardcoded `STATUS_COLORS` and `['ACTIVE', 'COMPLETED', 'CANCELLED', 'ON_HOLD']` filter options with canonical `DEAL_STATUSES`, `getDealStatusLabel`, and `getDealStatusBadgeClass`; typed filter value as `DealStatus \| undefined` |
| `apps/web/app/(app)/pipeline/pipeline-client.tsx` | Removed invalid `{ status: 'ACTIVE' }` query parameter from `usePipeline()` (which fails backend Zod validation) and updated subtitle count label to `deals` |
| `apps/web/app/(app)/contracts/contracts-client.tsx` | Replaced hardcoded `AED` summary formatter with unique-currency-safe `formatMoney`/`formatAmount` and per-record display with `formatMoney(c.totalValue, c.currency)` |
| `apps/web/app/(app)/leads/[id]/lead-detail-client.tsx` | Replaced hardcoded `EGP` `fmt()` helper with currency-neutral `formatAmount()` (top-level import) |
| `apps/web/app/(app)/marketing/marketing-client.tsx` | Changed `Budget (AED)` label to `Budget` and replaced hardcoded `AED` formatter with `formatAmount()` |
| `apps/web/app/(app)/projects/[id]/project-detail-client.tsx` | Replaced hardcoded `AED` unit price with `formatAmount(selectedUnit.price)` |
| `apps/web/app/(app)/property-matching/property-matching-client.tsx` | Replaced hardcoded `AED` price/budget formatters with `formatAmount()` and neutralized input placeholders from `"AED"` to `"0"` |
| `apps/web/app/(app)/reports/reports-client.tsx` | Replaced hardcoded `EGP` `fmt()` helper with `formatAmount()` (top-level import) |
| `apps/web/app/(app)/units/[id]/unit-detail-client.tsx` | Replaced hardcoded `AED` price and price/m² with `formatAmount()` |
| `apps/web/components/modules/commissions/commissions-table.tsx` | Replaced hardcoded `EGP` `fmt()` helper with `formatAmount()` (top-level import) |
| `apps/web/components/modules/installments/installments-table.tsx` | Replaced hardcoded `EGP` `fmt()` helper with `formatAmount()` (top-level import) |
| `apps/web/components/modules/payments/payments-table.tsx` | Replaced hardcoded `EGP` `fmt()` helper with `formatAmount()` (top-level import) |
| `apps/web/components/modules/payments/record-payment-dialog.tsx` | Changed `Amount (EGP)` label to `Amount` |
| `apps/web/components/modules/projects/project-card.tsx` | Replaced hardcoded `AED` starting price with `formatAmount(project.startingPrice)` |
| `apps/web/components/modules/projects/unit-heatmap.tsx` | Replaced hardcoded `AED` tooltip price with `formatAmount(unit.price)` |
| `apps/web/components/modules/reservations/reservations-list.tsx` | Replaced hardcoded `AED` deposit and unit price with `formatAmount()` |
| `apps/web/components/modules/units/units-table.tsx` | Changed `Price (AED)` column header to `Price` |

### Artifact Cleanup
- Removed stray 0-byte directory `apps/web/app/%28app%29/` left by an interrupted session snapshot. Verified `apps/web/app` contains only `api`, `(app)`, `(auth)`, `globals.css`, `layout.tsx`, and `page.tsx`.

*(Zero files in `apps/api/src/`, `apps/api/prisma/`, `supabase/`, or auth/middleware layers were modified. Verified with `find apps/api/src apps/api/prisma -type f -mmin -60` returning empty.)*

---

## D. Button `asChild` Fix & Verification

### Root Causes Found
1. Native `disabled` was omitted when `asChild` was true (`disabled={asChild ? undefined : isDisabled}`), and `<a>` elements do not support HTML `disabled` or CSS `:disabled`.
2. `buttonVariants` lacked `aria-disabled:pointer-events-none aria-disabled:opacity-50`, so disabled links remained visually active and clickable.
3. No `onClick` / `onKeyDown` interception or `tabIndex={-1}` was applied, allowing mouse clicks and keyboard `Enter`/`Space` activation.
4. `loading && !asChild` suppressed the `Loader2` spinner when `asChild` was true.

### Implemented Behavior (`apps/web/components/ui/button.tsx`)
- Added `aria-disabled:pointer-events-none aria-disabled:opacity-50` to `buttonVariants`.
- When `asChild && React.isValidElement(children)`:
  - Wraps child `onClick` to call `e.preventDefault()` and `e.stopPropagation()` when `disabled || loading`; otherwise forwards both child and button `onClick`.
  - Wraps child `onKeyDown` to block `Enter`, `' '`, and `code === 'Space'` when `disabled || loading`; otherwise forwards both handlers.
  - Forces `tabIndex={-1}` when `disabled || loading`; otherwise preserves `childProps.tabIndex ?? props.tabIndex`.
  - Sets `aria-disabled={true}` when `disabled || loading` (or preserves child's existing `aria-disabled`) and `aria-busy={true}` when `loading` (or preserves child's existing `aria-busy`).
  - Destructures `onClick`/`onKeyDown` away from `Slot` props so `Slot` cannot overwrite the merged interceptors.
  - Prepends `<Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />` inside the cloned child alongside its children when `loading` is true.
- Standard `<button>` renders preserve native `disabled`, `aria-disabled`, `aria-busy`, and spinner behavior.

### Runtime Verification Results (`npx tsx` with `renderToStaticMarkup` + direct invocation)
| Case | Assertion | Result |
|---|---|---|
| `<Button asChild disabled tabIndex={2}><a href="/deals">Deals</a></Button>` | Renders `aria-disabled="true"` and `tabindex="-1"` (overrides `tabIndex={2}`) | **PASS** |
| `<Button asChild loading><a href="/deals">Deals</a></Button>` | Renders `aria-disabled="true"`, `aria-busy="true"`, `tabindex="-1"`, and `lucide-loader-circle` spinner | **PASS** |
| `<Button asChild><a href="/deals" aria-disabled>Deals</a></Button>` | Preserves child `aria-disabled="true"` | **PASS** |
| `<Button loading>Save</Button>` | Renders `disabled=""`, `aria-busy="true"`, `aria-disabled="true"`, and spinner | **PASS** |
| `<Button disabled>Save</Button>` | Renders `disabled=""` and `aria-disabled="true"` | **PASS** |
| `<Button asChild><a href="/deals">Deals</a></Button>` | Clean normal link without `aria-disabled`/`aria-busy`/`tabindex="-1"` | **PASS** |
| Disabled click / `Enter` / `Space` invocation | `childClicked: 0`, `parentClicked: 0`, `childKey: 0`, `prevented: 3`, `stopped: 3` | **PASS** |
| Loading click / `Enter` invocation | `childClicked: 0`, `parentClicked: 0`, `childKey: 0`, `prevented: 5` (cumulative), `stopped: 5` | **PASS** |
| Enabled click invocation | `childClicked: 1`, `parentClicked: 1` | **PASS** |

*Note:* The `href` attribute is intentionally preserved for WAI-ARIA link semantics; mouse activation is blocked by `pointer-events-none` + `preventDefault()`, and keyboard tab focus is removed via `tabIndex={-1}`.

---

## E. `DealStatus` Contract Alignment

### Previous Mismatch Confirmed
| Source | Values | Status |
|---|---|---|
| **Prisma** (`apps/api/prisma/schema.prisma:209`) | `DRAFT`, `RESERVED`, `CONTRACTED`, `PARTIALLY_PAID`, `COMPLETED`, `CANCELLED` | **Canonical (6)** |
| **Backend Zod** (`apps/api/src/modules/deals/deals.schema.ts:3`) | `DRAFT`, `RESERVED`, `CONTRACTED`, `PARTIALLY_PAID`, `COMPLETED`, `CANCELLED` | **Canonical (6)** |
| **Previous Frontend** (`apps/web/lib/types.ts`, `deals-table.tsx`) | `ACTIVE`, `CANCELLED`, `COMPLETED`, `ON_HOLD` | **Invalid** (`ACTIVE`, `ON_HOLD`) |
| **Previous Pipeline Query** (`pipeline-client.tsx:7`) | `usePipeline({ status: 'ACTIVE' })` | **Invalid** (rejected by Zod `listDealsQuerySchema`) |
| **Previous Status Hook** (`use-deals.ts:59`) | `PATCH /api/v1/deals/${id}` with `{ status }` | **Wrong endpoint** (`updateDealSchema` strips `status`; real route is `PATCH /api/v1/deals/${id}/status`) |

### Resolution Applied
- Created `apps/web/lib/contracts/deal-statuses.ts` with all 6 canonical values, `order` (1–6), EN & AR labels, semantic badge classes, `isTerminal`, `isDealStatus`, `getDealStatusMeta`, `getDealStatusLabel`, `getDealStatusBadgeClass`, `getOrderedDealStatuses`, and `DEAL_STATUS_COLORS`.
- Kept `DealStatus` strictly separate from `PipelineStage` (12 stages) and `ReservationStatus` (`ACTIVE`, `EXPIRED`, `CANCELLED`, `CONVERTED`).
- Updated `useDeals`, `useUpdateDealStatus`, `usePipeline`, `DealsTable`, `PipelineClient`, `types.ts`, and `types-20c.ts`.
- Verified via grep that zero `DealStatus` consumers reference `ACTIVE` or `ON_HOLD`. All remaining `ACTIVE`/`ON_HOLD` matches belong strictly to `ReservationStatus`, `UnitStatus`, `ProjectStatus`, or `UserStatus`.

---

## F. Currency Integration Readiness Audit

### Remaining `AED` / `EGP` Occurrences After Cleanup
| File | Occurrence | Classification |
|---|---|---|
| `apps/web/app/(app)/settings/settings-client.tsx` | Currency dropdown options `['EGP', 'USD', 'EUR', 'SAR', 'AED']` and local form default `'EGP'` | **Intentional selector / legacy unrouted form** (awaiting backend `/api/v1/settings/org` route) |
| `apps/web/app/(app)/contracts/contracts-client.tsx` | Create-contract currency selector `['AED','EGP','SAR','USD','EUR']` and `defaultValues: { currency: 'AED' }` | **Intentional** — matches backend Prisma & Zod default `currency: "AED"` on `Contract` |
| `apps/web/lib/currency.ts` | Supported ISO presets & locale maps (`EGP`, `AED`, `SAR`, `QAR`, `KWD`, `BHD`, `OMR`, `USD`, `EUR`) and JSDoc comments | **Intentional** — central formatter configuration |
| `apps/web/lib/utils.ts` | JSDoc comment explaining non-assumption policy | **Documentation only** |

### Backend Dependency (Still Open)
- `Organization.currency` exists in Prisma (`@default("AED")`), but `GET /api/v1/auth/me` returns only `{ id, name, slug, plan }`, and `/api/v1/settings/org` has no Fastify handler.
- Once backend exposes `organization.currency` (and optionally `timezone`), frontend should introduce `useOrgCurrency()` and upgrade `formatAmount()` call sites to `formatMoney(amount, orgCurrency, { locale })`.

### Module Currency Safety Summary
- **Explicit record-level currency:** `contracts-client.tsx` renders `formatMoney(c.totalValue, c.currency)` and formats the aggregate `totalValue` with a currency symbol **only** when all rows share one unique currency code (otherwise uses neutral `formatAmount()`).
- **Currency-neutral (`formatAmount`):** `pipeline-client`, `pipeline-board`, `deals-table`, `deal-detail-panel`, `customer-detail-client`, `lead-detail-client`, `unit-detail-client`, `units-table`, `unit-heatmap`, `project-detail-client`, `project-card`, `reservations-list`, `property-matching-client`, `marketing-client`, `commissions-table`, `installments-table`, `payments-table`, `reports-client`.
- **Safe optional delegation (`formatCurrency` in `lib/utils.ts`):** `dashboard-client`, `analytics/page`, `agent-leaderboard`, `agent-kpis`, `revenue-chart`, `pipeline-widget` (delegate to `formatMoneyOptional`, falling back to neutral numeric formatting when currency is omitted).

---

## G. Accessibility & UI Primitive Audit

Inspected `Input`, `Textarea`, `Select`, `FormField`, `Dialog`, `DropdownMenu`, `Popover`, `Tooltip`, `Badge`, `Alert`, and `Button`:
- **Focus management:** `Input`, `Textarea`, `Button`, `SelectTrigger`, and `DialogClose` expose visible `focus-visible:ring-2 focus-visible:ring-ring` (or `focus:ring-2 focus:ring-ring`) rings using semantic tokens.
- **ARIA semantics:**
  - `FormField` automatically wires `id`, `htmlFor`, `aria-invalid`, `aria-describedby`, and `role="alert"` on validation errors.
  - `Alert` uses `role="alert"` for destructive tone and `role="status"` otherwise, with `aria-hidden="true"` on decorative icons.
  - `Popover` manages `aria-expanded`, `aria-controls`, `aria-haspopup="dialog"`, `role="dialog"`, `Escape` close, and outside-click dismissal.
  - `Dialog` provides Radix focus trapping, `Escape` close, and `aria-label="Close"` on the close button.
  - `Button` now enforces `aria-disabled`, `aria-busy`, `tabIndex={-1}`, and `aria-hidden="true"` on loading spinners for both native and `asChild` usage.
- **RTL readiness:** Logical Tailwind utilities confirmed on `SelectItem` (`ps-8 pe-2.5`, `start-2.5`), `DialogContent` close button (`end-4`), `DialogHeader` (`pe-6 text-start`), `PopoverContent` (`start-0` / `end-0` / `rtl:translate-x-1/2`), and `DealsTable` (`text-start`, `text-end`, `ms-1`).

---

## H. Verification Results

| Check | Command | Result | Notes |
|---|---|---|---|
| **TypeScript Type Check (Web)** | `npm run type-check --workspace=web` | **PASS (exit 0)** | Zero TypeScript errors across `apps/web` |
| **Production Build (API + Web)** | `compile_applet` | **PASS** | `"Build succeeded - the applet is compiled"` |
| **Runtime Verification (`Button`, `DealStatus`, `currency`)** | `npx tsx --tsconfig apps/web/tsconfig.json apps/web/_verify_tmp.ts` | **PASS (exit 0)** | All 6 SSR cases, click/key interception, forwarding, contract guards, EN/AR labels, and currency formatting passed (temp file removed after run) |
| **ESLint (`lint_applet`)** | `bun run --filter=web lint` / `next lint` | **BLOCKED (exit 1)** | `apps/web` has no `.eslintrc*` configuration file, so `next lint` prompts interactively (*"How would you like to configure ESLint?"*). Per Phase 1.1 scope boundaries, no ESLint config was generated. |
| **API Unit Tests** | `npm run test:unit` | **SKIPPED / Missing script** | `apps/api/package.json` does not define a `test:unit` script (root `package.json` references it). Running `vitest` directly hit 401 auth errors because tests expect a live seeded database/auth server. |
| **Backend Isolation Check** | `find apps/api/src apps/api/prisma -type f -mmin -60` | **PASS (0 files)** | Zero backend/schema/auth edits |
| **Top-Level Import Check** | `grep -rnE '^import '` across all modified files | **PASS** | Zero mid-file imports remain |
| **Stray Directory Check** | `ls apps/web/app` | **PASS** | `apps/web/app/%28app%29` removed; only valid Next.js directories remain |

---

## I. Remaining Risks & Pre-Phase 2 Observations

1. **Missing `apps/web/.eslintrc.json`:** `next lint` cannot run non-interactively until a config file is added.
2. **Backend `organization.currency` not yet exposed:** Until `/api/v1/auth/me` or `/api/v1/settings/org` returns `currency`, amounts without record-level currency intentionally render neutrally without a symbol.
3. **Unrouted `/api/v1/settings/org`:** `settings-client.tsx` defaults to `'EGP'` locally while Prisma `Organization.currency` defaults to `'AED'`. Reconcile once the backend endpoint is implemented.
4. **Pre-existing `use-pipeline.ts` pagination mismatch:** `use-pipeline.ts` requests `limit: 200`, whereas backend Zod `listDealsQuerySchema` enforces `.max(100)`. Left untouched in Phase 1.1 to avoid changing existing query behavior outside scope; address in Phase 4 / backend review.
5. **Pre-existing `DealDetailPanel` / `deals-table` status mutations:** `useUpdateDealStatus` now targets `PATCH /api/v1/deals/:id/status`, but `DealDetailPanel` does not yet render a status-change UI (only pipeline stage buttons). Can be wired during module modernization.
6. **Raw HTML5 DnD on `PipelineBoard`:** Touch and keyboard drag-and-drop accessibility remain queued for Phase 4.
7. **Logo artwork diacritic QA & hex drift:** Still awaiting designer sign-off on production SVG marks before Phase 2 shell branding swap.

---

## J. Readiness Confirmation

**Phase 1.1 is complete and verified.** The design foundation, UI primitives (`Button` `asChild` hardened), canonical `PipelineStage` (12) and `DealStatus` (6) contracts, and currency-neutral formatting safety layer are clean and ready for **Phase 2 (Application Shell, Navigation & Auth Experience)**.
