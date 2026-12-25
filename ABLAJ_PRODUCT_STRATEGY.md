# Product strategy
## Target and first releases
| Segment | Smallest sellable release | Missing today |
|---|---|---|
| Developer (**recommended first**) | inventory with holds, CRM, reservation, payment plan, collections, contract | integrity fixes, EOI, audit, reminders |
| Brokerage | CRM, matching, viewings, commissions, listing publishing | marketplace, shared inventory |
| Property manager | leases, rent, maintenance | almost everything; later |
| Enterprise group | the above plus entities, branches, custom roles | later |

The choice of developers first is a recommendation from the existing schema, not from customer research. Confirm it.

## Differentiators
| Idea | User problem | Value / edge | Data needed | Effort | Depends on | Priority |
|---|---|---|---|---|---|---|
| One property record | conflicting availability | trust; fewer double sales | unit, events, listings | L | Stage 0, 1 | P0 |
| Verified, live availability on public listings | stale listings | marketplace credibility | same | M | Stage 1 | P1 |
| Financial visibility per unit/deal | spreadsheets | management value | ledger-like payments | L | Stage 6 | P1 |
| Explainable matching | slow shortlisting | faster sales | preferences, inventory | M | clean inventory | P1 |
| Broker network with deal registration | commission disputes | network effect | sharing grants, audit | XL | Stage 7 | P2 |
| Post-sale lifecycle | lost after handover | retention, recurring revenue | leases, work orders | XL | Stage 8 | P2 |
| Copilot | reporting effort | convenience | clean data, permissions | L | Stages 0–6 | P2 |

Relationship graph: a property of the data model, not a product.

## Module classification and priority
| Domain | Status | P |
|---|---|---|
| Identity, roles, audit | extend | P0 |
| Property, inventory | extend | P0 |
| CRM | existing, verify | P0 |
| Sales, payments | extend | P0 |
| Contracts, documents | extend | P1 |
| Marketplace | new | P1 |
| Customer portal | new | P1 |
| Platform control plane (operators, moderation) | new | P1 (operators P0) |
| Marketing automation | extend + integration | P1 |
| Subscriptions, entitlements | new | P1 |
| Interactive masterplan (SVG/GeoJSON polygons over an image; no 3D) | new | P1 |
| Broker network | new | P2 |
| Leasing, facility, owner/tenant | new | P2 |
| Accounting (double entry) | integrate first | P2 / future |
| AI | new | P2 |
| Analytics and custom reports | extend | P1 / P2 |

## Prioritisation factors
| Release | Segment | Revenue | User value | Complexity | Risk if skipped |
|---|---|---|---|---|---|
| Safe core | all | enables all | high | M | severe |
| Marketplace | developer, broker | medium | high | L | medium |
| Portal | buyer | low direct | medium | L | low |
| Finance completeness | developer | high | high | L | high |
| Broker network | broker, developer | high | high | XL | medium |
| Property management | manager | high, later | high | XL | low now |
