import { chromium } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { readFile, writeFile } from 'node:fs/promises';
import { site } from '../src/config/site.ts';
const escape = (value) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const template = await readFile('src/assets/social-template.svg', 'utf8');
await writeFile(
  'public/social.svg',
  template.replace(
    '{{IDENTITY}}',
    escape(`${site.author} / ${site.name}`.toUpperCase()),
  ),
);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 1,
  });
  await page.goto(pathToFileURL(resolve('public/social.svg')).href);
  await page.screenshot({ path: 'public/social.png' });
  console.log(
    'Generated public/social.svg and public/social.png using the centralized site identity.',
  );
} finally {
  await browser.close();
}
