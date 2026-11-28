#!/usr/bin/env node
import { cpSync, existsSync, lstatSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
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

console.log(`[sync-public] Prepared public/ from site/ (${COPY_MODE ? 'copy' : 'symlink'} mode)`);
