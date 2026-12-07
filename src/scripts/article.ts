const content = document.querySelector<HTMLElement>('#article-content');
if (content) {
  const progress = document.querySelector<HTMLElement>('.reading-progress');
  let scheduled = false;
  function update() {
    if (!content) return;
    const rect = content.getBoundingClientRect();
    const total = content.offsetHeight - window.innerHeight;
    // Scroll offsets are rounded by the browser; treat a subpixel gap as the end.
    const value =
      total <= 0 || rect.bottom <= window.innerHeight + 1
        ? 1
        : Math.max(0, Math.min(1, -rect.top / total));
    if (progress) progress.style.transform = `scaleX(${value})`;
    scheduled = false;
  }
  function schedule() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(update);
    }
  }
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  new ResizeObserver(schedule).observe(content);
  schedule();
  const links = Array.from(
    document.querySelectorAll<HTMLAnchorElement>('.toc a[href^="#"]'),
  );
  const headings = Array.from(content.querySelectorAll<HTMLElement>('h2,h3'));
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          links.forEach((l) => {
            const active = l.hash === `#${entry.target.id}`;
            l.classList.toggle('active', active);
            if (active) l.setAttribute('aria-current', 'location');
            else l.removeAttribute('aria-current');
          });
        }
      }
    },
    { rootMargin: '-5% 0px -65% 0px' },
  );
  headings.forEach((h) => observer.observe(h));
  const details = document.querySelector<HTMLDetailsElement>('.toc details');
  if (details && matchMedia('(max-width:760px)').matches) details.open = false;
}
async function copy(text: string, button: HTMLElement) {
  try {
    await navigator.clipboard.writeText(text);
    const old = button.textContent;
    button.textContent = 'Copied';
    setTimeout(() => (button.textContent = old), 1800);
  } catch {
    button.textContent = 'Copy unavailable';
  }
}
document.querySelectorAll<HTMLElement>('pre.astro-code').forEach((pre) => {
  const tools = document.createElement('div');
  tools.className = 'code-tools';
  const copyButton = document.createElement('button');
  copyButton.textContent = 'Copy code';
  copyButton.addEventListener('click', () =>
    copy(pre.querySelector('code')?.textContent || '', copyButton),
  );
  tools.append(copyButton);
  if (pre.hasAttribute('data-expand')) {
    const expand = document.createElement('button');
    expand.textContent = 'Expand code';
    expand.addEventListener('click', () => {
      pre.classList.toggle('expanded');
      expand.textContent = pre.classList.contains('expanded')
        ? 'Collapse code'
        : 'Expand code';
    });
    tools.append(expand);
  }
  pre.before(tools);
});
document
  .querySelectorAll<HTMLElement>('[data-copy-terminal]')
  .forEach((b) =>
    b.addEventListener('click', () =>
      copy(
        b.closest('.terminal-block')?.querySelector('code')?.textContent || '',
        b,
      ),
    ),
  );
document
  .querySelectorAll<HTMLElement>('[data-copy-text]')
  .forEach((b) =>
    b.addEventListener('click', () => copy(b.dataset.copyText || '', b)),
  );
document
  .querySelector<HTMLElement>('[data-copy-link]')
  ?.addEventListener('click', (e) =>
    copy(location.href, e.currentTarget as HTMLElement),
  );
document.querySelector('[data-share]')?.addEventListener('click', async (e) => {
  try {
    if (navigator.share)
      await navigator.share({ title: document.title, url: location.href });
    else await copy(location.href, e.currentTarget as HTMLElement);
  } catch {}
});
document.querySelectorAll<HTMLElement>('.code-tabs').forEach((group, g) => {
  const panels = Array.from(
    group.querySelectorAll<HTMLElement>(':scope > .code-tab-panel'),
  );
  const list = group.querySelector('.code-tab-buttons')!;
  const buttons: HTMLButtonElement[] = [];
  function activate(index: number) {
    panels.forEach((p, i) => {
      p.hidden = i !== index;
      buttons[i].setAttribute('aria-selected', String(i === index));
      buttons[i].tabIndex = i === index ? 0 : -1;
    });
  }
  panels.forEach((panel, i) => {
    panel.id = `code-panel-${g}-${i}`;
    panel.setAttribute('role', 'tabpanel');
    const b = document.createElement('button');
    b.id = `code-tab-${g}-${i}`;
    b.type = 'button';
    b.textContent = panel.dataset.label!;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-controls', panel.id);
    panel.setAttribute('aria-labelledby', b.id);
    b.addEventListener('click', () => activate(i));
    b.addEventListener('keydown', (e) => {
      let next = i;
      if (e.key === 'ArrowRight') next = (i + 1) % panels.length;
      else if (e.key === 'ArrowLeft')
        next = (i - 1 + panels.length) % panels.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = panels.length - 1;
      else return;
      e.preventDefault();
      activate(next);
      buttons[next].focus();
    });
    buttons.push(b);
    list.append(b);
  });
  activate(0);
});
document
  .querySelectorAll<HTMLTableElement>('table[data-sortable]')
  .forEach((table) => {
    table
      .querySelectorAll<HTMLButtonElement>('[data-sort-column]')
      .forEach((button) =>
        button.addEventListener('click', () => {
          const i = Number(button.dataset.sortColumn);
          const th = button.closest('th')!;
          const ascending = th.getAttribute('aria-sort') !== 'ascending';
          table
            .querySelectorAll('th')
            .forEach((h) => h.setAttribute('aria-sort', 'none'));
          th.setAttribute('aria-sort', ascending ? 'ascending' : 'descending');
          const rows = Array.from(table.tBodies[0].rows);
          rows.sort((a, b) => {
            const x = a.cells[i].textContent || '',
              y = b.cells[i].textContent || '';
            const value =
              x.trim() !== '' &&
              y.trim() !== '' &&
              !isNaN(Number(x)) &&
              !isNaN(Number(y))
                ? Number(x) - Number(y)
                : x.localeCompare(y);
            return value * (ascending ? 1 : -1);
          });
          table.tBodies[0].append(...rows);
        }),
      );
  });
document.querySelectorAll<HTMLElement>('[data-zoom-image]').forEach((button) =>
  button.addEventListener('click', () => {
    const dialog = document.createElement('dialog');
    dialog.className = 'zoom-dialog';
    dialog.setAttribute('aria-label', button.dataset.alt || 'Enlarged image');
    const close = document.createElement('button');
    close.textContent = 'Close ✕';
    close.addEventListener('click', () => dialog.close());
    const img = document.createElement('img');
    img.src = button.dataset.zoomImage!;
    img.alt = button.dataset.alt || '';
    dialog.append(close, img);
    dialog.addEventListener('close', () => {
      dialog.remove();
      button.focus();
    });
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
    document.body.append(dialog);
    dialog.showModal();
  }),
);

// Resolve repeated citation backlinks after all MDX content has been rendered.
document
  .querySelectorAll<HTMLElement>('[data-reference-backlinks]')
  .forEach((target) => {
    const citations = Array.from(
      document.querySelectorAll<HTMLAnchorElement>('[data-citation]'),
    ).filter((c) => c.dataset.citation === target.dataset.referenceBacklinks);
    citations.forEach((citation, index) => {
      const a = document.createElement('a');
      a.href = `#${citation.id}`;
      a.className = 'small';
      a.textContent = citations.length === 1 ? '↩' : `↩${index + 1}`;
      a.setAttribute('aria-label', `Back to citation ${index + 1}`);
      target.append(a, document.createTextNode(' '));
    });
  });
