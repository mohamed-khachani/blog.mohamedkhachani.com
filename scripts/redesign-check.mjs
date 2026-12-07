import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const base = process.env.TEST_URL || 'http://localhost:4322';
const browser = await chromium.launch();
const context = await browser.newContext({ reducedMotion: 'reduce' });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const output = '/tmp/fieldnotes-redesign';
await mkdir(output, { recursive: true });
try {
  for (const viewport of [
    { width: 1440, height: 1000 },
    { width: 820, height: 1180 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto(base + '/');
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator('select#theme').count(), 0);
    assert.equal(
      await page.locator('.home-topics a[href="/topics/mathematics/"]').count(),
      0,
    );
    assert.equal(
      await page.locator('.home-topics a[href="/topics/research/"]').count(),
      0,
    );
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.screenshot({
      path: `${output}/home-${viewport.width}.png`,
      fullPage: true,
    });
    await page.locator('[data-open-search]').click();
    await page.waitForSelector('#search-dialog[open] input');
    const centered = async () => {
      const r = await page.locator('#search-dialog').boundingBox();
      assert.ok(Math.abs(r.x + r.width / 2 - viewport.width / 2) <= 2);
      assert.ok(Math.abs(r.y + r.height / 2 - viewport.height / 2) <= 2);
    };
    await centered();
    await page.locator('#search-dialog input').fill('gradient');
    await page.waitForSelector('#search-dialog .pagefind-ui__result');
    await centered();
    await page.screenshot({ path: `${output}/search-${viewport.width}.png` });
    await page.keyboard.press('Escape');
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(base + '/blog/');
  const initial = await page.locator('#article-list .article-row').count();
  assert.ok(initial <= 10);
  const fixture = Array.from({ length: 10 }, (_, i) => ({
    id: `loaded-${i}`,
    title: `Loaded article ${i}`,
    description: 'This article was fetched as part of the next static batch.',
    topic: 'mathematics',
    topicName: 'Mathematics',
    tags: ['math'],
    year: '2026',
    date: '7 Dec 2026',
    dateISO: '2026-12-07',
    minutes: 3,
    draft: false,
  }));
  let requests = 0;
  await page.route('**/article-pages/all/2.json', (route) => {
    requests++;
    return route.fulfill({
      json: { items: fixture, total: 300, hasMore: true },
    });
  });
  assert.equal(requests, 0);
  await page.locator('[data-load-more]').evaluate((el) => (el.hidden = false));
  await page.locator('[data-load-more]').click();
  await page.waitForFunction(
    (n) => document.querySelectorAll('#article-list .article-row').length === n,
    initial + 10,
  );
  assert.equal(requests, 1);
  assert.match(await page.locator('#filter-status').textContent(), /of 300/);
  await page.selectOption('select[name="topic"]', 'electronics');
  await page.waitForFunction(
    () => document.querySelectorAll('#article-list .article-row').length === 1,
  );
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await page.waitForFunction(
    (n) => document.querySelectorAll('#article-list .article-row').length === n,
    initial,
  );
  await page.goto(base + '/topics/');
  assert.equal(await page.locator('.topic-item').count(), 5);
  await page.goto(base + '/blog/gradient-descent/');
  assert.equal(
    await page
      .locator('.prose')
      .evaluate((el) => getComputedStyle(el).fontFamily.includes('Literata')),
    true,
  );
  await page.screenshot({
    path: `${output}/article-desktop.png`,
    fullPage: true,
  });
  await context.close();
  const animatedContext = await browser.newContext({
    viewport: { width: 1200, height: 850 },
    reducedMotion: 'no-preference',
  });
  const animated = await animatedContext.newPage();
  await animated.goto(base + '/');
  await animated.evaluate(() => {
    window.__themeAnimations = [];
    const original = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      window.__themeAnimations.push({ frames, options });
      return original.call(this, frames, options);
    };
  });
  await animated.locator('#theme').click();
  await animated.waitForTimeout(700);
  assert.equal(
    await animated.locator('html').getAttribute('data-theme'),
    'dark',
  );
  const animations = await animated.evaluate(() => window.__themeAnimations);
  assert.ok(
    animations.some(
      (a) =>
        a.options.pseudoElement === '::view-transition-new(root)' &&
        a.frames.clipPath[0].startsWith('circle(0px'),
    ),
  );
  await animated.screenshot({
    path: `${output}/home-dark.png`,
    fullPage: true,
  });
  await animated.reload();
  assert.equal(
    await animated.locator('html').getAttribute('data-theme'),
    'dark',
  );
  await animatedContext.close();
  assert.deepEqual(errors, []);
  await writeFile(
    `${output}/results.json`,
    JSON.stringify(
      {
        centeredSearch: true,
        viewportWidths: [1440, 820, 390],
        batchLoading: true,
        initialRows: initial,
        simulatedCatalog: 300,
        themeReveal: true,
        emptyTopicsHidden: true,
        errors,
      },
      null,
      2,
    ),
  );
  console.log(
    'Redesign checks passed: centered search, three viewports, static batch loading, 300-article simulation, filtering, empty topics, and radial theme reveal.',
  );
} finally {
  await browser.close();
}
