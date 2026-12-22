# ABLAJ — Phase 2 Implementation Report
## Application Shell, Navigation & Auth Experience

**Product:** ABLAJ (أبلج) — Real Estate Operating System  
**Developer:** MALAKY Studio  
**Repository:** `pagecraftstudio/Realestate`  
**Phase:** Phase 2 — Application Shell, Navigation & Auth Experience  
**Requested baseline:** `8e6888904423730edebde757ff8acf9af9fb0d35` (`main`)

---

## 1. Executive Summary
Phase 2 transformed the legacy `RE CRM` chrome into a unified, accessible, bilingual (EN LTR / AR RTL) ABLAJ application shell and authentication experience — without modifying backend APIs, Prisma schemas, authentication/session security logic, or existing module business workflows.

Key deliverables completed:
- Unified authenticated shell (`AppLayout`, `Sidebar`, `Topbar`, `AuthGuard`, `ShellProvider`, `AppError`).
- Single canonical grouped navigation configuration (`apps/web/lib/navigation.ts`) strictly aligned with a read-only frontend mirror of the backend RBAC matrix (`apps/web/lib/rbac.ts`), eliminating 1,040 potential role-visibility mismatches.
- Working EN ↔ AR language switcher (`LanguageSwitcher`) integrated with the existing cookie-based `next-intl` architecture, preserving route, query params, and authenticated session.
- Full RTL/LTR mirroring using logical CSS properties and directional icon mirroring across all Phase 2 shell and auth files (0 physical directional classes remaining).
- Restrained, minimal ABLAJ brand mark (`BrandMark`) and architectural split authentication layout (`(auth)/layout.tsx`, `login/page.tsx`, `register/page.tsx`).
- Honest removal of the fake notification bell/dot placeholder and the dead `#` forgot-password link.
- Reusable `PageHeader`, `Breadcrumbs`, and `PageContainer` primitives ready for progressive Phase 3 adoption.

---

## 2. Environment & Git Status Disclosure
- **Git repository absent:** `.git` is not present inside this workspace container (`git status` reports `not a git repository`). Therefore commit `8e6888904423730edebde757ff8acf9af9fb0d35` could not be verified via git CLI and branch `feature/ablaj-phase-2-app-shell` could not be checked out inside this sandbox.
- **Transient container rollback recovered:** During verification, calling the platform's root `compile_applet`/`lint_applet` tools (which failed with `error: Script not found "build"` / `"lint"` because workspace scripts live under `apps/web`) caused a container reset that reverted the working tree to the prior snapshot. All Phase 2 files were cleanly re-applied and verified directly afterward.

---

## 3. Complete Inventory of Files Created & Modified

### Created
| File | Purpose |
|---|---|
| `ABLAJ_PHASE_2_AUDIT.md` | Pre-implementation audit answering all 10 architecture, RBAC, i18n, RTL, and auth questions |
| `apps/web/lib/rbac.ts` | Read-only frontend mirror of `apps/api/src/lib/rbac.ts` (`can`, `canAny`, types) |
| `apps/web/lib/navigation.ts` | Single grouped navigation config (23 top-level routes) & breadcrumb helpers |
| `apps/web/components/shared/brand-mark.tsx` | Minimal geometric ABLAJ architectural SVG mark + bilingual `ABLAJ` / `أبلج` wordmark |
| `apps/web/components/shared/language-switcher.tsx` | Cookie-backed EN ↔ AR switcher updating `lang`/`dir` + `router.refresh()` |
| `apps/web/components/shared/shell-provider.tsx` | Mobile drawer open state (auto-close on route/Escape) & persisted desktop rail collapse state |
| `apps/web/components/shared/page-header.tsx` | Reusable `PageHeader`, `Breadcrumbs`, and `PageContainer` layout primitives |
| `apps/web/app/(app)/error.tsx` | Localized shell-level error boundary with retry & dashboard recovery |
| `ABLAJ_PHASE_2_IMPLEMENTATION_REPORT.md` | This implementation report |

### Modified
| File | Summary of Changes |
|---|---|
| `apps/web/i18n/request.ts` | Strictly validate `locale` cookie against `['en', 'ar']`, falling back to `'en'` |
| `apps/web/i18n/en.json` | Added `shell`, expanded `nav` (`propertyMatching`, `buildings`, `contracts`, `marketing`, `groups.*`), expanded `auth` |
| `apps/web/i18n/ar.json` | Added matching Arabic keys with 100% key parity (368/368) |
| `apps/web/app/layout.tsx` | Updated HTML `<title>` / `template` / `description` from `RE CRM` to `ABLAJ` |
| `apps/web/app/globals.css` | Refined `.sidebar-item` / `.sidebar-item-active` states, `focus-visible` ring, and `prefers-reduced-motion` |
| `apps/web/app/(app)/layout.tsx` | Added `TooltipProvider`, `ShellProvider`, skip-to-content link, `<main id="main-content">`, `PageContainer` |
| `apps/web/components/shared/sidebar.tsx` | Deep Indigo rail, `BrandMark`, org banner (when provided by `/auth/me`), RBAC-filtered groups, collapsed tooltips (RTL-aware `side`), responsive mobile slide-over drawer, `aria-current="page"` |
| `apps/web/components/shared/topbar.tsx` | Mobile menu trigger, localized RTL-mirrored `Breadcrumbs`, `LanguageSwitcher`, hydration-safe theme toggle with `aria-label`, Radix `DropdownMenu` user menu, removed fake notification bell/dot |
| `apps/web/components/shared/auth-guard.tsx` | Replaced `RE` indigo bounce dots with calm `BrandMark` + accessible `Spinner` loading state (`role="status"`) |
| `apps/web/app/(auth)/layout.tsx` | Minimal Warm Ivory / Deep Indigo split layout, subtle architectural hairline grid, `BrandMark`, `LanguageSwitcher`, RTL-safe layout |
| `apps/web/app/(auth)/login/page.tsx` | Composed Phase 1 `FormField`/`Input`/`Label`/`Button`/`Alert`, localized copy, password visibility toggle (no duplicate DOM `id`), honest forgot-password note replacing dead `href="#"`, preserved `react-hook-form` + `zod` + `login()` + `defaultValues` demo login |
| `apps/web/app/(auth)/register/page.tsx` | Composed Phase 1 primitives, localized copy, password toggle, RTL-safe workspace slug field (removed legacy `.recrm.io` suffix), preserved `react-hook-form` + `zod` + `registerOrg()` + auto-slug behavior |

---

## 4. Application Shell Architecture
- `AppLayout` (`apps/web/app/(app)/layout.tsx`) wraps children with `AuthGuard → TooltipProvider → ShellProvider`.
- A keyboard skip link (`#main-content`) appears on focus at the start edge in both LTR and RTL.
- Desktop (`lg+`) displays a collapsible Deep Indigo rail (`244px` expanded / `68px` collapsed, persisted in `localStorage` under `ablaj.shell.sidebarCollapsed`).
- Tablet & mobile (`< lg`) hide the permanent rail and provide a slide-over drawer (`role="dialog"`, `aria-modal="true"`) triggered from the Topbar, closing on backdrop click, close button, `Escape`, or route navigation.
- Content sits inside `<main id="main-content">` wrapped with `PageContainer` (`p-4 sm:p-6`, `max-w-screen-2xl`).
- Shell-level runtime failures inside `(app)` are caught by `apps/web/app/(app)/error.tsx` with localized retry and dashboard navigation.

---

## 5. Navigation Architecture & Route Coverage
All 23 top-level application routes are organized into 7 logical groups inside `apps/web/lib/navigation.ts`:
1. **Overview:** Dashboard, Analytics
2. **Sales & CRM:** Leads, Customers, Pipeline, Viewings, Offers, Reservations, Deals, Contracts
3. **Inventory:** Projects, Units, Property Matching
4. **Finance:** Payments, Installments, Commissions
5. **Operations:** Tasks, Calendar, Communications
6. **Marketing:** Marketing, Reports
7. **Administration:** Team, Settings

`buildings` remains a nested route directory under `apps/web/app/(app)/buildings` and is mapped in `ROUTE_LABEL_KEYS` for accurate breadcrumb localization without cluttering the rail. Automated check confirmed **0 missing route directories** out of 23 links.

---

## 6. Role-Aware Visibility & Backend RBAC Alignment
- Frontend navigation visibility now derives solely from `apps/web/lib/rbac.ts`, a read-only mirror of `apps/api/src/lib/rbac.ts`.
- Verified **1,040/1,040** `(role × resource × action)` combinations match the backend matrix with **0 mismatches**.
- Backend route-level guards were also inspected:
  - `property-matching` enforces `units:read`.
  - `commissions` enforces `commissions:manage`.
  - `calendar` consumes `useViewings` + `useTasks` (`anyOf: [viewings:read, tasks:read]`).
- **Flagged for future backend review (not altered in Phase 2):** `SALES_MANAGER` and `SALES_AGENT` currently lack `projects:read` / `units:read` in `apps/api/src/lib/rbac.ts`. The UI honestly hides Inventory/Property Matching links for those roles so users never encounter dead 403 pages.

---

## 7. Topbar Refinement & Notifications Decision
- Removed the hardcoded unread dot placeholder and unbacked bell button.
- Although backend `/api/v1/notifications` routes exist (`apps/api/src/main.ts:196`) and are reachable via `apps/web/app/api/v1/[...path]/route.ts`, `apps/web/lib/api.ts` intercepts any HTTP `401` by attempting session refresh and redirecting to `/login` on failure. Firing an unguarded background notifications query from the global shell would risk logging out demo or degraded sessions on every page load.
- Real controls retained in Topbar: mobile drawer trigger (`lg:hidden`), localized RTL-safe breadcrumbs, `LanguageSwitcher`, hydration-safe theme toggle with explicit `aria-label`, and Radix `DropdownMenu` account menu showing name, email, localized role, organization name (when present in `/auth/me`), RBAC-gated Settings link, and Sign out (`logout()`).

---

## 8. RTL / LTR & Bilingual Localization
- `apps/web/i18n/request.ts` now validates the `locale` cookie strictly against `['en', 'ar']`, preventing invalid dynamic imports (`Cookie: locale=fr` safely falls back to `lang="en" dir="ltr"`).
- `en.json` and `ar.json` share exact key parity (**368 keys each, 0 mismatches**).
- `LanguageSwitcher` writes the `locale` cookie (`path=/`, `max-age=31536000`, `SameSite=Lax`), updates `document.documentElement.lang` and `dir` immediately, and calls `router.refresh()` without losing route, query parameters, or session.
- **Physical CSS audit:** `0` physical directional classes (`ml-*`, `mr-*`, `pl-*`, `pr-*`, `border-l*`, `border-r*`, `rounded-l*`, `rounded-r*`, `text-left`, `text-right`, `left-<n>`, `right-<n>`) across all 11 Phase 2 shell and auth files.
- Directional chevrons (`ChevronLeft`, `ChevronRight`) use `rtl:rotate-180`; collapsed sidebar tooltips flip `side` (`left` in AR, `right` in EN).
- Typography preserves Phase 1 official fonts: `Inter` first in LTR, `Tajawal` first in RTL.

---

## 9. Auth Experience Redesign
- `(auth)/layout.tsx`: Calm Warm Ivory / Deep Indigo split screen on desktop with subtle architectural hairline grid, `BrandMark`, localized tagline/statement, and `LanguageSwitcher`. Fully theme-aware for light and dark modes.
- `login/page.tsx`: Composed Phase 1 `FormField`, `Input`, `Label`, `Button`, `Alert`. Added accessible password visibility toggle (`aria-pressed`, distinct labels, unique DOM `id`). Replaced dead `<a href="#">Forgot password?</a>` link with honest admin-reset guidance (`forgotPasswordNote`). Wrapped `useSearchParams()` in `<Suspense>` for clean Next.js App Router rendering. Preserved `react-hook-form`, `zod`, `login()`, redirect handling, and demo `defaultValues` verbatim.
- `register/page.tsx`: Same primitive composition and accessibility polish. Replaced legacy `.recrm.io` suffix with clean monospace workspace slug field (`dir="ltr"`). Preserved `react-hook-form`, `zod`, auto-slug generation, and `registerOrg()` verbatim.

---

## 10. Visual System & Anti-Clutter Alignment
- Official ABLAJ palette strictly enforced via semantic CSS variables (`bg-background`, `bg-surface`, `bg-sidebar`, `text-foreground`, `text-muted-foreground`, `border-border`).
- Zero `bg-indigo-*` / `text-indigo-*` / `slate-*` legacy classes remain in shell or auth files.
- Zero decorative pulsing dots, zero thick left-border accent stripes, zero unbacked placeholder controls, zero nested card-in-card chrome.

---

## 11. Accessibility Improvements
- Skip-to-main-content link targeting `#main-content`.
- Landmark elements: `<aside>`, `<nav aria-label>`, `<header>`, `<main id="main-content">`, grouped `<section aria-labelledby>`.
- Active route marked with `aria-current="page"`.
- Collapsed rail items expose `aria-label` and Radix `Tooltip`.
- Mobile drawer implements `role="dialog"`, `aria-modal="true"`, backdrop click close, close button label, and `Escape` dismissal.
- Theme toggle, language switcher, password toggles, and account menu trigger all expose clear localized `aria-label`s and visible `focus-visible` rings.
- Password inputs use unique DOM IDs bound directly to `<Label htmlFor>`, `aria-invalid`, and `aria-describedby` (`role="alert"` on errors).
- `prefers-reduced-motion: reduce` safeguard added in `globals.css`.

---

## 12. Responsive Behavior
- **Desktop (`>= 1024px`):** Split auth screen; collapsible sidebar rail (`244px` ↔ `68px`); full user name/role in Topbar.
- **Tablet (`768px–1023px`):** Drawer navigation triggered from Topbar; balanced `p-4 sm:p-6` padding; single-row Topbar actions.
- **Mobile (`< 768px`):** Slide-over drawer (`max-w-[85vw]`); compact Topbar with hamburger, truncated breadcrumb, language switcher, theme toggle, and avatar menu; stacked auth form column with brand mark in header.

---

## 13. Verification Results (Exact Commands & Outcomes)
| Check | Result |
|---|---|
| `./apps/web/node_modules/.bin/tsc -p apps/web/tsconfig.json --noEmit` | **Exit 0 (`TYPECHECK_OK`)** |
| RBAC parity check (`apps/api/src/lib/rbac.ts` vs `apps/web/lib/rbac.ts`) | **Exit 0 — 1,040 checks, 0 mismatches** |
| i18n key parity check (`en.json` vs `ar.json`) | **Exit 0 — EN: 368, AR: 368, 0 missing** |
| Nav route check vs `apps/web/app/(app)/*` | **Exit 0 — 23 nav routes, 24 dirs, 0 missing** |
| Stray encoded dir check (`apps/web/app`) | **Clean — `['(app)', '(auth)', 'api', 'globals.css', 'layout.tsx', 'page.tsx']`** |
| Physical directional CSS scan (11 Phase 2 files) | **Exit 0 — 0 issues** |
| Backend file timestamp check (`apps/api/src/lib/rbac.ts`) | **Untouched (`12:48:36` container boot)** |
| SSR `GET /login` (default EN) | **HTTP 200 — `<html lang="en" dir="ltr">`, `<title>ABLAJ — Real Estate Operating System</title>`** |
| SSR `GET /login` (`Cookie: locale=ar`) | **HTTP 200 — `<html lang="ar" dir="rtl">`, Arabic copy rendered (`مرحباً بعودتك`, `تسجيل الدخول`, `أبلج`)** |
| SSR `GET /login` (`Cookie: locale=fr`, invalid) | **HTTP 200 — safely fell back to `<html lang="en" dir="ltr">`** |
| SSR `GET /register` | **HTTP 200 — `Create organization`, no `recrm.io`** |
| SSR `GET /dashboard` (`Cookie: demo-session=true`) | **HTTP 200 — `Loading workspace`, `Skip to main content`, no `RE CRM`** |
| `apps/web` ESLint config check | **Blocked (pre-existing) — no `apps/web/.eslintrc*` file exists; none created per standing rule** |
| Root `compile_applet` / `lint_applet` | **Failed (`Script not found "build"` / `"lint"`) because root `package.json` uses workspaces; also note `next build` was not executed directly over the active dev server's `.next` directory** |

| Route smoke checks (`/login`, `/register`, `/dashboard`, `/leads`, `/pipeline`, `/projects`, `/settings`) | **All HTTP 200** |

---

## 14. Security & Scope Compliance
- Backend source (`apps/api/src/*`), Prisma schema/migrations, Supabase policies, JWT/middleware (`apps/web/middleware.ts`), auth logic (`apps/web/lib/auth.ts`), API client (`apps/web/lib/api.ts`), and environment variables were **not modified**.
- Zero new npm dependencies added.
- Zero `.eslintrc*` files created.
- Zero individual module page redesigns started (Phase 3 scope preserved).

---

## 15. Known Pre-Existing & Tracked Issues (Not Silently Fixed)
1. `organization.currency` missing from `GET /api/v1/auth/me` (Phase 1.1).
2. `/api/v1/settings/org` unrouted on backend (Phase 1.1).
3. Organization currency UI integration incomplete (Phase 1.1).
4. `use-pipeline.ts` sends `limit: 200` against backend `.max(100)` (Phase 1.1).
5. `PipelineBoard` HTML5 DnD lacks full keyboard accessibility (Phase 1.1).
6. Missing `apps/web/.eslintrc*` configuration (Phase 1.1).
7. `SALES_MANAGER` / `SALES_AGENT` inventory (`projects`, `units`, `property-matching`) read access absent in backend `rbac.ts`.
8. `apps/web/lib/api.ts` redirects globally on 401 — blocks safe background polling (e.g., `/api/v1/notifications`) inside the shell while demo sessions exist.
9. `apps/web/lib/auth.ts` omits `organization?` on its exported `AuthUser` interface (shell uses a local extended interface safely).

---

## 16. Phase 3 Readiness
The application shell, RBAC-aligned navigation, RTL/LTR localization foundation, reusable `PageHeader` / `Breadcrumbs` / `PageContainer` primitives, and authentication experience are ready for Phase 3 (Dashboard & core module page modernization).
