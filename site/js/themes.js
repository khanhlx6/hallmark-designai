// Themes: the genre filter, the material line for the theme under the pointer, and the full picture in a dialog.
(function () {
  const grid = document.querySelector('[data-th-grid]');
  if (!grid) return;
  const items = [...grid.querySelectorAll('.th')];
  const filter = document.querySelector('[data-th-filter]');
  const more = document.querySelector('[data-th-more]');
  if (more) more.addEventListener('click', () => { grid.classList.add('is-all'); const next = grid.querySelector('.th:nth-child(11) .th__link'); if (next) next.focus({ preventScroll: true }); });

  filter.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    filter.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const g = b.dataset.genre;
    items.forEach((li) => { li.hidden = g !== 'all' && li.dataset.genre !== g; });
    if (g !== 'all') grid.classList.add('is-all');
  });

  const dlg = document.querySelector('[data-th-dlg]');
  if (!dlg || !dlg.showModal) return;
  const dName = dlg.querySelector('[data-th-dlg-name]');
  const dMat = dlg.querySelector('[data-th-dlg-mat]');
  const frame = dlg.querySelector('[data-th-dlg-frame]');
  const page = dlg.querySelector('[data-th-dlg-page]');
  // the live page, responsive on phone/tablet and scaled from 1440 on desktop, scrolls inside the dialog
  const fit = () => {
    const w = frame.clientWidth, h = frame.clientHeight;
    if (!w || !h) return;
    const vw = window.innerWidth || w;
    if (vw <= 600) {
      page.style.width = '100%';
      page.style.height = '100%';
      page.style.transform = 'none';
      return;
    }
    const baseW = vw <= 960 ? Math.max(w, 960) : 1440;
    const k = w / baseW;
    page.style.width = `${baseW}px`;
    page.style.transform = `scale(${k})`;
    page.style.height = `${h / k}px`;
  };
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(frame);
  const dOpen = dlg.querySelector('[data-th-dlg-open]');
  let cur, opener = null, savedX = 0, savedY = 0, closedByPointer = false;
  const visible = () => [...grid.querySelectorAll('.th:not([hidden]) .th__link')]
    .filter((link) => link.getClientRects().length > 0);
  const allLinks = () => [...grid.querySelectorAll('.th .th__link')];
  const fillDlg = (b) => {
    cur = b;
    dName.textContent = b.dataset.name;
    dMat.textContent = b.dataset.mat;
    frame.classList.add('is-loading');
    page.onload = () => frame.classList.remove('is-loading');
    page.src = `themes/${b.dataset.slug}/`;
    page.title = `The page built in the ${b.dataset.name} theme`;
    dOpen.href = `themes/${b.dataset.slug}/`;
  };
  const openDlgFor = (b, triggerEl) => {
    if (!b) return;
    savedX = window.scrollX;
    savedY = window.scrollY;
    opener = triggerEl || document.activeElement;
    closedByPointer = false;
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    fillDlg(b);
    dlg.showModal();
    fit();
  };
  window.__openThemeDlg__ = (slug, triggerEl) => {
    const b = grid.querySelector(`.th__link[data-slug="${slug}"]`);
    if (b) openDlgFor(b, triggerEl);
  };
  const step = (k) => {
    const pool = visible();
    const list = pool.includes(cur) ? pool : allLinks();
    const n = list.indexOf(cur);
    fillDlg(list[(n + k + list.length) % list.length]);
  };
  grid.addEventListener('click', (e) => {
    const b = e.target.closest('.th__link'); if (!b || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    openDlgFor(b, b);
  });
  dlg.querySelector('[data-th-dlg-prev]').addEventListener('click', () => step(-1));
  dlg.querySelector('[data-th-dlg-next]').addEventListener('click', () => step(1));
  dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } });
  dlg.querySelector('[data-th-dlg-close]').addEventListener('click', () => { closedByPointer = true; dlg.close(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) { closedByPointer = true; dlg.close(); } });
  dlg.addEventListener('close', () => {
    if (!closedByPointer && opener && opener.isConnected && typeof opener.focus === 'function') {
      opener.focus({ preventScroll: true });
    } else if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    window.scrollTo(savedX, savedY);
    requestAnimationFrame(() => window.scrollTo(savedX, savedY));
  });
})();
