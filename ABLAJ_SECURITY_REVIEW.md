# ABLAJ Security Review
Scope: code review and tests of the areas below. Not a penetration test.

## Resolved
- Temporary passwords removed from the API; invitations are single use and expire in 7 days.
- Invited or SUPER_ADMIN accounts cannot be activated or altered through ordinary user management.
- Suspended and cancelled organizations are refused at authentication.
- Audit log readable by company admin and super admin only.
- Registration no longer returns internal error detail.
- Web cron requires `CRON_SECRET`; WhatsApp signature comparison no longer throws on a short signature.
- Unused `@fastify/jwt` (critical advisories in its dependency) removed.
- Next.js 14.2.3 to 14.2.35 (includes the middleware authorization bypass fix).
- Demo role simulation and demo credentials limited to demo builds.

## Open
| Severity | Finding |
|---|---|
|High|Old credentials remain in Git history of a public repository. Rotate them.|
|High|Dependencies: `pnpm audit --prod` reports 96 (4 critical, 47 high; was 118). Critical: `next` (needs 15.x) and `tar` (build tooling under `@vercel/node`).|
|High|Fastify 4 has advisories fixed only in Fastify 5.|
|Medium|CORS allows any `*-pagecraft-studio.vercel.app` or localhost origin with credentials. Narrow once preview needs are known.|
|Medium|`cookie` plugin falls back to a fixed development secret if `COOKIE_SECRET` is unset.|
|Medium|No end-to-end or per-table cross-tenant test; isolation tests cover units, deals, users and one RLS path.|
|Low|Audit writes cover users, invitations, units, reservations, deals and payments only. Not logins, documents, contracts or projects.|

## Not reviewed
File upload content validation, signed URL lifetimes, SSRF, rate limits under load, security headers (no CSP or HSTS is set in `vercel.json`).

Secret scan of tracked files found only local or placeholder values. No secret values are reproduced here.
