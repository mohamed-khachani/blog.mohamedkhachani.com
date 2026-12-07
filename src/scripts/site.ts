const themeButton = document.querySelector<HTMLButtonElement>('#theme');
let switching = false;
function syncThemeButton() {
  const dark = document.documentElement.dataset.theme === 'dark';
  themeButton?.setAttribute(
    'aria-label',
    `Switch to ${dark ? 'light' : 'dark'} theme`,
  );
  themeButton?.setAttribute('aria-pressed', String(dark));
}
syncThemeButton();
themeButton?.addEventListener('click', async () => {
  if (switching) return;
  const next =
    document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  const apply = () => {
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('theme', next);
    } catch {}
    syncThemeButton();
  };
  if (
    !document.startViewTransition ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    apply();
    return;
  }
  switching = true;
  const rect = themeButton.getBoundingClientRect();
  const x = rect.left + rect.width / 2,
    y = rect.top + rect.height / 2;
  const radius = Math.hypot(
    Math.max(x, innerWidth - x),
    Math.max(y, innerHeight - y),
  );
  const transition = document.startViewTransition(apply);
  try {
    await transition.ready;
    document.documentElement.animate(
      {
        clipPath: [
          `circle(0px at ${x}px ${y}px)`,
          `circle(${radius}px at ${x}px ${y}px)`,
        ],
      },
      {
        duration: 520,
        easing: 'cubic-bezier(.2, 0, 0, 1)',
        pseudoElement: '::view-transition-new(root)',
      },
    );
    await transition.finished;
  } catch {
    apply();
  } finally {
    switching = false;
  }
});
interface Result {
  url: string;
  meta: { title?: string; description?: string };
  excerpt: string;
}
interface SearchIndex {
  search: (
    query: string,
    options?: { filters: Record<string, string> },
  ) => Promise<{ results: { data: () => Promise<Result> }[] }>;
  filters: () => Promise<Record<string, Record<string, number>>>;
}
let engine: Promise<SearchIndex> | undefined;
function searchEngine(): Promise<SearchIndex> {
  const url = '/pagefind/pagefind.js';
  return (engine ??= import(/* @vite-ignore */ url));
}
export async function mountSearch(selector: string) {
  const target = document.querySelector<HTMLElement>(selector);
  if (!target || target.dataset.ready) return;
  target.dataset.ready = 'true';
  const form = document.createElement('form');
  form.className = 'static-search';
  form.setAttribute('role', 'search');
  const input = document.createElement('input');
  input.type = 'search';
  input.className = 'pagefind-ui__search-input';
  input.placeholder = 'Search ideas, articles, and code…';
  input.setAttribute('aria-label', 'Search the full text of articles');
  const status = document.createElement('p');
  status.className = 'pagefind-ui__message';
  status.setAttribute('role', 'status');
  const list = document.createElement('ol');
  list.className = 'pagefind-ui__results';
  const filters = document.createElement('div');
  filters.className = 'search-filters';
  form.append(input, filters);
  target.append(form, status, list);
  form.addEventListener('submit', (e) => e.preventDefault());
  try {
    const api = await searchEngine();
    const available = await api.filters();
    for (const name of ['topic', 'tag']) {
      const values = available[name];
      if (!values) continue;
      const select = document.createElement('select');
      select.name = name;
      select.setAttribute('aria-label', `Filter by ${name}`);
      select.add(new Option(`All ${name}s`, ''));
      Object.keys(values)
        .sort()
        .forEach((value) => select.add(new Option(value, value)));
      filters.append(select);
    }
    let generation = 0;
    let timer: ReturnType<typeof setTimeout>;
    const run = async () => {
      const token = ++generation;
      const q = input.value.trim();
      if (!q) {
        status.textContent = 'Search the full text of published articles.';
        list.replaceChildren();
        return;
      }
      status.textContent = 'Searching…';
      const active: Record<string, string> = {};
      filters.querySelectorAll('select').forEach((s) => {
        if (s.value) active[s.name] = s.value;
      });
      const response = await api.search(q, { filters: active });
      const results = await Promise.all(
        response.results.slice(0, 20).map((r) => r.data()),
      );
      if (token !== generation) return;
      status.textContent = `${response.results.length} ${response.results.length === 1 ? 'result' : 'results'}${response.results.length > 20 ? ' · showing first 20' : ''}`;
      list.replaceChildren(
        ...results.map((result) => {
          const li = document.createElement('li');
          li.className = 'pagefind-ui__result';
          const a = document.createElement('a');
          a.className = 'pagefind-ui__result-link';
          a.href = result.url;
          a.textContent = result.meta.title || 'Untitled article';
          const p = document.createElement('p');
          p.className = 'pagefind-ui__result-excerpt';
          const parsed = new DOMParser().parseFromString(
            result.excerpt,
            'text/html',
          );
          function safe(node: Node, parent: Node) {
            if (node.nodeType === Node.TEXT_NODE)
              parent.appendChild(
                document.createTextNode(node.textContent || ''),
              );
            else {
              const dest =
                node.nodeName === 'MARK'
                  ? document.createElement('mark')
                  : document.createDocumentFragment();
              node.childNodes.forEach((c) => safe(c, dest));
              parent.appendChild(dest);
            }
          }
          parsed.body.childNodes.forEach((n) => safe(n, p));
          li.append(a, p);
          return li;
        }),
      );
    };
    input.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => void run(), 160);
    });
    filters.addEventListener('change', () => void run());
    form.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      const links = Array.from(list.querySelectorAll<HTMLAnchorElement>('a'));
      if (!links.length) return;
      const index = links.indexOf(document.activeElement as HTMLAnchorElement);
      const next =
        event.key === 'ArrowDown'
          ? Math.min(links.length - 1, index + 1)
          : Math.max(0, index - 1);
      event.preventDefault();
      links[next].focus();
    });
    list.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
      const links = Array.from(list.querySelectorAll<HTMLAnchorElement>('a'));
      const index = links.indexOf(document.activeElement as HTMLAnchorElement);
      event.preventDefault();
      if (event.key === 'ArrowUp' && index === 0) input.focus();
      else
        links[
          Math.max(
            0,
            Math.min(
              links.length - 1,
              index + (event.key === 'ArrowDown' ? 1 : -1),
            ),
          )
        ]?.focus();
    });
    await run();
  } catch {
    status.textContent =
      'Search is available in production builds. Run npm run build, then npm run preview to search locally.';
  }
}
const dialog = document.querySelector<HTMLDialogElement>('#search-dialog');
let loaded = false;
async function openSearch() {
  if (!dialog) return;
  dialog.showModal();
  if (!loaded) {
    loaded = true;
    await mountSearch('#dialog-search');
  }
  dialog.querySelector<HTMLInputElement>('input')?.focus();
}
document
  .querySelectorAll('[data-open-search]')
  .forEach((b) => b.addEventListener('click', openSearch));
document
  .querySelector('[data-close-search]')
  ?.addEventListener('click', () => dialog?.close());
dialog?.addEventListener('click', (e) => {
  if (e.target === dialog) dialog.close();
});
document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
    e.preventDefault();
    void openSearch();
  }
});
if (document.querySelector('#page-search')) void mountSearch('#page-search');
