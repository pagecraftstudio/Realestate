# ABLAJ — Phase 2 Finalization & Quality Assurance Report
## Application Shell, Navigation & Auth Experience

**Product:** ABLAJ (أبلج) — Real Estate Operating System  
**Repository:** `pagecraftstudio/Realestate`  
**Phase:** Phase 2 — Application Shell (Finalization & QA)  
**Required Branch:** `feat/phase-2-application-shell`  
**Review Readiness Decision:** **NOT YET READY FOR HUMAN REVIEW** *(blocked on missing `.git` metadata in sandbox container and unavailable headless/interactive browser automation)*

---

## 1. Final Git Branch & Commit Status

| Item | Status | Exact Evidence |
|---|---|---|
| Git checkout verification (`git rev-parse --show-toplevel`, `git status`, `git branch -a`) | **BLOCKED** | `fatal: not a git repository (or any of the parent directories): .git` |
| Dedicated branch `feat/phase-2-application-shell` | **BLOCKED (Not Created)** | No `.git` directory exists in `/app/applet` or any parent directory; branch creation was not simulated and no source code changes were made |
| Commit status | **BLOCKED** | No local commits possible without `.git` |

---

## 2. Files Changed During Finalization

- **`ABLAJ_PHASE_2_IMPLEMENTATION_REPORT.md`** — Updated with final Phase 2 audit, production API `503` root-cause investigation, complete regression results, reproducible manual browser QA checklist, blockers, and readiness decision.
- **Zero source, configuration, ESLint, backend, schema, auth, RBAC, or deployment files were created or modified** during this finalization pass (`git` unavailability rule observed).

---

## 3. Existing Phase 2 Components Reviewed

All Phase 2 Application Shell, Auth, and Navigation modules were verified intact on disk and compiled cleanly with zero defects requiring source edits:

- `apps/web/app/(app)/layout.tsx` (`AppLayout`) — Composes `AuthGuard` → `TooltipProvider` → `ShellProvider`, skip-to-content link (`#main-content`), persistent desktop `Sidebar` + mobile drawer, `Topbar`, and `<main>` wrapped with `PageContainer`.
- `apps/web/components/shared/sidebar.tsx` (`Sidebar`) — Desktop collapsible rail (`244px` expanded / `68px` collapsed, persisted under `ablaj.shell.sidebarCollapsed`) with RTL-aware Radix `Tooltip`s (`left` in RTL, `right` in LTR); mobile drawer built on `@radix-ui/react-dialog` (`id="mobile-nav-drawer"`) with `Dialog.Title`, focus management/trapping, Escape & backdrop dismissal, focus return, and automatic close on navigation or desktop resize (`>= 1024px`).
- `apps/web/components/shared/topbar.tsx` (`Topbar`) — Mobile drawer trigger (`aria-expanded`, `aria-controls`), RTL-mirrored `Breadcrumbs`, `LanguageSwitcher`, hydration-safe theme toggle, and Radix `DropdownMenu` user menu (name, email, localized role, organization name, RBAC-gated Settings link, Sign out); no placeholder notification badge or non-functional search box.
- `apps/web/components/shared/shell-provider.tsx` (`ShellProvider`) — Manages desktop sidebar collapse state (`localStorage`) and mobile drawer open/close lifecycle.
- `apps/web/components/shared/brand-mark.tsx` (`BrandMark`) — Architectural SVG emblem + bilingual `ABLAJ` / `أبلج` wordmark using official ABLAJ tokens.
- `apps/web/components/shared/page-header.tsx` (`PageHeader`, `Breadcrumbs`, `PageContainer`) — Logical CSS spacing (`p-4 sm:p-6`, `max-w-screen-2xl`) and `rtl:rotate-180` breadcrumb chevrons.
- `apps/web/components/shared/language-switcher.tsx` (`LanguageSwitcher`) — Cookie-backed EN ↔ AR switcher updating `<html lang dir>` + `router.refresh()` while preserving active route and session.
- `apps/web/components/shared/auth-guard.tsx` (`AuthGuard`) — Verifies authenticated session client-side via `getMe()` and redirects unauthenticated users to `/login`.
- `apps/web/app/(app)/error.tsx` (`AppError`) & `apps/web/app/not-found.tsx` (`NotFound`) — Branded bilingual error boundary and 404 recovery page linking back to `/dashboard`.
- `apps/web/app/(auth)/layout.tsx`, `login/page.tsx`, `register/page.tsx` — Split architectural auth layout and forms using Phase 1 UI primitives, `react-hook-form` + `zod`, password visibility toggles, and preserved Supabase/demo auth flows.
- `apps/web/lib/rbac.ts`, `apps/web/lib/navigation.ts`, `apps/web/i18n/request.ts`, `apps/web/i18n/en.json`, `apps/web/i18n/ar.json`, `apps/web/middleware.ts`, `apps/web/lib/auth.ts`, `apps/web/lib/api.ts`, `apps/web/stores/auth.store.ts` — All verified intact on disk.

---

## 4. Browser QA Results & Reproducible Manual Test Checklist

### Automated Browser QA Status: **BLOCKED**
- Checked sandbox binaries: `playwright`, `chromium`, `google-chrome`, and `firefox` are all missing (`which playwright chromium google-chrome firefox` returned empty). Interactive DOM click-through, viewport resizing, focus trapping, and browser console inspection could not run in this container.

### Reproducible Manual Browser Test Checklist *(Run on `feat/phase-2-application-shell` with `pnpm` + configured Supabase & Upstash env vars)*

1. **Authentication & Session Flows**
   - Visit `/dashboard`, `/leads`, `/pipeline`, `/projects`, `/buildings`, `/settings` while logged out → confirm redirect to `/login?from=<path>`.
   - Submit empty/invalid credentials on `/login` and `/register` → confirm localized `zod` validation errors and zero unhandled console errors.
   - Sign in with valid credentials → confirm redirect to `/dashboard` (or `?from` target), `Topbar` user menu shows full name, email, localized role, and organization name, and `Sidebar` displays organization banner.
   - Simulate expired access token (or revoke token / clear cookie) → confirm `apps/web/lib/api.ts` attempts Supabase `refreshSession()` on HTTP `401` and cleanly signs out to `/login` when refresh fails.
   - Click Sign out in `Topbar` user menu → confirm session/cookies clear and subsequent protected route visits redirect to `/login`.
   - Confirm browser console & network tab show zero uncaught JS exceptions or `ChunkLoadError` across route transitions.

2. **RBAC Navigation & Route Access (All 8 Roles)**
   - Test `SUPER_ADMIN`, `COMPANY_ADMIN`, `SALES_MANAGER`, `SALES_AGENT`, `MARKETING_MANAGER`, `ACCOUNTANT`, `PROPERTY_MANAGER`, and `VIEWER`.
   - Confirm `NAV_GROUPS` items visible in `Sidebar` and the Settings link in `Topbar` user menu match `apps/api/src/lib/rbac.ts` for each role, with no empty section headers rendered.
   - Manually navigate to restricted URLs (e.g. `/settings` as `VIEWER`, `/finance/payments` as `MARKETING_MANAGER`) and verify backend API endpoints reject unauthorized actions with `403`.

3. **Responsive Behavior & Keyboard Accessibility (Desktop, Tablet, Mobile)**
   - **Desktop (`1440×900`):** Confirm persistent sidebar rail renders (`244px`), toggles cleanly to collapsed (`68px`) and persists across page reloads (`localStorage`), collapsed icons show Radix tooltips on the trailing edge (`right` in LTR, `left` in RTL), and skip-to-content link moves focus to `#main-content`.
   - **Tablet (`768×1024`) & Mobile (`375×812`):** Confirm desktop rail hides, Topbar hamburger trigger (`aria-expanded`, `aria-controls="mobile-nav-drawer"`) opens mobile drawer (`272px`, max `85vw`), initial focus lands inside drawer, `Tab` / `Shift+Tab` stays trapped inside drawer, `Escape` and backdrop click dismiss the drawer and restore focus to the hamburger button, clicking a nav link closes the drawer, and resizing viewport above `1024px` auto-closes the drawer. Verify zero horizontal page overflow across `/dashboard`, `/leads`, `/settings`, `/login`, `/register`, and `/nonexistent-test`.

4. **Localization & Directionality (EN LTR / AR RTL)**
   - Switch EN → AR via `LanguageSwitcher` on `/login`, `/dashboard`, `/leads`, and `/settings`: confirm `<html lang="ar" dir="rtl">` updates immediately, current path and session remain intact, Tajawal webfont renders, sidebar anchors to the physical right (`start-0`, `border-e`), breadcrumb chevrons flip (`rtl:rotate-180`), and 404 page (`/nonexistent-phase2-test`) shows Arabic copy (`الصفحة غير موجودة`).
   - Switch AR → EN: confirm `<html lang="en" dir="ltr">`, Inter font, left-anchored sidebar, and `Page not found` 404 copy.

---

## 5. Authentication & Session Verification

- **Static & SSR Verification (`PASS`):**
  - `apps/web/middleware.ts` redirects unauthenticated requests without `sb-*-auth-token` or `demo-session` cookies with HTTP `307` → `/login?from=<encoded-path>` (verified on `/dashboard`, `/leads`, `/pipeline`, `/projects`, `/buildings`, `/settings`).
  - Public `/login` and `/register` return HTTP `200` unauthenticated.
  - All `24/24` `(app)` routes return HTTP `200` SSR when `Cookie: demo-session=true` is supplied.
- **Interactive Browser Auth Verification (`BLOCKED`):** Live login/register submission, Supabase token refresh on HTTP `401`, and logout cookie clearing require a live browser + configured Supabase project.

---

## 6. RBAC Verification

- **Parity Verification (`PASS`):** Programmatic comparison of `apps/api/src/lib/rbac.ts` (`can`) vs `apps/web/lib/rbac.ts` (`can`) across all `8` roles × `26` resources × `5` actions (`create`, `read`, `update`, `delete`, `manage`) yielded **`1,040` checks, `0` mismatches**.
- **Interactive Role Verification (`BLOCKED`):** Multi-role browser navigation verification across the 8 roles requires live authenticated test accounts/browser automation.

---

## 7. Responsive Behavior Verification

- **Code & Accessibility Structure (`PASS` statically):** `Sidebar` implements `244px`/`68px` desktop rail + `@radix-ui/react-dialog` mobile drawer with focus trap, `Dialog.Title`, Escape/backdrop close, route-change auto-close, and desktop resize cleanup; `PageContainer` applies `p-4 sm:p-6`; `Topbar` truncates breadcrumbs cleanly to avoid single-row wrapping.
- **Interactive Viewport / Keyboard QA (`BLOCKED`):** Live rendering across `1440px`, `768px`, and `375px` viewports and physical Tab-order inspection require browser automation/manual browser run.

---

## 8. Arabic/English & RTL Verification

- **SSR Localization & Directionality (`PASS`):**
  - `/login` and `/register` render `<html lang="en" dir="ltr">` with `locale=en`, `<html lang="ar" dir="rtl">` with `locale=ar`, and safely fall back to `<html lang="en" dir="ltr">` for unsupported `locale=fr`.
  - `/nonexistent-phase2-test` returns HTTP `404` rendered by `apps/web/app/not-found.tsx` with `Page not found` in EN and `الصفحة غير موجودة` in AR.
- **i18n Key Parity (`PASS`):** `370` keys in `apps/web/i18n/en.json` match `370` keys in `apps/web/i18n/ar.json` (`0` missing in either locale).
- **Physical CSS Directional Audit (`PASS`):** `0` physical directional Tailwind classes (`ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right`, `border-l*`, `border-r*`, `rounded-l*`, `rounded-r*`) across all `13` audited shell, auth, error, and 404 files.
- **Live Client Toggle QA (`BLOCKED`):** Client-side cookie update + `router.refresh()` verification requires a live browser.

---

## 9. Production API `503` Investigation & Findings

### Symptom
During local production smoke testing (`NODE_ENV=production` via `next start` proxying `/api/v1/[...path]`), calling `/api/v1/auth/me` returned:
```json
HTTP 503
{"error":"Rate limiting service unavailable"}
```

### Root Cause
1. In `apps/api/src/main.ts`, the server registers the global Fastify `onRequest` rate-limit hook via `registerRateLimitHook(fastify, getRatelimiter)`.
2. `getRatelimiter()` (`apps/api/src/lib/upstash.ts:43–59`) calls `getUpstashRedis()` (`upstash.ts:21–36`), which returns `null` if `UPSTASH_REDIS_REST_URL` or `UPSTASH_REDIS_REST_TOKEN` is missing, empty, placeholder (`<...>` / `your-`), or non-HTTPS.
3. In `apps/api/src/lib/rate-limit.ts:17–41`:
   - Only `/health` bypasses rate limiting (`if (request.url.split('?')[0] === '/health') return`).
   - Outside production (`NODE_ENV !== 'production'`), missing Redis logs a warning and **fails open** so local development works without Upstash.
   - In production (`NODE_ENV === 'production'`), missing `limiter` (`!limiter`) or Redis errors intentionally **fail closed** with HTTP `503` (`{ error: 'Rate limiting service unavailable' }`).
4. This behavior is explicitly tested and locked in by all `7` unit tests in `apps/api/src/lib/__tests__/rate-limit.test.ts` (which verify `503` when limiter is `null` or throws in `production`, `200` on `/health`, and fail-open `200` in `development`/`test`).

### Assessment & Required Production Configuration
- **Intentional Security Behavior:** **YES.** Fail-closed rate limiting in production prevents unthrottled brute-force and abuse on auth and API endpoints if distributed Redis is misconfigured.
- **No Code Change Applied:** Rate limiting and production security posture were **NOT** bypassed or weakened.
- **Required Environment Variables for Production (`/api/v1/*`):**
  - `UPSTASH_REDIS_REST_URL` (valid `https://<endpoint>.upstash.io`)
  - `UPSTASH_REDIS_REST_TOKEN` (valid Upstash REST token)
  - Note: `.env.example` lists both variables, and `apps/api/src/main.ts` logs a startup warning whenever they are absent in production.

---

## 10. Regression Test Results

| Check | Status | Exact Command & Evidence |
|---|---|---|
| API build | **PASS** | `corepack pnpm --filter api run build` — Prisma Client v5.22.0 generated + `tsc -p tsconfig.json` exited `0` |
| API TypeScript | **PASS** | `./apps/api/node_modules/.bin/tsc -p apps/api/tsconfig.json --noEmit` — exited `0` |
| API unit tests | **PASS** | `corepack pnpm --filter api run test:unit` — `src/lib/__tests__/rate-limit.test.ts`: `1` test file passed, `7/7` tests passed |
| Web production build | **PASS** | `env NODE_ENV=production bun run --cwd apps/web next build --no-lint` — exited `0`; `36` app routes, `30/30` static pages, `87.2 kB` shared First Load JS, `26.8 kB` middleware |
| Web TypeScript | **PASS** | `./apps/web/node_modules/.bin/tsc -p apps/web/tsconfig.json --noEmit` (run after build generated `.next/types/`) — exited `0` |
| ESLint check | **BLOCKED** | No `.eslintrc*` in root or `apps/web/`; plain `next lint` / `next build` without `--no-lint` prompts interactively *(pre-existing repo gap; not created without approval)* |
| RBAC parity check | **PASS** | `1,040/1,040` (`8` roles × `26` resources × `5` actions) matched between API & Web (`0` mismatches) |
| i18n parity check | **PASS** | `370` EN keys / `370` AR keys (`0` missing keys) |
| Route coverage & physical CSS audit | **PASS** | `23/23` `NAV_GROUPS` routes exist on disk (`0` missing); `0` physical directional classes across `13` shell/auth/error/404 files |
| Production HTTP smoke test (`next start apps/web -p 3011`) | **PASS** | Public `/login` & `/register` HTTP `200` (EN `dir="ltr"`, AR `dir="rtl"`, `fr` fallback `dir="ltr"`); 6 protected routes unauthenticated HTTP `307` → `/login?from=...`; all `24/24` `(app)` routes HTTP `200` with `demo-session=true`; `/nonexistent-phase2-test` HTTP `404` rendered `Page not found` (EN) and `الصفحة غير موجودة` (AR); `/api/v1/auth/me` returned expected `503` without Upstash env vars |
| Git branch creation (`feat/phase-2-application-shell`) | **BLOCKED** | `.git` directory absent in container |
| Live interactive browser QA | **BLOCKED** | No Playwright / headless browser binary installed; sandbox root `package.json` invokes `pnpm` directly while container exposes `corepack pnpm` |

---

## 11. Known Limitations & Remaining Blockers

1. **Missing `.git` Metadata in Sandbox Container (Blocker):** `feat/phase-2-application-shell` cannot be created or verified locally without a real `.git` checkout.
2. **No Browser Automation Available (Blocker):** Live DOM, console error, focus-trap, viewport-resize, role click-through, and live auth-refresh testing remain unexecuted in a real browser.
3. **Missing ESLint Config (`apps/web/.eslintrc*`):** Prevents non-interactive `next lint` until an approved ESLint config is added.
4. **Package Manager PATH Mismatch in Container:** Root `package.json` scripts invoke `pnpm`, whereas the container exposes `corepack pnpm` (`pnpm` is not on `PATH`), blocking automated port-3000 dev server startup in this sandbox.
5. **Pre-existing Auth Payload Gap:** `apps/api/src/modules/auth/auth.service.ts` (`/api/v1/auth/me`) does not return `organization.currency` (documented in Phase 1; preserved for Phase 3+).

---

## 12. Preservation Confirmation

Confirmed **unmodified**:
- `apps/api/*` (including `rate-limit.ts`, `upstash.ts`, `main.ts`, `rbac.ts`, `authenticate.ts`, and all 24 API modules)
- Prisma schema & migrations
- Supabase RLS policies & auth helper contracts (`apps/web/middleware.ts`, `apps/web/lib/auth.ts`, `apps/web/lib/api.ts`, `apps/web/stores/auth.store.ts`)
- Deployment & Vercel configurations (`vercel.json`, Dockerfiles, root/app `package.json`, `bun.lock`)

---

## 13. Phase 2 Readiness Decision

**Status: NOT YET READY FOR HUMAN REVIEW**

Phase 2 UI, RBAC parity, i18n parity, SSR/redirect behavior, builds, and unit tests pass cleanly, and the production API `503` behavior is confirmed to be intentional fail-closed security waiting on production Upstash credentials. However, final Phase 2 acceptance requires executing the finalization checks inside a real Git checkout of `pagecraftstudio/Realestate` on branch **`feat/phase-2-application-shell`** and completing the **Manual Browser QA Checklist (Section 4)** with Supabase & Upstash environment variables configured before opening the PR for review or starting Phase 3.
