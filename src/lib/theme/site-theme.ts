import { SITE_THEME_PRESETS, type SiteThemePreset } from './presets.generated';

export { SITE_THEME_PRESETS };
export type { SiteThemePreset };

export type ColorMode = 'light' | 'dark';

export const SITE_THEME_COOKIE = 'g9k_theme';
export const SITE_COLOR_MODE_COOKIE = 'g9k_mode';

const PRESET_MAP = new Map<string, SiteThemePreset>(
  SITE_THEME_PRESETS.map((p) => [p.slug, p])
);

export function normalizeColorMode(raw?: string | null): ColorMode {
  return raw === 'dark' ? 'dark' : 'light';
}

export function getSiteThemePreset(slug?: string | null): SiteThemePreset | null {
  if (!slug) return null;
  return PRESET_MAP.get(slug) ?? null;
}

function parseOklchLightness(color: string | undefined, fallback: number): number {
  if (!color) return fallback;
  const m = /oklch\(\s*([\d.]+)%/i.exec(color);
  return m ? parseFloat(m[1]) : fallback;
}

const DEFAULT_DARK_DECLS =
  'color-scheme:dark;' +
  '--paper:#111110;' +
  '--paper-2:#191917;' +
  '--paper-3:#232320;' +
  '--surface:#181816;' +
  '--ink:#F4F4F0;' +
  '--ink-2:#C7C7C0;' +
  '--muted:#9A9A92;' +
  '--line:#2B2B28;' +
  '--line-2:#3D3D38;' +
  '--pill-active:#2F2F2B;' +
  '--pill-active-ring:#4A4A43;' +
  '--accent:#FF5D1A;' +
  '--accent-soft:color-mix(in oklab, var(--accent) 16%, transparent);' +
  '--accent-10:color-mix(in oklab, var(--accent) 12%, transparent);' +
  '--accent-14:color-mix(in oklab, var(--accent) 16%, transparent);' +
  '--accent-55:color-mix(in oklab, var(--accent) 55%, transparent);' +
  '--paper-glass:color-mix(in oklab, var(--paper) 84%, transparent);' +
  '--paper-88:color-mix(in oklab, var(--paper) 88%, transparent);' +
  '--paper-90:color-mix(in oklab, var(--paper) 90%, transparent);' +
  '--white:#1C1C19;' +
  '--pass:#4ADE80;' +
  '--warn:#FBBF24;' +
  '--fail:#F87171;';

function buildPresetDecls(p: SiteThemePreset, wantDark: boolean): string {
  const lPaper = parseOklchLightness(p.paper, p.band === 'dark' ? 15 : 95);
  const lInk = parseOklchLightness(p.ink, p.band === 'dark' ? 95 : 18);
  const nativeDark = lPaper < lInk;

  let paper: string;
  let paper2: string;
  let paper3: string;
  let ink: string;
  let ink2: string;
  let muted: string;
  let line: string;

  if (wantDark === nativeDark) {
    paper = p.paper;
    ink = p.ink;
    paper2 = p.paper2 || 'color-mix(in oklab, var(--paper) 93%, var(--ink) 7%)';
    paper3 = p.paper3 || 'color-mix(in oklab, var(--paper) 86%, var(--ink) 14%)';
    ink2 = p.ink2 || 'color-mix(in oklab, var(--ink) 78%, var(--paper) 22%)';
    muted = p.muted || 'color-mix(in oklab, var(--ink) 58%, var(--paper) 42%)';
    line = p.rule || 'color-mix(in oklab, var(--ink) 14%, var(--paper) 86%)';
  } else {
    if (wantDark) {
      paper =
        lInk > 26
          ? `color-mix(in oklab, ${p.ink} 58%, #0d0d0e 42%)`
          : p.ink;
      ink = p.paper;
    } else {
      paper = p.ink;
      ink =
        lPaper > 28
          ? `color-mix(in oklab, ${p.paper} 68%, #0d0d0e 32%)`
          : p.paper;
    }
    paper2 = 'color-mix(in oklab, var(--paper) 93%, var(--ink) 7%)';
    paper3 = 'color-mix(in oklab, var(--paper) 86%, var(--ink) 14%)';
    ink2 = 'color-mix(in oklab, var(--ink) 78%, var(--paper) 22%)';
    muted = 'color-mix(in oklab, var(--ink) 58%, var(--paper) 42%)';
    line = 'color-mix(in oklab, var(--ink) 14%, var(--paper) 86%)';
  }

  const surface = wantDark
    ? 'color-mix(in oklab, var(--paper) 92%, var(--ink) 8%)'
    : 'color-mix(in oklab, var(--paper) 72%, #ffffff 28%)';
  const whiteVal = wantDark
    ? 'color-mix(in oklab, var(--paper) 88%, var(--ink) 12%)'
    : '#FFFFFF';
  const pillActive = wantDark
    ? 'color-mix(in oklab, var(--paper-2) 80%, var(--ink) 20%)'
    : 'color-mix(in oklab, var(--paper) 65%, #ffffff 35%)';
  const pillActiveRing = wantDark
    ? 'color-mix(in oklab, var(--ink) 28%, var(--paper) 72%)'
    : 'color-mix(in oklab, var(--ink) 18%, var(--paper) 82%)';
  const semantic = wantDark
    ? '--pass:#4ADE80;--warn:#FBBF24;--fail:#F87171;'
    : '';

  const fonts = [
    p.fontDisplay ? `--font-display:${p.fontDisplay};` : '',
    p.fontBody ? `--font-body:${p.fontBody};` : '',
    p.fontMono ? `--font-mono:${p.fontMono};` : '',
  ]
    .filter(Boolean)
    .join('');

  return (
    `color-scheme:${wantDark ? 'dark' : 'light'};` +
    `--paper:${paper};` +
    `--paper-2:${paper2};` +
    `--paper-3:${paper3};` +
    `--surface:${surface};` +
    `--ink:${ink};` +
    `--ink-2:${ink2};` +
    `--muted:${muted};` +
    `--line:${line};` +
    `--line-2:color-mix(in oklab, var(--ink) 24%, var(--paper) 76%);` +
    `--pill-active:${pillActive};` +
    `--pill-active-ring:${pillActiveRing};` +
    `--accent:${p.accent};` +
    `--accent-soft:color-mix(in oklab, var(--accent) 14%, transparent);` +
    `--white:${whiteVal};` +
    semantic +
    fonts
  );
}

export function buildSiteAppearanceCss(
  preset: SiteThemePreset | null,
  mode: ColorMode = 'light'
): string {
  if (!preset) {
    if (mode === 'dark') {
      return `:root{${DEFAULT_DARK_DECLS}}`;
    }
    return ':root{color-scheme:light;}';
  }

  const sel = `:root[data-site-theme="${preset.slug}"]`;
  if (mode === 'dark') {
    return `${sel}{${buildPresetDecls(preset, true)}}`;
  }
  return `${sel}{${buildPresetDecls(preset, false)}}`;
}

export function buildSiteThemeOverrideCss(
  preset: SiteThemePreset,
  mode: ColorMode = 'light'
): string {
  return buildSiteAppearanceCss(preset, mode);
}

/**
 * Injects the CSS-isolated Shadow DOM unified /Game9K dark footer
 * into any full-screen specimen or generated HTML document.
 */
export function injectUnifiedGame9KFooter(html: string): string {
  if (!html || html.includes('id="g9k-global-foot"')) return html;

  const snippet = `
<div id="g9k-global-foot"></div>
<script>
(function(){
  var host = document.getElementById('g9k-global-foot');
  if (!host || !host.attachShadow) return;
  if (window.self !== window.top) { host.remove(); return; }
  var root = host.attachShadow({ mode: 'open' });
  var isVi = false;
  try {
    var m = /(?:^|; )hm_lang=(vi|en)(?:;|$)/.exec(document.cookie);
    if (m) isVi = m[1] === 'vi';
    else isVi = localStorage.getItem('hm_lang') === 'vi';
  } catch (e) {}
  var tagline = isVi
    ? 'Năm mươi chất liệu. Không khuôn mẫu rập khuôn.'
    : 'Fifty themes. Zero templates.';
  var savedLabel = isVi ? 'Đã lưu' : 'Saved';
  root.innerHTML =
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400&family=Geist:wght@400;500&display=swap">' +
    '<style>' +
      ':host{display:block;width:100%;margin:0;padding:0;font-family:"Geist",-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased;}' +
      'footer{background:#121211;color:#92928B;border-top:1px solid #2D2D2A;padding:32px clamp(20px,4vw,48px);font-size:14px;line-height:1.5;}' +
      '.in{max-width:1200px;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px 32px;}' +
      '.brand{display:flex;align-items:baseline;gap:16px;flex-wrap:wrap;}' +
      '.lockup{display:inline-flex;align-items:baseline;gap:0.04em;font-family:"Newsreader",ui-serif,Georgia,serif;font-weight:400;font-size:24px;letter-spacing:-0.025em;line-height:1;color:#F5F5F3;text-decoration:none;}' +
      '.slash{color:#FC4C02;font-weight:500;margin-right:0.02em;}' +
      '.links{display:flex;align-items:center;gap:24px;flex-wrap:wrap;}' +
      '.links a{color:#B8B8B2;text-decoration:none;transition:color 150ms cubic-bezier(0.22,1,0.36,1);}' +
      '.links a:hover{color:#F5F5F3;}' +
      '.by{color:#92928B;}' +
      '.by a{color:#F5F5F3;text-decoration:underline;text-decoration-color:#4A4A45;text-underline-offset:3px;transition:color 150ms cubic-bezier(0.22,1,0.36,1),text-decoration-color 150ms cubic-bezier(0.22,1,0.36,1);}' +
      '.by a:hover{color:#FC4C02;text-decoration-color:#FC4C02;}' +
    '</style>' +
    '<footer>' +
      '<div class="in">' +
        '<div class="brand">' +
          '<a class="lockup" href="/" target="_top"><span class="slash" aria-hidden="true">/</span>Game9K</a>' +
          '<span>' + tagline + '</span>' +
        '</div>' +
        '<nav class="links" aria-label="Game9K Footer">' +
          '<a href="/studio" target="_top">Studio</a>' +
          '<a href="/gallery" target="_top">50 Themes</a>' +
          '<a href="/dashboard" target="_top">' + savedLabel + '</a>' +
          '<span class="by">Built by <a href="https://khanhxl.vercel.app/" target="_blank" rel="noopener noreferrer">Lê Xuân Khánh</a></span>' +
        '</nav>' +
      '</div>' +
    '</footer>';
})();
</script>`;

  if (/<\/body>/i.test(html)) {
    return html.replace(/<\/body>/i, `${snippet}\n</body>`);
  }
  return `${html}\n${snippet}`;
}
