#!/usr/bin/env node
import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE_DIR = join(ROOT, 'site');
const PUBLIC_DIR = join(ROOT, 'public');
const COPY_MODE = process.env.VERCEL === '1' || process.env.CI === 'true';

const ENTRIES = [
  'themes',
  'made',
  'assets',
  'js',
  'style.css',
  'OG-hallmark.png',
  'apple-touch-icon.png',
  'favicon.ico',
  'favicon.svg',
];

mkdirSync(PUBLIC_DIR, { recursive: true });

for (const name of ENTRIES) {
  const src = join(SITE_DIR, name);
  const dest = join(PUBLIC_DIR, name);
  if (!existsSync(src)) continue;

  try {
    const st = lstatSync(dest);
    if (st.isSymbolicLink() || st.isFile() || st.isDirectory()) {
      rmSync(dest, { recursive: true, force: true });
    }
  } catch {
    // destination does not exist yet
  }

  if (COPY_MODE) {
    cpSync(src, dest, { recursive: true });
  } else {
    const relTarget = relative(PUBLIC_DIR, src);
    symlinkSync(relTarget, dest);
  }
}

// Build public/landing.html from the authentic site/index.html (usehallmark.com)
// with subtle, native-styled entry points into the dynamic Web Studio.
const indexPath = join(SITE_DIR, 'index.html');
if (existsSync(indexPath)) {
  let html = readFileSync(indexPath, 'utf8');

  // 1. Subtle CSS additions strictly using site/style.css variables
  const extraCss = `<style>
    .nav__right { display: inline-flex; align-items: center; gap: var(--s-2); }
    .studio-pill { background: var(--ink); color: var(--paper); box-shadow: none; padding: 0 var(--s-4); }
    .studio-pill:hover { background: var(--ink-2); color: var(--paper); box-shadow: 0 6px 16px -10px var(--sh-a45); }
    .nav.is-dark .studio-pill { background: var(--on-ink); color: var(--ink); box-shadow: none; }
    .nav.is-dark .studio-pill:hover { background: var(--on-ink-raise); color: var(--ink); }
    .hero__for a { color: var(--ink); text-decoration: underline; text-decoration-color: var(--line-2); text-underline-offset: 0.2em; transition: text-decoration-color var(--dur-fast) var(--ease), color var(--dur-fast) var(--ease); }
    .hero__for a:hover { color: var(--accent); text-decoration-color: var(--accent); }
  </style>
</head>`;
  html = html.replace('</head>', extraCss);

  // 2. Add native "Studio" pill next to the GitHub button in .nav__in
  html = html.replace(
    /<a class="gh" href="https:\/\/github\.com\/Nutlope\/hallmark"([\s\S]*?)<\/a>/,
    (ghMatch) => `<div class="nav__right">
        <a class="gh studio-pill" href="/studio">Studio</a>
        ${ghMatch}
      </div>`
  );

  // 3. Add quiet .hero__for line right below the CLI .install pill in the hero
  const installBlockRe = /(<div class="install" data-copy-root>[\s\S]*?<\/div>)/;
  html = html.replace(
    installBlockRe,
    `$1\n        <p class="hero__for">Or try it in the browser: <a href="/studio">deal a theme</a>, <a href="/studio?tab=audit">lint a URL</a>, or <a href="/studio?tab=generate">build &amp; save a page</a>.</p>`
  );

  // 4. Add "Use in Studio" button inside the 50-theme dialog controls
  html = html.replace(
    /(<a class="btn btn--line" href="themes\/cobalt\/"[^>]*data-th-dlg-open>[\s\S]*?<\/a>)/,
    `<a class="btn btn--line" href="/studio?tab=generate&amp;theme=cobalt" data-th-dlg-studio>Use in Studio</a>\n              $1`
  );

  // 5. Sync [data-th-dlg-studio] href whenever the dialog changes theme
  const syncScript = `<script>
  (function () {
    var openBtn = document.querySelector('[data-th-dlg-open]');
    var studioBtn = document.querySelector('[data-th-dlg-studio]');
    if (!openBtn || !studioBtn || !('MutationObserver' in window)) return;
    var sync = function () {
      var m = /themes\\/([^/]+)\\//.exec(openBtn.getAttribute('href') || '');
      if (m) studioBtn.setAttribute('href', '/studio?tab=generate&theme=' + encodeURIComponent(m[1]));
    };
    sync();
    new MutationObserver(sync).observe(openBtn, { attributes: true, attributeFilter: ['href'] });
  })();
  </script>
</body>`;
  html = html.replace('</body>', syncScript);

  // Add Footer Studio links alongside GitHub & Licence
  html = html.replace(
    '<a href="https://github.com/Nutlope/hallmark">GitHub</a>',
    '<a href="/studio">Web Studio</a>\n        <a href="/dashboard">Saved Pages</a>\n        <a href="https://github.com/khanhlx6/hallmark-designai">GitHub</a>'
  );

  writeFileSync(join(PUBLIC_DIR, 'landing.html'), html, 'utf8');
}

console.log(`[sync-public] Prepared public/ from site/ (${COPY_MODE ? 'copy' : 'symlink'} mode)`);
