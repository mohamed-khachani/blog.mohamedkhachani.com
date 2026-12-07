import { readFile, access } from 'node:fs/promises';
import assert from 'node:assert/strict';
const rss = await readFile('dist/rss.xml', 'utf8');
const sitemap = await readFile('dist/sitemap.xml', 'utf8');
const article = await readFile('dist/blog/gradient-descent/index.html', 'utf8');
for (const document of [rss, sitemap])
  assert.equal(
    document.includes('component-reference'),
    false,
    'Draft leaked into publication metadata',
  );
assert.equal((article.match(/property="og:type"/g) || []).length, 1);
assert.ok(article.includes('BlogPosting'));
assert.ok(article.includes('BreadcrumbList'));
assert.ok(article.includes('application/ld+json'));
assert.ok(article.includes('katex-mathml'));
assert.ok(article.includes('data-pagefind-body'));
assert.ok(article.includes('data-citation="nocedal"'));
await access('dist/pagefind/pagefind.js');
await access('dist/documents/fieldnotes-sample.pdf');
assert.equal(
  (await readFile('dist/robots.txt', 'utf8')).includes('/sitemap.xml'),
  true,
);
console.log(
  'Production feed, sitemap, SEO, math, citations, search, and static assets verified.',
);
const batch = JSON.parse(
  await readFile('dist/article-pages/all/1.json', 'utf8'),
);
const catalog = JSON.parse(await readFile('dist/article-index.json', 'utf8'));
assert.ok(batch.items.length <= 10);
assert.equal(batch.total, catalog.length);
assert.equal(
  catalog.some((a) => a.draft),
  false,
);
const homepage = await readFile('dist/index.html', 'utf8');
const topicDirectory = await readFile('dist/topics/index.html', 'utf8');
for (const slug of ['mathematics', 'data-science', 'research']) {
  assert.equal(homepage.includes(`href="/topics/${slug}/"`), false);
  assert.equal(topicDirectory.includes(`href="/topics/${slug}/"`), false);
}
assert.ok(homepage.includes('class="theme-toggle"'));
assert.equal(homepage.includes('<select id="theme"'), false);
console.log(
  'Static article batches, published-only metadata, empty topic exclusion, and icon theme toggle verified.',
);
