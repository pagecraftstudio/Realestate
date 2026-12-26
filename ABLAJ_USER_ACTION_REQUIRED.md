# Actions only you can take
**Before pushing:** pushing to `main` deploys. Upgrade the database first (migration guide), or the deployed code will fail.

1. Back up production, then run the upgrade steps in `ABLAJ_DATABASE_MIGRATION_GUIDE.md`.
2. Vercel: confirm `CRON_SECRET` and `COOKIE_SECRET` are set; set `NEXT_PUBLIC_APP_URL`; leave `NEXT_PUBLIC_ALLOW_DEMO_SESSION` unset.
3. Supabase Auth: add `<app url>/accept-invite` to redirect URLs; configure email sending.
4. Rotate any credential ever committed (checklist: database password, Supabase service role and JWT secret, any third-party keys).
5. Decide: build the marketplace backend next; default currency and timezone; subscription and billing rules; Next 15 and Fastify 5 upgrades; allowed CORS origins.
