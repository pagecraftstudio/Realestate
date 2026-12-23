# ABLAJ — Phase 2 Implementation Report
## Application Shell, Navigation & Auth Experience

**Product:** ABLAJ (أبلج) — Real Estate Operating System  
**Developer:** MALAKY Studio  
**Repository:** `pagecraftstudio/Realestate`  
**Phase:** Phase 2 — Application Shell  
**Requested Branch:** `feat/phase-2-application-shell` *(not created — `.git` absent in sandbox container)*

---

## 1. Initial Audit Findings

Inspected `ABLAJ_FRONTEND_AUDIT.md`, `ABLAJ_PHASE_1_IMPLEMENTATION_REPORT.md`, Next.js App Router files under `apps/web/app/`, authentication helpers (`apps/web/lib/auth.ts`, `apps/web/lib/api.ts`, `apps/web/middleware.ts`, `apps/web/stores/auth.store.ts`), backend RBAC (`apps/api/src/lib/rbac.ts`), and Phase 1 UI primitives (`apps/web/components/ui/*`).

- Phase 2 shell foundations (`AppLayout`, `Sidebar`, `Topbar`, `ShellProvider`, `BrandMark`, `LanguageSwitcher`, `PageHeader`, `AuthGuard`, `AppError`, `(auth)/*` login/register pages, `lib/rbac.ts`, `lib/navigation.ts`, and `i18n/request.ts`) were already implemented and refined cleanly in the workspace.
- **Identified gap closed in this verification pass:** No branded `not-found.tsx` page existed under `apps/web/app/` (unmatched routes fell back to Next.js's default unstyled 404). Added `apps/web/app/not-found.tsx` plus localized `shell.notFoundTitle` / `shell.notFoundDescription` strings in `en.json` and `ar.json`.
- **No `.git` directory in container:** `git status` and `git rev-parse --show-toplevel` fail (`fatal: not a git repository`). Therefore `feat/phase-2-application-shell` could not be created or committed locally.

---

## 2. Architecture & Components Implemented

- **`apps/web/app/(app)/layout.tsx` (`AppLayout`):** Composes `AuthGuard` → `TooltipProvider` → `ShellProvider`, skip-to-content link (`#main-content`), persistent desktop `Sidebar` + mobile drawer, `Topbar`, and scrollable `<main>` wrapped with `PageContainer`.
- **`apps/web/components/shared/sidebar.tsx` (`Sidebar`):**
  - Desktop collapsible rail (`244px` expanded / `68px` collapsed, persisted in `localStorage` under `ablaj.shell.sidebarCollapsed`) with collapsed Radix `Tooltip`s (`left` in RTL, `right` in LTR).
  - Mobile drawer built with `@radix-ui/react-dialog` (`id="mobile-nav-drawer"`), screen-reader dialog title, initial focus on close control, Tab/Shift+Tab trapping, Escape & backdrop dismissal, focus restoration to Topbar trigger, and automatic close on navigation or desktop resize (`>= 1024px`).
  - `BrandMark` (`on-dark` tone), org banner (`user.organization`), and 7 RBAC-filtered navigation groups (`NAV_GROUPS`).
- **`apps/web/components/shared/topbar.tsx` (`Topbar`):** Mobile menu trigger (`aria-expanded`, `aria-controls`), RTL-mirrored `Breadcrumbs`, `LanguageSwitcher`, hydration-safe theme toggle, and Radix `DropdownMenu` user menu (user name, email, localized role, organization name, RBAC-gated Settings link, Sign out). Fake notification dot and global search remain omitted because no search endpoint or wired notification UI exists.
- **`apps/web/components/shared/page-header.tsx`:** `PageHeader`, `Breadcrumbs`, and `PageContainer` (`p-4 sm:p-6`, `max-w-screen-2xl`) using logical CSS and `rtl:rotate-180` chevrons.
- **`apps/web/components/shared/brand-mark.tsx`:** Architectural geometric SVG emblem + bilingual `ABLAJ` / `أبلج` wordmark using official tokens (`#24182F`, `#9275AA`, `#F7F3ED`, `#EADBCB`, `#A49AAA`).
- **`apps/web/components/shared/language-switcher.tsx`:** Cookie-backed EN ↔ AR switcher updating `<html lang dir>` + `router.refresh()` while preserving active route and session.
- **`apps/web/app/(auth)/layout.tsx`, `login/page.tsx`, `register/page.tsx`:** Split architectural auth layout and forms built with Phase 1 primitives, `react-hook-form` + `zod`, password visibility toggles, and existing Supabase/demo auth integration.
- **`apps/web/app/(app)/error.tsx` & `apps/web/app/not-found.tsx`:** Localized error boundary and branded 404 recovery page linking back to `/dashboard`.

---

## 3. Files Created & Modified (Phase 2 Summary + Latest Addition)

### Added in this pass
- `apps/web/app/not-found.tsx` — Branded bilingual 404 page with recovery action to `/dashboard`.
- `apps/web/i18n/en.json` & `apps/web/i18n/ar.json` — Added `shell.notFoundTitle` and `shell.notFoundDescription` (370 keys total, 100% parity).

### Existing Phase 2 shell files verified intact
- `apps/web/lib/rbac.ts`, `apps/web/lib/navigation.ts`, `apps/web/i18n/request.ts`, `apps/web/app/layout.tsx`, `apps/web/app/globals.css`, `apps/web/app/(app)/layout.tsx`, `apps/web/app/(app)/error.tsx`, `apps/web/app/(auth)/layout.tsx`, `apps/web/app/(auth)/login/page.tsx`, `apps/web/app/(auth)/register/page.tsx`, `apps/web/components/shared/auth-guard.tsx`, `brand-mark.tsx`, `language-switcher.tsx`, `page-header.tsx`, `shell-provider.tsx`, `sidebar.tsx`, `topbar.tsx`.

---

## 4. Authentication & RBAC Integration

- **Preserved auth flow:** `apps/web/middleware.ts`, `apps/web/lib/auth.ts`, `apps/web/lib/api.ts`, `apps/web/stores/auth.store.ts`, and `apps/api/src/middleware/authenticate.ts` remain untouched.
- **Unauthenticated protection:** Requests without a valid `sb-*-auth-token` or `demo-session` cookie are redirected by `middleware.ts` to `/login?from=<path>`. `AuthGuard` verifies `getMe()` client-side and redirects to `/login` on auth failure; `api.ts` attempts Supabase `refreshSession()` on 401 before signing out to `/login`.
- **RBAC parity:** `apps/web/lib/rbac.ts` mirrors `apps/api/src/lib/rbac.ts` across all 8 roles (`SUPER_ADMIN`, `COMPANY_ADMIN`, `SALES_MANAGER`, `SALES_AGENT`, `MARKETING_MANAGER`, `ACCOUNTANT`, `PROPERTY_MANAGER`, `VIEWER`), verified at **1,040/1,040** role × resource × action checks with **0 mismatches**. Backend routes remain authoritative.

---

## 5. Responsive Behavior & RTL Readiness

- **Desktop (`lg+`):** Persistent collapsible sidebar rail (`244px` ↔ `68px`), split auth view, full Topbar context.
- **Tablet & Mobile (`< lg`):** Topbar hamburger trigger opens accessible Radix Dialog drawer (`w-[272px] max-w-[85vw]`), single-row Topbar with truncated breadcrumbs, responsive `p-4 sm:p-6` container padding, and zero horizontal overflow in shell chrome.
- **RTL/LTR readiness:** Zero physical directional CSS utilities across all 13 shell/auth/not-found files; `inset-y-0 start-0`, `border-e`, `ps-*`, `pe-*`, `ms-*`, and `rtl:rotate-180` handle mirroring automatically; `Inter` and `Tajawal` load cleanly via `next/font/google`.

---

## 6. Routes & Navigation Coverage

- All **23** top-level routes in `NAV_GROUPS` map 1:1 to existing directories under `apps/web/app/(app)/` (**0 missing routes**).
- `/buildings` (`apps/web/app/(app)/buildings`) remains an intentional nested directory mapped in `ROUTE_LABEL_KEYS` for localized breadcrumbs.
- Detail routes (`/leads/[id]`, `/customers/[id]`, `/projects/[id]`, `/units/[id]`, `/deals/[id]`) format IDs cleanly as localized `Details` / `التفاصيل` breadcrumb labels.

---

## 7. Verification Results (Exact Commands & Statuses)

| Check | Status | Exact Evidence |
|---|---|---|
| API build (`corepack pnpm --filter api run build`) | **PASS** | Prisma v5.22.0 + `tsc -p tsconfig.json` exited `0` |
| API TypeScript (`./apps/api/node_modules/.bin/tsc -p apps/api/tsconfig.json --noEmit`) | **PASS** | Exit `0` (`API_TSC_OK`) |
| API unit tests (`corepack pnpm --filter api run test:unit`) | **PASS** | `src/lib/__tests__/rate-limit.test.ts` — `7 passed (7)` |
| Web production build (`env NODE_ENV=production bun run --cwd apps/web next build --no-lint`) | **PASS** | Exit `0`; 36 routes, 30/30 static pages, `87.2 kB` shared First Load JS, `26.8 kB` middleware |
| Web TypeScript (`./apps/web/node_modules/.bin/tsc -p apps/web/tsconfig.json --noEmit`) | **PASS** | Exit `0` (`WEB_TSC_OK`) |
| RBAC parity check (`apps/api/src/lib/rbac.ts` vs `apps/web/lib/rbac.ts`) | **PASS** | `1,040` checks, `0` mismatches |
| i18n key parity check (`en.json` vs `ar.json`) | **PASS** | `370` EN keys / `370` AR keys (`0` missing) |
| Route & physical CSS audit | **PASS** | `23/23` nav routes present; `0` physical directional classes across 13 shell/auth/not-found files |
| Production server HTTP smoke test (`next start apps/web -p 3011`) | **PASS** | Public `/login` & `/register` HTTP `200` (EN `dir="ltr"`, AR `dir="rtl"`, invalid `fr` fallback `dir="ltr"`); unauth protected routes HTTP `307` → `/login?from=...`; all 24 `(app)` routes HTTP `200` with `demo-session=true`; `/nonexistent-phase2-test` HTTP `404` rendered localized `not-found.tsx` in EN & AR |
| Git branch / commit (`feat/phase-2-application-shell`) | **BLOCKED** | `.git` directory absent in container |
| ESLint (`next lint`) | **BLOCKED** | No `apps/web/.eslintrc*` config file in repo |
| Live interactive browser session & console QA (login/logout, expired token refresh, tablet/mobile drawer interaction, role switching) | **BLOCKED** | No browser automation installed; `restart_dev_server` on port 3000 fails because root `package.json` invokes `pnpm` while only `corepack pnpm` is available on `PATH` (API `/api/v1/auth/me` also returns `503` in prod mode without `UPSTASH_REDIS_REST_URL`) |

---

## 8. Known Limitations

1. Root `package.json` specifies `pnpm` scripts while this container exposes `corepack pnpm` instead of a global `pnpm` binary (`restart_dev_server` cannot boot port 3000 directly here without `pnpm` on `PATH`).
2. `apps/web/.eslintrc*` does not exist yet, preventing non-interactive `next lint` / plain `next build`.
3. Interactive browser testing (login/logout, real Supabase token expiry/refresh, role-based nav toggling across all 8 roles, and browser console checks across desktop/tablet/mobile) must be completed in a browser with `pnpm` and Supabase/Upstash env vars configured.
4. `apps/api/src/modules/auth/auth.service.ts` (`/api/v1/auth/me`) does not return `organization.currency` (pre-existing Phase 1 finding, preserved for backend/Phase 3+).

---

## 9. Backend, Database & Business Logic Preservation

Confirmed **unchanged**: `apps/api/*`, Prisma schema and migrations, Supabase RLS policies, `apps/web/middleware.ts`, `apps/web/lib/auth.ts`, `apps/web/lib/api.ts`, `apps/web/stores/auth.store.ts`, all 24 module implementations, pipeline/deal contracts, currency utilities, and deployment/Vercel configs.

---

## 10. Recommended Next Steps for Phase 3

1. Commit and review Phase 2 work on `feat/phase-2-application-shell` in the connected Git repository (after completing interactive browser QA with Supabase/Upstash env vars).
2. Add an approved `apps/web/.eslintrc.json` so `pnpm lint` and `next build` run non-interactively.
3. Proceed to **Phase 3** (Dashboard & module-level adoption of `PageHeader`, semantic ABLAJ tokens, `useTranslations`, RTL directional cleanup, and org currency integration).
