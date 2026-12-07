# Writing articles

## File layout

```text
src/content/blog/my-article/
  index.mdx
  assets/
    architecture.svg
    paper.pdf
```

A directory name is the article slug. Use lowercase ASCII letters, numbers, and hyphens. Every article is MDX. Published articles appear on all listing routes; drafts are accessible only under `npm run dev`.

```yaml
---
title: "An idea worth examining"
description: "A concrete explanation of what the reader will learn."
publishedAt: 2026-12-06
updatedAt: null
draft: true
featured: false
topic: software-engineering
tags: [architecture, systems]
cover: null
coverAlt: null
series: null
seriesOrder: null
difficulty: intermediate
canonicalUrl: null
noindex: false
socialImage: null
---
```

Required: title, description, publication date, and a configured topic. Draft defaults to true; featured and noindex default to false; tags default to an empty list. Nullable fields can be omitted. Difficulty is beginner, intermediate, or advanced. Series order is a positive integer. An update date must not precede publication. A cover requires descriptive alternative text. Canonical URLs must be absolute HTTP(S) URLs.

Use `##` and `###` headings for the automatic table of contents. Astro creates heading IDs. Keep heading text distinct so links remain predictable. Reading time is calculated at build time from prose, code line counts, and display equations; it is an estimate, not a stopwatch. Raw component markup, import declarations, and frontmatter are excluded.

## Local assets

Files in `src/` do not have public URLs. Import images to use Astro's image pipeline:

```mdx
import architecture from './assets/architecture.svg';
import paper from './assets/paper.pdf?url';

<Figure src={architecture} alt="Three-stage processing pipeline" caption="Processing stages" zoom numbered />
<PDFViewer src={paper} title="Supplementary note" />
```

For stable public downloads, place files in `public/documents/` and use `/documents/file.pdf`. Cover and socialImage metadata currently accept public paths or absolute URLs; use a public cover file. Remote image dimensions are the author's responsibility. Prefer imported local images for optimization, predictable dimensions, and offline builds.

## Code and math

````mdx
```python title="train.py" numbers {2-3} expand
for epoch in range(100):
    loss = train_one_epoch()
    print(loss)
```
````

Code is highlighted at build time with Shiki. `numbers` adds line numbers, `{2-3,5}` highlights lines, `title="..."` supplies a filename, and `expand` limits the initial height with a keyboard-accessible expand button. Standard `diff` fenced code provides diff syntax colors. Copy controls copy code content without the line numbers. Language support comes from Shiki's bundled languages.

Inline math uses `$...$`; display math uses `$$` on separate lines. KaTeX renders HTML and MathML at build time. Wide equations and code scroll horizontally without widening the page. Escape MDX braces outside math and fenced code as needed.

## Editorial conventions

Explain the question before the implementation. State assumptions, units, and boundaries. Label synthetic data. Cite primary sources and include reproducible code where possible. Do not frame demonstration content as personal achievements. Use a short description, one primary topic, and a small set of useful tags.

## Publishing checklist

1. Run the Python validator and `npm run check`.
2. Review the draft in both themes and on a narrow screen.
3. Set `draft: false`, or run `python scripts/blog.py publish <slug>`.
4. Run `npm run test`, `npm run build`, and `npm run test:links`.
5. Use `npm run preview` to verify static search and article assets.

`noindex: true` emits a robots meta tag and excludes an article from Pagefind, RSS, and the explicit sitemap. It remains directly accessible and listed on the site. Draft exclusion is a separate publication rule. A static site is public: a draft flag is not an access-control mechanism for files you separately place in `public/`.
