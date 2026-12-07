export function readingTime(source: string): number {
  const body = source.replace(/^---[\s\S]*?---/, '');
  const code = [...body.matchAll(/```[\s\S]*?```/g)].reduce(
    (n, m) => n + m[0].split('\n').length - 2,
    0,
  );
  const math = [...body.matchAll(/\$\$[\s\S]*?\$\$/g)].length;
  const prose = body
    .replace(/```[\s\S]*?```/g, '')
    .replace(/\$\$[\s\S]*?\$\$/g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/^(import|export).*$/gm, '')
    .replace(/\{[\s\S]*?\}/g, '');
  return Math.max(
    1,
    Math.ceil(prose.trim().split(/\s+/).length / 220 + code / 35 + math * 0.3),
  );
}
