# Static deployment

## Build contract

```bash
npm ci
SITE_URL=https://blog.example.com npm run build
npm run test:links
```

The result is a conventional static `dist/` tree. Deploy it intact, including `pagefind/`, `_astro/`, fonts, public downloads, `rss.xml`, `robots.txt`, `sitemap.xml`, and `404.html`. There is no adapter, runtime endpoint, database, or secret. Set the same final URL in `src/config/site.ts`, or use the build-time `SITE_URL` override. Sitemap and feed URLs must be absolute.

Enable HTTPS, compression, and ordinary directory-index handling on your host. HTML can use a short cache lifetime; hashed `_astro` files can be cached immutably. Do not cache HTML forever. Keep HTML and its search index from the same build together to avoid stale result links.

## Cloudflare Pages, Netlify, and Vercel

Connect the repository, select a supported Node version, use `npm run build` as the build command, and `dist` as the output directory. Set `SITE_URL` to the canonical production origin. No serverless function or framework adapter is needed. Provider defaults normally handle folder-based pages; configure a custom 404 if necessary.

## GitHub Pages

Use a custom domain or a user/organization root site for the current root-path configuration. Build in any workflow and publish `dist` as the Pages artifact. If publishing through a branch, include an empty `.nojekyll` file so `_astro` is served. A project site at `username.github.io/repository/` needs base-path support across config, links, asset URLs, and Pagefind imports before publishing; setting Astro's `base` alone is not sufficient with the current explicit leading-slash links.

## Nginx or another conventional static server

Point the document root at the deployed build and serve directory indexes. For Nginx, a typical location is `try_files $uri $uri/ =404;` with `error_page 404 /404.html;`. Do not rewrite unknown paths to `index.html`; this is a multi-page static publication, not a single-page app.

PDF.js workers require `.mjs` files to be served with a JavaScript MIME type. WebAssembly search files require `application/wasm`. Modern static hosts handle both automatically. A strict content security policy must account for local module scripts, PDF workers, and only the explicitly enabled external iframe providers.

## Verify after deployment

Open an article directly, refresh a topic route, test the 404, search for a body phrase, load a PDF, and confirm RSS and sitemap use the final domain. Check both themes. Re-run a performance audit on the deployed host because caching, compression, and network conditions affect results.
