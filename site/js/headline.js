// The hero head's edit ("A design skill" -> "The design skill") and the brand lockup's edit
// ("/Game9K" -> "/Theme9K" on first view and on every hover / focus).
// Where motion is allowed, a slash at the logo's lean is drawn through the old word, the new word
// is written small above it in the proof's orange, then set into the line, growing to display size
// with its optical size following, as the struck word falls out and the line opens round it; last,
// ink runs into the orange. Every move is a Web Animation on one shared clock.
(function () {
  const SVG = 'http://www.w3.org/2000/svg';
  const SET = 'cubic-bezier(.32,0,.12,1)';
  const HIT = 'cubic-bezier(.2,.7,.2,1)';
  const px = (x, y) => `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
  const getAccent = () =>
    getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#FC4C02';

  // ==================== 1. HERO HEADLINE ("In God We Trust: A design skill" -> "... The design skill") ====================
  (function initHeroHeadline() {
    const h = document.querySelector('[data-hl]');
    if (!h) return;
    const START = 950;
    const T = { hit: 240, write: 340, out: 800, go: 880, land: 1540, ink: 1660, inked: 2140 };
    let anims = [];
    let ghosts = [];
    let finishTimer = 0;
    let startTimer = 0;
    let running = false;

    const fitHeadline = () => {
      if (!h.parentElement) return;
      h.style.fontSize = '';
      const cs = getComputedStyle(h.parentElement);
      const avail =
        h.parentElement.clientWidth -
        (parseFloat(cs.paddingLeft) || 0) -
        (parseFloat(cs.paddingRight) || 0);
      if (avail <= 0) return;
      const needed = h.scrollWidth * (h.classList.contains('is-a') ? 1.07 : 1.0);
      if (needed > avail) {
        const curPx = parseFloat(getComputedStyle(h).fontSize) || 32;
        h.style.fontSize = `${Math.max(12, curPx * (avail / needed) * 0.98).toFixed(2)}px`;
      }
    };
    window.__fitHeroHeadline__ = fitHeadline;

    const track = (el, prop, pts) => {
      const end = pts[pts.length - 1][0];
      const an = el.animate(
        pts.map(([t, v, e]) => ({ offset: t / end, [prop]: v, easing: e || 'linear' })),
        { duration: end, fill: 'both' }
      );
      anims.push(an);
      return an;
    };
    const rel = (r) => {
      const o = h.getBoundingClientRect();
      return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
    };
    const box = (el) => rel(el.getBoundingClientRect());
    const baseOf = (el) => {
      const i = document.createElement('i');
      i.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
      el.append(i);
      const y = box(i).y;
      i.remove();
      return y;
    };
    const ghost = (text, b) => {
      const g = document.createElement('span');
      g.className = 'hl__ghost';
      g.setAttribute('aria-hidden', 'true');
      g.innerHTML = `<span class="hl__t"><span>${text}</span></span>`;
      g.style.left = b.x + 'px';
      g.style.top = b.y + 'px';
      h.append(g);
      ghosts.push(g);
      return g;
    };

    const finish = (soft) => {
      clearTimeout(finishTimer);
      clearTimeout(startTimer);
      h.classList.remove('is-a', 'is-run');
      h.querySelectorAll('.hl__a').forEach((el) => el.remove());
      const activeGhosts = ghosts.slice();
      const activeAnims = anims.slice();
      ghosts = [];
      anims = [];
      const inGhost = (an) => activeGhosts.some((g) => g.contains(an.effect.target));
      activeAnims.forEach((an) => {
        if (soft !== true || !inGhost(an)) an.cancel();
      });
      if (soft !== true || !activeGhosts.length) {
        activeGhosts.forEach((g) => g.remove());
        activeAnims.forEach((an) => an.cancel());
        running = false;
        fitHeadline();
        return;
      }
      Promise.all(
        activeGhosts.map(
          (g) =>
            g.animate([{ opacity: getComputedStyle(g).opacity }, { opacity: 0 }], {
              duration: 180,
              fill: 'forwards',
            }).finished
        )
      ).finally(() => {
        activeGhosts.forEach((g) => g.remove());
        activeAnims.forEach((an) => an.cancel());
        running = false;
        fitHeadline();
      });
    };

    window.__cancelHeroHeadlineEdit__ = () => finish(false);

    function slash(gA, bA, baseA, E) {
      const apex = baseA - 0.735 * E;
      const ext = 0.14 * E;
      const tan = 0.34;
      const sw = 0.08 * E;
      const y0 = baseA - bA.y + ext;
      const y1 = apex - bA.y - ext;
      const cx = bA.w / 2 + 0.012 * E;
      const runW = tan * (y0 - y1);
      const x0 = cx - runW / 2;
      const x1 = cx + runW / 2;
      const L = x0 - sw;
      const Tp = y1 - sw;
      const W = runW + 2 * sw;
      const H = y0 - y1 + 2 * sw;
      const svg = document.createElementNS(SVG, 'svg');
      svg.setAttribute('class', 'hl__slash');
      svg.setAttribute('width', W);
      svg.setAttribute('height', H);
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.style.left = L + 'px';
      svg.style.top = Tp + 'px';
      const p = document.createElementNS(SVG, 'path');
      p.setAttribute(
        'd',
        `M${(x0 - L).toFixed(2)} ${(y0 - Tp).toFixed(2)} L${(x1 - L).toFixed(2)} ${(y1 - Tp).toFixed(2)}`
      );
      p.setAttribute('pathLength', '1');
      p.style.strokeWidth = sw + 'px';
      svg.append(p);
      gA.append(svg);
      return { p, apex };
    }

    function run() {
      const a = h.querySelector('.hl__a');
      const the = h.querySelector('.hl__the');
      if (!a || !the || !h.animate) {
        finish(false);
        return 0;
      }
      fitHeadline();
      running = true;
      const words = [...h.querySelectorAll('.hl__w')].filter((w) => w !== a && w !== the);
      const measure = () => new Map(words.map((w) => [w, box(w)]));
      const ACC = getAccent();
      const E = parseFloat(getComputedStyle(h).fontSize);
      const before = measure();
      const bA = box(a);
      const baseA = baseOf(a);
      h.classList.remove('is-a');
      h.classList.add('is-run');
      const after = measure();
      const fT = box(the);
      const bOff = baseOf(the) - fT.y;

      const gA = ghost('A', bA);
      const gAi = gA.firstChild.firstChild;
      const s = slash(gA, bA, baseA, E);
      gA.style.transformOrigin = `${bA.w / 2}px ${baseA - bA.y}px`;
      track(s.p, 'strokeDashoffset', [[0, 1, 'cubic-bezier(.62,0,.24,1)'], [T.hit, 0]]);
      const k = T.hit * 0.55;
      track(gAi, 'opacity', [[0, 1], [k, 1, HIT], [k + 260, 0.28]]);
      track(gAi, 'transform', [
        [0, 'none'],
        [k, 'none', HIT],
        [k + 70, px(-0.014 * E, 0.01 * E), 'cubic-bezier(.3,0,.2,1)'],
        [k + 260, 'none'],
      ]);
      track(gA, 'transform', [
        [0, 'none'],
        [T.out - 60, 'none', 'cubic-bezier(.5,0,.75,0)'],
        [T.out + 300, `translateY(${0.5 * E}px) rotate(-6deg)`],
      ]);
      track(gA, 'opacity', [[0, 1], [T.out - 60, 1, 'cubic-bezier(.3,0,.7,.4)'], [T.out + 200, 0]]);

      const gT = ghost('The', fT);
      const gTm = gT.firstChild;
      const gTi = gTm.firstChild;
      gTi.style.color = ACC;
      const sc = 0.36;
      const tx = bA.x + bA.w / 2 - (sc * fT.w) / 2 - fT.x;
      const ty = s.apex - 0.19 * E - fT.y - sc * bOff;
      track(gT, 'transform', [[0, `translateX(${tx}px)`], [T.go, `translateX(${tx}px)`, SET], [T.land, 'none']]);
      track(gTm, 'transform', [
        [0, `translateY(${ty}px) scale(${sc})`],
        [T.go, `translateY(${ty}px) scale(${sc})`, 'cubic-bezier(.5,0,.16,1)'],
        [T.land, 'none'],
      ]);
      track(gTm, 'fontVariationSettings', [
        [0, '"opsz" 30'],
        [T.go, '"opsz" 30', 'cubic-bezier(.5,0,.16,1)'],
        [T.land, '"opsz" 72'],
      ]);
      track(gTi, 'clipPath', [
        [0, 'inset(-40% 104% -40% -6%)'],
        [T.write, 'inset(-40% 104% -40% -6%)', 'cubic-bezier(.35,.4,.2,1)'],
        [T.write + 360, 'inset(-40% -6% -40% -6%)'],
      ]);
      track(gTi, 'opacity', [[0, 0], [T.write, 0], [T.write + 80, 1], [T.inked - 1, 1], [T.inked, 0]]);
      const ink = document.createElement('span');
      ink.className = 'hl__ink';
      ink.textContent = 'The';
      gTm.append(ink);
      ['maskPosition', 'webkitMaskPosition'].forEach((prop) =>
        track(ink, prop, [[0, '100% 0'], [T.ink, '100% 0', 'cubic-bezier(.45,0,.2,1)'], [T.inked, '0% 0']])
      );

      words.forEach((w, i) => {
        const b = before.get(w);
        const f = after.get(w);
        const dx = b.x - f.x;
        const dy = b.y - f.y;
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
        track(w, 'transform', [[0, px(dx, dy)], [T.go + i * 16, px(dx, dy), SET], [T.land + i * 16, 'none']]);
      });
      return T.inked;
    }

    const go = () => {
      if (!h.classList.contains('is-a')) {
        fitHeadline();
        return;
      }
      const r = h.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) {
        finish(false);
        return;
      }
      const end = run();
      if (end > 0) finishTimer = setTimeout(() => finish(true), end + 40);
    };

    window.__playHeroHeadlineEdit__ = (delayMs) => {
      finish(false);
      if (!h.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
        fitHeadline();
        return;
      }
      const the = h.querySelector('.hl__the');
      if (!the) {
        fitHeadline();
        return;
      }
      const a = document.createElement('span');
      a.className = 'hl__w hl__a';
      a.textContent = 'A';
      a.setAttribute('aria-hidden', 'true');
      the.before(a);
      h.classList.add('is-a');
      fitHeadline();
      startTimer = setTimeout(() => requestAnimationFrame(go), typeof delayMs === 'number' ? delayMs : 140);
    };

    fitHeadline();
    let w0 = innerWidth;
    addEventListener('resize', () => {
      if (innerWidth !== w0) {
        w0 = innerWidth;
        if (running) finish(false);
        else fitHeadline();
      }
    });
    addEventListener('g9k-theme-change', () => {
      if (running) finish(false);
      else fitHeadline();
      setTimeout(() => {
        if (!running) fitHeadline();
      }, 180);
    });
    if (document.fonts) {
      document.fonts.addEventListener('loadingdone', (e) => {
        if (running && e.fontfaces.some((f) => /Newsreader/.test(f.family))) finish(false);
        else if (!running) fitHeadline();
      });
    }

    if (!h.classList.contains('is-a')) return;
    const start = () => {
      const face = document.fonts
        ? document.fonts.load(`400 ${getComputedStyle(h).fontSize} Newsreader`).then(() => document.fonts.ready)
        : Promise.resolve();
      Promise.race([face, new Promise((r) => setTimeout(r, 3000))]).then(() => {
        startTimer = setTimeout(() => requestAnimationFrame(go), Math.max(0, START - performance.now()));
      });
    };
    if (document.hidden) {
      document.addEventListener('visibilitychange', function wake() {
        if (!document.hidden) {
          document.removeEventListener('visibilitychange', wake);
          start();
        }
      });
    } else {
      start();
    }
  })();

  // ==================== 2. BRAND LOCKUPS ("/Game9K" -> "/Theme9K" on first view & hover/focus) ====================
  (function initBrandLockups() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const brands = [...document.querySelectorAll('[data-brand-edit]')];
    if (!brands.length) return;

    const T = { hit: 210, write: 280, out: 680, go: 750, land: 1320, ink: 1420, inked: 1840 };

    brands.forEach((brand) => {
      if (!brand.animate) return;
      const nameEl = brand.querySelector('.brand__name');
      const fromEl = brand.querySelector('.brand__from');
      const toEl = brand.querySelector('.brand__to');
      const tailEl = brand.querySelector('.brand__tail');
      const slashMark = brand.querySelector('.brand__slash');
      if (!nameEl || !fromEl || !toEl || !tailEl) return;

      let running = false;
      let anims = [];
      let ghosts = [];
      let finishTimer = 0;

      const rel = (r) => {
        const o = nameEl.getBoundingClientRect();
        return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
      };
      const box = (el) => rel(el.getBoundingClientRect());
      const baseOf = (el) => {
        const i = document.createElement('i');
        i.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
        el.append(i);
        const y = box(i).y;
        i.remove();
        return y;
      };
      const track = (el, prop, pts) => {
        const end = pts[pts.length - 1][0];
        const an = el.animate(
          pts.map(([t, v, e]) => ({ offset: t / end, [prop]: v, easing: e || 'linear' })),
          { duration: end, fill: 'both' }
        );
        anims.push(an);
        return an;
      };
      const ghost = (text, b) => {
        const g = document.createElement('span');
        g.className = 'hl__ghost';
        g.setAttribute('aria-hidden', 'true');
        g.innerHTML = `<span class="hl__t"><span>${text}</span></span>`;
        g.style.left = b.x + 'px';
        g.style.top = b.y + 'px';
        nameEl.append(g);
        ghosts.push(g);
        return g;
      };

      const finish = (soft) => {
        clearTimeout(finishTimer);
        brand.classList.remove('is-pre', 'is-run');
        const activeGhosts = ghosts.slice();
        const activeAnims = anims.slice();
        ghosts = [];
        anims = [];
        const inGhost = (an) => activeGhosts.some((g) => g.contains(an.effect.target));
        activeAnims.forEach((an) => {
          if (soft !== true || !inGhost(an)) an.cancel();
        });
        if (soft !== true || !activeGhosts.length) {
          activeGhosts.forEach((g) => g.remove());
          activeAnims.forEach((an) => an.cancel());
          running = false;
          return;
        }
        Promise.all(
          activeGhosts.map(
            (g) =>
              g.animate([{ opacity: getComputedStyle(g).opacity }, { opacity: 0 }], {
                duration: 160,
                fill: 'forwards',
              }).finished
          )
        ).finally(() => {
          activeGhosts.forEach((g) => g.remove());
          activeAnims.forEach((an) => an.cancel());
          running = false;
        });
      };

      function buildStrike(gFrom, bFrom, baseFrom, E) {
        const apex = baseFrom - 0.72 * E;
        const ext = 0.08 * E;
        const sw = Math.max(1.6, 0.072 * E);
        const y0 = baseFrom - bFrom.y + ext;
        const y1 = apex - bFrom.y - ext;
        const x0 = bFrom.w * 0.05;
        const x1 = bFrom.w * 0.95;
        const L = x0 - sw;
        const Tp = y1 - sw;
        const W = x1 - x0 + 2 * sw;
        const H = y0 - y1 + 2 * sw;
        const svg = document.createElementNS(SVG, 'svg');
        svg.setAttribute('class', 'hl__slash');
        svg.setAttribute('width', W);
        svg.setAttribute('height', H);
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.style.left = L + 'px';
        svg.style.top = Tp + 'px';
        const p = document.createElementNS(SVG, 'path');
        p.setAttribute(
          'd',
          `M${(x0 - L).toFixed(2)} ${(y0 - Tp).toFixed(2)} L${(x1 - L).toFixed(2)} ${(y1 - Tp).toFixed(2)}`
        );
        p.setAttribute('pathLength', '1');
        p.style.strokeWidth = sw + 'px';
        svg.append(p);
        gFrom.append(svg);
        return { p, apex };
      }

      function playEdit() {
        if (running) return;
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
          brand.classList.remove('is-pre', 'is-run');
          return;
        }
        running = true;
        const ACC = getAccent();
        const E = parseFloat(getComputedStyle(brand).fontSize) || 24;

        // Measure "Ga" + "me9K" state and "The" + "me9K" state in one synchronous layout pass
        brand.classList.remove('is-run');
        brand.classList.add('is-pre');
        const bFrom = box(fromEl);
        const baseFrom = baseOf(fromEl);
        const bTail = box(tailEl);

        brand.classList.remove('is-pre');
        brand.classList.add('is-run');
        const fTo = box(toEl);
        const bOff = baseOf(toEl) - fTo.y;
        const fTail = box(tailEl);

        const gFrom = ghost('Ga', bFrom);
        const gFromInner = gFrom.firstChild.firstChild;
        const s = buildStrike(gFrom, bFrom, baseFrom, E);
        gFrom.style.transformOrigin = `${bFrom.w / 2}px ${baseFrom - bFrom.y}px`;
        track(s.p, 'strokeDashoffset', [[0, 1, 'cubic-bezier(.62,0,.24,1)'], [T.hit, 0]]);
        const k = T.hit * 0.55;
        track(gFromInner, 'opacity', [[0, 1], [k, 1, HIT], [k + 220, 0.28]]);
        track(gFromInner, 'transform', [
          [0, 'none'],
          [k, 'none', HIT],
          [k + 65, px(-0.014 * E, 0.01 * E), 'cubic-bezier(.3,0,.2,1)'],
          [k + 220, 'none'],
        ]);
        track(gFrom, 'transform', [
          [0, 'none'],
          [T.out - 50, 'none', 'cubic-bezier(.5,0,.75,0)'],
          [T.out + 260, `translateY(${0.46 * E}px) rotate(-5deg)`],
        ]);
        track(gFrom, 'opacity', [[0, 1], [T.out - 50, 1, 'cubic-bezier(.3,0,.7,.4)'], [T.out + 190, 0]]);

        const gTo = ghost('The', fTo);
        const gToMid = gTo.firstChild;
        const gToInner = gToMid.firstChild;
        gToInner.style.color = ACC;
        const sc = 0.44;
        const tx = bFrom.x + bFrom.w / 2 - (sc * fTo.w) / 2 - fTo.x;
        const ty = s.apex - 0.14 * E - fTo.y - sc * bOff;
        track(gTo, 'transform', [[0, `translateX(${tx}px)`], [T.go, `translateX(${tx}px)`, SET], [T.land, 'none']]);
        track(gToMid, 'transform', [
          [0, `translateY(${ty}px) scale(${sc})`],
          [T.go, `translateY(${ty}px) scale(${sc})`, 'cubic-bezier(.5,0,.16,1)'],
          [T.land, 'none'],
        ]);
        track(gToMid, 'fontVariationSettings', [
          [0, '"opsz" 24'],
          [T.go, '"opsz" 24', 'cubic-bezier(.5,0,.16,1)'],
          [T.land, '"opsz" 72'],
        ]);
        track(gToInner, 'clipPath', [
          [0, 'inset(-40% 104% -40% -6%)'],
          [T.write, 'inset(-40% 104% -40% -6%)', 'cubic-bezier(.35,.4,.2,1)'],
          [T.write + 320, 'inset(-40% -6% -40% -6%)'],
        ]);
        track(gToInner, 'opacity', [[0, 0], [T.write, 0], [T.write + 70, 1], [T.inked - 1, 1], [T.inked, 0]]);

        const ink = document.createElement('span');
        ink.className = 'hl__ink';
        ink.textContent = 'The';
        gToMid.append(ink);
        ['maskPosition', 'webkitMaskPosition'].forEach((prop) =>
          track(ink, prop, [[0, '100% 0'], [T.ink, '100% 0', 'cubic-bezier(.45,0,.2,1)'], [T.inked, '0% 0']])
        );

        const dx = bTail.x - fTail.x;
        const dy = bTail.y - fTail.y;
        if (Math.abs(dx) >= 0.3 || Math.abs(dy) >= 0.3) {
          track(tailEl, 'transform', [[0, px(dx, dy)], [T.go, px(dx, dy), SET], [T.land, 'none']]);
        }

        finishTimer = setTimeout(() => finish(true), T.inked + 40);
      }

      // Replay on every pointer enter or keyboard focus
      brand.addEventListener('mouseenter', playEdit);
      brand.addEventListener('focusin', playEdit);
      addEventListener('resize', () => {
        if (running) finish(false);
      });

      // First-time automatic run when each lockup enters the viewport
      let firstPlayed = false;
      const runFirst = (delayMs) => {
        if (firstPlayed) return;
        firstPlayed = true;
        const ready = document.fonts ? document.fonts.ready : Promise.resolve();
        Promise.race([ready, new Promise((r) => setTimeout(r, 2500))]).then(() => {
          setTimeout(() => requestAnimationFrame(playEdit), delayMs);
        });
      };

      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                io.disconnect();
                const isTopNav = Boolean(brand.closest('.nav'));
                runFirst(isTopNav ? Math.max(120, 620 - performance.now()) : 220);
              }
            });
          },
          { threshold: 0.2 }
        );
        io.observe(brand);
      } else {
        runFirst(620);
      }
    });
  })();
})();
