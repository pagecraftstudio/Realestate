# ABLAJ Testing and QA Report
Environment: cloud Linux, Node 22, local PostgreSQL, fake Supabase Auth.

| Check | Command | Result |
|---|---|---|
|Unit|`pnpm --filter api test`|174/174, 15 files|
|Database and API|`pnpm --filter api test:integration` (see note)|172/172, 9 files|
|API types|`tsc --noEmit -p apps/api/tsconfig.json`|pass|
|Web types|`pnpm --filter web type-check`|pass|
|Web build|`next build`|pass, with Google Fonts mocked (no network access to them)|
|Fresh database|`apps/api/test/setup-db.sh`|pass; `security.sql` applied twice|
|Lint|`next lint`|not run: no ESLint configuration exists|
|E2E|—|none exist|
|CI workflow|`.github/workflows/api-unit-tests.yml`|edited, never executed|

**Note on the integration run:** Prisma engine binaries could not be downloaded here, so tests ran through a local driver-adapter client instead of the standard engine. CI is the first run with the standard setup.

Browser check (production build, signed out): contact (EN, AR/RTL), register, marketplace, login, accept-invite, admin redirect.

## Test changes, and why
- The old auth, users and teams suites tested a removed design (own JWT, refresh cookie, temporary password) and called real Supabase. Replaced by `test/accounts.int.test.ts`. Refresh and logout are no longer covered; refresh is provider behaviour.
- Six CRUD suites expected registration to return a token and `POST /users` to create a password user. Their setup now logs in and creates agents directly; they run in the integration config.
- Mocked tests for reservations, deals, payments and others were updated to the new queries.
- One price assertion now converts the Decimal string to a number.
