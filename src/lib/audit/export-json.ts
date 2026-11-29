export interface AuditFindingItem {
  gate: string;
  grade: string;
  line: number;
  evidence: string;
  fix: string;
  tier?: string;
  file?: string;
}

export interface AuditExportInput {
  id?: string | null;
  sourceLabel: string;
  sourceType?: string | null;
  scope?: string | null;
  genre?: string | null;
  score: number;
  summary?: {
    fails?: number;
    reflex?: number;
    warns?: number;
  } | null;
  findings: AuditFindingItem[];
  createdAt?: string | null;
}

export function slugifyAuditSource(sourceLabel: string): string {
  const cleaned = sourceLabel
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || 'audit';
}

export function buildAuditExportFilename(input: {
  id?: string | null;
  sourceLabel: string;
}): string {
  const slug = slugifyAuditSource(input.sourceLabel);
  const shortId = input.id ? input.id.slice(0, 8) : '';
  return shortId ? `sloplint-${slug}-${shortId}.json` : `sloplint-${slug}.json`;
}

export function buildAuditExportPayload(input: AuditExportInput) {
  const fails =
    input.summary?.fails ?? input.findings.filter((f) => f.grade === 'FAIL').length;
  const reflex =
    input.summary?.reflex ?? input.findings.filter((f) => f.grade === 'REFLEX').length;
  const warns =
    input.summary?.warns ?? input.findings.filter((f) => f.grade === 'WARN').length;

  return {
    schema: 'game9k.sloplint.report.v1',
    id: input.id ?? null,
    shareUrl: input.id
      ? `https://game9k-theme.vercel.app/share/audit/${input.id}`
      : null,
    exportedAt: new Date().toISOString(),
    createdAt: input.createdAt ?? null,
    target: {
      source: input.sourceLabel,
      sourceType: input.sourceType ?? null,
      scope: input.scope ?? 'page',
      genre: input.genre ?? null,
    },
    score: input.score,
    passed: fails === 0,
    summary: {
      fails,
      reflex,
      warns,
      total: input.findings.length,
    },
    findings: input.findings.map((f) => ({
      gate: f.gate,
      grade: f.grade,
      line: f.line,
      evidence: f.evidence,
      fix: f.fix,
    })),
  };
}
