export function related<
  T extends { id: string; data: { topic: string; tags: string[] } },
>(article: T, all: T[], limit = 3): T[] {
  return all
    .filter((a) => a.id !== article.id)
    .map((a) => ({
      a,
      score:
        (a.data.topic === article.data.topic ? 3 : 0) +
        a.data.tags.filter((t) => article.data.tags.includes(t)).length,
    }))
    .sort((a, b) => b.score - a.score || a.a.id.localeCompare(b.a.id))
    .slice(0, limit)
    .map((x) => x.a);
}
export const visible = <T extends { data: { draft: boolean } }>(
  all: T[],
  development = false,
) => all.filter((a) => development || !a.data.draft);
