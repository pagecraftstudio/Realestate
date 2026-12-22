# ABLAJ (أبلج) — Phase 1 Implementation Report
> **Scope:** Design Foundation & Frontend Contract Alignment (Frontend Only)
> **Status:** Complete — Verified Type Check & Production Build Passing
> **Boundaries Preserved:** Zero backend source, Prisma schema, migration, RLS, auth, JWT, API contract, or application-shell files modified. Zero new npm dependencies added.

---

## A. Executive Summary

Phase 1 establishes the foundational design system, bilingual typography, reusable UI primitive library, canonical pipeline stage contract, and organization-aware currency formatting foundation inside `apps/web/`.

### Completed in Phase 1
- **Workstream A — Official ABLAJ Design Tokens:** Official brand palette (`#24182F`, `#9275AA`, `#F7F3ED`, `#EADBCB`, `#A49AAA`) defined as CSS variables in `apps/web/app/globals.css` and mapped through `apps/web/tailwind.config.ts`, cleanly separated from accessible semantic feedback tokens (`success`, `warning`, `info`, `destructive`) with coherent light and dark modes.
- **Workstream B — Typography Foundation:** Loaded **`Inter`** (Latin) and **`Tajawal`** (Arabic) via `next/font/google` in `apps/web/app/layout.tsx` (build-time self-hosted, zero runtime external font requests), with direction-aware font priority (`[dir="ltr"]` / `[dir="rtl"]`) and reusable `.typo-*` hierarchy utilities including `tabular-nums`.
- **Workstream C — Reusable UI Primitives:** Built a cohesive, accessible, RTL-aware primitive library in `apps/web/components/ui/` (18 new primitive files + barrel export) reusing only already-installed `@radix-ui/*` and `class-variance-authority` dependencies.
- **Workstream D — Pipeline Stage Contract Alignment:** Created a single canonical frontend contract at `apps/web/lib/contracts/pipeline-stages.ts` mirroring Prisma `enum PipelineStage` and backend Zod `PIPELINE_STAGES` verbatim (all 12 values). Updated `PipelineBoard`, `DealsTable`, `DealDetailPanel`, `PipelineWidget`, `CustomerDetailClient`, `use-deals.ts`, `use-pipeline.ts`, `types.ts`, and `types-20c.ts`. Zero invalid stage literals remain in `apps/web/`.
- **Workstream E — Organization-Aware Currency Formatting:** Created `apps/web/lib/currency.ts` with explicit-currency `formatMoney()`, currency-neutral `formatAmount()`, and safe optional `formatMoneyOptional()` supporting `EGP`, `AED`, `SAR`, `QAR`, `KWD`, `BHD`, `OMR`, `USD`, `EUR` in both Arabic and English locales. Updated `apps/web/lib/utils.ts` and touched pipeline/deal/customer surfaces so omitted org currency **never silently guesses EGP or AED**.

### Intentionally Deferred / Incomplete (Outside Phase 1 Boundaries)
- **Application shell redesign** (`sidebar.tsx`, `topbar.tsx`, `auth-guard.tsx`, `(auth)/*` layouts, `RE CRM` metadata/brand strings) — scheduled for **Phase 2**.
- **Logo artwork edits** — untouched per brief (diacritic QA note from Phase 0 remains open for designer confirmation).
- **Full-app `useTranslations` wiring & RTL directional sweep** across all 24 pages — scheduled for **Phase 3**.
- **Backend contract addition for organization currency** (`/api/v1/auth/me` does not return `organization.currency`, and `/api/v1/settings/org` has no Fastify route handler) — documented as a backend dependency in Section F.
- **Remaining page-level hardcoded `AED`/`EGP` formatters** outside touched files (`units-table`, `unit-heatmap`, `unit-detail-client`, `project-detail-client`, `project-card`, `reservations-list`, `property-matching-client`, `lead-detail-client`, `payments-table`, `installments-table`, `commissions-table`, `reports-client`) — to be migrated as soon as org currency is exposed by the backend and during module redesign phases.
- **ESLint execution** — blocked because `apps/web` has no `.eslintrc*` configuration file (see Section G).

---

## B. Files Changed

### Created Files (21)
| File | Purpose |
|---|---|
| `apps/web/lib/contracts/pipeline-stages.ts` | Canonical 12-stage `PipelineStage` contract, ordering, grouping, EN/AR labels, semantic badge classes, and type guards |
| `apps/web/lib/currency.ts` | Explicit-currency `formatMoney`, neutral `formatAmount`, `formatMoneyOptional`, ISO validation, and AR/EN locale resolution |
| `apps/web/components/ui/button.tsx` | `Button` (`primary`, `secondary`, `outline`, `ghost`, `destructive`, `loading`, `disabled`, `asChild`) |
| `apps/web/components/ui/input.tsx` | Accessible `Input` control with semantic border, focus ring, invalid, and disabled states |
| `apps/web/components/ui/textarea.tsx` | Accessible `Textarea` control matching `Input` contract |
| `apps/web/components/ui/label.tsx` | `Label` wrapping installed `@radix-ui/react-label` |
| `apps/web/components/ui/checkbox.tsx` | Native-backed accessible `Checkbox` with `indeterminate` support (no extra dependency) |
| `apps/web/components/ui/switch.tsx` | RTL-aware accessible `Switch` toggle (`role="switch"`, no extra dependency) |
| `apps/web/components/ui/form-field.tsx` | `FormField` wrapper connecting labels, required markers, hints, and `role="alert"` error text |
| `apps/web/components/ui/select.tsx` | RTL-aware `Select` family wrapping installed `@radix-ui/react-select` |
| `apps/web/components/ui/badge.tsx` | `Badge` and `badgeStyles` CVA helper with semantic & brand tones |
| `apps/web/components/ui/alert.tsx` | Accessible `Alert` banner (`neutral`, `info`, `success`, `warning`, `destructive`) |
| `apps/web/components/ui/tooltip.tsx` | `Tooltip` family wrapping installed `@radix-ui/react-tooltip` |
| `apps/web/components/ui/loading.tsx` | `Spinner` and `LoadingState` indicators with accessible `role="status"` |
| `apps/web/components/ui/skeleton.tsx` | `Skeleton` loading placeholder |
| `apps/web/components/ui/card.tsx` | `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter` |
| `apps/web/components/ui/separator.tsx` | `Separator` wrapping installed `@radix-ui/react-separator` |
| `apps/web/components/ui/dialog.tsx` | RTL-aware `Dialog` overlay family wrapping installed `@radix-ui/react-dialog` |
| `apps/web/components/ui/dropdown-menu.tsx` | RTL-aware `DropdownMenu` family wrapping installed `@radix-ui/react-dropdown-menu` |
| `apps/web/components/ui/popover.tsx` | Lightweight accessible `Popover` (Escape, outside click, ARIA, RTL alignment; no extra dependency) |
| `apps/web/components/ui/index.ts` | Barrel export for all new and existing `components/ui/*` primitives |

### Modified Files (16)
| File | Summary of Change |
|---|---|
| `apps/web/app/globals.css` | Added official ABLAJ brand vars, light/dark semantic & feedback tokens, direction-aware font rules, and `.typo-*` hierarchy utilities |
| `apps/web/tailwind.config.ts` | Mapped `brand`, `surface`, `surface-elevated`, `success`, `warning`, `info` color tokens and `--font-inter` / `--font-tajawal` font families |
| `apps/web/app/layout.tsx` | Loaded `Inter` and `Tajawal` via `next/font/google` and attached variable classes on `<html>` |
| `apps/web/components/ui/stat-card.tsx` | Aligned accent and trend classes to semantic tokens and added `tabular-nums` |
| `apps/web/components/ui/toaster.tsx` | Aligned icon colors to `success`/`destructive`/`info` and changed viewport from `right-4` to RTL-safe `end-4` |
| `apps/web/components/shared/status-badge.tsx` | Reused `badgeStyles`, semantic feedback tokens, and replaced temperature emojis with text labels |
| `apps/web/lib/utils.ts` | Delegated `formatCurrency` to `formatMoneyOptional` (no silent EGP fallback) and added optional `locale` parameter to `formatDate`/`formatRelative` |
| `apps/web/lib/types.ts` | Typed `Deal.pipelineStage`, `CustomerDetail.deals[].pipelineStage`, and `Contract.deal.pipelineStage` as canonical `PipelineStage` |
| `apps/web/lib/types-20c.ts` | Replaced outdated 9-value `PipelineStage` union with re-export from `lib/contracts/pipeline-stages.ts` |
| `apps/web/lib/hooks/use-deals.ts` | Typed `DealsFilter.pipelineStage` and `useUpdateDealStage` mutation arg as `PipelineStage` |
| `apps/web/lib/hooks/use-pipeline.ts` | Typed `useMoveDeal` mutation arg as `PipelineStage` |
| `apps/web/components/modules/pipeline/pipeline-board.tsx` | Switched to canonical 12 stages, removed emojis, added unrecognized-stage warning banner, replaced hardcoded EGP with `formatAmount`, replaced indigo hover with `border-accent` |
| `apps/web/app/(app)/pipeline/pipeline-client.tsx` | Replaced local EGP `fmt()` with `formatAmount` + `tabular-nums` |
| `apps/web/components/modules/deals/deals-table.tsx` | Switched to canonical 12 stages & centralized badge styles, kept `DealStatus` filter separate, added `overflow-x-auto`, replaced local EGP `fmt()` with `formatAmount`, used logical `text-start`/`text-end`/`ms-1` |
| `apps/web/components/modules/deals/deal-detail-panel.tsx` | Switched stage selector to canonical 12 stages with semantic tokens and replaced local EGP `fmt()` with `formatAmount` |
| `apps/web/components/modules/dashboard/pipeline-widget.tsx` | Switched stage labels to `getPipelineStageLabel` and bar fill to `hsl(var(--accent))` |
| `apps/web/app/(app)/customers/[id]/customer-detail-client.tsx` | Used `getPipelineStageLabel` and replaced local EGP `fmt()` with `formatAmount` |

*(No files in `apps/api/src/`, `apps/api/prisma/`, `supabase/`, or auth/middleware layers were modified. `apps/api/dist/` was regenerated during the verification build.)*

---

## C. Design Foundation

### Official Brand Tokens & Conflicting Reference Audit
Existing brand conflicts documented prior to implementation:
- Legacy codebase used generic slate-indigo (`hsl(231 54% 30%)`), 127 hardcoded `indigo-*` utilities, and `#6366f1`/`#8b5cf6` chart colors.
- Brand sheet Image 2 (from Phase 0) drifted slightly to `#1F1236`, `#8B7AA8`, and `#6B7280`.
- **Resolution:** CSS variables in `apps/web/app/globals.css` use the **exact official hex values** below as the single source of truth. Existing logo assets were **not** edited or replaced.

| Brand Token | Official Hex | Computed HSL | CSS Variable | Contrast vs Warm Ivory / White |
|---|---|---|---|---|
| Deep Indigo | `#24182F` | `271 32% 14%` | `--brand-indigo` | 15.24:1 / 16.84:1 |
| Muted Lavender | `#9275AA` | `273 24% 56%` | `--brand-lavender` | 3.55:1 / 3.93:1 (accents/rings/dark primary) |
| Warm Ivory | `#F7F3ED` | `36 38% 95%` | `--brand-ivory` | Light canvas / dark foreground |
| Light Champagne | `#EADBCB` | `31 42% 86%` | `--brand-champagne` | Subtle highlights / secondary surface |
| Muted Lavender Grey | `#A49AAA` | `278 9% 64%` | `--brand-lavender-grey` | 2.44:1 vs Ivory (dark muted text & icons only; light mode uses `#5A4F63` at **6.95:1** for WCAG AA body readability) |

### Semantic & Feedback Tokens (Distinct from Brand)
- **Surfaces:** `--background`, `--surface`, `--surface-elevated`, `--card`, `--popover`, `--border`, `--input`, `--ring`
- **Brand-mapped roles:** `--primary`, `--secondary`, `--accent`, `--muted`, `--sidebar*`
- **Feedback:**
  - `--success`: `163 56% 28%` (`#1F6E57`, 5.54:1 vs Ivory) / dark `163 45% 48%`
  - `--warning`: `35 76% 32%` (`#8F5A12`, accessible amber-bronze) / dark `35 72% 58%`
  - `--info`: `213 40% 39%` (`#3B5E8A`, 6.02:1 vs Ivory) / dark `213 52% 62%`
  - `--destructive`: `0 50% 41%` (`#9E3434`, 6.34:1 vs Ivory) / dark `0 56% 58%`

### Typography Foundation
- **Latin (`dir="ltr"`):** `Inter` (`400`, `500`, `600`, `700`) via `next/font/google` (`--font-inter`).
- **Arabic (`dir="rtl"`):** `Tajawal` (`400`, `500`, `700`, `800`) via `next/font/google` (`--font-tajawal`).
- **Hierarchy Utilities (`globals.css`):** `.typo-display`, `.typo-page-title`, `.typo-section-title`, `.typo-card-title`, `.typo-body`, `.typo-body-secondary`, `.typo-caption`, `.typo-label`, `.typo-numeric` (`tabular-nums`).

### Theme Behavior
- Preserves existing `next-themes` class-based light/dark switching (`attribute="class"`, `defaultTheme="light"`, `enableSystem`).
- Light mode uses Warm Ivory (`#F7F3ED`) canvas + crisp white cards + Deep Indigo (`#24182F`) primary + Muted Lavender (`#9275AA`) focus/accent.
- Dark mode uses deep plum-indigo canvas (`#160F1D`) + elevated card (`#1E1526`) + Warm Ivory text + Muted Lavender primary + Light Champagne accent.

---

## D. UI Primitives

All primitives live in `apps/web/components/ui/` and are re-exported from `apps/web/components/ui/index.ts`.

| Group | Component(s) | File | Variants / Features | Backing |
|---|---|---|---|---|
| **Actions** | `Button`, `buttonVariants` | `button.tsx` | `primary`, `secondary`, `outline`, `ghost`, `destructive`; sizes `sm`, `default`, `lg`, `icon`; `loading`, `disabled`, `asChild` | `@radix-ui/react-slot` + `cva` |
| **Form Controls** | `Input` | `input.tsx` | Invalid (`aria-invalid`), focus ring, disabled | Native `<input>` |
| | `Textarea` | `textarea.tsx` | Resizable vertical, invalid, disabled | Native `<textarea>` |
| | `Label` | `label.tsx` | Peer-disabled styling | `@radix-ui/react-label` |
| | `Select` family | `select.tsx` | RTL-aware (`ps-8`/`start-2.5`), keyboard nav | `@radix-ui/react-select` |
| | `Checkbox` | `checkbox.tsx` | Checked, `indeterminate`, disabled | Native `<input type="checkbox">` (zero extra dep) |
| | `Switch` | `switch.tsx` | Controlled/uncontrolled, RTL thumb slide | Accessible `<button role="switch">` (zero extra dep) |
| | `FormField` | `form-field.tsx` | Label, required marker, hint, `role="alert"` error, auto `aria-describedby`/`aria-invalid` | Composes `Label` |
| **Feedback** | `Badge`, `badgeStyles` | `badge.tsx` | `neutral`, `primary`, `champagne`, `accent`, `outline`, `success`, `warning`, `info`, `destructive` | `cva` |
| | `StatusBadge` | `components/shared/status-badge.tsx` | Lead statuses & temperature (no emojis) | Reuses `badgeStyles` |
| | `Alert` | `alert.tsx` | `neutral`, `info`, `success`, `warning`, `destructive`, optional title/icon | `cva` + `lucide-react` |
| | `Tooltip` family | `tooltip.tsx` | Delayed accessible portal tooltip | `@radix-ui/react-tooltip` |
| | `Spinner`, `LoadingState` | `loading.tsx` | `sm`/`md`/`lg` spinner + centered status block | `lucide-react` |
| | `Skeleton` | `skeleton.tsx` | Pulse placeholder | CSS utility |
| **Containers** | `Card` family | `card.tsx` | `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter` | Semantic HTML |
| | `Separator` | `separator.tsx` | Horizontal / vertical | `@radix-ui/react-separator` |
| **Overlays** | `Dialog` family | `dialog.tsx` | Focus trap, Esc close, RTL-safe close (`end-4`), scroll-safe | `@radix-ui/react-dialog` |
| | `DropdownMenu` family | `dropdown-menu.tsx` | Keyboard nav, `destructive` item flag | `@radix-ui/react-dropdown-menu` |
| | `Popover` family | `popover.tsx` | Controlled/uncontrolled, Esc & outside-click, RTL `start`/`end` | Lightweight React context (zero extra dep) |
| **Existing (Retained)** | `StatCard`, `SectionHeader`, `DateRangeTabs`, `Toaster` | `stat-card.tsx`, `section-header.tsx`, `date-range-tabs.tsx`, `toaster.tsx` | Updated `StatCard` & `Toaster` to semantic tokens | Existing |

---

## E. Pipeline Stage Contract Alignment

### Previous Inconsistencies Found
Four conflicting stage lists existed across the frontend, none matching Prisma `enum PipelineStage`:

| Location | Previous Values | Status vs Backend |
|---|---|---|
| **Backend Prisma + Zod** (`schema.prisma:220`, `deals.schema.ts:5`) | `NEW_LEAD`, `CONTACTED`, `QUALIFIED`, `PROPERTY_MATCHING`, `VIEWING_SCHEDULED`, `VIEWING_COMPLETED`, `OFFER`, `NEGOTIATION`, `RESERVATION`, `CONTRACT`, `CLOSED_WON`, `CLOSED_LOST` | **Canonical Source (12 values)** |
| `pipeline-board.tsx` | `NEW_INQUIRY`, `QUALIFICATION`, `VIEWING`, `OFFER`, `NEGOTIATION`, `CONTRACT`, `WON`, `LOST` | **5 invalid values** (`NEW_INQUIRY`, `QUALIFICATION`, `VIEWING`, `WON`, `LOST`) |
| `deals-table.tsx`, `deal-detail-panel.tsx`, `types-20c.ts` | `INITIAL_CONTACT`, `NEEDS_ANALYSIS`, `SITE_VISIT`, `PROPOSAL`, `NEGOTIATION`, `CONTRACT_SIGNED`, `PAYMENT_PLAN`, `CLOSED_WON`, `CLOSED_LOST` | **6 invalid values** (`INITIAL_CONTACT`, `NEEDS_ANALYSIS`, `SITE_VISIT`, `PROPOSAL`, `CONTRACT_SIGNED`, `PAYMENT_PLAN`) |
| `dashboard/pipeline-widget.tsx` | `PROSPECT`, `QUALIFIED`, `PROPOSAL`, `NEGOTIATION`, `CONTRACTED`, `COMPLETED`, `CANCELLED` | **5 invalid / DealStatus-mixed values** |

### Canonical Frontend Contract
Defined once in `apps/web/lib/contracts/pipeline-stages.ts`:
- `PIPELINE_STAGES` (`as const` tuple matching Prisma & Zod verbatim)
- `PipelineStage` union derived directly from `PIPELINE_STAGES`
- `PIPELINE_STAGE_META` with `order` (1–12), `group` (`discovery` | `engagement` | `closing` | `outcome`), `label` (EN), `shortLabel`, `labelAr` (AR), `badgeClass` (semantic tokens), and `isTerminal`
- Helpers: `isPipelineStage`, `getPipelineStageMeta`, `getPipelineStageLabel`, `getPipelineStageBadgeClass`, `getOrderedPipelineStages`

### Mapping Ambiguities (Documented — Not Guessed)
Per instructions, **no lossy runtime aliasing was invented** for invalid legacy strings. Instead:
- **`PipelineBoard`** displays an amber warning banner if the backend ever returns an unrecognized stage string, preserving the deal safely rather than guessing or dropping it.
- **`getPipelineStageLabel`** formats unknown values gracefully via `.replace(/_/g, ' ')`.
- Notable ambiguous historical labels (if encountered in any external data import):
  - `VIEWING` → ambiguous between `VIEWING_SCHEDULED` and `VIEWING_COMPLETED`.
  - `PAYMENT_PLAN` → has no direct `PipelineStage` equivalent (corresponds to a financial record / `PARTIALLY_PAID` deal state).
  - `PROPOSAL` → could mean `OFFER` or `NEGOTIATION`.

### `DealStatus` Separation (Verified & Flagged)
- `PipelineStage` and `DealStatus` remain strictly separate types and controls.
- **Note for Backend/Phase 4:** Prisma `enum DealStatus` is `DRAFT | RESERVED | CONTRACTED | PARTIALLY_PAID | COMPLETED | CANCELLED`, whereas `apps/web/lib/types.ts` and `deals-table.tsx` currently filter by `ACTIVE | COMPLETED | CANCELLED | ON_HOLD` (and `pipeline-client.tsx` queries `{ status: 'ACTIVE' }`). This `DealStatus` contract mismatch was intentionally left untouched in Phase 1 to avoid breaking existing queries/filters and should be aligned in a dedicated task after verifying live API data.

---

## F. Currency Foundation

### Organization Currency Contract Audit (Verified)
- **Prisma `Organization` model** (`apps/api/prisma/schema.prisma:381`): `currency String @default("AED")`, `timezone String @default("Asia/Dubai")`.
- **`/api/v1/auth/me`** (`apps/api/src/modules/auth/auth.service.ts:279–281`): returns `organization: { id, name, slug, plan }` — **`currency` is NOT returned**.
- **`/api/v1/settings/org`**: referenced by `apps/web/lib/hooks/use-settings.ts`, but **no Fastify route exists** under `apps/api/src/modules/`.
- **Contract-level conclusion:** Organization currency is **not currently delivered to the frontend** by any verified backend endpoint. Only `Contract` records carry an explicit `currency` field from the API.

### Centralized Formatter API (`apps/web/lib/currency.ts`)
- **`formatMoney(amount, currency, options?)`** — **explicit `currency` required**. Uses `Intl.NumberFormat`, supports `number | string | null | undefined`, returns `'—'` for missing/invalid values, supports `locale: 'en' | 'ar'` (plus BCP 47 locales), `compact`, `minimumFractionDigits`, `maximumFractionDigits`, `fallback`.
- **`formatAmount(amount, options?)`** — formats a localized numeric amount **without** attaching a currency symbol (used when org currency is unavailable from the API).
- **`formatMoneyOptional(amount, currency?, options?)`** — delegates to `formatMoney` when `currency` is a valid 3-letter ISO 4217 code, otherwise falls back to currency-neutral `formatAmount`.
- **`isValidCurrencyCode(currency)`** / **`resolveCurrencyLocale(currency, locale)`**
- **Supported Currency Presets:** `EGP`, `AED`, `SAR`, `QAR`, `KWD`, `BHD`, `OMR`, `USD`, `EUR` (plus any valid ISO 4217 3-letter code accepted by `Intl.NumberFormat`).

### Remaining Integration Requirements
1. **Backend:** Expose `organization.currency` (and optionally `organization.timezone`) in `/api/v1/auth/me` or implement `/api/v1/settings/org`.
2. **Frontend (after backend exposes it):** Hydrate org currency into a lightweight `useOrgCurrency()` context/hook and replace `formatAmount()` / legacy page-level `AED`/`EGP` formatters with `formatMoney(amount, orgCurrency, { locale })`.

---

## G. Quality Assurance Results

| Check | Command | Result | Details |
|---|---|---|---|
| **TypeScript Type Check (Web)** | `npm run type-check --workspace=web` (`tsc --noEmit`) | **PASS (exit 0)** | Zero TypeScript errors across `apps/web` |
| **Production Build (API + Web)** | `compile_applet` | **PASS** | *"Build succeeded - the applet is compiled"* |
| **Invalid Stage Audit** | `grep -rnE "NEW_INQUIRY\|QUALIFICATION\|INITIAL_CONTACT\|NEEDS_ANALYSIS\|SITE_VISIT\|PROPOSAL\|CONTRACT_SIGNED\|PAYMENT_PLAN\|'PROSPECT'" apps/web/{app,components,lib}` | **PASS (0 matches)** | Zero invalid pipeline stages remain in frontend |
| **Runtime Formatter & Contract Verification** | `npx tsx` check against `pipeline-stages.ts` & `currency.ts` | **PASS (exit 0)** | Confirmed 12 stages (10 non-terminal), `NEW_LEAD` valid / `NEW_INQUIRY` invalid, AR label (`مطابقة العقار`), `EGP`/`AED`/`SAR` in EN & AR, safe `'—'` for `null`/`'abc'`, neutral `formatAmount` |
| **ESLint (`lint_applet`)** | `next lint` | **BLOCKED (exit 1)** | `apps/web` has no `.eslintrc*` file, so `next lint` prompts interactively (*"How would you like to configure ESLint?"*). Adding an ESLint config was avoided to respect Phase 1 scope boundaries |
| **Unit Tests (API)** | `npm run test:unit --workspace=api` | **SKIPPED / Missing script** | `apps/api/package.json` does not define a `test:unit` script (root `package.json` references it, but workspace script is absent) |
| **Backend Isolation Verification** | `find apps/api -maxdepth 4 -type f -mmin -15` | **PASS** | Only compiled `apps/api/dist/*` outputs updated by `compile_applet`; zero source/schema/migration/auth edits |

---

## H. Remaining Risks & Limitations

1. **Missing Org Currency Contract:** Until `/api/v1/auth/me` or `/api/v1/settings/org` returns `organization.currency`, revenue/pipeline/deal screens deliberately display currency-neutral formatted numbers (`formatAmount`) rather than guessing `EGP` or `AED`. Untouched modules (`units`, `projects`, `reservations`, `property-matching`, `leads/[id]`, `payments`, `installments`, `commissions`, `reports`) still contain legacy hardcoded `AED`/`EGP` strings pending Phase 4/5 migration.
2. **`DealStatus` Enum Discrepancy:** Frontend `DealStatus` (`ACTIVE | CANCELLED | COMPLETED | ON_HOLD`) differs from Prisma `enum DealStatus` (`DRAFT | RESERVED | CONTRACTED | PARTIALLY_PAID | COMPLETED | CANCELLED`). Needs explicit alignment after verifying API serialization.
3. **No ESLint Config in `apps/web`:** CI/lint checks cannot run non-interactively until `.eslintrc.json` is added (recommended as a quick pre-Phase 2 chore).
4. **Stacked Arabic Logo QA & Hex Drift:** Still awaiting designer confirmation on the `أبلج` stacked logo mark diacritic before replacing `RE CRM` assets in Phase 2.
5. **Unconsumed Font Fallback on Legacy Hardcoded Pages:** Pages still using raw `zinc-*` or `indigo-*` classes will inherit `Inter`/`Tajawal` and canvas background cleanly, but full visual transformation happens progressively across Phases 2–5.
6. **Raw HTML5 Drag-and-Drop in `PipelineBoard`:** Touch/mobile and keyboard DnD accessibility remains queued for Phase 4.

---

## I. Phase 2 Readiness

**Ready to begin Phase 2 (Application Shell, Navigation & Auth Experience).**

Phase 2 now has every foundation it needs:
- Official ABLAJ brand & semantic color tokens (light + dark) in `globals.css` and `tailwind.config.ts`.
- Build-time loaded `Inter` and `Tajawal` webfonts wired to `dir="ltr"` / `dir="rtl"`.
- Full reusable primitive suite (`Button`, `Input`, `Select`, `Dialog`, `DropdownMenu`, `Popover`, `Tooltip`, `Card`, `Badge`, `Alert`, `Separator`, `Skeleton`, `Switch`, `Checkbox`, `FormField`) ready to build the redesigned `Sidebar`, `Topbar`, mobile drawer, language switcher, user menu, and Auth pages (`login`/`register`).
- Clean, type-safe `PipelineStage` and `currency.ts` contracts preventing regressions during module migrations.

**Recommended small prerequisite before or at the start of Phase 2:**
1. Confirm final production SVG logo files for `ABLAJ | أبلج` (horizontal, stacked, and geometric icon mark).
2. Add `apps/web/.eslintrc.json` so `npm run lint` executes non-interactively.
3. Queue backend addition of `organization.currency` on `/api/v1/auth/me` so Phase 2/3 can hydrate a global currency provider.
