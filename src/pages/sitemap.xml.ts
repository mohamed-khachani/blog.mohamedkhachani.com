import { site } from '../config/site';
import { articles, articleUrl } from '../lib/articles';
import { populatedTopics } from '../lib/topics';
export async function GET() {
  const all = (await articles()).filter(
    (a) => !a.data.draft && !a.data.noindex,
  );
  const paths = [
    '/',
    '/blog/',
    '/about/',
    '/archive/',
    '/topics/',
    ...populatedTopics(all).map((t) => `/topics/${t.id}/`),
    ...all.map((a) => articleUrl(a.id)),
    ...[...new Set(all.flatMap((a) => a.data.tags))].map((t) => `/tags/${t}/`),
  ];
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((p) => `<url><loc>${new URL(p, site.url)}</loc></url>`).join('')}</urlset>`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
}
