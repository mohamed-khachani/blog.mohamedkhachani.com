import { mkdir, readFile, writeFile, rm, access } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
const directory = 'src/content/blog/exclusion-fixture';
let created = false;
const build = () => {
  const result = spawnSync('npm', ['run', 'build'], {
    stdio: 'pipe',
    encoding: 'utf8',
  });
  if (result.status !== 0) throw new Error(result.stdout + result.stderr);
};
try {
  try {
    await access(directory);
    throw new Error(
      'Refusing to overwrite an existing exclusion-fixture article',
    );
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const before = JSON.parse(
    await readFile('dist/pagefind/pagefind-entry.json', 'utf8'),
  ).languages.en.page_count;
  await mkdir(directory);
  created = true;
  await writeFile(
    `${directory}/index.mdx`,
    '---\ntitle: Unsearchablequasar fixture\ndescription: A temporary noindex integration fixture\npublishedAt: 2026-12-06\ntopic: research\ndraft: false\nnoindex: true\n---\n\n## Unsearchablequasar\n\nThis temporary article must never be indexed.\n',
  );
  build();
  const html = await readFile('dist/blog/exclusion-fixture/index.html', 'utf8');
  assert.ok(html.includes('name="robots" content="noindex,follow"'));
  assert.equal(html.includes('data-pagefind-body'), false);
  for (const file of ['dist/rss.xml', 'dist/sitemap.xml'])
    assert.equal(
      (await readFile(file, 'utf8')).includes('exclusion-fixture'),
      false,
    );
  const after = JSON.parse(
    await readFile('dist/pagefind/pagefind-entry.json', 'utf8'),
  ).languages.en.page_count;
  assert.equal(after, before);
  console.log(
    'noindex integration passed: page remains accessible; feed, sitemap, and search exclude it.',
  );
} finally {
  if (created) {
    await rm(directory, { recursive: true });
    build();
    console.log(
      'Removed only the temporary fixture and restored the normal production build.',
    );
  }
}
