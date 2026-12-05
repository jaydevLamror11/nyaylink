import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

export const dynamic = 'force-dynamic';

function isLocalRosterEnabled(): boolean {
  return (
    process.env.NEXT_PUBLIC_USE_MOCKS === 'true' &&
    process.env.NEXT_PUBLIC_LOCAL_ROSTER !== 'false'
  );
}

export async function GET() {
  if (!isLocalRosterEnabled()) {
    return NextResponse.json({ enabled: false, lawyers: [] }, { status: 404 });
  }

  const rosterPath = path.join(process.cwd(), '.local-roster', 'roster.json');
  if (!fs.existsSync(rosterPath)) {
    return NextResponse.json({ enabled: false, lawyers: [] }, { status: 404 });
  }

  try {
    const raw = fs.readFileSync(rosterPath, 'utf-8');
    const lawyers = JSON.parse(raw);
    return NextResponse.json(
      { enabled: true, lawyers },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return NextResponse.json({ enabled: false, lawyers: [] }, { status: 500 });
  }
}
