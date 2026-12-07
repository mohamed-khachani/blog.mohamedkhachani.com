import rss from '@astrojs/rss';
import { articles, articleUrl } from '../lib/articles';
import { site } from '../config/site';
export async function GET() {
  return rss({
    title: site.seo.title,
    description: site.description,
    site: site.url,
    items: (await articles())
      .filter((a) => !a.data.draft && !a.data.noindex)
      .map((a) => ({
        title: a.data.title,
        pubDate: a.data.publishedAt,
        description: a.data.description,
        link: articleUrl(a.id),
      })),
  });
}
