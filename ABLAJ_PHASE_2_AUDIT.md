# ABLAJ — Phase 2: Pre-Implementation Audit

**Product:** ABLAJ (أبلج) — Real Estate Operating System (MALAKY Studio)  
**Repository:** `pagecraftstudio/Realestate`  
**Phase:** Phase 2 — Application Shell, Navigation & Auth Experience  
**Requested baseline:** `8e6888904423730edebde757ff8acf9af9fb0d35` (`main`)

> **Environment note (Git):** `.git` is not present inside this workspace container (`git status` reports `not a git repository`), so commit hash `8e6888904423730edebde757ff8acf9af9fb0d35` could not be verified programmatically and branch `feature/ablaj-phase-2-app-shell` could not be created via git inside this sandbox. All edits are strictly scoped to Phase 2 frontend files and documented transparently.

---

## 1. Existing Shell & Architecture Inventory (10 Audit Questions)

### 1.1 Shell Owner
`apps/web/app/(app)/layout.tsx` owns the authenticated application shell. It renders:
- `<AuthGuard>` wrapping the entire shell
- `<div className="flex h-screen bg-background overflow-hidden">`
- `<Sidebar />`
- `<Topbar />`
- `<main className="flex-1 overflow-y-auto"><div className="p-6 max-w-screen-2xl mx-auto animate-fade-in">{children}</div></main>`

There is no `apps/web/components/layout/` directory; all shell components live in `apps/web/components/shared/`.

### 1.2 Navigation Items & Route Mapping
Navigation items are hardcoded in `NAV_GROUPS` inside `apps/web/components/shared/sidebar.tsx` (no separate navigation module). There are **24 route subdirectories** under `apps/web/app/(app)/`:

| Route | Directory Exists | In Old Sidebar | Notes |
|---|---|---|---|
| `/dashboard` | Yes | Yes | Overview |
| `/analytics` | Yes | Yes | Analytics |
| `/leads` | Yes | Yes | Sales |
| `/customers` | Yes | Yes | Sales |
| `/pipeline` | Yes | Yes | Sales |
| `/property-matching` | Yes | Yes | Backend enforces `units:read` |
| `/viewings` | Yes | Yes | Sales |
| `/offers` | Yes | Yes | Sales |
| `/reservations` | Yes | Yes | Sales |
| `/deals` | Yes | Yes | Sales |
| `/contracts` | Yes | Yes | Sales / Legal |
| `/payments` | Yes | Yes | Finance |
| `/installments` | Yes | Yes | Finance |
| `/commissions` | Yes | Yes | Backend enforces `commissions:manage` |
| `/projects` | Yes | Yes | Inventory |
| `/buildings` | Yes | No | Nested resource route under Projects (kept out of top-level rail; mapped in breadcrumbs) |
| `/units` | Yes | Yes | Inventory |
| `/tasks` | Yes | Yes | Operations / Work |
| `/calendar` | Yes | Yes | Consumes `useViewings` + `useTasks` |
| `/communication` | Yes | Yes | Operations / Work |
| `/marketing` | Yes | Yes | Marketing (`campaigns`) |
| `/reports` | Yes | Yes | Analytics (`analytics:read`) |
| `/team` | Yes | Yes | Admin (`users:read`) |
| `/settings` | Yes | Yes | Admin (`settings:read`) |

### 1.3 Roles, RBAC Source of Truth & Discrepancies
The canonical backend permission matrix lives in `apps/api/src/lib/rbac.ts` (`Resource` × `Action`, 8 roles: `SUPER_ADMIN`, `COMPANY_ADMIN`, `SALES_MANAGER`, `SALES_AGENT`, `MARKETING_MANAGER`, `ACCOUNTANT`, `PROPERTY_MANAGER`, `VIEWER`).

**Discrepancies found in old `sidebar.tsx`:**
1. Ad-hoc `roles: string[]` arrays were duplicated in `sidebar.tsx` instead of deriving from `rbac.ts`.
2. `SUPER_ADMIN` only holds `orgs`, `users`, `settings`, `audit-logs`, `analytics` in backend `rbac.ts`, yet old sidebar showed every sales, finance, property, and operations route (which would 403).
3. `SALES_MANAGER` does **not** hold `projects`, `units`, `payments`, `installments`, or `commissions` in backend `rbac.ts`, yet old sidebar displayed all five.
4. `MARKETING_MANAGER` only holds `leads:read`, `campaigns:manage`, `analytics:read`, `communications:read`, yet old sidebar displayed un-gated sales, tasks, calendar, reservations, and contracts links.
5. `ACCOUNTANT` does **not** hold `leads`, `viewings`, `offers`, `reservations`, `tasks`, `calendar`, or `communications`, yet old sidebar showed them.
6. `PROPERTY_MANAGER` only holds `projects`, `buildings`, `floors`, `units`, `documents`, yet old sidebar showed sales, tasks, calendar, and communications.
7. `VIEWER` holds `read` on `leads`, `customers`, `projects`, `buildings`, `floors`, `units`, `viewings`, `offers`, `deals`, `analytics`, yet old sidebar hid `projects`, `units`, and `analytics` while exposing `reservations`, `contracts`, `tasks`, `calendar`, and `communication`.
8. `apps/api/src/modules/property-matching/property-matching.routes.ts` enforces `requirePermission('units', 'read')`.
9. `apps/api/src/modules/commissions/commissions.routes.ts` enforces `requirePermission('commissions', 'manage')`.

**Phase 2 fix:** Create a read-only frontend mirror `apps/web/lib/rbac.ts` matching `apps/api/src/lib/rbac.ts` verbatim (no backend changes), and drive `apps/web/lib/navigation.ts` via explicit `{ resource, action }` / `anyOf` checks. Flag the `SALES_MANAGER`/`SALES_AGENT` inventory visibility question for future backend review rather than altering backend RBAC.

### 1.4 Current Locale Architecture
- `apps/web/i18n/request.ts` reads `cookies().get('locale')?.value` and dynamically imports `./${locale}.json`.
- **Minor defect found:** `request.ts` does not validate that the cookie value is in `locales` (`['en', 'ar']`), so an unexpected cookie value would attempt an invalid import. Fix in Phase 2 by strictly validating against `locales` and falling back to `defaultLocale` (`'en'`).
- Wired via `createNextIntlPlugin('./i18n/request.ts')` in `apps/web/next.config.mjs`.
- `apps/web/app/layout.tsx` calls `getLocale()` / `getMessages()` and wraps with `<NextIntlClientProvider messages={messages}>`.
- **Coverage gap:** Prior to Phase 2, zero UI components invoked `useTranslations`, and `nav` was missing `marketing`, `contracts`, `propertyMatching`, `buildings`, group labels, breadcrumb helpers, and shell accessibility labels.

### 1.5 RTL / LTR Direction Handling
- `apps/web/app/layout.tsx` sets `<html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'}>`.
- `apps/web/app/globals.css` switches font priority cleanly: `[dir="ltr"]` puts `Inter` first; `[dir="rtl"]` puts `Tajawal` first.
- **Physical CSS defects in old shell & auth files:**
  - `sidebar.tsx`: `border-r`, `ml-2.5`, un-mirrored `ChevronLeft`/`ChevronRight`.
  - `topbar.tsx`: `right-1.5`, `ml-1 pl-2 border-l`, un-mirrored `ChevronRight` in breadcrumbs.
  - `(auth)/layout.tsx`: `left-8`.
  - `(auth)/register/page.tsx`: `rounded-l-lg border-l`, `border-r rounded-r-lg`.

### 1.6 Language Switcher
**Did not exist.** Phase 2 introduces `apps/web/components/shared/language-switcher.tsx`, which:
- Writes `locale=en|ar; path=/; max-age=31536000; SameSite=Lax`
- Updates `document.documentElement.lang` and `document.documentElement.dir` immediately
- Calls `router.refresh()` so Server Components (`RootLayout`, `next-intl` messages) re-render in place without losing route, query parameters, or authenticated session.

### 1.7 Authentication Flow & Routes
- `apps/web/middleware.ts` checks for a cookie matching `/^sb-.+-auth-token$/` or `demo-session`. Public paths: `/login`, `/register`, `/api/`.
- Existing auth routes: `apps/web/app/(auth)/login/page.tsx` and `apps/web/app/(auth)/register/page.tsx` only. **No forgot-password, reset-password, or invite-accept routes exist.**
- `apps/web/components/shared/auth-guard.tsx` runs `getMe()` inside `useEffect`, populates Zustand `useAuthStore`, and redirects to `/login` on error.
- **Legacy defects in auth UI (no security logic changes allowed):**
  - `apps/web/app/layout.tsx` still displays `RE CRM — Real Estate Sales OS`.
  - `(auth)/layout.tsx` uses heavy slate/indigo gradient and `RE CRM` badge.
  - `login/page.tsx` contains a dead `<a href="#">Forgot password?</a>` link and raw unstyled `bg-white/[0.06]` inputs. It pre-fills demo credentials (`admin@demo-prestige.com` / `Demo@1234`) matching `lib/auth.ts` demo fallback — preserved verbatim so existing demo login behavior does not regress.
  - `register/page.tsx` displays legacy `.recrm.io` suffix and physical border classes.

### 1.8 User & Organization Data
- Backend `GET /api/v1/auth/me` (`apps/api/src/modules/auth/auth.service.ts`) returns `{ id, email, role, organizationId, emailVerified, lastLoginAt, profile: { firstName, lastName, phone, avatarUrl }, organization: { id, name, slug, plan } }`.
- Frontend `AuthUser` in `apps/web/lib/auth.ts` does not type `organization?` (and backend does not return `organization.currency` — tracked in Phase 1.1).
- Phase 2 reads `organization?.name` / `plan` safely via a local extended interface without modifying `lib/auth.ts` or backend responses.

### 1.9 Topbar Controls & Notifications Check
- Old `topbar.tsx` had:
  - A fake notification bell with a hardcoded indigo unread dot placeholder (no notifications hook exists in `apps/web/lib/hooks/`).
  - Backend `/api/v1/notifications` routes **are** mounted (`apps/api/src/main.ts:196`) via the catch-all proxy `apps/web/app/api/v1/[...path]/route.ts`.
  - **Safety finding:** `apps/web/lib/api.ts` intercepts any HTTP `401` by attempting Supabase session refresh and, on failure, calling `signOut()` + `window.location.href = '/login'`. Firing an unguarded background `/api/v1/notifications` query from the global Topbar would risk logging out demo/offline sessions on every route load.
  - **Decision:** Remove the fake notification bell and hardcoded dot completely rather than showing placeholder UI or introducing unguarded background requests. Document `/api/v1/notifications` availability for Phase 3 dedicated notifications integration.
- Old `topbar.tsx` had a theme toggle with no `aria-label`, no dropdown user menu (just a raw avatar + name + icon logout button), and no mobile navigation trigger.

### 1.10 Reusable Primitives & Brand Assets
- Available in `apps/web/components/ui/`: `Button`, `Input`, `Textarea`, `Label`, `Checkbox`, `Switch`, `FormField`, `Select*`, `Badge`, `Alert`, `Tooltip*`, `Spinner`, `LoadingState`, `Skeleton`, `Card*`, `Separator`, `Dialog*`, `DropdownMenu*`, `Popover*`, `StatCard`, `SectionHeader`, `DateRangeTabs`, `Toaster`.
- `public/assets/` contains no ABLAJ SVG logo files (only `aistudio`). Phase 2 adds a clean, minimal geometric `<BrandMark />` React SVG component (`ABLAJ` / `أبلج`) using official tokens.
- Official ABLAJ tokens in `apps/web/app/globals.css`: Deep Indigo `#24182F`, Warm Ivory `#F7F3ED`, Light Champagne `#EADBCB`, Muted Lavender `#9275AA`, Muted Lavender Grey `#A49AAA`.

---

## 2. Phase 2 File Plan (Modify vs Create)

### Create
- `apps/web/lib/rbac.ts` — read-only frontend mirror of `apps/api/src/lib/rbac.ts`
- `apps/web/lib/navigation.ts` — single grouped navigation & breadcrumb configuration backed by `rbac.ts`
- `apps/web/components/shared/brand-mark.tsx` — geometric ABLAJ | أبلج logo mark + wordmark
- `apps/web/components/shared/language-switcher.tsx` — EN ↔ AR cookie + `dir`/`lang` + `router.refresh()` switcher
- `apps/web/components/shared/shell-provider.tsx` — mobile drawer state + desktop collapsed rail state (`localStorage`)
- `apps/web/components/shared/page-header.tsx` — reusable `PageHeader`, `Breadcrumbs`, `PageContainer` primitives for Phase 2+ pages
- `apps/web/app/(app)/error.tsx` — localized shell-level error boundary with retry
- `ABLAJ_PHASE_2_AUDIT.md` — this document
- `ABLAJ_PHASE_2_IMPLEMENTATION_REPORT.md` — final Phase 2 report

### Update
- `apps/web/i18n/request.ts` — validate `locale` cookie strictly against `locales`
- `apps/web/i18n/en.json` & `apps/web/i18n/ar.json` — add 100%-parity `shell`, `nav`, and `auth` keys
- `apps/web/app/layout.tsx` — update metadata title/description from `RE CRM` to `ABLAJ`
- `apps/web/app/globals.css` — refined sidebar states, focus-visible ring consistency, `prefers-reduced-motion`
- `apps/web/app/(app)/layout.tsx` — wrap with `<ShellProvider>` and `<TooltipProvider>`, responsive spacing, `<main id="main-content">`, skip-to-content link
- `apps/web/components/shared/sidebar.tsx` — Deep Indigo rail, ABLAJ brand mark, org context, grouped RBAC-filtered nav, collapsible rail with tooltips, accessible mobile drawer, RTL mirroring
- `apps/web/components/shared/topbar.tsx` — mobile menu trigger, RTL-safe localized breadcrumbs, `LanguageSwitcher`, accessible theme toggle, Radix `DropdownMenu` user menu, honest removal of fake notification bell/dot
- `apps/web/components/shared/auth-guard.tsx` — restrained ABLAJ loading state (no indigo bounce dots)
- `apps/web/app/(auth)/layout.tsx` — minimal Warm Ivory / Deep Indigo auth shell with `LanguageSwitcher` and RTL-safe layout
- `apps/web/app/(auth)/login/page.tsx` — Phase 1 primitives, i18n, password visibility toggle, dead `#` forgot-password link replaced with honest non-broken note, preserved `react-hook-form` + `zod` + `login()` behavior
- `apps/web/app/(auth)/register/page.tsx` — Phase 1 primitives, i18n, RTL-safe subdomain input (`.recrm.io` legacy suffix cleaned), password visibility toggle, preserved `react-hook-form` + `zod` + `registerOrg()` behavior

---

## 3. Out-of-Scope Items Preserved (No Silent Fixes)
- Backend source (`apps/api/src/*`), Prisma schema/migrations, Supabase config/policies
- Auth security logic (`apps/web/lib/auth.ts`, `apps/web/middleware.ts`, `apps/web/lib/api.ts`)
- Phase 1.1 tracked issues: `organization.currency` missing from `/api/v1/auth/me`, `/api/v1/settings/org` unrouted, org currency UI integration, `use-pipeline.ts` `limit: 200` vs backend `.max(100)`, `PipelineBoard` DnD keyboard a11y, missing `apps/web/.eslintrc*`
- Individual module page redesigns (Phase 3+)
- New npm dependencies (zero added)
