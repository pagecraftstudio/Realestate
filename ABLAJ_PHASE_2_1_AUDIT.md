# ABLAJ — Phase 2.1 Pre-Implementation Audit

**Product:** ABLAJ (أبلج) — Real Estate Operating System (MALAKY Studio)  
**Repository:** `pagecraftstudio/Realestate`  
**Phase:** 2.1 — Final Quality & Deployment Fixes  
**Requested Baseline:** `2695d3dd55bb12cc49f6a2f8cb3159b119075dfc`  
**Requested Branch:** `feature/ablaj-phase-2-1-final-quality`

---

## 1. Repository Baseline & Git Working-Tree State

| Check | Result | Evidence |
|---|---|---|
| Git metadata (`.git`) | **BLOCKED (absent in container)** | `git status` returned `fatal: not a git repository (or any of the parent directories): .git` |
| Baseline commit `2695d3dd55bb12cc49f6a2f8cb3159b119075dfc` | **BLOCKED (unverifiable locally)** | No `.git` directory is mounted in this workspace sandbox |
| Branch creation (`feature/ablaj-phase-2-1-final-quality`) | **BLOCKED (unverifiable locally)** | Must be created/checked out in a full git clone |
| Root lockfile & workspace config | **Verified** | Root contains `bun.lock` (239,907 bytes) and npm `"workspaces": ["apps/*", "packages/*"]` in `package.json`; **no `pnpm-lock.yaml` and no `pnpm-workspace.yaml`** |
| Stray encoded route dirs in `apps/web/app` | **Clean** | Only `api`, `(app)`, `(auth)`, `globals.css`, `layout.tsx`, `page.tsx` exist |
| ESLint configuration | **Absent** | Neither `.eslintrc*` nor `apps/web/.eslintrc*` exists on disk |

> **Action required in a real git checkout:** Confirm `git merge-base --is-ancestor 2695d3dd55bb12cc49f6a2f8cb3159b119075dfc HEAD`, work exclusively on `feature/ablaj-phase-2-1-final-quality`, and never commit directly to `main`.

---

## 2. Mobile Drawer Accessibility Audit (Fix A)

Reviewed files:
- `apps/web/components/shared/shell-provider.tsx`
- `apps/web/components/shared/topbar.tsx`
- `apps/web/components/shared/sidebar.tsx`

Findings before Phase 2.1 corrective edit:
- Hand-rolled mobile drawer lacked modal focus containment (Tab / Shift+Tab could escape behind the backdrop into background content).
- Focus did not move explicitly into the drawer close control on open, nor restore reliably to the mobile menu trigger on close (Escape, backdrop click, or close button).
- A global `window` Escape listener duplicated dialog dismissal responsibilities.
- Trigger button needed `ref`, `aria-expanded`, and `aria-controls="mobile-nav-drawer"`.
- Resizing from mobile to desktop (`>= 1024px`) needed to close the modal drawer cleanly.
- RTL logical positioning (`inset-y-0 start-0`, `border-e`) and the desktop sidebar needed to be preserved without introducing nested dialogs or new dependencies (`@radix-ui/react-dialog` `^1.0.5` was already installed in `apps/web/package.json`).

---

## 3. TypeScript Build Artifact Tracking Audit (Fix B)

Reviewed files:
- `.gitignore`
- `apps/web/tsconfig.json`

Findings:
- `apps/web/tsconfig.json` has `"incremental": true` (line 15), which causes TypeScript (`tsc --noEmit`) to emit `apps/web/tsconfig.tsbuildinfo`.
- `.gitignore` did **not** contain `*.tsbuildinfo` under `# Build outputs`, leaving incremental build caches prone to accidental commits.
- Smallest safe fix:
  1. Add `*.tsbuildinfo` under `# Build outputs` in `.gitignore`.
  2. Keep `"incremental": true` in `apps/web/tsconfig.json`.
  3. Document `git rm --cached apps/web/tsconfig.tsbuildinfo` for execution in a real git checkout (cannot be executed inside this `.git`-less container).

---

## 4. Vercel Deployment Configuration Audit (Fix C — Evidence Only)

Available CLI & remote access:
- `vercel` CLI: **not installed** in this container.
- `gh` CLI: **not installed** in this container.
- Remote deployment logs/URLs for `Vercel – realestate-api` and `Vercel – realestatecrm`: **inaccessible**.

### Inspected Configuration Files

#### `apps/api/vercel.json` (`"name": "recrm-api"`)
- `installCommand`: `"pnpm install --frozen-lockfile && pnpm --filter api exec prisma generate"`
- `buildCommand`: `"pnpm vercel-build"`
- `outputDirectory`: `"dist"`
- Routes: `"/(.*)"` → `"/api/index.ts"` (`maxDuration: 30`)
- Cron: `"/api/cron/expire-reservations"` at `"0 0 * * *"` (`maxDuration: 60`)
- Verified on disk: `apps/api/api/cron/expire-reservations.ts` (1,627 bytes) exists.

#### `apps/web/vercel.json` (`"name": "recrm-web"`)
- `framework`: `"nextjs"`
- `installCommand`: `"cd ../.. && pnpm install --frozen-lockfile"`
- `buildCommand`: `"cd ../.. && pnpm --filter api exec prisma generate && pnpm --filter api run build && pnpm --filter web run build"`
- `outputDirectory`: `".next"`
- Cron: `"/api/cron/expire-reservations"` at `"0 0 * * *"`
- Verified on disk: `apps/web/app/api/cron/expire-reservations/route.ts` (2,114 bytes) exists.

#### Root `vercel.json`
- Uses legacy `"builds": [{ "src": "apps/web/package.json", "use": "@vercel/next" }]`, which differs from `apps/web/vercel.json` (`"framework": "nextjs"`).

#### Verified Package-Manager & Entrypoint Mismatches (No Speculative Edits Made)
1. **Lockfile / package manager mismatch:** Both `apps/api/vercel.json` and `apps/web/vercel.json` invoke `pnpm install --frozen-lockfile` and `pnpm --filter ...`, whereas the repository root contains **`bun.lock`** and npm `"workspaces"` in `package.json`, with **no `pnpm-lock.yaml`** and **no `pnpm-workspace.yaml`**.
2. **Legacy root config divergence:** Root `vercel.json` uses legacy `"builds"` targeting `apps/web/package.json` instead of matching `apps/web/vercel.json` (`"framework": "nextjs"`).
3. **`apps/api/package.json` start vs main discrepancy (pre-existing, untouched):** `"start": "node dist/main.js"` vs `"main": "./dist/src/main.js"`.

> **Constraint respected:** No Vercel config files and no backend (`apps/api/*`) files were modified without remote failure logs confirming the exact root cause.

---

## 5. Additional Finding: Dev `ChunkLoadError` on `app/(app)/layout`

During dev server verification, loading authenticated layout chunks produced `Uncaught ChunkLoadError: Loading chunk app/(app)/layout failed`.

Cause identified:
- Shell and auth files imported from the `@/components/ui` barrel file, pulling unrelated modules (including analytics/data hooks and heavy dependencies) into layout, error boundary, and auth chunks.
- Replacing barrel imports with direct component imports (`@/components/ui/tooltip`, `@/components/ui/dropdown-menu`, `@/components/ui/alert`, `@/components/ui/button`, `@/components/ui/loading`, `@/components/ui/form-field`, `@/components/ui/input`, `@/components/ui/label`, `@/components/ui/separator`) keeps the chunk graph minimal without changing behavior or UI.

---

## 6. Test Infrastructure Audit

- `apps/web` contains **0** `*.test.*` / `*.spec.*` files.
- `playwright`, `chromium`, and `google-chrome` are **not installed** in this container (`which` returned none).
- Interactive keyboard focus-trap verification in a real browser is therefore **BLOCKED** inside this environment and must be verified manually on desktop/mobile viewports before merging.

---

## 7. Exact Minimal File Scope

| File | Action | Purpose |
|---|---|---|
| `apps/web/components/shared/shell-provider.tsx` | Update | Add trigger/last-focused refs, `restoreMobileFocus()`, `>= 1024px` matchMedia auto-close, remove redundant global Escape listener |
| `apps/web/components/shared/topbar.tsx` | Update | Wire `mobileTriggerRef`, `aria-expanded`, `aria-controls="mobile-nav-drawer"`; direct `@/components/ui/dropdown-menu` import |
| `apps/web/components/shared/sidebar.tsx` | Update | Use already-installed `@radix-ui/react-dialog` for mobile modal drawer with focus management, sr-only title, RTL logical classes; direct `@/components/ui/tooltip` import |
| `.gitignore` | Update | Add `*.tsbuildinfo` under `# Build outputs` |
| `apps/web/app/(app)/layout.tsx` | Update | Replace barrel import with `@/components/ui/tooltip` |
| `apps/web/app/(app)/error.tsx` | Update | Replace barrel import with `@/components/ui/alert` and `@/components/ui/button` |
| `apps/web/components/shared/auth-guard.tsx` | Update | Replace barrel import with `@/components/ui/loading` |
| `apps/web/app/(auth)/login/page.tsx` | Update | Replace barrel imports with direct `@/components/ui/*` imports |
| `apps/web/app/(auth)/register/page.tsx` | Update | Replace barrel imports with direct `@/components/ui/*` imports |
| `ABLAJ_PHASE_2_1_AUDIT.md` | Create | This audit document |
| `ABLAJ_PHASE_2_1_IMPLEMENTATION_REPORT.md` | Create | Final Phase 2.1 verification and handoff report |
