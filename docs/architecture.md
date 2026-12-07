# Architecture

## Static content flow

`src/content.config.ts` loads `**/index.mdx` with Astro's build-time glob loader. The loader derives each ID from the parent directory. Zod validates frontmatter before pages render. `src/lib/articles.ts` is the central publication boundary: drafts are returned only when `import.meta.env.DEV` is true. Every route, feed, and related-article query uses that function.

The article route loads rendered MDX and headings, then composes `ArticleLayout` with the shared component mapping. It contains no scrolling, search, or component implementation logic. The layout owns header metadata, table of contents, series, related and adjacent navigation, and structured data. Small scripts own interaction.

The explicit sitemap route and RSS additionally exclude `noindex`. Pagefind indexes only pages marked `data-pagefind-body`; non-indexable articles have no searchable body. Navigation and related content are excluded. Search includes article headers, body text, headings, topic, and tags. Drafts never produce production routes.

## Styling and typography

Tailwind v4 is integrated through its Vite plugin. Most editorial rules use semantic component classes because long-form content benefits from shared typographic rules. CSS variables define each theme independently. Fonts are Fontsource-served local WOFF2 assets with OFL license copies. Literata is reserved for reading; Inter handles UI and headings; JetBrains Mono handles code and metadata.

The homepage is text-first: a short introduction, two selected articles, recent writing, and populated topics. It omits decorative illustrations, animated terminals, and empty topic links. `populatedTopics` supplies the same rule to the homepage, topic directory, topic routes, and sitemap.

Article lists render at most ten rows. Further pages are generated as small static JSON files under `article-pages/` and fetched only when Load more is pressed. Filtering loads a compact, body-free `article-index.json` on demand, matches metadata, and renders ten matching rows at a time. Topic and tag lists use the same batch loader. With JavaScript disabled, the archive remains a complete navigation fallback.

## JavaScript boundaries

The site shell handles the persistent light/dark preference and a circular View Transition originating at the theme icon (with an immediate reduced-motion or unsupported-browser fallback) and the native search dialog. Search lazily imports the locally generated Pagefind index on first use. The custom search interface uses native controls and links, highlights only sanitized `<mark>` content, and filters by topic or tag. No remote search API is involved.

Article interactions use native DOM APIs: a passive scroll handler scheduled through requestAnimationFrame, ResizeObserver for content changes, IntersectionObserver for section highlighting, accessible code tabs, table sorting, image dialogs, and clipboard helpers. The progress calculation uses the article's own geometry and reaches one when its bottom reaches the viewport bottom.

PDF.js is dynamically imported only after a viewer's Load button is pressed. Its worker is bundled locally. It paints a canvas; the original PDF link remains the accessible text alternative. Mermaid loads only near a diagram and uses strict security mode. Simple interactive demonstrations have no framework or external library. Components can bring their own scripts without changes to the article layout.

## Reproducible external content

GitHub previews accept directly supplied source or an explicitly populated immutable-commit cache. Production builds do not fetch GitHub. `scripts/cache-github.mjs` is an opt-in author command; use a full commit hash and copy the cache to your build environment, or supply source in MDX. Missing caches produce a usable original-source link. No credentials enter a browser bundle.

Embeds require HTTPS, an allowlisted provider host, and a provider-specific URL path. They show the destination before loading. A click creates a sandboxed iframe with a descriptive title and a fallback link. There is no generic raw-HTML component. MDX itself remains trusted repository code: do not accept unreviewed contributions as safe data.

## Deliberate limitations

- Mermaid renders client-side on intersection rather than requiring a browser during the build. Its optional diagram chunks are large; ordinary pages do not load them. For a publication with many diagrams, checked-in SVG exports are the simplest faster alternative.
- GitHub metadata is supplied by authors; star counts and mutable live metrics are omitted. Gists are source references or supplied static previews, rather than blocking third-party scripts.
- PDF canvas text is not selectable in the embedded preview. The original PDF is linked for browser-native reading and assistive technology.
- Remote embeds depend on provider availability and framing policy. The site remains readable without loading them.
- Cover and social-image metadata use public URLs. Colocated image optimization is available through imported Figure props.
- Reading time heuristics cannot fully infer the complexity of custom MDX components.
- Citations use explicit stable IDs and first-citation numbering. Reference lists use array order; authors must keep that order consistent or provide explicit inline numbers. Repeated occurrences receive unique anchors and backlinks.
- Search returns at most 20 results at once and reports the total. Article listings fetch static batches of ten; they never pre-render hundreds of hidden article rows.
- Root-path deployment is supported. A project under a URL subpath requires auditing all leading-slash links and the search index path.
- The default social image is a checked-in PNG rendered from the editable `src/assets/social-template.svg` source and centralized site identity. Run `npm run generate:social` after editing it; ordinary builds do not need a browser.

These tradeoffs keep builds offline, the content portable, and the browser framework-free. No Lighthouse score is assumed; measured results and audit scope are recorded separately.
