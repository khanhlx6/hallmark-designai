import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export interface StoredGeneratedPage {
  id: string;
  user_id: string | null;
  title: string;
  prompt: string;
  theme_slug: string;
  theme_name: string;
  genre: string;
  job: string;
  engine: string;
  html_code: string;
  lint_summary: { score?: number; fails?: number; reflex?: number; warns?: number };
  is_public: boolean;
  created_at: string;
}

export interface StoredSlopAudit {
  id: string;
  user_id: string | null;
  source_type: 'url' | 'code';
  source_label: string;
  genre: string | null;
  scope: string;
  score: number;
  summary: { fails: number; reflex: number; warns: number; files: number };
  findings: Array<{
    gate: string;
    grade: string;
    tier: string;
    file: string;
    line: number;
    evidence: string;
    fix: string;
  }>;
  html_snapshot: string;
  is_public: boolean;
  created_at: string;
}

interface LocalStoreData {
  pages: StoredGeneratedPage[];
  audits: StoredSlopAudit[];
}

function getStorePath(): string {
  const dir = process.env.VERCEL ? join(tmpdir(), 'hallmark-store') : join(process.cwd(), '.hallmark');
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  return join(dir, 'studio-store.json');
}

function readStore(): LocalStoreData {
  try {
    const file = getStorePath();
    if (!existsSync(file)) return { pages: [], audits: [] };
    return JSON.parse(readFileSync(file, 'utf8')) as LocalStoreData;
  } catch {
    return { pages: [], audits: [] };
  }
}

function writeStore(data: LocalStoreData) {
  try {
    const file = getStorePath();
    writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
  } catch {
    // ignore write failures on read-only filesystems
  }
}

export function saveLocalPage(
  input: Omit<StoredGeneratedPage, 'id' | 'created_at'>
): StoredGeneratedPage {
  const store = readStore();
  const record: StoredGeneratedPage = {
    ...input,
    id: randomUUID(),
    created_at: new Date().toISOString(),
  };
  store.pages = [record, ...store.pages].slice(0, 50);
  writeStore(store);
  return record;
}

export function getLocalPageById(id: string): StoredGeneratedPage | null {
  const store = readStore();
  return store.pages.find((p) => p.id === id) || null;
}

export function listLocalPages(limit = 8): StoredGeneratedPage[] {
  return readStore().pages.slice(0, limit);
}

export function saveLocalAudit(
  input: Omit<StoredSlopAudit, 'id' | 'created_at'>
): StoredSlopAudit {
  const store = readStore();
  const record: StoredSlopAudit = {
    ...input,
    id: randomUUID(),
    created_at: new Date().toISOString(),
  };
  store.audits = [record, ...store.audits].slice(0, 50);
  writeStore(store);
  return record;
}

export function getLocalAuditById(id: string): StoredSlopAudit | null {
  const store = readStore();
  return store.audits.find((a) => a.id === id) || null;
}

export function listLocalAudits(limit = 8): StoredSlopAudit[] {
  return readStore().audits.slice(0, limit);
}
