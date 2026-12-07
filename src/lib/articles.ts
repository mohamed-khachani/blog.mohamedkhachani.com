import { getCollection } from 'astro:content';
import { visible } from './related-articles';
import { readingTime } from './reading-time';
const sources = import.meta.glob('/src/content/blog/**/index.mdx', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;
export const articles = async () =>
  visible(await getCollection('blog'), import.meta.env.DEV).sort(
    (a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime(),
  );
export const minutes = (id: string) =>
  readingTime(sources[`/src/content/blog/${id}/index.mdx`] || '');
export const dateLabel = (date: Date) =>
  date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
export const articleUrl = (id: string) => `/blog/${id}/`;
