# SaaS commercial architecture
Today: an `Organization.plan` enum and `trialEndsAt`. No billing.

## Model
`plans` → immutable `plan_versions` → `plan_entitlements` (key, limit); `subscriptions` (organization, plan version, period, state); `subscription_addons`; `usage_records`; `invoices`; `invoice_payments`.

Code asks `can(org,'marketplace.publishing')` or `limit(org,'seats')`, never checks a plan name. Entitlement keys: crm, marketplace.publishing, broker.network, analytics.advanced, ai.tokens, storage.bytes, seats, branches, api.access.

States: TRIAL → ACTIVE → PAST_DUE → GRACE → SUSPENDED → CANCELLED. Suspension makes data read-only and exportable and hides public listings; nothing is deleted. Upgrades apply immediately with proration; downgrades at period end, blocked while over limits.

**Never an entitlement:** trust, verification, moderation outcome. Publishing entitlement does not enrol an organization; enrolment stays an explicit choice.

Start with manual invoicing by platform operators; automate after pricing is validated. Price points are not proposed here; see market signals in [competition](ABLAJ_COMPETITIVE_ANALYSIS.md).
