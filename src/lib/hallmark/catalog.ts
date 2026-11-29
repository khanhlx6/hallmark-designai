import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  COMPARISON_PAIRS,
  MADE_SHOWCASE,
  type MadeShowcaseItem,
  type ThemeIndexItem,
} from './data';

export { COMPARISON_PAIRS, MADE_SHOWCASE };
export type { MadeShowcaseItem, ThemeIndexItem };

export interface ThemeDetail extends ThemeIndexItem {
  summary: string;
  tokensCss: string;
  swatches: { name: string; value: string }[];
  fontLinksHtml: string;
  buildHintCss: string;
  voice: string;
  doNots: string[];
  rawMarkdown: string;
}

const SKILL_ROOT = join(process.cwd(), 'skills', 'hallmark');
const INDEX_PATH = join(SKILL_ROOT, 'references', 'themes', 'index.json');

let cachedThemes: ThemeIndexItem[] | null = null;

export function getAllThemes(): ThemeIndexItem[] {
  if (cachedThemes) return cachedThemes;
  const raw = readFileSync(INDEX_PATH, 'utf8');
  const parsed = JSON.parse(raw) as { themes: ThemeIndexItem[] };
  cachedThemes = parsed.themes;
  return cachedThemes;
}

export function getThemeBySlug(slug: string): ThemeDetail | null {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const list = getAllThemes();
  const item = list.find((t) => t.slug === slug);
  if (!item) return null;

  const mdPath = join(SKILL_ROOT, item.file);
  if (!existsSync(mdPath)) return null;

  const md = readFileSync(mdPath, 'utf8');
  const withoutFm = md.replace(/^---[\s\S]*?---\s*/, '');

  const summaryMatch = /^#\s+[^\n]+\n+([^\n#]+)/m.exec(withoutFm);
  const summary = summaryMatch ? summaryMatch[1].trim() : item.material;

  const tokensMatch = /## Tokens[\s\S]*?```css\n([\s\S]*?)```/.exec(withoutFm);
  const tokensCss = tokensMatch ? tokensMatch[1].trim() : '';

  const swatches: { name: string; value: string }[] = [];
  for (const m of tokensCss.matchAll(/(--(?:color-[\w-]+|paper|ink|accent))\s*:\s*([^;]+);/g)) {
    const val = m[2].trim();
    if (/^(oklch|#|rgb|hsl)/.test(val) && swatches.length < 8) {
      swatches.push({ name: m[1], value: val });
    }
  }

  const buildSection = /## Build hint([\s\S]*)$/.exec(withoutFm)?.[1] || '';
  const htmlMatch = /```html\n([\s\S]*?)```/.exec(buildSection);
  const fontLinksHtml = htmlMatch ? htmlMatch[1].trim() : '';

  const cssMatch = /```css\n([\s\S]*?)```/.exec(buildSection);
  const buildHintCss = cssMatch ? cssMatch[1].trim() : '';

  const voiceMatch = /## Voice\s+([\s\S]*?)(?=\n## |\s*$)/.exec(withoutFm);
  const voice = voiceMatch ? voiceMatch[1].trim() : '';

  const doNotsMatch = /## Do-nots\s+([\s\S]*?)(?=\n## |\s*$)/.exec(withoutFm);
  const doNots = doNotsMatch
    ? [...doNotsMatch[1].matchAll(/^\s*-\s+(.+)$/gm)].map((m) => m[1].trim())
    : [];

  return {
    ...item,
    summary,
    tokensCss,
    swatches,
    fontLinksHtml,
    buildHintCss,
    voice,
    doNots,
    rawMarkdown: md,
  };
}
