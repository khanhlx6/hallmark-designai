'use client';

import { useCallback, useEffect, useRef } from 'react';

interface BrandLockupProps {
  className?: string;
  ariaLabel: string;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const SET_EASE = 'cubic-bezier(.32,0,.12,1)';
const HIT_EASE = 'cubic-bezier(.2,.7,.2,1)';
const T = { hit: 210, write: 280, out: 680, go: 750, land: 1320, ink: 1420, inked: 1840 };

export function BrandLockup({ className = 'lockup', ariaLabel }: BrandLockupProps) {
  const linkRef = useRef<HTMLAnchorElement | null>(null);
  const nameRef = useRef<HTMLSpanElement | null>(null);
  const fromRef = useRef<HTMLSpanElement | null>(null);
  const toRef = useRef<HTMLSpanElement | null>(null);
  const tailRef = useRef<HTMLSpanElement | null>(null);
  const slashRef = useRef<HTMLSpanElement | null>(null);
  const runningRef = useRef(false);
  const finishTimerRef = useRef<number | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  const playEdit = useCallback(() => {
    const brand = linkRef.current;
    const nameEl = nameRef.current;
    const fromEl = fromRef.current;
    const toEl = toRef.current;
    const tailEl = tailRef.current;
    const slashMark = slashRef.current;

    if (!brand || !nameEl || !fromEl || !toEl || !tailEl || !brand.animate) return;
    if (runningRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      brand.classList.remove('is-pre', 'is-run');
      return;
    }

    runningRef.current = true;
    const anims: Animation[] = [];
    const ghosts: HTMLSpanElement[] = [];

    const accent =
      getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() ||
      'var(--accent)';
    const E = parseFloat(getComputedStyle(brand).fontSize) || 24;
    const px = (x: number, y: number) => `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;

    const rel = (r: DOMRect) => {
      const o = nameEl.getBoundingClientRect();
      return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
    };
    const box = (el: HTMLElement) => rel(el.getBoundingClientRect());
    const baseOf = (el: HTMLElement) => {
      const probe = document.createElement('i');
      probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
      el.append(probe);
      const y = box(probe).y;
      probe.remove();
      return y;
    };
    const track = (
      el: Element,
      prop: string,
      pts: Array<[number, string | number, string?]>
    ) => {
      const end = pts[pts.length - 1][0];
      const frames = pts.map(([t, v, e]) => ({
        offset: t / end,
        [prop]: v,
        easing: e || 'linear',
      }));
      const an = el.animate(frames, { duration: end, fill: 'both' });
      anims.push(an);
      return an;
    };
    const makeGhost = (text: string, b: { x: number; y: number }) => {
      const g = document.createElement('span');
      g.className = 'lockup__ghost';
      g.setAttribute('aria-hidden', 'true');
      const mid = document.createElement('span');
      mid.className = 'lockup__t';
      const inner = document.createElement('span');
      inner.textContent = text;
      mid.append(inner);
      g.append(mid);
      g.style.left = `${b.x}px`;
      g.style.top = `${b.y}px`;
      nameEl.append(g);
      ghosts.push(g);
      return { g, mid, inner };
    };

    const finish = (soft: boolean) => {
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
        finishTimerRef.current = null;
      }
      brand.classList.remove('is-pre', 'is-run');
      const inGhost = (an: Animation) => {
        const target = (an.effect as KeyframeEffect | null)?.target;
        return Boolean(target && ghosts.some((g) => g.contains(target)));
      };
      anims.forEach((an) => {
        if (!soft || !inGhost(an)) an.cancel();
      });
      if (!soft || !ghosts.length) {
        ghosts.forEach((g) => g.remove());
        anims.forEach((an) => an.cancel());
        runningRef.current = false;
        cleanupRef.current = null;
        return;
      }
      Promise.all(
        ghosts.map(
          (g) =>
            g.animate([{ opacity: getComputedStyle(g).opacity }, { opacity: 0 }], {
              duration: 160,
              fill: 'forwards',
            }).finished
        )
      ).finally(() => {
        ghosts.forEach((g) => g.remove());
        anims.forEach((an) => an.cancel());
        runningRef.current = false;
        cleanupRef.current = null;
      });
    };

    cleanupRef.current = () => finish(false);

    // Measure "Game9K" and "Theme9K" in one synchronous layout pass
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

    if (slashMark) {
      track(slashMark, 'transform', [
        [0, 'none'],
        [110, 'rotate(-9deg) scale(1.08)', HIT_EASE],
        [360, 'none'],
      ]);
    }

    const gFrom = makeGhost('Game', bFrom);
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
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'lockup__slash-edit');
    svg.setAttribute('width', String(W));
    svg.setAttribute('height', String(H));
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.style.left = `${L}px`;
    svg.style.top = `${Tp}px`;
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute(
      'd',
      `M${(x0 - L).toFixed(2)} ${(y0 - Tp).toFixed(2)} L${(x1 - L).toFixed(2)} ${(y1 - Tp).toFixed(2)}`
    );
    path.setAttribute('pathLength', '1');
    path.style.strokeWidth = `${sw}px`;
    svg.append(path);
    gFrom.g.append(svg);
    gFrom.g.style.transformOrigin = `${bFrom.w / 2}px ${baseFrom - bFrom.y}px`;

    track(path, 'strokeDashoffset', [[0, 1, 'cubic-bezier(.62,0,.24,1)'], [T.hit, 0]]);
    const k = T.hit * 0.55;
    track(gFrom.inner, 'opacity', [[0, 1], [k, 1, HIT_EASE], [k + 220, 0.28]]);
    track(gFrom.inner, 'transform', [
      [0, 'none'],
      [k, 'none', HIT_EASE],
      [k + 65, px(-0.014 * E, 0.01 * E), 'cubic-bezier(.3,0,.2,1)'],
      [k + 220, 'none'],
    ]);
    track(gFrom.g, 'transform', [
      [0, 'none'],
      [T.out - 50, 'none', 'cubic-bezier(.5,0,.75,0)'],
      [T.out + 260, `translateY(${0.46 * E}px) rotate(-5deg)`],
    ]);
    track(gFrom.g, 'opacity', [[0, 1], [T.out - 50, 1, 'cubic-bezier(.3,0,.7,.4)'], [T.out + 190, 0]]);

    const gTo = makeGhost('Theme', fTo);
    gTo.inner.style.color = accent;
    const sc = 0.44;
    const tx = bFrom.x + bFrom.w / 2 - (sc * fTo.w) / 2 - fTo.x;
    const ty = apex - 0.14 * E - fTo.y - sc * bOff;
    track(gTo.g, 'transform', [
      [0, `translateX(${tx}px)`],
      [T.go, `translateX(${tx}px)`, SET_EASE],
      [T.land, 'none'],
    ]);
    track(gTo.mid, 'transform', [
      [0, `translateY(${ty}px) scale(${sc})`],
      [T.go, `translateY(${ty}px) scale(${sc})`, 'cubic-bezier(.5,0,.16,1)'],
      [T.land, 'none'],
    ]);
    track(gTo.mid, 'fontVariationSettings', [
      [0, '"opsz" 24'],
      [T.go, '"opsz" 24', 'cubic-bezier(.5,0,.16,1)'],
      [T.land, '"opsz" 72'],
    ]);
    track(gTo.inner, 'clipPath', [
      [0, 'inset(-40% 104% -40% -6%)'],
      [T.write, 'inset(-40% 104% -40% -6%)', 'cubic-bezier(.35,.4,.2,1)'],
      [T.write + 320, 'inset(-40% -6% -40% -6%)'],
    ]);
    track(gTo.inner, 'opacity', [
      [0, 0],
      [T.write, 0],
      [T.write + 70, 1],
      [T.inked - 1, 1],
      [T.inked, 0],
    ]);

    const ink = document.createElement('span');
    ink.className = 'lockup__ink';
    ink.textContent = 'Theme';
    gTo.mid.append(ink);
    (['maskPosition', 'webkitMaskPosition'] as const).forEach((mp) =>
      track(ink, mp, [[0, '100% 0'], [T.ink, '100% 0', 'cubic-bezier(.45,0,.2,1)'], [T.inked, '0% 0']])
    );

    const dx = bTail.x - fTail.x;
    const dy = bTail.y - fTail.y;
    if (Math.abs(dx) >= 0.3 || Math.abs(dy) >= 0.3) {
      track(tailEl, 'transform', [[0, px(dx, dy)], [T.go, px(dx, dy), SET_EASE], [T.land, 'none']]);
    }

    finishTimerRef.current = window.setTimeout(() => finish(true), T.inked + 40);
  }, []);

  useEffect(() => {
    const brand = linkRef.current;
    if (!brand) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      brand.classList.remove('is-pre');
      return;
    }

    let firstPlayed = false;
    let startTimer: number | null = null;

    const triggerFirst = (delayMs: number) => {
      if (firstPlayed) return;
      firstPlayed = true;
      const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
      Promise.race([fontsReady, new Promise((r) => setTimeout(r, 2500))]).then(() => {
        startTimer = window.setTimeout(() => requestAnimationFrame(playEdit), delayMs);
      });
    };

    let io: IntersectionObserver | null = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              io?.disconnect();
              const isTopNav = Boolean(brand.closest('.nav'));
              triggerFirst(isTopNav ? 450 : 220);
            }
          });
        },
        { threshold: 0.2 }
      );
      io.observe(brand);
    } else {
      triggerFirst(450);
    }

    const onResize = () => cleanupRef.current?.();
    window.addEventListener('resize', onResize);

    return () => {
      io?.disconnect();
      if (startTimer !== null) window.clearTimeout(startTimer);
      window.removeEventListener('resize', onResize);
      cleanupRef.current?.();
    };
  }, [playEdit]);

  return (
    <a
      ref={linkRef}
      href="/"
      className={`${className} is-pre`}
      aria-label={ariaLabel}
      onMouseEnter={playEdit}
      onFocus={playEdit}
    >
      <span ref={slashRef} className="lockup__slash" aria-hidden="true">
        /
      </span>
      <span ref={nameRef} className="lockup__name" aria-hidden="true">
        <span ref={fromRef} className="lockup__w lockup__from">
          Game
        </span>
        <span ref={toRef} className="lockup__w lockup__to">
          Theme
        </span>
        <span ref={tailRef} className="lockup__w lockup__tail">
          9K
        </span>
      </span>
    </a>
  );
}
