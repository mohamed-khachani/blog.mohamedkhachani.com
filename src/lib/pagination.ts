export const ARTICLE_PAGE_SIZE = 10;
export function batches<T>(items: T[], size = ARTICLE_PAGE_SIZE): T[][] {
  if (!Number.isInteger(size) || size < 1)
    throw new Error('Batch size must be a positive integer');
  return Array.from({ length: Math.ceil(items.length / size) }, (_, index) =>
    items.slice(index * size, (index + 1) * size),
  );
}
export interface ArticleSummary {
  id: string;
  title: string;
  description: string;
  topic: string;
  topicName: string;
  tags: string[];
  year: string;
  date: string;
  dateISO: string;
  minutes: number;
  draft: boolean;
  cover?: string | null;
  coverAlt?: string | null;
}
export function filterArticles(
  items: ArticleSummary[],
  filters: { q?: string; topic?: string; tag?: string; year?: string },
) {
  const query = filters.q?.trim().toLowerCase();
  return items.filter(
    (a) =>
      (!query || `${a.title} ${a.description}`.toLowerCase().includes(query)) &&
      (!filters.topic || a.topic === filters.topic) &&
      (!filters.tag || a.tags.includes(filters.tag)) &&
      (!filters.year || a.year === filters.year),
  );
}
