# ABLAJ — Phase 5 Implementation Report

**Scope:** Finance, Work & Collaboration, Intelligence & Admin, Marketing, and Utility UX (`apps/web/**` only).  
**Constraints respected:** Zero changes to `apps/api/**`, Prisma schema, backend RBAC rules, or API DTOs. Zero fabricated UI controls for unbuilt backend endpoints.

---

## 1. New Shared Utilities & Tests

- **`apps/web/lib/hooks/use-can.ts`**: Added `useCan()` frontend permission helper wrapping `useAuthStore((s) => s.user?.role)` and `apps/web/lib/rbac.ts` (mirror of `apps/api/src/lib/rbac.ts`) for consistent UX gating (`can(resource, action)` and `canAny(requirements)`).
- **`apps/web/lib/csv.ts`**: Added client-side CSV export utility (`escapeCsvCell`, `buildCsv`, `downloadCsv`) featuring RFC 4180 quoting, spreadsheet formula-injection neutralization (prefixes leading `=`, `+`, `-`, `@`, `\t`, `\r` with `'`), and UTF-8 BOM (`\uFEFF`) for reliable Arabic/Unicode Excel compatibility.
- **`apps/web/lib/__tests__/phase5-utilities.test.ts`**: Added 7 unit tests covering CSV quoting, formula-injection escaping, Arabic UTF-8 output, and frontend RBAC mirror checks (including deny-by-default behavior).

---

## 2. Module-by-Module Redesign Summary

### Finance
- **`apps/web/app/(app)/payments/payments-client.tsx`**, **`components/modules/payments/payments-table.tsx`**, **`components/modules/payments/record-payment-dialog.tsx`**:
  - Migrated to `<PageHeader />`, `<DataTableCard />` (`overflow-x-auto`), `<DataTableSkeleton />`, `<LoadErrorBanner />`, canonical `<Badge />`, and ABLAJ semantic tokens.
  - Added RBAC-gated page-level **Record Payment** CTA (`useCan('payments', 'create')`).
  - Replaced custom overlay modal with shared Radix `<Dialog />` (`@/components/ui/dialog`) and added a live `<SearchableSelect />` deal picker when `dealId` is omitted (remaining backward compatible with Deal detail views).
  - Fixed deal option fields to match the real `Deal` interface (`customer.fullName`, `unit.unitNumber`, `dealValue`).
  - Replaced missing `common.na` translation reference with `—`.
  - Linked deal numbers directly to `/deals/[id]`.
- **`apps/web/app/(app)/installments/installments-client.tsx`**, **`components/modules/installments/installments-table.tsx`**:
  - Migrated to `<PageHeader />`, `<DataTableCard />` (`overflow-x-auto`), `<StatusBadge />`, `<Button />`, semantic row highlights (`bg-warning/5`, `bg-destructive/5`), and `useCan('installments', 'update')` gating on Mark Paid actions.
- **`apps/web/app/(app)/commissions/commissions-client.tsx`**, **`components/modules/commissions/commissions-table.tsx`**:
  - Migrated to `<PageHeader />`, `<DataTableCard />` (`overflow-x-auto`), `<StatusBadge />`, `<Button />`, and `useCan('commissions', 'update')` gating on Approve, Mark Paid, selection checkboxes, and Bulk Approve actions.

### Intelligence & Admin
- **`apps/web/app/(app)/analytics/analytics-client.tsx`**:
  - Clarified IA as live operational metrics and pipeline performance; added `<PageHeader />` with cross-link to `/reports`.
  - Applied canonical ABLAJ Recharts palette `['#24182F', '#9275AA', '#C4B1D3', '#EADBCB', '#A49AAA', '#1F6E57', '#3B5E8A', '#A36B1F']`.
  - Migrated leaderboard to `<DataTableCard />`, `<AgentAvatar />`, and `<Badge />`.
- **`apps/web/app/(app)/reports/reports-client.tsx`**:
  - Clarified IA as periodic summaries and exportable CSV reports; added `<PageHeader />` with `<DateRangeTabs />` and cross-link back to `/analytics`.
  - Applied canonical ABLAJ Recharts palette and wired `<AgentAvatar />`.
  - Added client-side CSV export buttons (UTF-8 BOM + formula-injection escaping) for **Revenue by Period**, **Leads by Source**, and **Agent Performance**.
- **Dashboard chart palette alignment** (`revenue-chart.tsx`, `lead-sources.tsx`, `pipeline-widget.tsx`):
  - Replaced legacy indigo/rainbow fills with the canonical ABLAJ palette (`#24182F`, `#9275AA`, etc.).
- **`apps/web/app/(app)/team/team-client.tsx`**, **`components/modules/team/team-members-table.tsx`**, **`components/modules/team/invite-member-dialog.tsx`**:
  - Migrated to `<PageHeader />`, `<DataTableCard />` (`overflow-x-auto`), canonical `<Badge />` role tones, `<StatusBadge />`, shared Radix `<Dialog />` + `<Button />`, and `useCan('users', 'create' | 'update')` gating.
- **`apps/web/app/(app)/settings/settings-client.tsx`**:
  - Migrated to `<PageHeader />` and an accessible tabbed layout (`role="tablist"` / `role="tab"` / `role="tabpanel"`) separating **Organization Profile** and **Lead Scoring Rules**.
  - Verified read-only that `/api/v1/settings/lead-scoring-rules` is not yet implemented as a module under `apps/api/src/modules/`; therefore **no** unbacked delete/edit endpoints were fabricated.
  - Applied `useCan('settings', 'update')` UX gating on save and add-rule actions.

### Work & Collaboration
- **`apps/web/app/(app)/tasks/tasks-client.tsx`**, **`components/modules/tasks/tasks-table.tsx`**, **`components/modules/tasks/create-task-dialog.tsx`**:
  - Migrated to `<PageHeader />`, `<DataTableCard />` (`overflow-x-auto`), `<StatusBadge />`, canonical `<Badge />` priority tones, shared Radix `<Dialog />` + `<Button />`, and `useCan('tasks', 'create' | 'update' | 'delete')` gating.
  - Kept `<ConfirmDialog />` for task deletion; added inline error feedback on task creation failure.
- **`apps/web/app/(app)/calendar/calendar-client.tsx`**:
  - Migrated to `<PageHeader />` and semantic ABLAJ tokens (`bg-accent/15`, `bg-warning/15`, `bg-primary`).
  - Added localized mobile **Agenda List View** (`md:hidden`) alongside the desktop grid (`hidden md:block`).
  - Added interactive **Event Detail Radix `<Dialog />`** on click displaying event kind, status badge, localized date/time, notes/unit, and quick navigation link to `/viewings` or `/tasks`.
- **`apps/web/app/(app)/communication/communication-client.tsx`**, **`components/modules/communication/comms-list.tsx`**, **`components/modules/communication/whatsapp-dialog.tsx`**:
  - Migrated to `<PageHeader />`, semantic conversation-log cards, RTL-safe direction `<Badge />` arrows, shared Radix `<Dialog />` + `<Button />` with character counter and error handling, inline WhatsApp reply trigger, and `useCan('communications', 'create')` gating.

### Marketing
- **`apps/web/app/(app)/marketing/marketing-client.tsx`**:
  - Migrated to `<PageHeader />`, `<StatCard />`, `<DataTableCard />` (`overflow-x-auto`), `<StatusBadge />` (`ACTIVE`/`INACTIVE`), canonical `<Badge />` source tones, shared Radix `<Dialog />` + `<Button />`, existing `<ConfirmDialog />` for delete, and `useCan('campaigns', 'create' | 'update' | 'delete')` gating.

---

## 3. Localization (EN / AR)

Added balanced EN/AR translation keys in `apps/web/i18n/en.json` and `apps/web/i18n/ar.json`:
- `payments`: `selectDeal`, `searchDealPlaceholder`, `noDealsFound`
- `analytics`: updated `subtitle`, added `openReports`
- `reports`: updated `subtitle`, added `openAnalytics`, `exportCsv`, `csvPeriod`, `csvShare`
- `calendar`: `noEvents`, `noEventsDesc`

---

## 4. Verification Results

All checks executed against the live workspace:

- **i18n validation (`node apps/web/scripts/validate-i18n.mjs`):**
  - `I18N_NAMESPACES: 35`
  - `I18N_EN_KEYS: 1193`
  - `I18N_AR_KEYS: 1193`
  - `I18N_DUPLICATES: 0`
  - `I18N_ISSUES: 0`
- **Web unit tests (`./node_modules/.bin/vitest run --config apps/web/vitest.config.ts`):**
  - `Test Files 5 passed (5)`
  - `Tests 55 passed (55)`
- **API unit tests (`corepack pnpm --filter api run test:unit`):**
  - `Test Files 1 passed (1)` (`rate-limit.test.ts`)
  - `Tests 7 passed (7)`
- **Static token / RTL / native-dialog audit across ALL `apps/web/app/(app)/` and `apps/web/components/modules/`:**
  - Legacy color classes (`indigo|zinc|gray|slate|blue|purple|violet|emerald|amber|red|green|yellow|pink|sky|teal|fuchsia-*`, `bg-white`): `CLEAN_TOKENS` (0 matches)
  - Physical RTL classes (`ml|mr|pl|pr|left|right-*`, `text-left|right`, `border-l|r`, `rounded-l|r`): `CLEAN_RTL` (0 matches)
  - Native `confirm()`/`alert()`/`prompt()`: `CLEAN_DIALOGS` (0 matches)
- **TypeScript check (`./node_modules/.bin/tsc -p apps/web/tsconfig.json --noEmit`):**
  - `ZERO_NON_RECHARTS_TS_ERRORS` (0 errors outside the 5 pre-existing `recharts@2.15.4` + `@types/react@18.3.33` JSX compatibility files: `analytics-client.tsx` [34], `reports-client.tsx` [14], `pipeline-widget.tsx` [10], `revenue-chart.tsx` [10], `lead-sources.tsx` [4]).

## 5. Known Environment Limitations

- Pre-existing `recharts@2.15.4` + `@types/react@18.3.33` JSX class typing incompatibilities remain in the 5 chart files above; no dependencies were modified.
- `/api/v1/settings/lead-scoring-rules` has no corresponding backend module in `apps/api/src/modules/`, so scoring rule edit/delete controls were intentionally not invented.
- No headless browser binary is installed in this container for automated screenshot verification, and no `.git` metadata is present in `/app/applet`.
