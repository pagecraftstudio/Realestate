# ABLAJ — Runtime & Deployment Fix Report

**Repository:** `https://github.com/pagecraftstudio/Realestate`  
**Requested Base Commit on `main`:** `98593eb5ff394119757aa928b3767520add7cbae` *(unverifiable locally — `.git` absent in container)*  
**Requested Branch:** `fix/ablaj-runtime-deployment-errors` *(not created — `.git` absent in container)*

---

## 1. Executive Summary & Git State

Targeted, non-invasive runtime fixes were applied for two verified defects:
1. **API compiled entrypoint mismatch (`dist/main.js` vs `dist/src/main.js`)** in `apps/api/package.json` and `apps/api/Dockerfile`.
2. **Docker Node.js version mismatch (`node:20-alpine` vs required `>=22.0.0`)** across all stages of `apps/api/Dockerfile` and `apps/web/Dockerfile`.

The earlier `ReactQueryDevtools` `ChunkLoadError` fix in `apps/web/components/shared/query-provider.tsx` was preserved intact. No Prisma, Supabase, auth, RBAC, middleware, business logic, branding, or Vercel configuration files were altered.

### Git Repository Verification (**BLOCKED**)
- `git rev-parse --show-toplevel`, `git status`, and `git log -n 3` all exited with:
  `fatal: not a git repository (or any of the parent directories): .git`
- Because `.git` is not present in this sandbox workspace (`/app/applet`), branch `fix/ablaj-runtime-deployment-errors` was **not** created, commit `98593eb5ff394119757aa928b3767520add7cbae` could **not** be verified, and `git diff` could **not** be run.

---

## 2. Confirmed Root Causes

1. **API Entrypoint Mismatch:**
   - `apps/api/tsconfig.json` specifies `"rootDir": "."`, `"outDir": "./dist"`, and `"include": ["src/**/*", "api/**/*"]`.
   - Compiling emits `apps/api/dist/src/main.js` (and `apps/api/dist/api/index.js` for serverless), **not** `apps/api/dist/main.js`.
   - `apps/api/package.json` `"main"` (`./dist/src/main.js`) and `"exports"` (`./dist/src/main.js`) already matched, whereas `apps/api/package.json` `"start"` (`node dist/main.js`) and `apps/api/Dockerfile` `CMD ["node", "dist/main.js"]` pointed to a non-existent path.
2. **Node.js Version Mismatch:**
   - Root `package.json`, `apps/api/package.json`, `apps/web/package.json`, and `packages/types/package.json` all declare `"engines": { "node": ">=22.0.0" }`.
   - Installed dependency scan confirmed `@supabase/supabase-js@2.121.0` explicitly declares `"engines": { "node": ">=22.0.0" }`.
   - Both `apps/api/Dockerfile` and `apps/web/Dockerfile` pinned `node:20-alpine` across all three build/runtime stages (`deps`, `builder`, `runner`).
3. **Package-Manager & Lockfile Contradiction (Deferred — Blocked on Vercel Settings):**
   - `README.md`, `docs/architecture.md`, `.npmrc`, both Dockerfiles (`pnpm@9`, `pnpm-workspace.yaml`), and `apps/api/vercel.json` / `apps/web/vercel.json` (`pnpm install --frozen-lockfile`) target **`pnpm`**.
   - Root `package.json` defines npm `"workspaces": ["apps/*", "packages/*"]` with `npm run ... --workspace=...` scripts and no `"packageManager"` field.
   - Root `bun.lock` (239,907 bytes) is the **only** lockfile present (`pnpm-lock.yaml`, `pnpm-workspace.yaml`, `package-lock.json`, and `yarn.lock` do not exist). `.github/` workflows directory does not exist.
4. **Preserved React Query Fix (`ChunkLoadError`):**
   - `apps/web/components/shared/query-provider.tsx` keeps `QueryClientProvider` intact without importing `ReactQueryDevtools`.

---

## 3. Exact Files Changed

| File | Change |
|---|---|
| `apps/api/package.json` | Updated `scripts.start` from `"node dist/main.js"` to `"node dist/src/main.js"` |
| `apps/api/Dockerfile` | Updated all 3 stages (`deps`, `builder`, `runner`) from `FROM node:20-alpine` to `FROM node:22-alpine`; updated `CMD` from `["node", "dist/main.js"]` to `["node", "dist/src/main.js"]` |
| `apps/web/Dockerfile` | Updated all 3 stages (`deps`, `builder`, `runner`) from `FROM node:20-alpine` to `FROM node:22-alpine` |
| `ABLAJ_RUNTIME_DEPLOYMENT_FIX_REPORT.md` | Created this final report |

*(Note: `README.md:319` still mentions `node apps/api/dist/main.js`; left untouched to keep edits strictly scoped to manifests/Dockerfiles.)*

---

## 4. API Entrypoint & Vercel Serverless Entrypoint Verification

- **Clean rebuild (`bun run --cwd apps/api build`):** Emitted `apps/api/dist/src/main.js` (16,454 bytes) and `apps/api/dist/api/index.js` (2,677 bytes).
- **Standalone / Docker entrypoint (`npm run start --workspace=api`):**
  - Started `node dist/src/main.js` on `PORT=4019 HOST=127.0.0.1`.
  - Responded `HTTP 200` on `GET /health` with `{"status":"ok","timestamp":"...","env":"development","checks":{"db":"ok","redis":"not configured"}}` (note: in dev/offline mode without `DATABASE_URL`, `apps/api/src/lib/prisma.ts` intentionally uses a graceful offline fallback proxy for `$queryRaw`).
- **Vercel serverless entrypoint (`apps/api/api/index.ts` → `apps/api/dist/api/index.js`):**
  - Verified independently that `apps/api/api/index.ts` imports `buildApp` from `'../src/main.js'` (compiled to `require('../src/main.js')` in `apps/api/dist/api/index.js`) and does **not** use `package.json` `scripts.start` or Dockerfile `CMD`.
  - Verified `require('./apps/api/dist/api/index.js')` loads cleanly and exports `{ default: [Function: handler] }`.
- **Web embedded API proxy (`apps/web/app/api/v1/[...path]/route.ts`):**
  - Uses `require('api')`, resolving via `apps/api/package.json` `"main": "./dist/src/main.js"`. Verified `require('./apps/api/dist/src/main.js')` exports `{ buildApp: [Function: buildApp] }`.

---

## 5. Node Version Correction & Dependency Audit

- Audited installed `node_modules`, `apps/api/node_modules`, and `apps/web/node_modules` `engines.node` declarations:
  - `@supabase/supabase-js@2.121.0` requires `>=22.0.0` (matching all 4 repo `package.json` `"engines": { "node": ">=22.0.0" }` declarations).
- Updated `apps/api/Dockerfile` (stages `deps`, `builder`, `runner`) and `apps/web/Dockerfile` (stages `deps`, `builder`, `runner`) to `FROM node:22-alpine`.
- Did **not** downgrade `"engines.node"` in any `package.json`.
- **Docker image builds:** **BLOCKED** (`docker` and `docker-compose` are not installed in this container).

---

## 6. Package-Manager Decision & React Query Dependency Check

### Package-Manager Decision (**STOPPED / DEFERRED**)
- No canonical decision or package-manager migration can be finalized safely without inspecting Vercel Project Settings (Root Directory, Install Command, Build Command, Framework Preset, Node.js version) and Git history for `bun.lock` vs `pnpm`.
- Per instructions: **zero competing lockfiles were created**, and neither `.npmrc`, `package.json` workspaces, Dockerfiles' `pnpm` steps, nor `vercel.json` files were modified.

### Unused `@tanstack/react-query-devtools` Check
- Searched the entire repo (`apps`, `packages`, `scripts`, `tests`): zero source or test files import `@tanstack/react-query-devtools` or `ReactQueryDevtools` anymore. It appears only in `apps/web/package.json:24` (`"^5.29.2"`) and `bun.lock`.
- **Decision:** Retained in `apps/web/package.json` for now so `bun.lock` stays consistent with manifests until the canonical package manager is confirmed and lockfiles are updated together. It has zero impact on production or runtime bundles because nothing imports it.

---

## 7. Vercel Deployment Diagnosis (**BLOCKED**)

| Project | Deployment URL Inspected | Status | Dashboard Settings & Logs |
|---|---|---|---|
| `realestate-api` | `https://vercel.com/pagecraft-studio/realestate-api/52NNdnfCi5CmbQi63kfKv8PhT3p5` | **BLOCKED** | Unauthenticated `curl` returns only dashboard shell HTML; `vercel` & `gh` CLIs unavailable. Root Directory, Framework Preset, Install/Build/Output commands, Node version, env var availability, and exact failure logs cannot be inspected. |
| `realestatecrm` | `https://vercel.com/pagecraft-studio/realestatecrm/2d6aTgeAhoeUb3Rx2ctkDqmhc93y` | **BLOCKED** | Same — dashboard settings and deployment logs inaccessible. |

No speculative changes were made to `vercel.json`, `apps/api/vercel.json`, or `apps/web/vercel.json`. Verified local static config discrepancy remains unchanged for follow-up once logs are read (`pnpm install --frozen-lockfile` in `apps/*/vercel.json` vs `bun.lock` at repo root; legacy root `vercel.json` vs `apps/web/vercel.json`).

---

## 8. Verification Commands & Exact Results

| Check | Exact Command | Result | Details |
|---|---|---|---|
| API production build | `bun run --cwd apps/api build` | **PASS** | Prisma Client v5.22.0 generated + `tsc -p tsconfig.json` exited `0`; produced `dist/src/main.js` & `dist/api/index.js` |
| API TypeScript check | `./apps/api/node_modules/.bin/tsc -p apps/api/tsconfig.json --noEmit` | **PASS** | Exit `0` (`API_TSC_OK`) |
| API startup smoke test | `PORT=4019 HOST=127.0.0.1 npm run start --workspace=api` + `GET /health` | **PASS** | Started `node dist/src/main.js`; `GET /health` returned `HTTP 200` (`{"status":"ok","checks":{"db":"ok","redis":"not configured"}}` in dev fallback mode) |
| API serverless export check | `node -e 'require("./apps/api/dist/api/index.js")'` & `main.js` | **PASS** | Exports `[ 'default' ] function` and `[ 'buildApp' ] function` |
| Web production build | `timeout 120 env NODE_ENV=production bun run --cwd apps/web next build --no-lint` | **PASS** | Exit `0`; 36 routes + Middleware `26.8 kB`; 30/30 static pages; shared First Load JS `87.3 kB` (`--no-lint` used because no `.eslintrc*` exists) |
| Web TypeScript check | `rm -f apps/web/tsconfig.tsbuildinfo && ./apps/web/node_modules/.bin/tsc -p apps/web/tsconfig.json --noEmit` | **PASS** | Exit `0` (`WEB_TSC_OK`) |
| EN/AR login & register smoke tests | `curl` to `http://127.0.0.1:3000/login` & `/register` (`locale=en`, `locale=ar`) + protected routes | **PASS** | EN returns `HTTP 200` `<html lang="en" dir="ltr">`; AR returns `HTTP 200` `<html lang="ar" dir="rtl">`; all `/login` JS chunks HTTP `200`; `/dashboard`, `/leads`, `/pipeline`, `/projects`, `/settings` redirect HTTP `307` → `/login?from=...` |
| Secret scan | Regex scan across `apps`, `packages`, `scripts`, `vercel.json` files, `.env.example` | **PASS** | `SECRET_SCAN_CLEAN` (0 matches) |
| Changed-file verification | `grep -rnE "node:20\|dist/main\.js" apps/api/package.json apps/api/Dockerfile apps/web/Dockerfile` | **PASS** | Zero remaining stale `node:20` or `dist/main.js` references in modified files |
| API Vitest test suite | `timeout 60 ./apps/api/node_modules/.bin/vitest run --config apps/api/vitest.config.ts` | **FAIL (env missing)** | `17 failed \| 6 passed (23)` files (commissions, viewings, reservations, offers, communications, tasks passed; auth/users/teams/leads/units/projects/etc. failed due to missing `DATABASE_URL` / live Postgres & test `.env`) |
| Web ESLint (`next lint`) | `apps/web/.eslintrc*` check | **BLOCKED** | No `.eslintrc*` config present |
| Docker build & container startup | `command -v docker docker-compose` | **BLOCKED** | `docker` and `docker-compose` are not installed in this environment |
| Git branch, commit verification & `git diff` | `git rev-parse --show-toplevel`, `git status`, `git log -n 3` | **BLOCKED** | `.git` directory is absent in `/app/applet` |
| Vercel deployment diagnosis & redeploy | `command -v vercel gh` + URL inspection | **BLOCKED** | Dashboard logs/settings require auth; CLI unavailable |

---

## 9. Remaining Blockers

1. **Real Git Checkout Required:** Verify commit `98593eb5ff394119757aa928b3767520add7cbae`, create branch `fix/ablaj-runtime-deployment-errors`, review `git diff`, and stage/commit cleanly.
2. **Vercel Dashboard Access Required:** Inspect failed logs and project settings (Root Directory, Framework Preset, Install/Build/Output commands, Node.js version, env var availability) for `realestate-api` and `realestatecrm` before making the package-manager decision or editing any `vercel.json`.
3. **Docker Runtime Required:** Build and smoke-test both `apps/api/Dockerfile` and `apps/web/Dockerfile` with `node:22-alpine` on a host with Docker installed (once the package-manager/lockfile alignment for `pnpm` vs `bun` is resolved).
4. **Database Env for API Tests:** Run Vitest unit and integration suites with real test `DATABASE_URL` and test env vars configured.
