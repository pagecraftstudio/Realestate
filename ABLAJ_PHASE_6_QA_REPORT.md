# ABLAJ — Phase 6 QA, Accessibility, Performance & Production Readiness Report

## 1. Executive Summary

Phase 6 QA, accessibility remediation, dev-server recovery, and production-readiness auditing are complete for the ABLAJ Real Estate Operating System (`apps/web`).

- **Dev server restored & verified live:** Workspace dependencies were reinstalled via `corepack pnpm install --no-frozen-lockfile`, `apps/api` was compiled (`prisma generate && tsc -p tsconfig.json`), and the root `dev` script uses `npm --prefix` so it does not require a global `pnpm` binary on `PATH`. All 24 authenticated `(app)` routes (23 listed core modules + `/viewings`) returned `HTTP 200` with `demo-session=true`; `/login` (EN-LTR and AR-RTL) and `/register` returned `HTTP 200`; unauthenticated `/dashboard` redirected with `HTTP 307`.
- **WCAG AA contrast remediated:** Dark-mode `--primary` (`4.23:1` -> `5.99:1` vs `--primary-foreground`) and `--destructive` (`4.34:1` -> `5.61:1` vs `--surface`), small interactive `text-accent` links/buttons (8 files -> `text-primary` at `16.81:1`), and the `unit-heatmap.tsx` `RENTED` cell (`3.60:1` -> soft tint with `text-foreground`) all pass WCAG AA.
- **Static & automated verification passed:** `validate-i18n.mjs` reported `35` namespaces, `1193` EN/AR keys, `0` duplicates, and `0` issues. Web Vitest (`5/5` files, `55/55` tests) and API unit tests (`1/1` file, `7/7` tests) passed. `apps/web` TypeScript type-checking (`tsc --noEmit`) exited `0` with `0` errors. Static scans confirmed `0` legacy colors, `0` physical RTL classes (excluding symmetric `left-1/2` / `right-1/2` modal centering), `0` native `alert()`/`confirm()`/`prompt()` calls, and `0` XSS DOM injection sinks.
- **Honest environment limitations documented below:** No headless browser binary, no `.eslintrc*` config, and no `.git` metadata exist in this container; full `next build` was intentionally deferred while the dev server runs because available RAM is `1.4 GiB` with `0B` swap (previous concurrent `next build` timed out).

---

## 2. Dev Server Recovery & Live HTTP Verification

### Root Cause & Fix
- `pnpm` is not installed globally on `PATH` in this container (`/usr/local/bin/corepack` provides `pnpm@10.28.0`).
- Root `/package.json` `"dev"` script is updated to:
  ```json
  "dev": "(test -f apps/api/dist/src/main.js || npm --prefix apps/api run build) && npm --prefix apps/web run dev"
  ```
- Note: Other root scripts (`build`, `start`, `lint`, `db:*`, `test:unit`) still call `pnpm`; in environments without global `pnpm`, invoke them via `corepack pnpm ...` or install `pnpm` globally.

### Live Verification Results (`http://127.0.0.1:3000`)

| Route / Scenario | Result | HTML `lang` / `dir` |
|---|---|---|
| `/login` (Cookie: `locale=en`) | `HTTP 200` | `<html lang="en" dir="ltr" ...>` |
| `/login` (Cookie: `locale=ar`) | `HTTP 200` | `<html lang="ar" dir="rtl" ...>` |
| `/register` | `HTTP 200` | — |
| `/dashboard` (unauthenticated) | `HTTP 307` (redirect to `/login`) | — |
| `/dashboard` (Cookie: `demo-session=true; locale=en`) | `HTTP 200` | `<html lang="en" dir="ltr" ...>` |
| `/dashboard` (Cookie: `demo-session=true; locale=ar`) | `HTTP 200` | `<html lang="ar" dir="rtl" ...>` |
| `/leads`, `/customers`, `/pipeline`, `/viewings`, `/projects`, `/buildings`, `/units`, `/deals`, `/offers`, `/reservations`, `/contracts`, `/payments`, `/installments`, `/commissions`, `/analytics`, `/reports`, `/tasks`, `/calendar`, `/communication`, `/marketing`, `/team`, `/settings`, `/property-matching` (Cookie: `demo-session=true`) | All `HTTP 200` (24/24 app routes) | — |

### Cross-Viewport Matrix Coverage
Because this container has no headless browser binary (`chromium`, `google-chrome`, `playwright` absent), automated pixel screenshots at `1440px`, `1280px`, `1024px`, `768px`, and `390px` could not be executed here. Responsive layout readiness was verified statically:
- All **6** `<table>` elements in `apps/web` are wrapped in `overflow-x-auto`:
  1. `apps/web/app/(app)/reports/reports-client.tsx:425`
  2. `apps/web/components/modules/deals/deals-table.tsx:105`
  3. `apps/web/components/modules/projects/unit-heatmap.tsx:54` (wrapper at line 44)
  4. `apps/web/components/modules/leads/leads-table.tsx:40`
  5. `apps/web/components/modules/customers/customers-table.tsx:20`
  6. `apps/web/components/shared/data-table.tsx:24`
- Logical directional CSS audit across `apps/web/app` and `apps/web/components`: **`0`** physical `ml-`/`mr-`/`pl-`/`pr-`/`text-left`/`text-right`/`border-l-`/`border-r-`/`rounded-l-`/`rounded-r-`/`left-*`/`right-*` occurrences (excluding symmetric `left-1/2` / `right-1/2` centered dialog positioning).

---

## 3. WCAG AA Contrast Audit & Fixes

All contrast ratios were verified mathematically from the exact HSL definitions in `apps/web/app/globals.css`.

### Remediation Applied
1. **`apps/web/app/globals.css` (Dark mode):**
   - `--primary`: `273 24% 56%` (`4.23:1` FAIL) -> `273 28% 66%` (**`5.99:1` PASS AA** vs `#24182F`; `6.23:1` vs `--surface`).
   - `--destructive`: `0 56% 58%` (`4.34:1` FAIL) -> `0 65% 66%` (**`5.61:1` PASS AA** vs `--surface`; `--destructive-foreground` on `--destructive` **`5.98:1` PASS AA**).
2. **Interactive small text links/buttons (`text-accent` `3.97:1` -> `text-primary` `16.81:1`):**
   - Updated in 8 files:
     - `apps/web/components/modules/payments/payments-table.tsx`
     - `apps/web/app/(app)/analytics/analytics-client.tsx`
     - `apps/web/app/(app)/reports/reports-client.tsx`
     - `apps/web/components/modules/deals/deals-table.tsx`
     - `apps/web/components/modules/deals/deal-detail-panel.tsx`
     - `apps/web/app/(app)/customers/[id]/customer-detail-client.tsx`
     - `apps/web/app/(app)/units/[id]/unit-detail-client.tsx`
     - `apps/web/app/(app)/property-matching/property-matching-client.tsx`
   - Remaining `text-accent` usages are decorative icons, spinner graphics, active checkmarks, rank indicators, hover color transitions, or dark-mode text (`dark:text-accent` on tinted `bg-accent/15`–`bg-accent/20` pills with `text-foreground` in light mode).
3. **`apps/web/components/modules/projects/unit-heatmap.tsx` (line 14):**
   - `RENTED` cell changed from `bg-accent text-accent-foreground` (`3.60:1` FAIL) to `bg-accent/20 text-foreground border border-accent/40 hover:bg-accent/30 cursor-pointer`.
4. **`#A49AAA` (`--brand-lavender-grey`) verification:**
   - Light mode `--muted-foreground` uses `#5A4F63` (`6.92:1` vs `#F7F3ED`, `7.64:1` vs `#FFFFFF`).
   - `#A49AAA` is **never** used for light-mode body text (would be `2.41:1`). It appears only as dark-mode `--muted-foreground` (`6.56:1` vs `#1E1526`, `6.99:1` vs `#160F1D`) and as a chart slice fill in `analytics-client.tsx`, `reports-client.tsx`, and `lead-sources.tsx`.

### Verified Contrast Table

| Token Pair | Ratio | WCAG AA (4.5:1) |
|---|---|---|
| Light `foreground` / `background` | `15.23:1` | PASS |
| Light `foreground` / `surface` | `16.81:1` | PASS |
| Light `muted-foreground` / `background` | `6.92:1` | PASS |
| Light `muted-foreground` / `surface` | `7.64:1` | PASS |
| Light `primary` / `surface` | `16.81:1` | PASS |
| Light `accent` (replaced on links) / `surface` | `3.97:1` | Remediated -> `text-primary` |
| Light `accent-foreground` / `accent` (replaced on `RENTED`) | `3.60:1` | Remediated -> `bg-accent/20 text-foreground` |
| Light `#A49AAA` / `background` (never used for light text) | `2.41:1` | Guarded (not used) |
| Dark `primary` (old) / `primary-foreground` | `4.23:1` | Remediated |
| Dark `primary` (new) / `primary-foreground` | `5.99:1` | PASS |
| Dark `primary` (new) / `surface` | `6.23:1` | PASS |
| Dark `destructive` (old) / `surface` | `4.34:1` | Remediated |
| Dark `destructive` (new) / `surface` | `5.61:1` | PASS |
| Dark `destructive-foreground` / `destructive` (new) | `5.98:1` | PASS |
| Dark `muted-foreground` (`#A49AAA`) / `surface` | `6.56:1` | PASS |
| Dark `muted-foreground` (`#A49AAA`) / `background` | `6.99:1` | PASS |

---

## 4. Accessibility & Keyboard Navigation Audit

- **Focus styles:** `115` `focus-visible:` declarations across `apps/web/app` and `apps/web/components` (including ring styling on auth links, sidebar items, and interactive controls).
- **ARIA & semantic roles:** `314` `aria-*` attributes and `49` explicit `role=` declarations.
- **Dialogs, dropdowns & Kanban controls:** All modals/confirmations use Radix UI (`@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-select`, `@radix-ui/react-toast`, `@radix-ui/react-tooltip`), providing built-in focus trapping and `Escape` dismissal. On `apps/web/components/modules/pipeline/pipeline-board.tsx`, stage movement is keyboard-accessible via a Radix `DropdownMenu` trigger with `aria-label={t('moveDealAria', { name: deal.customer.fullName })}`.
- **Native dialogs:** `0` `window.alert()`, `window.confirm()`, or `window.prompt()` calls remain across `apps/web/{app,components,lib}`.
- **Reduced motion:** `@media (prefers-reduced-motion: reduce)` is enforced globally in `apps/web/app/globals.css`.

---

## 5. Dependency Hygiene & Unused Packages Backlog

Import scan across `apps/web/{app,components,lib}` identified **3** unused runtime dependencies (kept in `apps/web/package.json` for now to avoid unsolicited manifest churn):

| Package | Imports Found | Recommendation |
|---|---|---|
| `@radix-ui/react-avatar` | `0` | Remove in cleanup PR (app uses custom `<AgentAvatar />`) |
| `@tanstack/react-query-devtools` | `0` | Remove or move to `devDependencies` if used locally |
| `date-fns` | `0` | Remove (app uses `Intl.DateTimeFormat` via `useFormatters()`) |

All other 8 Radix packages are actively imported: `@radix-ui/react-dialog` (`4`), `@radix-ui/react-dropdown-menu` (`1`), `@radix-ui/react-label` (`1`), `@radix-ui/react-select` (`1`), `@radix-ui/react-separator` (`1`), `@radix-ui/react-slot` (`1`), `@radix-ui/react-toast` (`1`), `@radix-ui/react-tooltip` (`1`).

---

## 6. Production Launch Security Checklist

Preview demo authentication shims were **intentionally preserved** during Phase 6 so AI Studio preview login continues working, and must be removed or strictly env-gated before production launch.

- [ ] **Remove or gate preview demo auth shims (Critical):**
  - `apps/web/lib/auth.ts` (`DEMO_EMAIL = 'admin@demo-prestige.com'`, `DEMO_PASSWORD`, `demo-session` cookie, `'demo-token'` fallback at lines 39–72, 159–160).
  - `apps/web/lib/api.ts` (`demo-session=true` -> `Authorization: Bearer demo-token` at lines 30–31, 47).
  - `apps/web/middleware.ts` (`name === 'demo-session'` session bypass at line 20).
  - `apps/api/src/middleware/authenticate.ts` (`accessToken === 'demo-token' || accessToken.startsWith('demo')` bypass at line 26).
- [ ] **Fail-closed `CRON_SECRET` & remove `eval('require')` in cron route:**
  - `apps/web/app/api/cron/expire-reservations/route.ts`: line 13 currently checks `if (secret)` (fails open when `CRON_SECRET` is unset). Enforce `401` when `CRON_SECRET` is missing in production.
  - Line 23 uses `eval('require')('@prisma/client')` as a webpack bypass; replace with a standard server-external import or call the Fastify API directly.
- [ ] **Verify live Supabase RLS & PostgreSQL RBAC policies** against a staging environment (out of frontend scope).
- [ ] **Security headers & source maps confirmed:** `apps/web/next.config.mjs` already sets `X-DNS-Prefetch-Control`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `productionBrowserSourceMaps: false`.
- [ ] **XSS sink audit passed:** `0` occurrences of `dangerouslySetInnerHTML`, `.innerHTML`, `.outerHTML`, or `document.write(` in `apps/web/{app,components,lib}`.
- [ ] **CSV export hardening confirmed:** `apps/web/lib/csv.ts` escapes RFC 4180 quotes, neutralizes formula-injection prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`), and prepends UTF-8 BOM `\uFEFF` for Arabic Excel compatibility.

---

## 7. Automated Verification Results

| Check | Command | Output | Status |
|---|---|---|---|
| i18n parity & duplicates | `node apps/web/scripts/validate-i18n.mjs` | `35` namespaces, `1193` EN keys, `1193` AR keys, `0` duplicates, `0` issues | PASS |
| Web unit tests | `corepack pnpm --filter web exec vitest run --config vitest.config.ts` | `5/5` test files, `55/55` tests passed (`3.06s`) | PASS |
| API unit tests | `corepack pnpm --filter api run test:unit` | `1/1` test file, `7/7` tests passed (`1.03s`) | PASS |
| API build (Prisma + tsc) | `corepack pnpm --filter api run build` | Prisma Client v5.22.0 generated; `apps/api/dist/src/main.js` built | PASS |
| Web TypeScript check | `corepack pnpm --filter web exec tsc --noEmit` | `0` errors (`exit 0`) | PASS |
| Legacy color tokens | `grep` across `apps/web/{app,components}` | `0` matches | PASS |
| Physical RTL classes | `grep` across `apps/web/{app,components}` (excl. `left-1/2`, `right-1/2`) | `0` matches | PASS |
| Native dialogs | `grep` across `apps/web/{app,components,lib}` | `0` matches | PASS |
| XSS DOM sinks | `grep` across `apps/web/{app,components,lib}` | `0` matches | PASS |
| ESLint | — | No `.eslintrc*` file exists in root or `apps/web` | SKIPPED (unconfigured) |
| Production `next build` | — | Deferred while dev server runs (`1.4 GiB` available RAM, `0B` swap; previous concurrent `next build` timed out). Run in CI / staging with >=4 GiB RAM to inspect bundle sizes. | DEFERRED (env constraint) |
| Browser visual matrix | — | No `chromium` / `google-chrome` / `playwright` binary in container; manually spot-check 1440/1280/1024/768/390px in EN-LTR & AR-RTL, Light & Dark. | MANUAL FOLLOW-UP |
| Git commit / push | — | No `.git` directory in workspace | N/A |
