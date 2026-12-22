# ABLAJ — Phase 2.2 Deployment Audit (Forensics Only)

**Product:** ABLAJ (أبلج) — Real Estate Operating System (MALAKY Studio)  
**Repository:** `https://github.com/pagecraftstudio/Realestate`  
**Requested Implementation Commit:** `01e35a89b73803e59467813601eb342185744ba3`  
**Requested Latest Report Commit:** `7649d14d66828348ea344add6ac91322b8b1f1ca`  
**Previous Baseline:** `2695d3dd55bb12cc49f6a2f8cb3159b119075dfc`  
**Requested Branch:** `feature/ablaj-phase-2-2-deployment-reliability`  
**Status:** **STOPPED AT PHASE A — Missing Git metadata & inaccessible Vercel deployment logs**

---

## 1. Stop-Condition Summary

Two mandatory Phase 2.2 stop conditions fired immediately during read-only inspection, so **zero existing source, configuration, manifest, lockfile, or deployment files were modified**:

1. **Git metadata absent (Section 2 Stop Condition):** `git rev-parse --show-toplevel` and `git status` both returned `fatal: not a git repository (or any of the parent directories): .git`. Branch `feature/ablaj-phase-2-2-deployment-reliability` was **not** created and **none** of the referenced commit SHAs can be verified in this environment.
2. **Vercel deployment logs & project settings inaccessible (Section 3 Stop Condition):** Neither `vercel` CLI nor `gh` CLI is installed, no Vercel API token is available, and unauthenticated HTTP requests to both deployment URLs return only the client-side dashboard shell (~2.13 MB) without embedded logs, error codes, or build state.

---

## 2. Deployment Access Evidence

| Project | Deployment URL | HTTP Status | Response Size | Title | Embedded Logs / Error Payload | Access Status |
|---|---|---|---|---|---|---|
| `realestate-api` | `https://vercel.com/pagecraft-studio/realestate-api/52NNdnfCi5CmbQi63kfKv8PhT3p5` | `200` | `2,127,749` bytes | `realestate-api – Deployment Overview – Vercel` | None (no `readyState`, `errorCode`, `errorMessage`, `gitCommitSha`, or log output in HTML) | **BLOCKED — Auth required** |
| `realestatecrm` | `https://vercel.com/pagecraft-studio/realestatecrm/2d6aTgeAhoeUb3Rx2ctkDqmhc93y` | `200` | `2,127,745` bytes | `realestatecrm – Deployment Overview – Vercel` | None (no `readyState`, `errorCode`, `errorMessage`, `gitCommitSha`, or log output in HTML) | **BLOCKED — Auth required** |

**Exact missing evidence required before fixing:**
- Full **Install Log** and **Build Log** for both failed deployments (`52NNdnfCi5CmbQi63kfKv8PhT3p5` and `2d6aTgeAhoeUb3Rx2ctkDqmhc93y`).
- Vercel Dashboard **Project Settings → General** for both `realestate-api` and `realestatecrm`: Root Directory, Framework Preset, Install Command, Build Command, Output Directory, and Node.js Version.
- Vercel Dashboard **Project Settings → Environment Variables** (variable **names** and target environments Production/Preview only — never values).
- Vercel Dashboard **Project Settings → Git**: connected repository, production branch, and Ignored Build Step (if any).
- Full Git checkout containing `.git` history to verify commits `01e35a89...`, `7649d14d...`, and `2695d3dd...` and branch off the verified commit.

---

## 3. Environment Tooling Inventory

| Tool | Status | Version / Path |
|---|---|---|
| `git` | Present | `/usr/bin/git` (no `.git` repo mounted) |
| `node` | Present | `v22.24.0` |
| `npm` | Present | `10.9.9` |
| `bun` | Present | `1.4.5` |
| `pnpm` | **MISSING** | Not installed |
| `vercel` | **MISSING** | Not installed |
| `gh` | **MISSING** | Not installed |
| `playwright` | **MISSING** | Not installed |
| `chromium` | **MISSING** | Not installed |
| `google-chrome` | **MISSING** | Not installed |
| `firefox` | **MISSING** | Not installed |

CI configuration: **`.github` directory does not exist** on disk (even though `CHANGELOG.md` mentions `.github/workflows/ci.yml` and `deploy.yml` historically).

---

## 4. Current Repository Deployment Configuration (Verified On Disk)

### 4.1 `apps/api/vercel.json` (`"name": "recrm-api"`)
- `installCommand`: `"pnpm install --frozen-lockfile && pnpm --filter api exec prisma generate"`
- `buildCommand`: `"pnpm vercel-build"`
- `outputDirectory`: `"dist"`
- `functions`: `api/index.ts` (`maxDuration: 30`), `api/cron/expire-reservations.ts` (`maxDuration: 60`)
- `routes`: `"/(.*)"` → `"/api/index.ts"`
- `crons`: `"/api/cron/expire-reservations"` (`"0 0 * * *"`)
- `env`: `{ "NODE_ENV": "production" }` (no secrets)

### 4.2 `apps/web/vercel.json` (`"name": "recrm-web"`)
- `framework`: `"nextjs"`
- `installCommand`: `"cd ../.. && pnpm install --frozen-lockfile"`
- `buildCommand`: `"cd ../.. && pnpm --filter api exec prisma generate && pnpm --filter api run build && pnpm --filter web run build"`
- `outputDirectory`: `".next"`
- `crons`: `"/api/cron/expire-reservations"` (`"0 0 * * *"`)
- `headers`: `X-Content-Type-Options: nosniff`, `X-DNS-Prefetch-Control: on`

> **Architectural coupling confirmed:** `apps/web/app/api/v1/[...path]/route.ts` embeds the compiled Fastify app directly via `require('api')`. That is why `apps/web/vercel.json` compiles `api` (`prisma generate` + `tsc`) before building `web`.

### 4.3 Root `vercel.json`
- Legacy v2 `"builds": [{ "src": "apps/web/package.json", "use": "@vercel/next" }]`
- `headers`: `X-Content-Type-Options: nosniff`, `X-DNS-Prefetch-Control: on`
- Diverges from `apps/web/vercel.json` (`"framework": "nextjs"`).

### 4.4 Environment Variable Template (`.env.example` — Names Only)
27 keys defined: `COOKIE_SECRET`, `CORS_ORIGIN`, `CRON_SECRET`, `DATABASE_URL`, `HOST`, `IMAGE_TAG`, `LOG_LEVEL`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `REGISTRY`, `SUPABASE_ANON_KEY`, `SUPABASE_JWT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_AVATARS_BUCKET`, `SUPABASE_STORAGE_DOCUMENTS_BUCKET`, `SUPABASE_STORAGE_PROPERTY_BUCKET`, `SUPABASE_URL`, `UPSTASH_REDIS_REST_TOKEN`, `UPSTASH_REDIS_REST_URL`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_ORG_ID`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_PROVIDER`, `WHATSAPP_VERIFY_TOKEN`.  
No `.env` or `.env.*` secret files are present in the workspace.

---

## 5. Package-Manager & Configuration Findings (Evidence Only)

The repository currently exhibits a **three-way package-manager contradiction** — **do NOT migrate or pick one blindly until Vercel logs and Git history confirm the intended canonical manager**:

| Signal | Package Manager Indicated | Exact Repository Evidence |
|---|---|---|
| Documentation, `.npmrc`, Dockerfiles, Vercel configs | **`pnpm`** | `README.md` (lines 76–336), `docs/architecture.md:279` (`pnpm workspaces`), `.npmrc` (`shamefully-hoist=true`, explicit `pnpm` comments), `apps/api/Dockerfile` & `apps/web/Dockerfile` (`npm install -g pnpm@9`, `COPY package.json pnpm-workspace.yaml ./`), `apps/api/vercel.json`, `apps/web/vercel.json` |
| Root `package.json`, `apps/api/package.json`, `scripts/build-all.sh` | **`npm` workspaces** | Root `package.json` lines 5–20 (`"workspaces": ["apps/*", "packages/*"]`, `npm run ... --workspace=...`, no `"packageManager"` field); `apps/api/package.json:14` (`npm run db:seed`); `scripts/build-all.sh` (`npx ...`) |
| Committed lockfile on disk | **`bun`** | Root **`bun.lock`** (239,907 bytes) is the **only** lockfile present. **No `pnpm-lock.yaml`**, **no `pnpm-workspace.yaml`**, **no `package-lock.json`**, **no `yarn.lock`**. |

### Additional Verified Configuration Discrepancies (Not Modified)

1. **API entrypoint mismatch:**
   - `apps/api/tsconfig.json` sets `"rootDir": "."`, `"outDir": "./dist"`, and `"include": ["src/**/*", "api/**/*"]`.
   - Actual compiled output on disk is **`apps/api/dist/src/main.js`** (`apps/api/dist/main.js` does **not** exist).
   - `apps/api/package.json:50` (`"main"`) correctly points to `"./dist/src/main.js"`, and root `package.json:10` checks `apps/api/dist/src/main.js`.
   - However, `apps/api/package.json:8` (`"start": "node dist/main.js"`), `apps/api/Dockerfile:50` (`CMD ["node", "dist/main.js"]`), and `README.md:319` still point to `dist/main.js`.
2. **Node.js engine mismatch:**
   - All 4 manifests (`package.json`, `apps/api/package.json`, `apps/web/package.json`, `packages/types/package.json`) declare `"engines": { "node": ">=22.0.0" }`.
   - Both Dockerfiles (`apps/api/Dockerfile:2`, `apps/web/Dockerfile:2`) use `node:20-alpine`.
3. **Vercel `api` install command cwd risk (to verify against logs):**
   - `apps/api/vercel.json:29` runs `pnpm install --frozen-lockfile && pnpm --filter api exec prisma generate`, which requires both `pnpm-lock.yaml` and `pnpm-workspace.yaml` to exist at the workspace root — neither exists in this snapshot.
4. **Root vs `apps/web` `vercel.json` divergence:**
   - Root `vercel.json` uses legacy `"builds": [{ "src": "apps/web/package.json", "use": "@vercel/next" }]`, whereas `apps/web/vercel.json` sets `"framework": "nextjs"` and compiles `api` before `web`. Which file takes effect depends on the **Root Directory** setting in the `realestatecrm` Vercel dashboard (currently inaccessible).
5. **`apps/api/api/index.ts` ESM-style import in CommonJS build:**
   - Line 10 imports `'../src/main.js'`. Local `tsc -p apps/api/tsconfig.json --noEmit` exits `0`, though runtime resolution inside Vercel's `@vercel/node` builder should be verified against actual API deployment logs.

---

## 6. Root Cause Classification

| Project | Verified Root Cause Status | Classification |
|---|---|---|
| `realestate-api` (`52NNdnfCi5CmbQi63kfKv8PhT3p5`) | **Unconfirmed** (actual logs inaccessible) | **BLOCKED — External access required.** Local evidence strongly flags missing `pnpm-lock.yaml` / `pnpm-workspace.yaml` against `pnpm install --frozen-lockfile` as a *candidate* cause, NOT a confirmed root cause until logs are read. |
| `realestatecrm` (`2d6aTgeAhoeUb3Rx2ctkDqmhc93y`) | **Unconfirmed** (actual logs inaccessible) | **BLOCKED — External access required.** Candidate causes from static config include missing `pnpm-lock.yaml` / `pnpm-workspace.yaml`, Root Directory mismatch between root `vercel.json` and `apps/web/vercel.json`, and/or missing ESLint/env configuration — none confirmed without logs. |

---

## 7. Recommended Minimal Next Steps (Once Logs & Git Access Are Provided)

1. Export or paste both Vercel **install + build logs** and **Project Settings** (Root Directory, Framework, Install/Build/Output commands, Node version, env var *names*).
2. Run in a real Git clone on `feature/ablaj-phase-2-2-deployment-reliability` branched from the verified latest commit (`01e35a89...` / `7649d14d...`) to inspect commit history (`git log -p -- bun.lock pnpm-lock.yaml pnpm-workspace.yaml .npmrc package.json vercel.json apps/*/vercel.json`) and confirm whether `pnpm` was the canonical repo package manager before `bun.lock` was introduced (or vice versa).
3. Align **one** package manager and **one** lockfile across `vercel.json`, `apps/api/vercel.json`, `apps/web/vercel.json`, root `package.json`, Dockerfiles, and `.npmrc` — do not generate competing lockfiles.
4. Reconcile `apps/api/package.json` `"start"` / `apps/api/Dockerfile` `CMD` (`dist/src/main.js` vs `dist/main.js`) and Node version (`>=22` vs `node:20-alpine`) in a focused config PR after reviewing logs.
5. Determine whether root `vercel.json` is actually used by `realestatecrm` before changing or removing it.

---

## 8. Risks & Rollback Strategy

- **Risk of speculative edits (avoided):** Changing `vercel.json` or lockfiles without reading actual Vercel logs risks breaking the live build further or switching package managers unnecessarily.
- **Rollback strategy:** Once approved changes are applied on `feature/ablaj-phase-2-2-deployment-reliability`, revert cleanly via `git revert` on that branch without touching `main`, and redeploy both Vercel projects independently to verify rollback parity.
