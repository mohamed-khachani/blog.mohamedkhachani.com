import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const base = process.env.TEST_URL || 'http://localhost:4322';
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  reducedMotion: 'reduce',
});
const page = await context.newPage();
const results = [];
for (const theme of ['light', 'dark'])
  for (const path of [
    '/',
    '/blog/gradient-descent/',
    '/blog/benchmarking-python-rust-go/',
  ]) {
    await page.goto(base + path);
    if ((await page.locator('html').getAttribute('data-theme')) !== theme)
      await page.locator('#theme').click();
    await page.waitForTimeout(200);
    const audit = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'])
      .analyze();
    results.push({
      theme,
      path,
      violations: audit.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => n.target),
      })),
    });
    if (path.includes('gradient-descent'))
      await page.screenshot({
        path: `/tmp/fieldnotes-browser/article-mobile-${theme}.png`,
        fullPage: true,
      });
  }
await writeFile(
  '/tmp/fieldnotes-browser/theme-audits.json',
  JSON.stringify(results, null, 2),
);
await browser.close();
console.log(JSON.stringify(results, null, 2));
assert.equal(results.flatMap((r) => r.violations).length, 0);
