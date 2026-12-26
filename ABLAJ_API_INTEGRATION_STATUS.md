# ABLAJ Integration Status

"API tested" means automated API tests against real PostgreSQL with the identity provider faked. No screen was tested end to end against a live backend.

| Module | Status |
|---|---|
|Auth, invitations|API tested; real Supabase email delivery not verified|
|Users, teams|API tested (main paths)|
|Projects, buildings, floors, units, leads, customers|API tested|
|Reservations, deals, payments|API tested including concurrency|
|Offers, contracts, viewings, tasks, documents, communications, campaigns, commissions, notifications, analytics, audit logs, property matching|List routes run against the real schema; behaviour covered by mocked unit tests where present|
|Public marketplace|Preview sample data; labelled; not implemented|
|Inquiries, viewing requests, contact/demo form|Not implemented; disabled in production|
|Customer accounts and portal, favorites, saved searches|Not implemented; disabled in production|
|Organization publishing|Not implemented; disabled in production|
|Superadmin|Not implemented; preview data, disabled in production|
|Subscriptions and entitlements|Not implemented (only a plan field)|

## Marketplace backend still needed
No Prisma models exist for listings, enrollment, trust status, moderation, inquiries, viewing requests, favorites or customer accounts. The OPT-IN and HYBRID rules are therefore **not enforced server-side**; nothing can be published today.

"Disabled" means a native disabled fieldset and a bilingual notice when `NODE_ENV=production` and `NEXT_PUBLIC_ALLOW_DEMO_SESSION` is not `true`. Keep that variable unset in production.

## API changes
- `POST /auth/accept-invite` is new (Bearer invite token).
- `temporaryPassword` removed from invite.
- Payments accept optional `idempotencyKey`; amounts allow 2 decimals.
- Deal and reservation responses use `profile` (was `userProfile`).
- Deal status can only move forward or to CANCELLED.
