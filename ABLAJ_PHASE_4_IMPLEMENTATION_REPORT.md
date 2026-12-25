# ABLAJ Phase 4 — Core Sales & Inventory Modules Redesign Report

## Scope & Summary

Phase 4 redesigned all core CRM, Pipeline, Inventory, and Sales Execution modules in `apps/web` to share a unified ABLAJ design system, semantic token palette, accessible Radix dialogs/menus, RTL-safe logical CSS, and full EN/AR localization. No backend files (`apps/api/**`), Prisma schemas, RBAC rules, or API DTOs were modified.

## Shared Primitives Added

- `apps/web/components/shared/data-table.tsx` — Reusable single-elevation RTL-safe `<DataTableCard />`, `<DataTableHead />`, `<DataTableHeaderCell />`, `<DataTableBody />`, `<DataTableSkeleton />`, and `<LoadErrorBanner />`.
- `apps/web/components/shared/searchable-select.tsx` — Accessible, RTL-safe `<SearchableSelect />` combobox component used to eliminate raw CUID/ID text inputs across Contracts, Offers, Viewings, and Property Matching.

## Modules Redesigned

### Group A — CRM & Pipeline
- **Dashboard (`agent-leaderboard.tsx`, `sales-funnel.tsx`)**: Replaced legacy `indigo-`, `slate-`, `green-`, and `amber-` classes with ABLAJ semantic tokens (`bg-primary`, `text-primary-foreground`, `text-success`, `text-warning`, `text-accent`).
- **Leads (`leads-client.tsx`, `leads-filters.tsx`, `leads-table.tsx`, `lead-timeline.tsx`, `lead-form-dialog.tsx`, `lead-detail-client.tsx`)**: Adopted `<PageHeader />`, `<DataTableSkeleton />`, `<LoadErrorBanner />`, rounded-md interactive filter controls, and semantic tokens across all views and drawers.
- **Customers (`customers-client.tsx`, `customer-detail-client.tsx`, `customer-form-dialog.tsx`)**: Added Radix-based `<CustomerFormDialog />` wired to existing `useCreateCustomer` / `useUpdateCustomer` hooks; added `<PageHeader />`, Create button, Edit button, `<DataTableSkeleton />`, and semantic tokens.
- **Pipeline (`use-pipeline.ts`, `pipeline-client.tsx`, `pipeline-board.tsx`)**:
  - Fixed `use-pipeline.ts` limit from `200` to `Math.min(filter.limit ?? 100, 100)` to match backend `listDealsQuerySchema` `.max(100)`.
  - Added accessible Radix `<DropdownMenu />` stage-move controls on every deal card (keyboard/touch/screen-reader friendly) alongside drag-and-drop.
  - Added `<EmptyState />`, `<LoadErrorBanner />`, and inline move-failure feedback.

### Group B — Inventory
- **Projects (`projects-client.tsx`, `project-card.tsx`, `project-form-dialog.tsx`, `unit-heatmap.tsx`, `project-detail-client.tsx`)**:
  - Wired the previously inert **New Project** button to a new Radix `<ProjectFormDialog />` backed by `useCreateProject`.
  - Replaced custom unit quick-preview modal in `project-detail-client.tsx` with Radix `<Dialog />`.
  - Redesigned `ProjectCard` (removed static decorative dots) and `UnitHeatmap` with ABLAJ semantic tokens and accessible labels.
- **Buildings (`buildings-client.tsx`)**:
  - Migrated custom modal to Radix `<Dialog />`, adopted `<PageHeader />`, `<LoadErrorBanner />`, and semantic tokens.
  - **API contract bug fixed:** Changed building filter/create keys from snake_case (`project_id`, `floors_count`) to canonical camelCase (`projectId`, `floorsCount`) to match `ListBuildingsQuerySchema` and `CreateBuildingSchema`.
- **Units (`units-client.tsx`, `units-table.tsx`, `unit-status-badge.tsx`, `unit-form-dialog.tsx`, `unit-detail-client.tsx`)**:
  - Added Radix-based `<UnitFormDialog />` wired to `useCreateUnit` / `useUpdateUnit` (Create on `/units`, Edit on `/units/[id]`).
  - Migrated `UnitsTable` to `<DataTableCard />` primitives with aligned numeric columns (`tabular-nums`) and `overflow-x-auto`.
- **Property Matching (`property-matching-client.tsx`)**:
  - Replaced raw `leadId` / `customerId` ID inputs with `<SearchableSelect />` backed by `useLeads` and `useCustomers`.
  - Standardized on `<PageHeader />`, `<StatusBadge />`, `<LoadErrorBanner />`, and semantic tokens.

### Group C — Sales Execution
- **Viewings (`viewings-client.tsx`, `viewings-list.tsx`, `viewing-schedule-dialog.tsx`)**: Migrated scheduling dialog to Radix `<Dialog />` with searchable Lead & Unit selectors; standardized list cards on `<StatusBadge />` and semantic tokens.
- **Offers (`offers-client.tsx`, `offers-table.tsx`, `offer-form-dialog.tsx`)**: Added Radix `<OfferFormDialog />` wired to `useCreateOffer` with Lead/Customer toggle, `<SearchableSelect />` selectors, and auto-filled unit price; migrated table to `<DataTableCard />` and `<StatusBadge />`.
- **Reservations (`reservations-client.tsx`, `reservations-list.tsx`)**: Standardized on `<PageHeader />`, `<StatusBadge />`, `<LoadErrorBanner />`, and semantic tokens.
- **Deals (`deals-client.tsx`, `deal-detail-client.tsx`, `deal-detail-panel.tsx`)**: Standardized on `<PageHeader />`, `<DataTableCard />` for installments, `<StatusBadge />`, `<LoadErrorBanner />`, and semantic tokens.
- **Contracts (`contracts-client.tsx`)**: Replaced raw `dealId` paste input with `<SearchableSelect />` backed by `useDeals` (auto-fills `totalValue` on selection); migrated modal to shared Radix `<Dialog />`; standardized KPI cards, status badges, and actions on semantic tokens.

## Verification Results

| Check | Result |
| --- | --- |
| `node apps/web/scripts/validate-i18n.mjs` | **Passed** — `35` namespaces, `1183` EN keys, `1183` AR keys, `0` duplicates, `0` issues |
| `vitest run --config apps/web/vitest.config.ts` | **Passed** — `4` files, `48/48` tests passed |
| `corepack pnpm --filter api run test:unit` | **Passed** — `1` file, `7/7` tests passed |
| Token grep (`indigo-`, `zinc-`, `bg-white`, `gray-`, `slate-`) across all Phase 4 files | **Passed** — `CLEAN_TOKENS` (0 matches) |
| Physical RTL class grep (`ml-`, `mr-`, `pl-`, `pr-`, `text-left`, `text-right`, `border-l-`, `border-r-`) | **Passed** — `CLEAN_RTL` (0 matches) |
| Native `confirm()` / `alert()` grep | **Passed** — `CLEAN_DIALOGS` (0 matches) |
| `tsc -p apps/web/tsconfig.json --noEmit` | **Passed for Phase 4** — `0` errors across all Phase 4 and non-Recharts files (only pre-existing Recharts JSX errors remain in 5 untouched files) |

## Pre-Existing Limitations (Out of Scope)

- `apps/web` TypeScript type-check reports pre-existing `recharts@2.15.4` + `@types/react@18.3.33` JSX class incompatibility errors in 5 untouched chart files (`analytics-client.tsx`, `reports-client.tsx`, `lead-sources.tsx`, `pipeline-widget.tsx`, `revenue-chart.tsx`).
- No headless browser binary is installed in this container for automated visual screenshot diffing.
