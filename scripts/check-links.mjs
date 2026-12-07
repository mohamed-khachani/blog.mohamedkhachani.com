import { readdir, readFile, access } from 'node:fs/promises';
import { join, dirname, resolve } from 'node:path';
const root = resolve('dist');
let errors = [];
let count = 0;
async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (entry.name.endsWith('.html')) {
      const html = await readFile(path, 'utf8');
      for (const match of html.matchAll(/(?:href|src)="([^"<>]+)"/g)) {
        const value = match[1].replaceAll('&amp;', '&');
        if (/^(https?:|mailto:|data:|tel:)/.test(value)) continue;
        const [url, hash] = value.split('#');
        if (!url && !hash) continue;
        const target = url
          ? resolve(
              url.startsWith('/') ? root : dirname(path),
              url.startsWith('/') ? '.' + url : url,
            )
          : path;
        if (!target.startsWith(root)) {
          errors.push(`${path}: path traversal ${value}`);
          continue;
        }
        let file = target;
        try {
          await access(file.endsWith('/') ? file + 'index.html' : file);
          const stat = await import('node:fs/promises').then((m) =>
            m.stat(file),
          );
          if (stat.isDirectory()) file = join(file, 'index.html');
          await access(file);
        } catch {
          try {
            file = join(target, 'index.html');
            await access(file);
          } catch {
            errors.push(`${path.replace(root, '')}: missing ${value}`);
            continue;
          }
        }
        if (hash && file.endsWith('.html')) {
          const content = await readFile(file, 'utf8');
          const id = decodeURIComponent(hash);
          if (
            !content.includes(`id="${id}"`) &&
            !content.includes(`id='${id}'`)
          )
            errors.push(`${path.replace(root, '')}: missing anchor ${value}`);
        }
        count++;
      }
    }
  }
}
await walk(root);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`Checked ${count} internal links and assets. No broken targets.`);
const draft = join(root, 'blog/component-reference/index.html');
try {
  await access(draft);
  throw new Error('Draft leaked into production');
} catch (e) {
  if (e.code !== 'ENOENT') throw e;
}
JSON.parse(await readFile(join(root, 'pagefind/pagefind-entry.json'), 'utf8'));
console.log('Production draft exclusion and Pagefind manifest verified.');
