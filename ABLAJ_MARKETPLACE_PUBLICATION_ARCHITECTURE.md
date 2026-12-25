# Marketplace and publication
Approved policy: participation is **opt-in**; moderation is **hybrid**; trust is MALAKY's administrative decision and is never sold.

## Data
`marketplace_enrollments` (organization, status `NOT_ENROLLED|ENROLLED|SUSPENDED`, trust `STANDARD|TRUSTED`, who and when). `listings` (unit or project, organization, state, public fields, price snapshot, published_at). Translations and slug history separate. Trust and suspension are writable only by platform operators.

## State machine
| From | To | Who |
|---|---|---|
| DRAFT, CHANGES_REQUESTED | SUBMITTED | org admin or permitted publisher |
| SUBMITTED | PUBLISHED | system, if organization is TRUSTED and checks pass |
| SUBMITTED | PENDING_REVIEW | system, otherwise |
| PENDING_REVIEW | APPROVED, REJECTED, CHANGES_REQUESTED | platform operator |
| APPROVED | PUBLISHED | system, after re-running eligibility |
| REJECTED | DRAFT | org |
| PUBLISHED | UNPUBLISHED | org or operator |
| UNPUBLISHED | SUBMITTED | org (goes through the same gate again) |
| PUBLISHED, APPROVED, PENDING_REVIEW | SUSPENDED | operator |
| SUSPENDED | DRAFT | operator |
| any non-published | ARCHIVED | org or operator |

Material edits (price excluded, photos, location, type) to a published listing of a STANDARD organization create a revision that needs review; the live version stays until approval. **This rule is a proposal and needs your decision.**

## Visibility rule (one query used by every public endpoint, sitemap and search)
listing `PUBLISHED` AND enrollment `ENROLLED` AND organization active AND unit available. Reserved or sold units leave search immediately; their page follows [SEO](ABLAJ_SEO_ARCHITECTURE.md) rules. Enrolling never publishes anything.

## Eligibility checks
Required fields in at least one language, at least one image, positive price and currency, location, unit status AVAILABLE, no duplicate live listing for the unit and purpose.

## Public API
`GET /public/listings`, `/public/listings/:slug`, `/public/projects`, `/public/organizations`, `POST /public/inquiries`. Responses are built from an explicit field list: never internal notes, staff, customers, documents, floor price or commission. Inquiries are rate-limited, consent-stamped, and create a lead owned by the listing's organization.
