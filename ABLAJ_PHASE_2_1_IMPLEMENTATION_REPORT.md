# ABLAJ — Phase 2.1 Implementation Report

**Product:** ABLAJ (أبلج) — Real Estate Operating System (MALAKY Studio)  
**Repository:** `pagecraftstudio/Realestate`  
**Phase:** 2.1 — Final Quality & Deployment Fixes  
**Target Branch:** `feature/ablaj-phase-2-1-final-quality` *(cannot be created or verified inside this `.git`-less container)*  
**Required Baseline:** `2695d3dd55bb12cc49f6a2f8cb3159b119075dfc` *(unverifiable locally; no `.git` directory present)*

---

## 1. Executive Summary

Phase 2.1 closes the targeted accessibility, TypeScript build-artifact hygiene, and dev chunk-loading issues without altering backend code, RBAC, navigation definitions, authentication logic, Vercel configs, or completed Phase 2 visual design. All static checks, sequential TypeScript typechecking (`tsc --noEmit`), production Next.js compilation (`next build --no-lint`), and live EN/AR dev server smoke tests pass. Remote Vercel failure logs, ESLint (due to missing `.eslintrc*`), interactive browser keyboard testing, and `git rm --cached` remain transparently marked `BLOCKED`.

---

## 2. Repository Baseline, Branch & Git Hygiene

- `.git` directory is **absent** in this container: `git status` exits with `fatal: not a git repository (or any of the parent directories): .git`.
- Baseline SHA `2695d3dd55bb12cc49f6a2f8cb3159b119075dfc` and branch `feature/ablaj-phase-2-1-final-quality` **cannot be verified locally** here.
- Verified clean route tree under `apps/web/app`: `api`, `(app)`, `(auth)`, `globals.css`, `layout.tsx`, `page.tsx` (zero stray `%28...%29` directories).
- Root `package.json` uses npm `"workspaces": ["apps/*", "packages/*"]` with `bun.lock` (239,907 bytes); no `pnpm-lock.yaml` or `pnpm-workspace.yaml` exists.

---

## 3. Scope Boundaries & Unchanged Areas

Confirmed untouched during Phase 2.1:
- Backend source code (`apps/api/*`) and Prisma schema/migrations
- Supabase config, RLS, auth logic (`apps/web/lib/auth.ts`), and middleware (`apps/web/middleware.ts`)
- RBAC mirror (`apps/web/lib/rbac.ts`) and navigation registry (`apps/web/lib/navigation.ts`)
- Vercel configs (`vercel.json`, `apps/web/vercel.json`, `apps/api/vercel.json`)
- ESLint config (no `.eslintrc*` created)
- Brand tokens, typography, and Phase 3 module pages
- Zero new npm dependencies added

---

## 4. Fix A — Mobile Drawer Keyboard Accessibility

Implemented using the already-installed `@radix-ui/react-dialog` (`^1.0.5` in `apps/web/package.json`):

- **`apps/web/components/shared/shell-provider.tsx`**
  - Added `mobileTriggerRef` (`RefObject<HTMLButtonElement>`) and `lastFocusedRef`.
  - Added `restoreMobileFocus()` which restores focus to the mobile trigger (or fallback `lastFocusedRef`) only when `isConnected && offsetParent !== null`.
  - Added `window.matchMedia('(min-width: 1024px)')` listener to close the mobile drawer automatically when expanding to desktop width.
  - Removed the redundant global `window` Escape listener (handled natively by Radix Dialog).
- **`apps/web/components/shared/topbar.tsx`**
  - Attached `ref={mobileTriggerRef}`, `aria-expanded={mobileOpen}`, and `aria-controls="mobile-nav-drawer"` to the mobile hamburger trigger button.
  - Retained visible `focus-visible:ring-2 focus-visible:ring-ring` styling.
- **`apps/web/components/shared/sidebar.tsx`**
  - Replaced the hand-rolled mobile drawer with `RadixDialog.Root`, `RadixDialog.Portal`, `RadixDialog.Overlay`, and `RadixDialog.Content` (`id="mobile-nav-drawer"`, `aria-describedby={undefined}`).
  - Added accessible screen-reader title (`RadixDialog.Title className="sr-only"`).
  - Configured `onOpenAutoFocus` to focus `closeButtonRef` (`RadixDialog.Close`).
  - Configured `onCloseAutoFocus` to invoke `restoreMobileFocus()`.
  - Preserved RTL logical positioning (`fixed inset-y-0 start-0`, `border-e`), desktop rail behavior, link-click close behavior (`onNavigate={closeMobile}`), and zero nested dialogs.

---

## 5. Fix B — TypeScript Build Artifact Hygiene (`*.tsbuildinfo`)

- Added `*.tsbuildinfo` under `# Build outputs` in **`.gitignore`** (line 9).
- Preserved `"incremental": true` in **`apps/web/tsconfig.json`** (line 15).
- Verified deleting `apps/web/tsconfig.tsbuildinfo` and running `tsc -p apps/web/tsconfig.json --noEmit` cleanly regenerates `apps/web/tsconfig.tsbuildinfo` (267,776 bytes) while exiting `0`.
- **Required command in real git checkout:**
  ```bash
  git rm --cached apps/web/tsconfig.tsbuildinfo
  ```

---

## 6. Fix C — Vercel Deployment Diagnosis (Evidence Only)

Remote access limitation:
- Neither `vercel` nor `gh` CLI is installed in this container.
- Live deployment logs and failure reasons for `Vercel – realestate-api` and `Vercel – realestatecrm` are **unavailable**. No speculative config edits were made.

Verified local evidence:
1. **Package manager & lockfile mismatch:**
   - `apps/api/vercel.json` (`recrm-api`): `installCommand` runs `pnpm install --frozen-lockfile && pnpm --filter api exec prisma generate`; `buildCommand` runs `pnpm vercel-build`.
   - `apps/web/vercel.json` (`recrm-web`): `installCommand` runs `cd ../.. && pnpm install --frozen-lockfile`; `buildCommand` runs `cd ../.. && pnpm --filter api exec prisma generate && pnpm --filter api run build && pnpm --filter web run build`.
   - Actual repository root contains **`bun.lock`** and npm `"workspaces"`, with **no `pnpm-lock.yaml`** and **no `pnpm-workspace.yaml`**. Under `--frozen-lockfile`, `pnpm` will fail in CI/Vercel unless the repo or Vercel commands are explicitly aligned.
2. **Root vs app config divergence:**
   - Root `vercel.json` uses legacy `"builds": [{ "src": "apps/web/package.json", "use": "@vercel/next" }]`, whereas `apps/web/vercel.json` uses `"framework": "nextjs"`.
3. **API start script vs main field (pre-existing, untouched):**
   - `apps/api/package.json` specifies `"start": "node dist/main.js"` while `"main"` points to `"./dist/src/main.js"`.
4. **Cron routes verified present:**
   - `apps/web/app/api/cron/expire-reservations/route.ts` (2,114 bytes)
   - `apps/api/api/cron/expire-reservations.ts` (1,627 bytes)

---

## 7. Corrective Fix — Dev `ChunkLoadError` Resolution

- **Symptom:** `Uncaught ChunkLoadError: Loading chunk app/(app)/layout failed` on the dev server.
- **Root cause:** Barrel imports from `@/components/ui` pulled unrelated exports (including analytics hooks and heavy client dependencies) into shell, error boundary, and auth chunks.
- **Fix:** Replaced `@/components/ui` barrel imports with direct module imports in all 7 affected shell/auth files:
  - `apps/web/app/(app)/layout.tsx` (`tooltip`)
  - `apps/web/app/(app)/error.tsx` (`alert`, `button`)
  - `apps/web/components/shared/sidebar.tsx` (`tooltip`)
  - `apps/web/components/shared/topbar.tsx` (`dropdown-menu`)
  - `apps/web/components/shared/auth-guard.tsx` (`loading`)
  - `apps/web/app/(auth)/login/page.tsx` (`alert`, `button`, `form-field`, `input`, `label`)
  - `apps/web/app/(auth)/register/page.tsx` (`alert`, `button`, `form-field`, `input`, `label`, `separator`)
- **Result:** Zero barrel imports remain across those 7 files; previously measured dev chunk sizes dropped from **7.45 MB → 1.28 MB** for `(app)/error.js` and **7.94 MB → 6.79 MB** for `(app)/layout.js`.

---

## 8. Files Changed

| File | Category | Change |
|---|---|---|
| `apps/web/components/shared/shell-provider.tsx` | Fix A | Focus refs, `restoreMobileFocus()`, desktop resize auto-close, removed duplicate Escape listener |
| `apps/web/components/shared/topbar.tsx` | Fix A + Chunk Fix | `mobileTriggerRef`, `aria-expanded`, `aria-controls="mobile-nav-drawer"`, direct `dropdown-menu` import |
| `apps/web/components/shared/sidebar.tsx` | Fix A + Chunk Fix | Radix Dialog mobile drawer with focus management & RTL logical classes, direct `tooltip` import |
| `.gitignore` | Fix B | Added `*.tsbuildinfo` |
| `apps/web/app/(app)/layout.tsx` | Chunk Fix | Direct `@/components/ui/tooltip` import |
| `apps/web/app/(app)/error.tsx` | Chunk Fix | Direct `@/components/ui/alert` and `@/components/ui/button` imports |
| `apps/web/components/shared/auth-guard.tsx` | Chunk Fix | Direct `@/components/ui/loading` import |
| `apps/web/app/(auth)/login/page.tsx` | Chunk Fix | Direct `@/components/ui/*` imports |
| `apps/web/app/(auth)/register/page.tsx` | Chunk Fix | Direct `@/components/ui/*` imports |
| `ABLAJ_PHASE_2_1_AUDIT.md` | Docs | Phase 2.1 pre-implementation audit |
| `ABLAJ_PHASE_2_1_IMPLEMENTATION_REPORT.md` | Docs | This implementation report |

---

## 9. Verification Matrix

| Check | Status | Notes |
|---|---|---|
| Production build (`next build --no-lint`) | **PASS** | Exit `0`, 30/30 static pages, 36 routes, middleware `26.8 kB`, shared First Load JS `87.3 kB` |
| TypeScript (`tsc -p apps/web/tsconfig.json --noEmit`) | **PASS** | Exit `0` (`TYPECHECK_OK`), sequentially run after `.next/types/` generation; regenerated `apps/web/tsconfig.tsbuildinfo` (267,776 bytes) |
| Static a11y / RTL / hygiene / no-barrel-imports | **PASS** | 17/17 checks passed; 0 physical directional classes in modified shell files; 0 barrel imports in 7 shell/auth files |
| Dev server restart & live HTTP smoke test | **PASS** | `/login` & `/register` HTTP `200` (EN `lang="en" dir="ltr"`, AR `lang="ar" dir="rtl"`); protected routes return expected HTTP `307` → `/login?from=...` |
| Stray encoded route dir check | **PASS** | Zero `%28...%29` directories in `apps/web/app` |
| ESLint (`next lint`) | **BLOCKED** | No `.eslintrc*` in repo; interactive prompt hangs plain `next build` (no config added per scope) |
| Interactive browser keyboard trap / focus test | **BLOCKED** | No Playwright / Chromium / test runner installed; `apps/web` has 0 test files |
| `git rm --cached apps/web/tsconfig.tsbuildinfo` & branch/SHA check | **BLOCKED** | No `.git` directory in container |
| Remote Vercel deployment logs (`realestate-api`, `realestatecrm`) | **BLOCKED** | `vercel` and `gh` CLIs not installed; remote logs inaccessible |

---

## 10. Production Build & TypeScript Verification Details

- **Command:** `timeout 120 env NODE_ENV=production bun run --cwd apps/web next build --no-lint`
- **Outcome:** Exit `0` (`✓ Compiled successfully`, `Checking validity of types ...`, `✓ Generating static pages (30/30)`).
- **Notable bundle metrics:** Shared First Load JS `87.3 kB`, Middleware `26.8 kB`, `/login` `3.42 kB (245 kB)`, `/register` `2.39 kB (244 kB)`, `/dashboard` `12.9 kB (318 kB)`, `/settings` `3.94 kB (201 kB)`.
- **Sequential typecheck:** `rm -f apps/web/tsconfig.tsbuildinfo && ./apps/web/node_modules/.bin/tsc -p apps/web/tsconfig.json --noEmit` → exit `0` (`TYPECHECK_OK`), `apps/web/tsconfig.tsbuildinfo` regenerated (267,776 bytes).

*(Note: An earlier parallel `tsc` invocation raised `TS6053` solely because `next build` cleared `.next/types/` concurrently; running sequentially after `next build` passes with exit `0`.)*

---

## 11. Dev Server Smoke Test (EN / AR / Auth Redirects)

After `restart_dev_server` on `http://127.0.0.1:3000`:

| Route | EN Response | AR Response (`Cookie: locale=ar`) |
|---|---|---|
| `/login` | HTTP `200` (`<html lang="en" dir="ltr">`) | HTTP `200` (`<html lang="ar" dir="rtl">`) |
| `/register` | HTTP `200` (`<html lang="en" dir="ltr">`) | HTTP `200` (`<html lang="ar" dir="rtl">`) |
| `/dashboard` | HTTP `307` → `/login?from=%2Fdashboard` | HTTP `307` |
| `/leads` | HTTP `307` | HTTP `307` |
| `/pipeline` | HTTP `307` | HTTP `307` |
| `/projects` | HTTP `307` | HTTP `307` |
| `/settings` | HTTP `307` | HTTP `307` |

*(Unauthenticated `307` redirects confirm middleware auth protection remains intact.)*

---

## 12. Static Accessibility, RTL & Hygiene Verification

Verified directly against current workspace files:
- `.gitignore` contains `*.tsbuildinfo`.
- `apps/web/tsconfig.json` keeps `"incremental": true`.
- `sidebar.tsx` uses `RadixDialog.Root`, `Portal`, `Overlay`, `Content`, `Title`, `Close`, `onOpenAutoFocus`, `onCloseAutoFocus`, `restoreMobileFocus()`, and logical RTL classes (`inset-y-0 start-0`, `border-e`).
- `topbar.tsx` wires `ref={mobileTriggerRef}`, `aria-expanded={mobileOpen}`, `aria-controls="mobile-nav-drawer"`.
- `shell-provider.tsx` uses `matchMedia('(min-width: 1024px)')` auto-close and safe `isConnected && offsetParent !== null` focus restoration.
- `grep` across `sidebar.tsx`, `topbar.tsx`, and `shell-provider.tsx` found **0** physical directional CSS classes (`left-`, `right-`, `ml-`, `mr-`, `pl-`, `pr-`, `border-l-`, `border-r-`, `text-left`, `text-right`).
- `grep` across all 7 shell/auth files found **0** barrel imports from `@/components/ui`.

---

## 13. Known Limitations, External Blockers & Required Manual Follow-Ups

1. **Interactive mobile drawer verification (manual):** Test on `< 1024px` viewport in both EN (LTR) and AR (RTL): open menu → confirm focus lands on close button; Tab / Shift+Tab stays trapped inside drawer; Escape and backdrop click dismiss drawer and return focus to hamburger trigger; clicking a nav link closes drawer and navigates; resizing past `1024px` auto-closes drawer.
2. **Vercel deployment remediation:** Pull actual Vercel build logs for `realestate-api` and `realestatecrm` and resolve the verified `pnpm --frozen-lockfile` vs `bun.lock`/npm workspaces mismatch (and legacy root `vercel.json` vs `apps/web/vercel.json`) in a dedicated deployment PR once logs are reviewed.
3. **ESLint setup (separate task):** Add an agreed `.eslintrc*` configuration in a dedicated commit so `next build` and `next lint` run non-interactively in CI.
4. **Git hygiene command:** Untrack any previously committed `tsbuildinfo` in the real repo (see Section 14).

---

## 14. Handoff Checklist for Real Git Checkout

```bash
git checkout -b feature/ablaj-phase-2-1-final-quality 2695d3dd55bb12cc49f6a2f8cb3159b119075dfc
git rm --cached apps/web/tsconfig.tsbuildinfo
git status
# Review diff, verify no backend / RBAC / auth / Vercel config changes
# Run manual EN + AR mobile keyboard accessibility check in browser
# Inspect live Vercel logs for realestate-api and realestatecrm
```
