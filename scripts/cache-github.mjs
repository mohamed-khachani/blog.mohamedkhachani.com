import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
const [repo, ref, path] = process.argv.slice(2);
if (
  !/^[\w.-]+\/[\w.-]+$/.test(repo || '') ||
  !/^([a-f0-9]{40}|[a-f0-9]{64})$/.test(ref || '') ||
  !path ||
  path.split('/').includes('..')
)
  throw new Error(
    'Usage: node scripts/cache-github.mjs owner/repo FULL_COMMIT_SHA path/to/file',
  );
const response = await fetch(
  `https://raw.githubusercontent.com/${repo}/${ref}/${path}`,
  { signal: AbortSignal.timeout(15000) },
);
if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
const text = await response.text();
if (text.length > 1_000_000) throw new Error('Preview exceeds 1 MB');
const key = createHash('sha256').update(`${repo}/${ref}/${path}`).digest('hex');
await mkdir('.cache/github', { recursive: true });
await writeFile(`.cache/github/${key}.txt`, text);
console.log(
  `Cached immutable source: .cache/github/${key}.txt. Copy this cache into CI, or supply code directly in MDX for a fully offline build.`,
);
