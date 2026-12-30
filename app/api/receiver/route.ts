import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

export const runtime = 'nodejs';

const DOWNLOAD_FILES: Record<string, { relativePath: string; filename: string; contentType: string }> = {
  py: {
    relativePath: 'desktop-receiver/receiver.py',
    filename: 'receiver.py',
    contentType: 'text/x-python; charset=utf-8',
  },
  requirements: {
    relativePath: 'desktop-receiver/requirements.txt',
    filename: 'requirements.txt',
    contentType: 'text/plain; charset=utf-8',
  },
  readme: {
    relativePath: 'desktop-receiver/README.md',
    filename: 'README.md',
    contentType: 'text/markdown; charset=utf-8',
  },
};

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const fileKey = searchParams.get('file') ?? 'py';
  const entry = DOWNLOAD_FILES[fileKey];

  if (!entry) {
    return NextResponse.json({ error: 'Unknown receiver file.' }, { status: 400 });
  }

  try {
    const filePath = path.join(process.cwd(), entry.relativePath);
    const content = await readFile(filePath, 'utf-8');
    return new NextResponse(content, {
      headers: {
        'Content-Type': entry.contentType,
        'Content-Disposition': `attachment; filename="${entry.filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Receiver script not found.' }, { status: 404 });
  }
}
