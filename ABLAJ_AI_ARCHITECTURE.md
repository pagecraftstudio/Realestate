# AI architecture
None exists. Build after the data is reliable.

**Shape:** an `ai` module with provider abstraction, model routing, versioned prompts, and **tools that call the same services as the UI with the same actor**, so RBAC and tenancy cannot be bypassed. No direct SQL from a model. Retrieval filtered by organization before similarity (pgvector if needed). Per-tenant metering, budgets and logs; minimise personal data sent; fall back to the plain UI.

**Rules:** facts carry references to records; numbers come from queries, not generation; anything that writes, pays, signs or publishes is a proposal a person confirms; document text is untrusted input.

| Use case | Value | Data needed | Risk | Cost | Effort | Order |
|---|---|---|---|---|---|---|
| Listing text assistance | medium | listing | low | low | S | 1 |
| Natural-language property search | high | listings | low | low | M | 2 |
| Explainable matching (rules first, model explains) | high | preferences, inventory | medium | low | M | 3 |
| Conversation summaries | high | messages, consent | medium | medium | M | 4 |
| Contract extraction with confirmation | medium | documents | high | medium | L | 5 |
| Executive summaries | medium | analytics | medium | low | M | 6 |
| Forecasting, price analysis | medium | history that does not exist yet | high | medium | XL | later |

Evaluate each with a fixed test set, Arabic included, before release.
