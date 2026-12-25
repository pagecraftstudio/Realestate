# SEO
## Today
Server-rendered `[locale]` pages, canonical and hreflang helper, `robots.ts`, `sitemap.ts`. **Problem:** the sitemap and pages publish preview data. Until real data exists, mark those pages `noindex` and remove them from the sitemap (recommended early fix).

## URLs
Keep current routes: `/{locale}/marketplace/properties/{slug}`, `/projects/{slug}`, `/organizations/{slug}`, `/search`. Do not move to a new scheme. Add location landing pages (`/{locale}/marketplace/areas/{slug}`) and guides only when there is real content; new routes need your approval.

## Data
Localised slug, title, description, image, `indexable`, `published_at`, `updated_at`, slug history driving 301s. `lastmod` comes from real change times, not the request time as today.

## Rules
| Case | Response |
|---|---|
| Draft, pending, rejected, suspended | 404, not in sitemap |
| Reserved | 200, clearly labelled, kept |
| Sold or rented | 200 labelled with similar listings for a set period (proposal: 90 days), then 410 |
| Removed by organization | 410 |
| Slug changed | 301 |
| Search filters | canonical to the base or an approved landing page; other combinations `noindex` |
| Missing translation | no hreflang to an empty page |

Sitemap index once one file nears 50,000 URLs. Crawlable `?page=` pagination. Image alt text per locale.

## Structured data
`Organization`, `BreadcrumbList`, `Article` for guides. `RealEstateListing` with `Offer` may be added for meaning, but Google's gallery reportedly has no real-estate listing rich result ([summary](https://hauteliving.com/realestate/insights/real-estate-listing-schema)); promise none. Do not use `Product`.

## Market figures
Show only with source, sample size, method, currency, period, update date, and the label "asking prices" unless verified transactions.
