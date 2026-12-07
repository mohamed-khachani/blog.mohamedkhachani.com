import { test } from 'node:test';
import assert from 'node:assert/strict';
import { articleSchema, slugify } from '../src/lib/metadata.ts';
import { readingTime } from '../src/lib/reading-time.ts';
import { related, visible } from '../src/lib/related-articles.ts';
import spec from '../schemas/article.schema.json';
import topics from '../src/config/topics.json';
const valid = {
  title: 'A title',
  description: 'A description',
  publishedAt: '2026-12-06',
  topic: 'mathematics',
};
test('schema validates required fields, defaults, dates, types, and cover accessibility', () => {
  const result = articleSchema.parse(valid);
  assert.equal(result.draft, true);
  assert.equal(result.featured, false);
  assert.deepEqual(result.tags, []);
  for (const data of [
    { ...valid, title: '' },
    { ...valid, publishedAt: 'bad' },
    { ...valid, publishedAt: null },
    { ...valid, publishedAt: '2026-02-31' },
    { ...valid, publishedAt: 42 },
    { ...valid, canonicalUrl: 'javascript:alert(1)' },
    { ...valid, topic: 'invalid' },
    { ...valid, draft: 'false' },
    { ...valid, tags: ['Unsafe tag'] },
    { ...valid, cover: '/a.png' },
    { ...valid, updatedAt: '2026-12-01' },
  ])
    assert.equal(articleSchema.safeParse(data).success, false);
});
test('shared specification matches Astro fields, topic enums, and defaults', () => {
  const parsed = articleSchema.parse(valid);
  assert.deepEqual(
    Object.keys(articleSchema.shape).sort(),
    Object.keys(spec.properties).sort(),
  );
  assert.deepEqual(
    spec.properties.topic.enum,
    topics.map((t) => t.id),
  );
  for (const [key, rule] of Object.entries(spec.properties)) {
    if ('default' in rule) assert.deepEqual(parsed[key], rule.default);
  }
  for (const topic of spec.properties.topic.enum)
    assert.equal(articleSchema.safeParse({ ...valid, topic }).success, true);
});
test('slug generation is URL-safe and consistent', () => {
  assert.equal(
    slugify('Understanding Rust Ownership!'),
    'understanding-rust-ownership',
  );
  assert.equal(slugify('  Café & Signals  '), 'cafe-signals');
  assert.equal(slugify('../A/B'), 'a-b');
});
test('reading time excludes frontmatter and markup, accounts for code and math', () => {
  assert.equal(
    readingTime('---\ntitle: ' + 'word '.repeat(1000) + '\n---\nHello'),
    1,
  );
  assert.equal(readingTime('word '.repeat(441)), 3);
  assert.ok(readingTime('```python\n' + 'print(1)\n'.repeat(100) + '```') >= 3);
  assert.equal(
    readingTime('<Figure src={img} alt="' + 'word '.repeat(1000) + '"/>Hello'),
    1,
  );
});
test('related articles prefer topic and shared tags and exclude the current article', () => {
  const a = { id: 'a', data: { topic: 'math', tags: ['python'] } };
  const b = { id: 'b', data: { topic: 'math', tags: ['python'] } };
  const c = { id: 'c', data: { topic: 'other', tags: [] } };
  assert.deepEqual(related(a, [a, c, b], 1), [b]);
  assert.deepEqual(related(a, [a]), []);
});
test('drafts are only included in development', () => {
  const all = [{ data: { draft: true } }, { data: { draft: false } }];
  assert.equal(visible(all).length, 1);
  assert.equal(visible(all, true).length, 2);
});

test('300 articles are split into bounded batches and all can be reached', async () => {
  const { batches, ARTICLE_PAGE_SIZE, filterArticles } =
    await import('../src/lib/pagination.ts');
  const entries = Array.from({ length: 300 }, (_, i) => ({
    id: `article-${i}`,
    title: `Article ${i}`,
    description: 'Example',
    topic: i % 2 ? 'mathematics' : 'research',
    topicName: 'Topic',
    tags: [i % 2 ? 'math' : 'test'],
    year: i < 100 ? '2025' : '2026',
    date: '7 Dec 2026',
    dateISO: '2026-12-07',
    minutes: 3,
    draft: false,
  }));
  const pages = batches(entries);
  assert.equal(ARTICLE_PAGE_SIZE, 10);
  assert.equal(pages.length, 30);
  assert.equal(pages[0].length, 10);
  assert.deepEqual(pages.flat(), entries);
  assert.equal(
    filterArticles(entries, { topic: 'mathematics', year: '2026', tag: 'math' })
      .length,
    100,
  );
  assert.equal(
    filterArticles(entries, { q: 'Article 299' })[0].id,
    'article-299',
  );
  assert.throws(() => batches(entries, 0));
});
test('topic discovery excludes every empty topic', async () => {
  const { populatedTopics } = await import('../src/lib/topics.ts');
  assert.deepEqual(populatedTopics([]), []);
  assert.deepEqual(
    populatedTopics([
      { data: { topic: 'mathematics' } },
      { data: { topic: 'mathematics' } },
    ]).map((t) => [t.id, t.count]),
    [['mathematics', 2]],
  );
});
