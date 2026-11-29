import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  getStickyKeyIndex,
  isRotatableFailure,
  loadApiKeyPool,
  setStickyKeyIndex,
  type PooledKey,
} from '@/lib/ai/api-key-pool';
import {
  AI_PROVIDERS,
  chatCompletionsUrl,
  getAllKnownModels,
  getConfiguredModels,
  isFreeAiProvider,
  type FreeAiProvider,
  type FreeModelOption,
} from '@/lib/ai/providers';
import {
  FONTZZ_ASSET_VERSION,
  THEME_SITE_URL,
  buildDualFontFaceCss,
  fetchFontzzFamilyViaMcp,
  type FontzzFamilyRecord,
} from '@/lib/fontzz/mcp-client';
import { getAllThemes, getThemeBySlug, type ThemeIndexItem } from './catalog';

export type Game9KGenre = 'editorial' | 'modern-minimal' | 'atmospheric' | 'playful';
export type Game9KJob =
  | 'visit'
  | 'buy'
  | 'book'
  | 'subscribe'
  | 'try'
  | 'sign up'
  | 'hire'
  | 'attend'
  | 'join'
  | 'listen';

export interface PhotoPick {
  id: string;
  file: string;
  page: string;
  w: number;
  h: number;
  color: string;
  license: string;
  author: string;
  subject: string;
  orient: string;
  credit: string;
}

export interface DealtTheme extends ThemeIndexItem {
  fit: number;
  hits: string[];
}

export interface DealResult {
  seed: string;
  genre: Game9KGenre;
  job: Game9KJob;
  deal: DealtTheme[];
  drawPlan: string;
  photos: PhotoPick[];
}

export interface SlopFinding {
  gate: string;
  grade: 'FAIL' | 'REFLEX' | 'WARN' | string;
  tier: 'floor' | 'reflex' | 'ledger' | 'finish' | string;
  file: string;
  line: number;
  evidence: string;
  fix: string;
}

export interface AuditResult {
  score: number;
  sourceType: 'url' | 'code';
  sourceLabel: string;
  summary: {
    fails: number;
    reflex: number;
    warns: number;
    files: number;
  };
  findings: SlopFinding[];
  htmlSnapshot: string;
}

const SKILL_ROOT = join(process.cwd(), 'skills', 'hallmark');
const THEME_SCRIPT = join(SKILL_ROOT, 'scripts', 'theme.mjs');
const SLOPLINT_SCRIPT = join(SKILL_ROOT, 'scripts', 'sloplint.mjs');

const VI_KEYWORD_BRIDGE: Array<[RegExp, string]> = [
  [/cà phê|ca phe|cafe|roastery|rang xay|espresso/i, 'coffee roastery espresso cafe tasting artisan'],
  [/trà|matcha|tiệm trà/i, 'tea ceramics botanical craft slow'],
  [/nhà hàng|quán ăn|ẩm thực|bếp|mì|ramen|bánh|tiệm bánh/i, 'restaurant kitchen dining bakery craft'],
  [/gốm|thủ công|xưởng|nước hoa|thời trang|kiến trúc|nội thất/i, 'ceramics pottery atelier craft architecture studio'],
  [/khách sạn|homestay|nghỉ dưỡng|spa/i, 'boutique hotel hospitality stay calm'],
  [/nhạc|jazz|bar|cocktail|phòng trà|đêm|concert/i, 'jazz club cocktail night music concert'],
  [/phim|nhiếp ảnh|ảnh|triển lãm|bảo tàng/i, 'photography darkroom gallery exhibition cinema'],
  [/lập trình|developer|api|cli|database|cloud|ai|saas|phần mềm|công cụ/i, 'developer api cli database software workflow tool'],
  [/tài chính|ngân hàng|kế toán|fintech|quản lý/i, 'finance accounting ledger analytics SaaS'],
  [/trò chơi|game|lễ hội|sự kiện|hackathon|cộng đồng/i, 'game indie festival hackathon meetup playful'],
  [/hoa|vườn|cây|nông trại|hữu cơ/i, 'garden plants farm botanicals harvest'],
  [/sách|thư viện|tạp chí|báo|xuất bản/i, 'bookshop magazine press editorial publishing'],
];

function enrichPromptForMatching(prompt: string): string {
  const extras: string[] = [];
  for (const [pattern, enWords] of VI_KEYWORD_BRIDGE) {
    if (pattern.test(prompt)) extras.push(enWords);
  }
  return extras.length ? `${prompt} (${extras.join(' ')})` : prompt;
}

export function inferGenre(prompt: string): Game9KGenre {
  const enriched = enrichPromptForMatching(prompt).toLowerCase();
  if (/\b(game|arcade|festival|hackathon|party|kids|sticker|toy|zine|comic|playful)\b/.test(enriched)) {
    return 'playful';
  }
  if (/\b(jazz|night|club|cocktail|cinema|darkroom|ambient|sleep|meditation|synth|midnight|audio)\b/.test(enriched)) {
    return 'atmospheric';
  }
  if (/\b(api|cli|sdk|saas|database|webhook|devtools|dashboard|finance|analytics|cloud|workflow|software)\b/.test(enriched)) {
    return 'modern-minimal';
  }
  return 'editorial';
}

function extractPhotoSubjects(prompt: string): string[] {
  const enriched = enrichPromptForMatching(prompt).toLowerCase();
  const candidates = [
    'coffee',
    'espresso',
    'bakery',
    'ceramics',
    'pottery',
    'architecture',
    'interior',
    'garden',
    'plants',
    'books',
    'workshop',
    'music',
    'camera',
    'desk',
    'mountain',
    'ocean',
    'kitchen',
    'wine',
    'perfume',
    'bicycle',
  ];
  const matched = candidates.filter((word) => enriched.includes(word));
  if (matched.length >= 2) return matched.slice(0, 2);
  if (matched.length === 1) return [matched[0], 'interior'];

  const tokens = enriched
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !['build', 'page', 'site', 'with', 'that', 'from', 'this', 'your', 'minimalist'].includes(w));

  return tokens.length ? tokens.slice(0, 2) : ['architecture', 'workshop'];
}

export function dealThemes(opts: {
  prompt: string;
  genre?: string;
  job?: string;
  reroll?: number;
}): DealResult {
  const cleanPrompt = opts.prompt.trim().slice(0, 600) || 'Independent craft roastery and tasting room';
  const enrichedPrompt = enrichPromptForMatching(cleanPrompt);
  const validGenres: Game9KGenre[] = ['editorial', 'modern-minimal', 'atmospheric', 'playful'];
  const genre: Game9KGenre = validGenres.includes(opts.genre as Game9KGenre)
    ? (opts.genre as Game9KGenre)
    : inferGenre(cleanPrompt);

  const validJobs: Game9KJob[] = [
    'visit',
    'buy',
    'book',
    'subscribe',
    'try',
    'sign up',
    'hire',
    'attend',
    'join',
    'listen',
  ];
  const job: Game9KJob = validJobs.includes(opts.job as Game9KJob)
    ? (opts.job as Game9KJob)
    : 'visit';

  const reroll = Math.max(0, Math.min(10, Number(opts.reroll) || 0));

  const dealRun = spawnSync(
    process.execPath,
    [THEME_SCRIPT, 'deal', '--genre', genre, '--prompt', enrichedPrompt, '--reroll', String(reroll), '--json'],
    { encoding: 'utf8', timeout: 10000 }
  );

  let parsedDeal: { seed: string; genre: Game9KGenre; deal: DealtTheme[] } | null = null;
  try {
    parsedDeal = JSON.parse(dealRun.stdout);
  } catch {
    const fallback = getAllThemes()
      .filter((t) => t.genre === genre)
      .slice(0, 3)
      .map((t) => ({ ...t, fit: 3, hits: [] }));
    parsedDeal = { seed: 'fallback-seed', genre, deal: fallback };
  }

  const topSlug = parsedDeal?.deal?.[0]?.slug || 'atelier';

  const drawRun = spawnSync(
    process.execPath,
    [THEME_SCRIPT, 'draw', '--material', 'photo', '--job', job, '--theme', topSlug],
    { encoding: 'utf8', timeout: 8000 }
  );
  const drawPlan = (drawRun.stdout || '').trim();

  const subjects = extractPhotoSubjects(cleanPrompt);
  const photoRun = spawnSync(
    process.execPath,
    [THEME_SCRIPT, 'photos', ...subjects, '--theme', topSlug, '--n', '3', '--json'],
    { encoding: 'utf8', timeout: 10000 }
  );

  const photos: PhotoPick[] = [];
  try {
    const photoJson = JSON.parse(photoRun.stdout) as {
      subjects?: Array<{ picks?: PhotoPick[] }>;
    };
    const seen = new Set<string>();
    for (const sub of photoJson.subjects || []) {
      for (const p of sub.picks || []) {
        if (!seen.has(p.id)) {
          seen.add(p.id);
          photos.push(p);
        }
      }
    }
  } catch {
    // non-fatal if photo lookup returns empty
  }

  return {
    seed: parsedDeal?.seed || '',
    genre,
    job,
    deal: parsedDeal?.deal || [],
    drawPlan,
    photos: photos.slice(0, 6),
  };
}

function isSafeExternalUrl(rawUrl: string): URL {
  const u = new URL(rawUrl);
  if (u.protocol !== 'http:' && u.protocol !== 'https:') {
    throw new Error('Only http:// and https:// URLs are supported.');
  }
  const host = u.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    /^169\.254\./.test(host)
  ) {
    throw new Error('Private or loopback network addresses are blocked.');
  }
  return u;
}

export async function auditTarget(opts: {
  mode: 'url' | 'code';
  url?: string;
  code?: string;
  css?: string;
  genre?: string;
  scope?: 'page' | 'component' | 'app';
}): Promise<AuditResult> {
  const tmp = mkdtempSync(join(tmpdir(), 'Game9K-audit-'));
  try {
    let htmlContent = '';
    let extraCss = opts.css || '';
    let sourceLabel = 'Pasted markup';

    if (opts.mode === 'url') {
      if (!opts.url || !opts.url.trim()) {
        throw new Error('Please provide a valid URL to audit.');
      }
      const normalizedInput = /^https?:\/\//i.test(opts.url.trim())
        ? opts.url.trim()
        : `https://${opts.url.trim()}`;
      const parsedUrl = isSafeExternalUrl(normalizedInput);
      sourceLabel = parsedUrl.href;

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 14000);
      try {
        const res = await fetch(parsedUrl.href, {
          signal: controller.signal,
          redirect: 'follow',
          headers: {
            'User-Agent': 'Game9KSlopAudit/2.0 (+https://game9k-theme.vercel.app)',
            Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          },
        });
        if (!res.ok) {
          throw new Error(`Remote page (${parsedUrl.hostname}) responded with HTTP ${res.status}.`);
        }
        htmlContent = (await res.text()).slice(0, 350_000);

        const cssHrefs = [...htmlContent.matchAll(/<link\b[^>]*>/gi)]
          .filter((m) => /\brel=["'][^"']*stylesheet[^"']*["']/i.test(m[0]))
          .map((m) => {
            const hm = /\bhref=["']([^"']+)["']/i.exec(m[0]);
            return hm ? hm[1] : '';
          })
          .filter(
            (href) =>
              Boolean(href) &&
              !href.includes('fonts.googleapis.com') &&
              !href.includes('api.fontshare.com')
          )
          .slice(0, 4);

        for (const href of cssHrefs) {
          try {
            const cssUrl = isSafeExternalUrl(new URL(href, parsedUrl.href).href);
            const cssRes = await fetch(cssUrl.href, { signal: controller.signal });
            if (cssRes.ok) {
              const cssText = (await cssRes.text()).slice(0, 120_000);
              extraCss += `\n/* ${cssUrl.pathname} */\n${cssText}`;
            }
          } catch {
            // ignore external stylesheet failures
          }
        }
      } finally {
        clearTimeout(timer);
      }
    } else {
      const rawCode = (opts.code || '').trim();
      if (!rawCode) throw new Error('Please paste HTML, CSS, or JSX/Tailwind code to audit.');
      htmlContent = rawCode.slice(0, 350_000);
      const titleMatch = /<title>([^<]+)<\/title>/i.exec(htmlContent);
      sourceLabel = titleMatch ? titleMatch[1].trim().slice(0, 80) : 'Code snippet';
    }

    const looksLikeJsx =
      !htmlContent.trim().startsWith('<') &&
      (/\bexport\s+default\b/.test(htmlContent) || /\bclassName=/.test(htmlContent));

    const mainFilename = looksLikeJsx ? 'Component.tsx' : 'index.html';
    writeFileSync(join(tmp, mainFilename), htmlContent, 'utf8');
    if (extraCss.trim()) {
      writeFileSync(join(tmp, 'styles.css'), extraCss, 'utf8');
    }

    const args = [SLOPLINT_SCRIPT, tmp, '--json'];
    if (opts.scope && ['page', 'component', 'app'].includes(opts.scope)) {
      args.push('--scope', opts.scope);
    }
    if (opts.genre && ['editorial', 'modern-minimal', 'atmospheric', 'playful'].includes(opts.genre)) {
      args.push('--genre', opts.genre);
    }

    const run = spawnSync(process.execPath, args, { encoding: 'utf8', timeout: 12000 });
    let report: {
      summary?: { fails?: number; reflex?: number; warns?: number; files?: number };
      findings?: SlopFinding[];
    } = {};
    try {
      report = JSON.parse(run.stdout);
    } catch {
      throw new Error('Linter could not parse the target markup.');
    }

    const fails = report.summary?.fails ?? 0;
    const reflex = report.summary?.reflex ?? 0;
    const warns = report.summary?.warns ?? 0;
    const files = report.summary?.files ?? 1;
    const rawScore = 100 - (fails * 12 + reflex * 4 + warns * 2);
    const score = Math.max(0, Math.min(100, rawScore));

    const cleanedFindings = (report.findings || []).slice(0, 80).map((f) => ({
      ...f,
      file: f.file.replace(tmp + '/', ''),
    }));

    return {
      score,
      sourceType: opts.mode,
      sourceLabel,
      summary: { fails, reflex, warns, files },
      findings: cleanedFindings,
      htmlSnapshot: htmlContent.slice(0, 60_000),
    };
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function deriveBrandTitle(prompt: string, explicitBrand?: string): string {
  if (explicitBrand && explicitBrand.trim()) return explicitBrand.trim().slice(0, 48);
  const quoted = /["“']([^"”']{2,40})["”']/.exec(prompt);
  if (quoted) return quoted[1].trim();
  const named = /\bfor\s+([A-ZÀ-Ỹ][\wÀ-ỹ-]*(?:\s+[A-ZÀ-Ỹ][\wÀ-ỹ-]*)?)/.exec(prompt);
  if (named) return named[1].trim();
  const words = prompt
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 3)
    .join(' ');
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : 'Atelier N° 04';
}

function composeDeterministicGame9KPage(params: {
  brandTitle: string;
  prompt: string;
  themeSlug: string;
  themeName: string;
  genre: Game9KGenre;
  job: Game9KJob;
  tokensCss: string;
  baseCss: string;
  fontLinksHtml: string;
  photos: PhotoPick[];
}): string {
  const { brandTitle, prompt, themeSlug, themeName, genre, job, tokensCss, baseCss, fontLinksHtml, photos } = params;
  const isVi = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(prompt);

  const heroPhoto = photos[0];
  const secondPhoto = photos[1] || photos[0];
  const thirdPhoto = photos[2] || secondPhoto;

  const ctaByJob: Record<Game9KJob, { primary: string; sectionHead: string; submitLabel: string }> = isVi
    ? {
        visit: { primary: 'Xem giờ mở cửa và địa chỉ', sectionHead: 'Ghé thăm không gian', submitLabel: 'Nhận chỉ đường' },
        book: { primary: 'Đặt lịch hẹn', sectionHead: 'Chọn khung giờ ghé thăm', submitLabel: 'Xác nhận đặt lịch' },
        buy: { primary: 'Chọn phiên bản', sectionHead: 'Danh mục phát hành trong tuần', submitLabel: 'Đặt giữ phần' },
        subscribe: { primary: 'Đặt định kỳ mỗi tháng', sectionHead: 'Nhận ấn phẩm và mẻ mới', submitLabel: 'Đăng ký nhận bản tin' },
        try: { primary: 'Dùng thử ngay', sectionHead: 'Khởi tạo trong hai phút', submitLabel: 'Tạo không gian làm việc' },
        'sign up': { primary: 'Tạo tài khoản', sectionHead: 'Bắt đầu với gói cơ bản', submitLabel: 'Mở tài khoản' },
        hire: { primary: 'Gửi yêu cầu dự án', sectionHead: 'Trao đổi về bài toán của bạn', submitLabel: 'Gửi bản tóm tắt' },
        attend: { primary: 'Giữ chỗ tham dự', sectionHead: 'Lịch trình buổi gặp mặt', submitLabel: 'Đăng ký tham dự' },
        join: { primary: 'Tham gia thành viên', sectionHead: 'Quyền lợi thành viên thường niên', submitLabel: 'Gửi đăng ký' },
        listen: { primary: 'Nghe bản thu mới nhất', sectionHead: 'Danh sách bản thu trong mùa', submitLabel: 'Nhận thông báo tập mới' },
      }
    : {
        visit: { primary: 'Plan a visit', sectionHead: 'Hours and the room', submitLabel: 'Save a table note' },
        book: { primary: 'Reserve a session', sectionHead: 'Choose a day on the bench', submitLabel: 'Hold this time' },
        buy: { primary: 'See current batch', sectionHead: 'Available from this week’s run', submitLabel: 'Reserve from batch' },
        subscribe: { primary: 'Subscribe to the dispatch', sectionHead: 'Sent on the first Tuesday', submitLabel: 'Join the dispatch' },
        try: { primary: 'Run locally', sectionHead: 'Install in under a minute', submitLabel: 'Request workspace key' },
        'sign up': { primary: 'Start a workspace', sectionHead: 'Open an account', submitLabel: 'Create account' },
        hire: { primary: 'Send a project brief', sectionHead: 'Tell us what you are building', submitLabel: 'Send brief' },
        attend: { primary: 'Hold a seat', sectionHead: 'Evening programme', submitLabel: 'Confirm attendance' },
        join: { primary: 'Become a member', sectionHead: 'Open bench membership', submitLabel: 'Apply for membership' },
        listen: { primary: 'Play latest tape', sectionHead: 'Archive recordings', submitLabel: 'Get release notes' },
      };

  const copy = ctaByJob[job] || ctaByJob.visit;
  const cleanSummary = escapeHtml(prompt.trim());
  const safeBrand = escapeHtml(brandTitle);

  const creditsHtml = photos
    .slice(0, 3)
    .map((p) => p.credit)
    .filter(Boolean)
    .join(', ');

  return `<!doctype html>
<html lang="${isVi ? 'vi' : 'en'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${safeBrand}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="preconnect" href="https://api.fontshare.com">
  <link rel="preconnect" href="https://cdn.fontshare.com" crossorigin>
  ${fontLinksHtml}
  <style>
/* Game9K · shape: Ledger Split · genre: ${genre} · theme: ${themeName} · job: ${job} · draw: studio
 * hero: Stage · nav: hairline · footer: colophon · imagery: photographs · signature: material-ledger
 * axes: theme-native · posture: committed · contrast: pass · fold: pass · v2.0.0 */
${tokensCss}
${baseCss}

.mast {
  border-bottom: 1px solid var(--color-rule);
  padding-block: var(--space-md);
}
.mast__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-lg);
}
.wordmark {
  font-family: var(--font-display);
  font-size: var(--text-lg);
  text-decoration: none;
  font-weight: var(--display-weight, 600);
}
.mast__nav {
  display: flex;
  align-items: center;
  gap: var(--space-lg);
  list-style: none;
  margin: 0;
  padding: 0;
  font-size: var(--text-sm);
}
.mast__nav a { text-decoration: none; }
.mast__nav a:hover { text-decoration: underline; }
.cta-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 48px;
  padding: 0 var(--space-lg);
  background: var(--color-ink);
  color: var(--color-paper);
  border: 1px solid var(--color-ink);
  border-radius: var(--radius-pill, 4px);
  text-decoration: none;
  font-size: var(--text-sm);
  font-weight: 500;
  cursor: pointer;
  transition: opacity var(--dur-short) var(--ease-out), transform var(--dur-micro) var(--ease-out);
}
.cta-btn:hover { opacity: 0.88; }
.cta-btn:active { transform: translateY(1px); }
.hero {
  padding-block: var(--space-2xl) var(--section-gap-s);
}
.hero__grid {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
  gap: var(--space-xl);
  align-items: end;
}
.hero__copy {
  display: grid;
  gap: var(--space-lg);
}
.hero__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-md);
  padding-top: var(--space-xs);
}
.hero__frame {
  aspect-ratio: 4 / 3;
  border-radius: var(--radius-card, 2px);
  border: 1px solid var(--color-rule);
}
.caption {
  margin-top: var(--space-xs);
  font-size: var(--text-xs);
  color: var(--color-muted);
}
.band {
  padding-block: var(--section-gap-s);
  border-top: 1px solid var(--color-rule);
}
.ledger {
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
  gap: var(--space-xl);
  align-items: start;
}
.rows {
  display: grid;
  border-top: 1px solid var(--color-ink);
}
.row {
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr) auto;
  gap: var(--space-md);
  padding-block: var(--space-md);
  border-bottom: 1px solid var(--color-rule);
  align-items: baseline;
}
.study {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr);
  gap: var(--space-xl);
  align-items: start;
}
.study__tall {
  aspect-ratio: 16 / 10;
  border-radius: var(--radius-card, 2px);
}
.study__side {
  display: grid;
  gap: var(--space-md);
}
.study__small {
  aspect-ratio: 4 / 3;
  border-radius: var(--radius-card, 2px);
}
.closing-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 440px);
  gap: var(--space-xl);
  align-items: start;
}
.sheet {
  padding: var(--space-xl);
  background: var(--color-paper-2, var(--color-paper));
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-card, 2px);
  display: grid;
  gap: var(--space-md);
}
.field {
  display: grid;
  gap: var(--space-xs);
  font-size: var(--text-sm);
}
.field input, .field select, .field textarea {
  width: 100%;
  padding: var(--space-xs) var(--space-sm);
  background: var(--color-paper);
  color: var(--color-ink);
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-pill, 3px);
}
.colophon {
  padding-block: var(--space-xl);
  border-top: 1px solid var(--color-rule);
  font-size: var(--text-xs);
  color: var(--color-muted);
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--space-md);
}
@media (max-width: 56rem) {
  .hero__grid, .ledger, .study, .closing-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
  </style>
</head>
<body>
  <header class="mast" id="top">
    <div class="container mast__inner">
      <a class="wordmark" href="#top">${safeBrand}</a>
      <nav aria-label="Primary">
        <ul class="mast__nav">
          <li><a href="#work">${isVi ? 'Thực hành' : 'Practice'}</a></li>
          <li><a href="#notes">${isVi ? 'Chất liệu' : 'Material'}</a></li>
          <li><a href="#action">${copy.primary}</a></li>
        </ul>
      </nav>
    </div>
  </header>

  <main>
    <section class="hero">
      <div class="container hero__grid">
        <div class="hero__copy">
          <h1>${safeBrand}</h1>
          <p class="lead">${cleanSummary}</p>
          <div class="hero__actions">
            <a class="cta-btn" href="#action">${copy.primary}</a>
            <a href="#work">${isVi ? 'Xem chi tiết vận hành' : 'Read the house ledger'}</a>
          </div>
        </div>
        <div>
          <div class="hero__frame" data-slot="hero">
            ${
              heroPhoto
                ? `<img src="${escapeHtml(heroPhoto.file)}" alt="${escapeHtml(heroPhoto.subject)}" width="${heroPhoto.w}" height="${heroPhoto.h}" fetchpriority="high">`
                : ''
            }
          </div>
          ${heroPhoto ? `<p class="caption">${escapeHtml(heroPhoto.subject)}</p>` : ''}
        </div>
      </div>
    </section>

    <section class="band" id="work">
      <div class="container ledger">
        <div>
          <h2>${isVi ? 'Nhịp làm việc mỗi ngày' : 'Built around the daily bench'}</h2>
        </div>
        <div class="rows">
          <div class="row">
            <span class="num">01</span>
            <div>
              <h3>${isVi ? 'Nguồn nguyên liệu rõ xuất xứ' : 'Single-origin provenance'}</h3>
              <p>${isVi ? 'Mỗi mẻ đều ghi rõ ngày hoàn thiện, người phụ trách và thông số kiểm định thực tế.' : 'Every batch carries its harvest lot, date on the table, and measured tasting notes.'}</p>
            </div>
            <span class="num">07:30</span>
          </div>
          <div class="row">
            <span class="num">02</span>
            <div>
              <h3>${isVi ? 'Thiết kế theo chất liệu ' + escapeHtml(themeName) : 'Set in the ' + escapeHtml(themeName) + ' material'}</h3>
              <p>${isVi ? 'Bảng màu OKLCH, tỷ lệ chữ và khoảng thở được giữ nguyên bản theo chuẩn Game9K.' : 'Proportioned with OKLCH ink-on-paper contrast, tabular figures, and unhurried section cadence.'}</p>
            </div>
            <span class="num">11:00</span>
          </div>
          <div class="row">
            <span class="num">03</span>
            <div>
              <h3>${isVi ? 'Trải nghiệm trực tiếp không qua trung gian' : 'Direct from the room to your hands'}</h3>
              <p>${isVi ? 'Đặt trước hoặc ghé trực tiếp trong khung giờ mở cửa từ thứ Ba đến Chủ Nhật.' : 'Open Tuesday through Sunday with small-batch allocations held for visitors.'}</p>
            </div>
            <span class="num">17:30</span>
          </div>
        </div>
      </div>
    </section>

    <section class="band" id="notes">
      <div class="container study">
        <div>
          <div class="study__tall" data-slot="study-main">
            ${
              secondPhoto
                ? `<img src="${escapeHtml(secondPhoto.file)}" alt="${escapeHtml(secondPhoto.subject)}" width="${secondPhoto.w}" height="${secondPhoto.h}" loading="lazy">`
                : ''
            }
          </div>
          ${secondPhoto ? `<p class="caption">${escapeHtml(secondPhoto.subject)}</p>` : ''}
        </div>
        <div class="study__side">
          <div class="study__small" data-slot="study-detail">
            ${
              thirdPhoto
                ? `<img src="${escapeHtml(thirdPhoto.file)}" alt="${escapeHtml(thirdPhoto.subject)}" width="${thirdPhoto.w}" height="${thirdPhoto.h}" loading="lazy">`
                : ''
            }
          </div>
          <h3>${isVi ? 'Không gian và độ hoàn thiện' : 'Quiet craft, measured by hand'}</h3>
          <p>${isVi ? 'Không dùng ảnh dựng vô hồn hay khẩu hiệu sáo rỗng: mọi chi tiết trên trang đều phục vụ đúng hành động chính của khách ghé thăm.' : 'Built without stock clichés or decorative filler: one clear focal point per screen and honest material detail.'}</p>
        </div>
      </div>
    </section>

    <section class="band" id="action">
      <div class="container closing-grid">
        <div>
          <h2>${copy.sectionHead}</h2>
          <p class="lead" style="margin-top: var(--space-md);">
            ${isVi ? 'Điền thông tin bên cạnh để giữ lịch hoặc nhận phản hồi xác nhận ngay trong ngày.' : 'Leave your name and preferred window; every note is answered directly from the desk.'}
          </p>
        </div>
        <form class="sheet" id="booking-form">
          <label class="field">
            <span>${isVi ? 'Họ và tên' : 'Your name'}</span>
            <input type="text" name="name" required placeholder="${isVi ? 'Nguyễn Minh Anh' : 'Clara Vance'}">
          </label>
          <label class="field">
            <span>Email</span>
            <input type="email" name="email" required placeholder="you@domain.com">
          </label>
          <label class="field">
            <span>${isVi ? 'Ghi chú yêu cầu' : 'Notes or preferred day'}</span>
            <textarea name="notes" rows="3" placeholder="${isVi ? 'Khung giờ sáng thứ Bảy, 2 người...' : 'Saturday morning, two seats by the window...'}"></textarea>
          </label>
          <button class="cta-btn" type="submit">${copy.submitLabel}</button>
          <p id="form-status" aria-live="polite" style="font-size: var(--text-sm); color: var(--color-muted);"></p>
        </form>
      </div>
    </section>
  </main>

  <footer class="container colophon">
    <span>${safeBrand} · Game9K ${escapeHtml(themeName)} (${escapeHtml(themeSlug)})</span>
    ${creditsHtml ? `<span>Photographs: ${creditsHtml}</span>` : ''}
    <span>Built by <a href="https://khanhxl.vercel.app/" target="_blank" rel="noopener noreferrer">Lê Xuân Khánh</a></span>
  </footer>

  <script>
    document.getElementById('booking-form')?.addEventListener('submit', function (e) {
      e.preventDefault();
      var fd = new FormData(e.target);
      var status = document.getElementById('form-status');
      if (status) {
        status.textContent = ${JSON.stringify(isVi ? 'Đã ghi nhận yêu cầu cho ' : 'Recorded request for ')} + (fd.get('name') || '') + '.';
      }
      e.target.reset();
    });
  </script>
</body>
</html>`;
}

function extractHtmlDocument(raw: string): string | null {
  let content = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .trim();
  const fenced = /```(?:html)?\s*([\s\S]*?)```/i.exec(content);
  if (fenced && (fenced[1].toLowerCase().includes('<!doctype html') || fenced[1].toLowerCase().includes('<html'))) {
    content = fenced[1].trim();
  } else {
    content = content
      .replace(/^```html\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  const doctypeIdx = content.toLowerCase().indexOf('<!doctype html');
  if (doctypeIdx >= 0) {
    content = content.slice(doctypeIdx).trim();
  } else {
    const htmlIdx = content.toLowerCase().indexOf('<html');
    if (htmlIdx >= 0) content = content.slice(htmlIdx).trim();
  }
  if (!content.toLowerCase().includes('<!doctype html') && !content.toLowerCase().includes('<html')) {
    return null;
  }
  return content;
}

async function callSingleProviderModel(params: {
  provider: FreeAiProvider;
  apiName: string;
  keys: PooledKey[];
  cloudflareAccountId?: string;
  systemPrompt: string;
  userPrompt: string;
  useSticky?: boolean;
}): Promise<string | null> {
  const config = AI_PROVIDERS[params.provider];
  if (!params.keys.length) return null;
  if (
    params.provider === 'cloudflare' &&
    !params.cloudflareAccountId?.trim() &&
    !process.env.CLOUDFLARE_ACCOUNT_ID?.trim()
  ) {
    return null;
  }

  const endpoint = chatCompletionsUrl(params.provider, params.cloudflareAccountId);
  const startIdx = params.useSticky
    ? getStickyKeyIndex(config.envPrefix) % params.keys.length
    : 0;

  for (let offset = 0; offset < params.keys.length; offset++) {
    const idx = (startIdx + offset) % params.keys.length;
    const { key } = params.keys[idx];

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 32000);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
          ...(config.extraHeaders ?? {}),
        },
        body: JSON.stringify({
          model: params.apiName,
          temperature: 0.45,
          max_tokens: 4096,
          stream: false,
          messages: [
            { role: 'system', content: params.systemPrompt },
            { role: 'user', content: params.userPrompt },
          ],
        }),
      });

      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        if (isRotatableFailure(res.status, errBody)) {
          continue;
        }
        return null;
      }

      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const html = extractHtmlDocument(data.choices?.[0]?.message?.content || '');
      if (html) {
        if (params.useSticky) setStickyKeyIndex(config.envPrefix, idx);
        return html;
      }
    } catch {
      continue;
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

async function tryFreeModelsCompose(params: {
  modelKey?: string;
  overrideApiKey?: string;
  overrideProvider?: FreeAiProvider;
  overrideModelApiName?: string;
  cloudflareAccountId?: string;
  brandTitle: string;
  prompt: string;
  themeName: string;
  themeSlug: string;
  genre: Game9KGenre;
  job: Game9KJob;
  tokensCss: string;
  baseCss: string;
  fontLinksHtml: string;
  themeMarkdown: string;
  photos: PhotoPick[];
}): Promise<{ htmlCode: string; engineLabel: string } | null> {
  if (params.modelKey === 'composer') {
    return null;
  }

  const photoLines = params.photos
    .slice(0, 4)
    .map((p, i) => `${i + 1}. URL: ${p.file} | Alt: ${p.subject} | Credit HTML: ${p.credit}`)
    .join('\n');

  const systemPrompt = `You are Game9K v2.0.0, an anti-AI-slop web page craftsperson.
Output ONLY a single complete, valid <!doctype html> document with inline <style> and minimal vanilla <script>. Do NOT wrap in markdown code fences or reasoning prose.
Hard Floor rules:
- Use the exact provided :root tokensCss and baseCss inside <style>.
- Include the provided font <link> tags in <head>.
- Never use purple-to-blue gradient text, nested cards, tracked uppercase eyebrows above headings, or transition: all.
- Every form must handle submit cleanly with aria-live feedback.
- Use ONLY the provided real Wikimedia Commons photo URLs and include their credits in the footer.
- Match the language of the user's prompt (Vietnamese if prompt is in Vietnamese, English otherwise).`;

  const userPrompt = `Brand/Title: ${params.brandTitle}
User Brief: ${params.prompt}
Theme: ${params.themeName} (${params.themeSlug}) · Genre: ${params.genre} · Primary Job: ${params.job}

Font Links:
${params.fontLinksHtml}

Scaffold tokens.css:
${params.tokensCss}

Scaffold base.css:
${params.baseCss}

Theme specification excerpt:
${params.themeMarkdown.slice(0, 2600)}

Real Wikimedia Commons Photographs to use:
${photoLines || 'None — build a typography-first layout.'}

Return the complete standalone <!doctype html> page now.`;

  // 1. Optional user-supplied personal free key (browser override)
  if (params.overrideApiKey?.trim() && params.overrideProvider) {
    const allKnown = getAllKnownModels();
    const defaultForProvider = allKnown.find((m) => m.provider === params.overrideProvider);
    const chosenModel =
      allKnown.find((m) => m.key === params.modelKey && m.provider === params.overrideProvider) ||
      defaultForProvider;
    const apiName = params.overrideModelApiName?.trim() || chosenModel?.apiName;
    if (apiName) {
      const html = await callSingleProviderModel({
        provider: params.overrideProvider,
        apiName,
        keys: [{ label: 'custom', key: params.overrideApiKey.trim() }],
        cloudflareAccountId: params.cloudflareAccountId,
        systemPrompt,
        userPrompt,
      });
      if (html) {
        return {
          htmlCode: html,
          engineLabel: `${AI_PROVIDERS[params.overrideProvider].label} · ${chosenModel?.label || apiName}`,
        };
      }
    }
  }

  // 2. Server-configured free models on Vercel (MISTRAL, OPENROUTER, CLOUDFLARE, GROQ, GEMINI)
  const configured = getConfiguredModels();
  if (!configured.length) return null;

  const candidates: FreeModelOption[] = [];
  const requested =
    params.modelKey && params.modelKey !== 'auto'
      ? configured.find((m) => m.key === params.modelKey)
      : undefined;

  if (requested) {
    candidates.push(requested);
  }

  // Add one representative per remaining configured provider for automatic failover on 429/quota
  const seenProviders = new Set<FreeAiProvider>(requested ? [requested.provider] : []);
  for (const model of configured) {
    if (!seenProviders.has(model.provider)) {
      seenProviders.add(model.provider);
      candidates.push(model);
    }
  }

  for (const candidate of candidates.slice(0, 4)) {
    const pool = loadApiKeyPool(AI_PROVIDERS[candidate.provider].envPrefix);
    const html = await callSingleProviderModel({
      provider: candidate.provider,
      apiName: candidate.apiName,
      keys: pool,
      systemPrompt,
      userPrompt,
      useSticky: true,
    });
    if (html) {
      return {
        htmlCode: html,
        engineLabel: `${candidate.providerLabel} · ${candidate.label}`,
      };
    }
  }

  return null;
}

function applyFontzzToTokensCss(tokensCss: string, font: FontzzFamilyRecord): string {
  const stack = `'${font.name.replace(/'/g, "\\'")}', ${font.fallback}`;
  let updated = tokensCss.replace(/--font-display\s*:\s*[^;]+;/, `--font-display: ${stack};`);
  if (font.group === 'mono') {
    updated = updated.replace(/--font-mono\s*:\s*[^;]+;/, `--font-mono: ${stack};`);
  } else if (font.group === 'sans' || font.group === 'serif') {
    updated = updated.replace(/--font-body\s*:\s*[^;]+;/, `--font-body: ${stack};`);
  }
  const standaloneCss = buildDualFontFaceCss(
    font.name,
    `${THEME_SITE_URL}/fonts/${font.slug}.woff2?v=${FONTZZ_ASSET_VERSION}`
  );
  return `${standaloneCss}\n\n${updated}\n\nhtml, body { font-optical-sizing: auto; }\nem, i { font-style: italic; font-variation-settings: "ital" 1; }`;
}

export async function generateGame9KPage(opts: {
  prompt: string;
  brandName?: string;
  themeSlug?: string;
  fontSlug?: string;
  job?: string;
  modelKey?: string;
  apiKey?: string;
  provider?: string;
  model?: string;
  cloudflareAccountId?: string;
}) {
  const cleanPrompt = opts.prompt.trim().slice(0, 1000);
  if (!cleanPrompt) {
    throw new Error('Please enter a project description to generate a page.');
  }

  const dealt = dealThemes({ prompt: cleanPrompt, job: opts.job });
  const chosenSlug = opts.themeSlug && getThemeBySlug(opts.themeSlug) ? opts.themeSlug : dealt.deal[0]?.slug || 'atelier';
  const themeDetail = getThemeBySlug(chosenSlug);
  if (!themeDetail) {
    throw new Error(`Unknown Game9K theme: ${chosenSlug}`);
  }

  const chosenFont = opts.fontSlug?.trim()
    ? await fetchFontzzFamilyViaMcp(opts.fontSlug)
    : null;

  const tmp = mkdtempSync(join(tmpdir(), 'Game9K-scaffold-'));
  let tokensCss = themeDetail.tokensCss;
  let baseCss = '';
  try {
    spawnSync(process.execPath, [THEME_SCRIPT, 'scaffold', chosenSlug, '--dir', tmp, '--force'], {
      encoding: 'utf8',
      timeout: 8000,
    });
    tokensCss = readFileSync(join(tmp, 'tokens.css'), 'utf8');
    baseCss = readFileSync(join(tmp, 'base.css'), 'utf8');
  } catch {
    // fallback to themeDetail.tokensCss
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }

  let fontLinksHtml = themeDetail.fontLinksHtml;
  if (chosenFont) {
    tokensCss = applyFontzzToTokensCss(tokensCss, chosenFont);
    fontLinksHtml = `<link rel="preconnect" href="${THEME_SITE_URL}" crossorigin />\n${fontLinksHtml}`;
  }

  const subjects = extractPhotoSubjects(cleanPrompt);
  const photoRun = spawnSync(
    process.execPath,
    [THEME_SCRIPT, 'photos', ...subjects, '--theme', chosenSlug, '--n', '2', '--json'],
    { encoding: 'utf8', timeout: 8000 }
  );
  const photos: PhotoPick[] = [];
  try {
    const pJson = JSON.parse(photoRun.stdout) as { subjects?: Array<{ picks?: PhotoPick[] }> };
    const seen = new Set<string>();
    for (const s of pJson.subjects || []) {
      for (const p of s.picks || []) {
        if (!seen.has(p.id)) {
          seen.add(p.id);
          photos.push(p);
        }
      }
    }
  } catch {
    // ignore
  }

  const brandTitle = deriveBrandTitle(cleanPrompt, opts.brandName);
  const overrideProvider = isFreeAiProvider(opts.provider) ? opts.provider : undefined;

  const llmResult = await tryFreeModelsCompose({
    modelKey: opts.modelKey,
    overrideApiKey: opts.apiKey,
    overrideProvider,
    overrideModelApiName: opts.model,
    cloudflareAccountId: opts.cloudflareAccountId,
    brandTitle,
    prompt: cleanPrompt,
    themeName: themeDetail.name,
    themeSlug: themeDetail.slug,
    genre: themeDetail.genre,
    job: dealt.job,
    tokensCss,
    baseCss,
    fontLinksHtml,
    themeMarkdown: themeDetail.rawMarkdown,
    photos,
  });

  let htmlCode =
    llmResult?.htmlCode ||
    composeDeterministicGame9KPage({
      brandTitle,
      prompt: cleanPrompt,
      themeSlug: themeDetail.slug,
      themeName: themeDetail.name,
      genre: themeDetail.genre,
      job: dealt.job,
      tokensCss,
      baseCss,
      fontLinksHtml,
      photos,
    });

  if (chosenFont && !htmlCode.includes(chosenFont.fontUrl) && htmlCode.includes('<style')) {
    htmlCode = htmlCode.replace(
      /<style([^>]*)>/i,
      `<style$1>\n${chosenFont.css}\n`
    );
  }

  const engine = llmResult?.engineLabel || 'Game9K Composer';

  const lintResult = await auditTarget({
    mode: 'code',
    code: htmlCode,
    genre: themeDetail.genre,
    scope: 'page',
  });

  return {
    title: brandTitle,
    prompt: cleanPrompt,
    theme: {
      slug: themeDetail.slug,
      name: themeDetail.name,
      genre: themeDetail.genre,
      material: themeDetail.material,
    },
    font: chosenFont
      ? {
          slug: chosenFont.slug,
          name: chosenFont.name,
          group: chosenFont.group,
          fontUrl: chosenFont.fontUrl,
        }
      : null,
    job: dealt.job,
    engine,
    htmlCode,
    lint: {
      score: lintResult.score,
      summary: lintResult.summary,
      findings: lintResult.findings.slice(0, 12),
    },
  };
}
