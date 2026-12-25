# ABLAJ backend integration progress

## ACTION REQUIRED BY OWNER (before anything else)
1. Rotate the Supabase keys and database password committed in `.env.prod.example` (public repo).
2. Apply `supabase/migrations/00009_secure_auth_and_table_access.sql` to production. It is non-destructive.
3. Deploy the API changes together with it.
4. Check for accounts that may already have been abused:
```sql
-- platform admins: every row should be someone you know
select id, email, organization_id, auth_user_id, created_at from public.users where role = 'SUPER_ADMIN';
-- active staff that will no longer be able to sign in (they were matched by email)
select id, email from public.users where status = 'ACTIVE' and auth_user_id is null;
-- users created by the sign-up trigger rather than the app (no profile)
select u.id, u.email, u.role, u.organization_id, u.created_at from public.users u
  left join public.user_profiles p on p.user_id = u.id where p.id is null order by u.created_at desc;
```
Link legitimate unlinked staff with `select public.link_auth_user('<user id>', '<auth uid>');` from the SQL editor.

## Slice 0: repository stabilization
`pnpm-lock.yaml` still listed three dependencies removed from `apps/web/package.json`. Lockfile only; `--frozen-lockfile` passes.

## Slice 1: authentication and data-access hardening
### Problems found
| # | Problem | Evidence |
|---|---|---|
| 1 | Any bearer token starting with `demo` was accepted as a company admin, in production too | code |
| 2 | Sign-up metadata (chosen by the registrant) set organization and role, in a DB trigger and in the API | reproduced on local Postgres |
| 3 | `link_auth_user` was callable with the anon key, allowing account takeover | reproduced |
| 4 | With the intended `users_update_self` policy, staff could change their own role | reproduced |
| 5 | A company admin could assign `SUPER_ADMIN` through the users API | code |
| 6 | Database errors were replaced with fake success data (`lib/prisma.ts`) | code |

### Changes
- `authenticate` and `/auth/login` match staff by `auth_user_id` only. No email fallback, no auto-creation.
- Demo token requires `ALLOW_DEMO_AUTH=true` and is never accepted in production. **Local demo mode now needs this flag.**
- Tenant APIs cannot grant `SUPER_ADMIN` or modify a platform admin.
- Plain Prisma client: failures now surface as errors. Endpoints that looked healthy may now return 500; that is a real fault that was hidden.
- Migration `00009`: sign-up trigger provisions nothing; RPC helpers restricted to service role; no direct writes for anon/authenticated; RLS enabled on all public tables.
- API endpoints added: none. Database tables changed: none.

### Tests run
- API vitest: baseline 245 pass / 32 fail (277); after 252 / 32 (284). No new failures. The 7 new tests pass.
- API type check: 1 pre-existing error in `src/main.ts`, unchanged.
- Migration: applied twice on local Postgres 16 with stubbed Supabase roles; attacks 2-4 succeed before and fail after.
- Web vitest 64/64; web type check 10 pre-existing errors.
- Prisma client was generated with placeholder engines (downloads blocked): no test here ran a real Prisma query.
- Not run: integration tests, production build, anything against the real Supabase project.

## Found, not yet fixed
- `00004_rls_policies.sql` uses `create policy if not exists`, which Postgres rejects: none of its 119 policies are created from the repo. Production's real policies are unknown; realtime may depend on them.
- Invited users get no Supabase auth account, so they appear unable to sign in.
- `/auth/register` returns internal error text; `/api/v1` returns initialization error detail.
- CORS allows any `*.vercel.app` origin with credentials.
- Storage policies not reviewed.

## Not started
Public marketplace, customer portal, inquiries, publishing, superadmin. No marketplace or customer-account tables exist in the schema yet. Preview adapters are unchanged.
