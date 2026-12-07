import { articles } from '../../../lib/articles';
import { summarize } from '../../../lib/article-summary';
import { batches } from '../../../lib/pagination';
export async function getStaticPaths() {
  const all = await articles();
  const groups = new Map([['all', all]]);
  for (const article of all) {
    for (const key of [
      `topic-${article.data.topic}`,
      ...article.data.tags.map((tag) => `tag-${tag}`),
    ]) {
      const group = groups.get(key) || [];
      group.push(article);
      groups.set(key, group);
    }
  }
  return [...groups].flatMap(([group, items]) =>
    batches(items.map(summarize)).map((itemsOnPage, index, pages) => ({
      params: { group, page: String(index + 1) },
      props: {
        items: itemsOnPage,
        total: items.length,
        hasMore: index < pages.length - 1,
      },
    })),
  );
}
export function GET({
  props,
}: {
  props: { items: unknown[]; total: number; hasMore: boolean };
}) {
  return Response.json(props);
}
