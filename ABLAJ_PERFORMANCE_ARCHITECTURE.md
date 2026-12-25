# Performance and scale
No performance measurement has been taken. These are targets.

| Target | Goal | How measured |
|---|---|---|
| LCP / INP / CLS | ≤2.5 s / ≤200 ms / ≤0.1 | field data at p75, lab run in CI |
| Public API p95 | ≤300 ms | server timing and logs |
| Cached search p95 | ≤200 ms | load test with seeded data |
| Availability | 99.9% | external uptime probe |

**Frontend:** server components for public pages; client only where interactive; `next/image` with AVIF/WebP; virtualise large tables; budget bundle size.
**Backend:** pagination with maximum size; select only needed fields; log slow queries; pooled connections for serverless; keep API region close to the database.
**Search:** Postgres first (B-tree filters, `pg_trgm`, Arabic normalisation column). PostGIS when map search is built. External engine only if measured latency or relevance fails.

## Caching
| Data | Cache | Invalidated by |
|---|---|---|
| Listing, project, organization pages | ISR with tags | publish, price, status, slug, suspension |
| Search results | short TTL (≤60 s) | tags on the same events |
| Availability at inquiry or reservation | never cached | |
| User-specific, analytics | private; precompute heavy aggregates | scheduled |

Database stays the source of truth. Suspension must purge immediately.
**Jobs:** hosting is serverless, so choose between Postgres outbox plus cron and a managed queue. BullMQ needs a long-running worker, which the current setup does not have.
