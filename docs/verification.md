# Verification

Measured locally on 7 December 2026 using Node 26.5.0, Astro 7.4.14, Pagefind 1.6.0, Playwright Chromium, axe-core, and Lighthouse 13.7.0. These are local results, not promises about an arbitrary deployed host or future content.

## Automated checks

- Astro/TypeScript: zero errors, warnings, or hints in the final check.
- Eight TypeScript tests cover schema/defaults/types/dates, shared metadata consistency, slug generation, reading time, related selection, and draft visibility.
- Ten Python tests cover lossless imports, non-interactive creation, duplicates, unsafe paths and symlinks, dry runs, publish/unpublish, unknown-field preservation, malformed YAML/encoding/types, selected assets, and missing assets.
- Production build: 31 HTML pages and an entirely local Pagefind index containing six published articles, two filter dimensions, and one language. The component-reference draft produces no production route.
- Internal-link checker validates generated links, assets, and fragment anchors. Its final count varies with configured profiles and emitted font preload links.
- Production assertions verify RSS, sitemap, robots, JSON-LD, a single Open Graph type, mathematical markup, citations, Pagefind, and the sample PDF.
- A temporary integration fixture verified that `noindex: true` leaves its route accessible while excluding it from RSS, sitemap, and the search index. The test removes its own fixture and rebuilds the normal output.

## Browser checks

The production browser suite checked home, blog, topics, archive, about, and the gradient-descent article at 1440, 820, and 390 CSS-pixel widths: 18 route/viewport combinations without horizontal document overflow. It verified light/dark icon-toggle persistence, full-text search and highlighting, topic filtering, the keyboard search dialog, listing filters and reset, mathematical rendering, code tabs and arrow navigation, interactive optimization, content-relative reading progress, and lazy Mermaid rendering. It reported no page errors.

The redesign-specific suite also verified a centered modal before and after results at all three viewport sizes, no system-theme selector, circular reveal from the theme button, no empty topic links, and real on-demand batch loading against a mocked 300-article catalog. Unit tests verify 300 entries split into 30 batches of ten without loss.

Axe checks on home, blog, the representative article, topics, and search found no WCAG A/AA violations. The separate mobile theme audit covers home and two article types in light and dark themes. Automated audits supplement, rather than replace, manual keyboard and visual inspection.

The development-only gallery was tested separately: two PDF pages rendered, page navigation and zoom worked, image zoom opened and closed, external embeds remained unloaded until clicked, and Mermaid produced SVG. Repeated citations use distinct anchors and generated backlinks. PDF pages were also rendered with Poppler and visually inspected. Third-party providers are not assumed to be available: their destination and fallback links remain visible.

## Lighthouse

Mobile Lighthouse runs used the local production preview, Lighthouse defaults for simulated mobile throttling, and headless Chromium. Final measured scores for the redesigned site:

| Page | Performance | Accessibility | Best practices | SEO |
| --- | ---: | ---: | ---: | ---: |
| Home | 100 | 100 | 100 | 100 |
| Gradient descent article | 99 | 100 | 100 | 100 |

The article's final cumulative layout shift was approximately 0.003, with 0 ms total blocking time. An earlier run exposed font-related layout shift; preloading the article's reading font reduced it. Scores can vary with CPU contention, network conditions, browser versions, and content. Compact raw measurements are saved in `docs/audits/lighthouse-summary.json`.

## Reproduce

```bash
npm ci
python3 -m venv .venv
.venv/bin/python -m pip install -r scripts/requirements.txt
npm run check
npm run test
npm run build
npm run test:production
npm run test:exclusion
```

Install a browser once if Playwright cannot find one:

```bash
npx playwright install chromium
```

Run `npm run preview` and note its printed URL. In a separate shell:

```bash
TEST_URL=http://localhost:4322 npm run test:browser
TEST_URL=http://localhost:4322 npm run test:themes
TEST_URL=http://localhost:4322 npm run test:redesign
```

The example URL reflects the port used for these measurements; use the actual printed port. Screenshots and compact browser results default to `/tmp/fieldnotes-browser/`; `TEST_OUTPUT` overrides the main suite's output directory.

For the component reference, run `npm run dev -- --port 4323`, then:

```bash
COMPONENT_URL=http://localhost:4323 npm run test:components
```

For Lighthouse, use the installed CLI and a locally installed Chrome/Chromium executable:

```bash
npx lighthouse http://localhost:4322/ --chrome-flags="--headless" --output=html --output-path=/tmp/fieldnotes-home.html
npx lighthouse http://localhost:4322/blog/gradient-descent/ --chrome-flags="--headless" --output=html --output-path=/tmp/fieldnotes-article.html
```

Re-audit the deployed site. Compression, caching, response time, and content changes are hosting-specific.

## Operational notes

Mermaid's optional dynamically imported chunks trigger a Vite size advisory. They are fetched only on pages with a diagram near the viewport. The PDF engine loads only on request. Neither is included in the homepage's runtime work. Use checked-in SVG diagrams for even smaller article payloads.

`npm audit` at implementation time reported four low-severity transitive findings. No force upgrades were applied. Review future dependency advisories alongside the lockfile and the regression checks.
