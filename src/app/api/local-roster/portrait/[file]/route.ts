import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

export const dynamic = 'force-dynamic';

const SAFE_PORTRAIT_NAME = /^p\d{2}_c\d_r\d+\.jpg$/;

export async function GET(
  _request: Request,
  context: { params: Promise<{ file: string }> },
) {
  if (
    process.env.NEXT_PUBLIC_USE_MOCKS !== 'true' ||
    process.env.NEXT_PUBLIC_LOCAL_ROSTER === 'false'
  ) {
    return new NextResponse('Not found', { status: 404 });
  }

  const { file } = await context.params;
  if (!SAFE_PORTRAIT_NAME.test(file)) {
    return new NextResponse('Not found', { status: 404 });
  }

  const filePath = path.join(process.cwd(), '.local-roster', 'portraits', file);
  if (!fs.existsSync(filePath)) {
    return new NextResponse('Not found', { status: 404 });
  }

  const bytes = fs.readFileSync(filePath);
  return new NextResponse(bytes, {
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'no-store',
    },
  });
}
