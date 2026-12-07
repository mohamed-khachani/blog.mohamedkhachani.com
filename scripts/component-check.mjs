import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(
  (process.env.COMPONENT_URL || 'http://localhost:4323') +
    '/blog/component-reference/',
);
assert.match(await page.title(), /component reference/);
const callouts = page.locator('#article-content > .callout');
const firstCallout = await callouts.nth(0).boundingBox();
const secondCallout = await callouts.nth(1).boundingBox();
assert.ok(
  firstCallout &&
    secondCallout &&
    secondCallout.y - firstCallout.y - firstCallout.height >= 20,
  'MDX callouts need consistent separation',
);
await callouts.first().scrollIntoViewIfNeeded();
await page.screenshot({
  path: '/tmp/fieldnotes-browser/mdx-spacing-desktop.png',
});
await page.setViewportSize({ width: 390, height: 844 });
await callouts.first().scrollIntoViewIfNeeded();
assert.ok(
  await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  'MDX content must fit a mobile viewport',
);
await page.screenshot({
  path: '/tmp/fieldnotes-browser/mdx-spacing-mobile.png',
});
await page.setViewportSize({ width: 1200, height: 900 });
assert.ok((await page.locator('.figure img').count()) > 0);
assert.equal(await page.locator('[data-citation]').count(), 2);
assert.equal(await page.locator('[data-reference-backlinks] a').count(), 2);
assert.equal(await page.locator('#cite-example').textContent(), '[1]');
assert.equal(await page.locator('#cite-example-2').textContent(), '[1]');
await page.locator('[data-zoom-image]').first().click();
assert.ok(await page.locator('.zoom-dialog[open]').count());
await page.keyboard.press('Escape');
await page.locator('[data-pdf-load]').click();
await page.waitForFunction(
  () =>
    document.querySelector('[data-pdf-page]')?.textContent?.includes('1 / 2'),
  { timeout: 20000 },
);
assert.ok(await page.locator('.pdf-stage canvas').count());
await page.locator('[data-pdf-next]').click();
await page.waitForFunction(() =>
  document.querySelector('[data-pdf-page]')?.textContent?.includes('2 / 2'),
);
await page.locator('[data-pdf-in]').click();
const embed = page.locator('[data-embed]').first();
assert.equal(await embed.locator('iframe').count(), 0);
await page.route('https://www.google.com/**', (r) => r.abort());
await embed.locator('[data-load-embed]').click();
assert.equal(await embed.locator('iframe').count(), 1);
await page.locator('[data-mermaid]').scrollIntoViewIfNeeded();
await page.waitForSelector('[data-mermaid] svg', { timeout: 15000 });
await page.screenshot({
  path: '/tmp/fieldnotes-browser/component-reference.png',
  fullPage: true,
});
console.log(
  JSON.stringify(
    {
      pdf: '2 pages rendered and navigated',
      figures: 'zoom dialog passed',
      embeds: 'click-to-load passed',
      mermaid: 'rendered',
      errors,
    },
    null,
    2,
  ),
);
await browser.close();
assert.equal(errors.length, 0);
