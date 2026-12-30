import { NextRequest, NextResponse } from 'next/server';
import { RECEIVER_FILES } from '@/lib/receiver-files';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const fileKey = searchParams.get('file') ?? 'py';
  const entry = RECEIVER_FILES[fileKey];

  if (!entry) {
    return NextResponse.json({ error: 'Unknown receiver file.' }, { status: 400 });
  }

  return new NextResponse(entry.content, {
    headers: {
      'Content-Type': entry.contentType,
      'Content-Disposition': `attachment; filename="${entry.filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
