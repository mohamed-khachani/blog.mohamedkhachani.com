import type { CollectionEntry } from 'astro:content';
import { dateLabel, minutes } from './articles';
import { topicName } from '../config/topics';
import type { ArticleSummary } from './pagination';
export function summarize(article: CollectionEntry<'blog'>): ArticleSummary {
  const a = article.data;
  return {
    id: article.id,
    title: a.title,
    description: a.description,
    topic: a.topic,
    topicName: topicName(a.topic),
    tags: a.tags,
    year: String(a.publishedAt.getUTCFullYear()),
    date: dateLabel(a.publishedAt),
    dateISO: a.publishedAt.toISOString(),
    minutes: minutes(article.id),
    draft: a.draft,
    cover: a.cover,
    coverAlt: a.coverAlt,
  };
}
