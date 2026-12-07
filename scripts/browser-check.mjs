import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const base = process.env.TEST_URL || 'http://localhost:4322';
const output = process.env.TEST_OUTPUT || '/tmp/fieldnotes-browser';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ reducedMotion: 'reduce' });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
const results = [];
for (const viewport of [
  { width: 1440, height: 1000 },
  { width: 820, height: 1180 },
  { width: 390, height: 844 },
]) {
  await page.setViewportSize(viewport);
  for (const path of [
    '/',
    '/blog/',
    '/topics/',
    '/archive/',
    '/about/',
    '/blog/gradient-descent/',
  ]) {
    await page.goto(base + path);
    await page.evaluate(() => document.fonts.ready);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      `Overflow ${path} at ${viewport.width}`,
    );
    results.push({ path, viewport: viewport.width, title: await page.title() });
  }
  await page.goto(base + '/');
  await page.screenshot({
    path: `${output}/home-${viewport.width}.png`,
    fullPage: true,
  });
}
await page.setViewportSize({ width: 1440, height: 1000 });
await page.goto(base + '/');
for (const theme of ['dark', 'light']) {
  if ((await page.locator('html').getAttribute('data-theme')) !== theme)
    await page.locator('#theme').click();
  await page.reload();
  assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
}
await page.locator('#theme').click();
await page.screenshot({ path: `${output}/home-dark.png`, fullPage: true });
await page.locator('#theme').click();
const audits = [];
for (const path of [
  '/',
  '/blog/',
  '/blog/gradient-descent/',
  '/topics/',
  '/search/',
]) {
  await page.goto(base + path);
  const audit = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  audits.push({
    path,
    violations: audit.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.map((n) => n.target),
    })),
  });
}
await page.goto(base + '/search/');
const input = page.getByRole('searchbox');
await input.fill('gradient');
await page.waitForFunction(() =>
  document.querySelector('.pagefind-ui__results li'),
);
assert.ok((await page.locator('.pagefind-ui__result').count()) > 0);
assert.ok((await page.locator('mark').count()) > 0);
assert.ok(
  (await page
    .getByRole('link', {
      name: 'Gradient descent, from intuition to implementation',
      exact: true,
    })
    .count()) > 0,
);
await page.selectOption('select[name="topic"]', 'Artificial Intelligence');
await page.waitForTimeout(300);
assert.ok((await page.locator('.pagefind-ui__result').count()) > 0);
await page.goto(base + '/');
await page.keyboard.press('Meta+k');
await page.waitForSelector('dialog[open] input');
await page.keyboard.press('Escape');
assert.equal(await page.locator('dialog[open]').count(), 0);
await page.goto(base + '/blog/');
await page.selectOption('select[name="topic"]', 'electronics');
await page.waitForFunction(
  () => document.querySelectorAll('#article-list .article-row').length === 1,
);
await page.getByRole('button', { name: 'Reset', exact: true }).click();
await page.waitForFunction(
  () =>
    Array.from(document.querySelectorAll('#article-list .article-row')).filter(
      (e) => !e.hidden,
    ).length === 6,
);
await page.goto(base + '/blog/gradient-descent/');
assert.ok((await page.locator('.katex-mathml math').count()) > 0);
assert.ok((await page.locator('.astro-code').count()) > 0);
await page.getByRole('button', { name: 'Take a step', exact: true }).click();
assert.match(await page.locator('[data-result]').textContent(), /step 1/);
await page
  .locator('#article-content')
  .evaluate((el) =>
    scrollTo(0, el.getBoundingClientRect().bottom + scrollY - innerHeight),
  );
await page.waitForTimeout(150);
assert.equal(
  await page
    .locator('.reading-progress')
    .evaluate((el) => getComputedStyle(el).transform),
  'matrix(1, 0, 0, 1, 0, 0)',
);
await page.screenshot({
  path: `${output}/article-desktop.png`,
  fullPage: true,
});
await page.goto(base + '/blog/benchmarking-python-rust-go/');
await page.getByRole('tab', { name: 'Rust', exact: true }).click();
assert.equal(
  await page
    .getByRole('tab', { name: 'Rust', exact: true })
    .getAttribute('aria-selected'),
  'true',
);
await page.getByRole('tab', { name: 'Rust', exact: true }).press('ArrowRight');
assert.equal(
  await page
    .getByRole('tab', { name: 'Go', exact: true })
    .getAttribute('aria-selected'),
  'true',
);
await page.goto(base + '/blog/distributed-web-crawler/');
await page.locator('[data-mermaid]').scrollIntoViewIfNeeded();
await page.waitForSelector('[data-mermaid] svg', { timeout: 15000 });
await writeFile(
  `${output}/results.json`,
  JSON.stringify({ results, audits, errors }, null, 2),
);
console.log(
  JSON.stringify({ pages: results.length, audits, errors, output }, null, 2),
);
await browser.close();
assert.equal(errors.length, 0, 'Browser errors');
assert.equal(
  audits.flatMap((a) => a.violations).length,
  0,
  'Accessibility violations',
);
