# ABLAJ brand asset restoration (APPROVED by owner 2026-12-25)

## Sources
| Asset | Reference used |
|---|---|
| Arabic and English wordmarks | Board header (about 220px and 250px wide) |
| Horizontal and stacked layouts | Positions measured from the board's "Logo Variations" panel |
| Standalone symbol | Board "Logo Mark" |
| App icon symbol | Earlier 1024px dark icon export, after checking it against the board (99.1% shape overlap) |
| App icon container and placement | Board "App Icon" panel |
| Colors | Hex values printed on the board |

Originals are untouched and copied to `source/`. Everything outside `source/` is newly vectorized.

## Findings
- The earlier lockup PNGs do not match the board's Arabic wordmark (the foot of the jeem loses its notch; proportions differ). They were not used. Do not use them in product.
- The earlier app icon symbol matches the board. Its dark and light versions on the board overlap 97.4%; the dark geometry is used for both.
- The standalone mark and the app icon symbol differ (89.6% overlap). Both are kept as drawn.

## Method
Symbol: straight edges fitted to the pixel contours, with one quadratic curve on the long diagonal. Sub-pixel irregularities on the small triangle were treated as raster noise and drawn as three corners.
Wordmarks: 10x upscale, light blur, threshold, potrace. Container: rounded rectangle, corner radius 22.7%. No fonts and no embedded rasters.

## Colors
Deep Indigo #1F1236, Muted Lavender #8B7AA8, Warm Ivory #F7F3ED, Slate Gray #6B7280 (divider on light).
The board's painted swatches read #1F1135, #796195, #F2E8DF, #636679. Lavender and ivory differ visibly from their printed values. The printed values are used; owner to confirm.

## Validation
Visual comparison: `previews/brand-assets-comparison.png`. No visible identity change found at that size.
Wordmark overlap with the board's horizontal logo: Arabic 81.5%, English 79.2%. The reference is only tens of pixels tall, so edge error dominates; this is NOT pixel-perfect. Aspect ratios: Arabic 1.50 vs 1.45, English 6.03 vs 6.14.
Favicon: at 16px the lavender triangle is barely readable. Geometry was not adjusted.

## Not produced
- Tagline lockup: the board's tagline is too small to trace faithfully.

## Limits
Source is a 1280x853 JPEG. Corners and curves may differ slightly from the designer's master. Request the original SVG, AI or PDF for final production.

## Repository integration
Canonical files live in `apps/web/public/brand/`. `BrandMark` is the single logo component (sidebar, auth, loading, 404, marketing header, footer, mobile drawer, and through them the customer portal). Icons: `app/favicon.ico`, `app/icon.svg`, `app/apple-icon.png`, `app/manifest.ts`. apple-icon (180px) and the 192px icon are renders of the approved SVG.
Not changed: MALAKY Studio superadmin branding; theme color tokens in globals.css.

## Integration verification
- Browser check (stubbed build): home, customer login, auth, 404 in en/ar, light/dark, 1440/768/360; dashboard sidebar, collapsed state and mobile drawers. No horizontal overflow, no failed brand asset requests.
- Unit tests: web 64/64, API 7/7. i18n keys 2003/2003.
- Type check: 10 errors in superadmin views, identical without these changes.
- Integration tests: not run successfully (need real Supabase environment).
- Lint: not run. Real production build: blocked here (Google Fonts and Prisma engine downloads).
