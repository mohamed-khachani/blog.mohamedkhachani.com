# Fieldnotes

An independent technical publication built with Astro, TypeScript, Tailwind CSS, and MDX. Static HTML is the product: there is no server, database, authentication, or proprietary hosting dependency.

## Start here

Requires Node.js **22.23.4+** (or a newer supported LTS), npm, and Python 3.10+ for the optional authoring tool. The lockfile records the exact installed versions. This implementation uses Astro 7 and its unified Markdown processor for math plugins.

```bash
npm install
npm run dev
```

Astro prints the local URL and selects another port if its default is in use. Drafts are visible in development. Edit `src/config/site.ts` before publishing: name, biography, URL, profiles, navigation, SEO defaults, footer, and feature flags live there. Empty GitHub, email, and LinkedIn fields intentionally produce no links. No professional history or research achievements are invented.

```bash
npm run check       # Astro and TypeScript diagnostics
npm run test        # TypeScript and Python unit tests
npm run build       # complete dist/ plus Pagefind search index
npm run test:links  # built internal links, assets, anchors, draft exclusion
npm run preview     # test the production output locally
```

For Python commands and tests, install its single runtime dependency:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r scripts/requirements.txt
python scripts/blog.py validate
```

`npm run test` uses `.venv/bin/python` when available, otherwise `python3`. PyYAML must be installed in that interpreter.

## Writing and publishing

Every article is `src/content/blog/<slug>/index.mdx`. Its directory name is its URL slug. Set `draft: false` to publish. The shared MDX mapping supplies technical components without repeated imports; local images and downloadable files still require explicit imports.

```bash
python scripts/blog.py new
python scripts/blog.py add ~/Documents/article.mdx
python scripts/blog.py list --drafts
python scripts/blog.py publish article-slug --dry-run
python scripts/blog.py publish article-slug
```

The six published articles are original educational examples. Any benchmark data are explicitly synthetic. A development-only component reference demonstrates the entire library at `/blog/component-reference/`.

## Project map

| Location | Responsibility |
| --- | --- |
| `src/config/` | Personal information, navigation, topic definitions |
| `schemas/article.schema.json` | Shared metadata specification for Python and TypeScript |
| `src/content.config.ts` | Build-time collection loader and Zod validation |
| `src/lib/` | Metadata, reading time, publication selection, related articles |
| `src/layouts/` | Site shell and article composition |
| `src/components/mdx/` | Reusable writing tools and shared mapping |
| `src/scripts/` | Theme, static search, article interactions |
| `src/pages/` | Small static routes, RSS, robots, and sitemap |
| `scripts/blog.py` | Safe local content management |
| `tests/` | Content logic and CLI regression tests |
| `docs/` | Authoring, components, architecture, deployment, verification |

## Guides

- [Writing articles](docs/writing-articles.md)
- [MDX component reference](docs/mdx-components.md)
- [Python content management](docs/content-management.md)
- [Architecture and tradeoffs](docs/architecture.md)
- [Static deployment](docs/deployment.md)
- [Verification results and reproduction](docs/verification.md)

## Customization

Design tokens and responsive layouts are in `src/styles/global.css`; reading typography and writing components are in `src/styles/article.css`. The palette is black, white, and blue. Both themes have their own surface, text, border, and accent values. The icon button reveals the new theme outward; reduced-motion users get an immediate switch. Use the existing variables in new components. After changing the author or site identity, run `npm run generate:social` to regenerate the checked-in social SVG and PNG from the centralized configuration. Fonts are self-hosted through Fontsource packages; license copies are in `public/fonts/licenses/`.

To add a component, create a typed `.astro` file in `src/components/mdx/`, register it in `index.ts`, add an example to the draft reference, document its props, and check its keyboard behavior and mobile layout. Use a component-local `<script>` or dynamic import for interactive dependencies. Avoid adding application-wide hydration.

To add a topic, edit `src/config/topics.json` and update `properties.topic.enum` in `schemas/article.schema.json`. The consistency test rejects divergence. Tags are created directly in frontmatter and get static listing pages automatically.

## Dependency updates

Run `npm outdated`, update related Astro packages together, and commit `package-lock.json`. Then run check, tests, production build, internal-link validation, and representative browser tests. `npm audit` should be reviewed in context; never apply force upgrades without checking compatibility. Python depends only on PyYAML; ReportLab was used to generate the included sample PDF and is not required for writing or builds.

## Hosting

Deploy the **contents of `dist/`**, including `pagefind/` and `_astro/`, to any static web server. Configure `SITE_URL` at build time for canonical URLs, RSS, robots, and sitemap. Root-domain hosting is supported directly. Subpath hosting requires a coordinated base-path change; see the deployment guide. No deployment account or CI infrastructure is required.
