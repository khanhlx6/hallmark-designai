import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const kind = searchParams.get('kind') || 'slopped';

  const fixturesDir = join(process.cwd(), 'skills', 'hallmark', 'scripts', 'fixtures');

  if (kind === 'clean') {
    const exDir = join(fixturesDir, 'exemplars');
    if (existsSync(exDir)) {
      const files = readdirSync(exDir).filter((f) => f.endsWith('.html'));
      if (files.length > 0) {
        const code = readFileSync(join(exDir, files[0]), 'utf8');
        return NextResponse.json({ kind: 'clean', filename: files[0], code });
      }
    }
  }

  const sloppedPath = join(fixturesDir, 'slopped.html');
  if (existsSync(sloppedPath)) {
    const code = readFileSync(sloppedPath, 'utf8');
    return NextResponse.json({ kind: 'slopped', filename: 'slopped.html', code });
  }

  return NextResponse.json({ error: 'Sample fixture not found.' }, { status: 404 });
}
