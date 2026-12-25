# ABLAJ master product blueprint
Status: **proposal for approval**, 2026-12-26. No application code changed to produce it.

## Product
One multi-tenant Real Estate Operating System, six surfaces on one data core: Business OS, public marketplace, customer portal, broker portal, owner/tenant portal, MALAKY Studio control plane. Today: a CRM and sales core with preview-only public, portal and platform screens.

## Principles
One record per property; asset, inventory, listing and transaction stay distinct; server-enforced tenancy; money is immutable history; modular monolith; no page counts as a feature until its journey works.

## Documents
| Topic | File |
|---|---|
| Current state | [audit](ABLAJ_CURRENT_STATE_AUDIT.md) |
| Competition | [analysis](ABLAJ_COMPETITIVE_ANALYSIS.md) |
| Strategy and priorities | [strategy](ABLAJ_PRODUCT_STRATEGY.md) |
| Domains and data | [data](ABLAJ_DOMAIN_DATA_ARCHITECTURE.md) |
| Integrity and tenancy | [integrity](ABLAJ_DATA_INTEGRITY_AND_SECURITY_ARCHITECTURE.md) |
| Security and privacy | [security](ABLAJ_SECURITY_ARCHITECTURE.md) |
| Publication | [marketplace](ABLAJ_MARKETPLACE_PUBLICATION_ARCHITECTURE.md) |
| SEO | [seo](ABLAJ_SEO_ARCHITECTURE.md) |
| Performance | [performance](ABLAJ_PERFORMANCE_ARCHITECTURE.md) |
| Open source | [reuse](ABLAJ_OPEN_SOURCE_REUSE_AUDIT.md) |
| Integrations | [integrations](ABLAJ_INTEGRATIONS_ARCHITECTURE.md) |
| AI | [ai](ABLAJ_AI_ARCHITECTURE.md) |
| Commercial | [saas](ABLAJ_SAAS_COMMERCIAL_ARCHITECTURE.md) |
| Testing and done | [quality](ABLAJ_QUALITY_AND_TESTING_STRATEGY.md) |
| Sequence | [roadmap](ABLAJ_IMPLEMENTATION_ROADMAP.md) |
| UI | existing `ABLAJ_BRAND_ASSET_RESTORATION_REPORT.md`; approved design is unchanged |

## UI direction
Keep the approved identity and screens. Improvements (states, feedback, keyboard access, reduced motion, theme colour tokens differing from the approved palette) are tracked separately from new modules.
