# Security architecture

## Status, 2026-12-26
The security fixes and migration `00009` are in production, on a new Supabase project. The old project was deleted by the owner.

## Open risks, ranked
1. **Leaked keys in git history.** `.env.prod.example` held real keys for the old, now deleted, project; the file now has placeholders. Never reuse that database password.
2. **Sign-up and sign-in on the new database are not yet verified.**
3. **High: repo migrations are outdated and cannot rebuild the database;** production policies came from a corrected setup script and their behaviour is untested.
4. **High: no platform/tenant separation; no audit writes.**
5. **High: privacy law.** Egypt's PDPL (Law 151/2020, regulations 816/2025) is reported fully enforceable since 1 November 2026, with licensing and cross-border transfer requirements ([A&O Shearman](https://www.aoshearman.com/en/insights/ao-shearman-on-data/egypt-personal-data-protection-law-grace-period-ends-and-full-compliance-is-required), [Latham](https://www.lw.com/en/offices/admin/upload/SiteAttachments/Egypts-Personal-Data-Protection-Regime-vs-the-GDPR-A-Comparison.pdf)). The database host name points to an EU region. Get legal advice; this is not it.
6. **Medium:** error detail leakage, CORS pattern for team preview addresses, storage policies unreviewed, no malware scan on uploads.

## Target model
- **Identities:** three separate kinds, never one table with a role: staff membership (`user` in an organization), customer account, platform operator (`platform_operators`, MFA required). Supabase Auth proves who; our tables decide what. Never trust `user_metadata`.
- **Authorization:** every service takes an actor; organization ID comes from the session, never the request body; every referenced ID is loaded with `organizationId` in the filter.
- **Database layer:** the API connects as owner and bypasses RLS, so RLS only protects the Supabase public API. Keep default deny; grant narrow SELECT policies for realtime only. Longer term, run the API under a non-bypass role with a per-request organization setting so RLS backs up the code.
- **Public data:** separate allowlisted DTOs from separate queries (see [marketplace](ABLAJ_MARKETPLACE_PUBLICATION_ARCHITECTURE.md)).
- **Audit:** append-only, written in the same transaction as the change.

## Review checklist
| Topic | Current | Action |
|---|---|---|
| Sessions/tokens | Supabase JWT verified server-side | review expiry, revocation on suspension |
| IDOR / tenancy | org filters in services read | add cross-tenant tests for every module |
| Rate limiting | Upstash limiter with tests | cover public forms and customer auth; decide fail-open vs closed |
| Input validation | Zod schemas | validate every route; cap page sizes |
| SQL injection | Prisma parameterised | forbid unsafe raw queries |
| XSS / CSRF | React escaping; bearer tokens | add CSP; revisit CSRF if cookies are used |
| SSRF | receipt/document URLs are stored strings | never fetch user URLs server-side without allowlist |
| Uploads | MIME allowlist, 20 MB | verify content, strip EXIF from public images, scan |
| Webhooks | WhatsApp signature check exists | confirm the null provider cannot accept in production; dedupe |
| Backups/recovery | ? | confirm plan and run a restore drill |
