# Integrations
## Existing in code (unverified against live services)
Supabase (auth, storage), Upstash (rate limiting), WhatsApp Cloud API provider with a null fallback, email provider module. Confirm which are configured.

## Pattern
Each capability has a port (`Messaging`, `Email`, `SMS`, `Payments`, `ESignature`, `Maps`, `Accounting`, `LLM`) with provider adapters. Domain code never imports a vendor SDK.

Shared requirements: per-tenant configuration with encrypted credentials; signature-verified webhooks stored raw then processed once (unique provider event ID); outbox with retries and backoff; idempotency; rate limits; audit of configuration changes; visible failure state. Failover only where an outage costs money.

## Order
| Wave | Integration | Why |
|---|---|---|
| 1 | transactional email, WhatsApp | inquiries and follow-up |
| 2 | Meta Lead Ads, UTM attribution, maps | lead flow, location search |
| 3 | payment gateway (Egypt), e-signature, PDF | collections and contracts; legal validity to confirm |
| 4 | accounting/ERP, e-invoicing where applicable | finance |
| 5 | calendar, voice, Google Ads | convenience |

Vendor choices are open; each needs a cost and compliance check, including PDPL cross-border rules.
