import {
  ARTICLE_PAGE_SIZE,
  filterArticles,
  type ArticleSummary,
} from '../lib/pagination';
function renderArticle(a: ArticleSummary): HTMLElement {
  const row = document.createElement('article');
  row.className = 'article-row';
  const main = document.createElement('div');
  main.className = 'row-main';
  const category = document.createElement('div');
  category.className = 'eyebrow';
  const topic = document.createElement('a');
  topic.href = `/topics/${a.topic}/`;
  topic.textContent = a.topicName;
  category.append(topic);
  if (a.draft) category.append(document.createTextNode(' · Draft'));
  const heading = document.createElement('h3');
  const link = document.createElement('a');
  link.href = `/blog/${a.id}/`;
  link.textContent = a.title;
  heading.append(link);
  const description = document.createElement('p');
  description.textContent = a.description;
  const meta = document.createElement('div');
  meta.className = 'article-meta';
  const date = document.createElement('time');
  date.dateTime = a.dateISO;
  date.textContent = a.date;
  const duration = document.createElement('span');
  duration.textContent = `${a.minutes} min read`;
  const dot = document.createElement('span');
  dot.textContent = '·';
  meta.append(date, dot, duration);
  main.append(category, heading, description, meta);
  row.append(main);
  if (a.cover) {
    const img = document.createElement('img');
    img.className = 'row-cover';
    img.src = a.cover;
    img.alt = a.coverAlt || '';
    img.width = 120;
    img.height = 80;
    img.loading = 'lazy';
    row.append(img);
  }
  const arrow = document.createElement('a');
  arrow.className = 'row-arrow';
  arrow.href = link.href;
  arrow.textContent = '↗';
  arrow.setAttribute('aria-label', `Read ${a.title}`);
  row.append(arrow);
  return row;
}
document
  .querySelectorAll<HTMLElement>('[data-article-browser]')
  .forEach((browser) => {
    const list = browser.querySelector<HTMLElement>('#article-list')!;
    const button =
      browser.querySelector<HTMLButtonElement>('[data-load-more]')!;
    const status = browser.querySelector<HTMLElement>('[role="status"]')!;
    const form = browser.querySelector<HTMLFormElement>('form');
    const initial = Array.from(list.children).map((node) =>
      node.cloneNode(true),
    );
    const initialTotal = Number(browser.dataset.total);
    let page = 1,
      total = initialTotal,
      filtered: ArticleSummary[] | null = null,
      catalog: Promise<ArticleSummary[]> | undefined,
      generation = 0;
    function update() {
      const shown = list.children.length;
      status.textContent = total
        ? `Showing ${shown} of ${total} articles`
        : 'No articles match. Try another filter.';
      button.hidden = shown >= total;
      button.disabled = false;
      button.firstChild!.textContent = 'Load more articles ';
    }
    function reset() {
      generation++;
      filtered = null;
      page = 1;
      total = initialTotal;
      list.replaceChildren(...initial.map((node) => node.cloneNode(true)));
      update();
    }
    button.addEventListener('click', async () => {
      const token = generation;
      button.disabled = true;
      button.firstChild!.textContent = 'Loading… ';
      try {
        if (filtered) {
          list.append(
            ...filtered
              .slice(
                list.children.length,
                list.children.length + ARTICLE_PAGE_SIZE,
              )
              .map(renderArticle),
          );
        } else {
          const response = await fetch(
            `/article-pages/${browser.dataset.group}/${page + 1}.json`,
          );
          if (!response.ok) throw new Error('Failed to load articles');
          const batch: { items: ArticleSummary[]; total: number } =
            await response.json();
          if (token !== generation) return;
          list.append(...batch.items.map(renderArticle));
          page++;
          total = batch.total;
        }
        update();
      } catch {
        if (token !== generation) return;
        status.textContent = 'Could not load articles. Please try again.';
        button.disabled = false;
        button.firstChild!.textContent = 'Try again ';
      }
    });
    form?.addEventListener('submit', (event) => event.preventDefault());
    let timer: ReturnType<typeof setTimeout>;
    const filter = async () => {
      const data = new FormData(form!);
      const filters = Object.fromEntries(
        ['q', 'topic', 'tag', 'year'].map((key) => [
          key,
          String(data.get(key) || ''),
        ]),
      );
      if (!Object.values(filters).some(Boolean)) {
        reset();
        return;
      }
      const token = ++generation;
      button.disabled = true;
      status.textContent = 'Finding articles…';
      try {
        catalog ??= fetch('/article-index.json').then((response) => {
          if (!response.ok) throw new Error('Failed to load index');
          return response.json();
        });
        const all = await catalog;
        if (token !== generation) return;
        filtered = filterArticles(all, filters);
        total = filtered.length;
        page = 1;
        list.replaceChildren(
          ...filtered.slice(0, ARTICLE_PAGE_SIZE).map(renderArticle),
        );
        update();
      } catch {
        catalog = undefined;
        if (token === generation) {
          status.textContent = 'Could not filter articles. Please try again.';
          button.disabled = false;
        }
      }
    };
    form?.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => void filter(), 120);
    });
    form?.addEventListener('reset', () => {
      clearTimeout(timer);
      setTimeout(reset);
    });
  });
