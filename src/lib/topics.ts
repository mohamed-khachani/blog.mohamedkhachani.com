import { topics } from '../config/topics';
export function populatedTopics(articles: { data: { topic: string } }[]) {
  const counts = new Map<string, number>();
  for (const article of articles)
    counts.set(article.data.topic, (counts.get(article.data.topic) || 0) + 1);
  return topics.flatMap((topic) => {
    const count = counts.get(topic.id) || 0;
    return count ? [{ ...topic, count }] : [];
  });
}
