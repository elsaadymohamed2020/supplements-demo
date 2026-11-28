/* Dev-only endpoint used by /render-studio to save baked product renders into /public/renders. 404 in production. */
import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

export async function POST(req: Request) {
  if (process.env.NODE_ENV !== 'development') return NextResponse.json({ error: 'not found' }, { status: 404 });
  const { name, data } = (await req.json()) as { name: string; data: string };
  if (!/^[a-z0-9-]+__[a-z0-9-]+$/.test(name) || !data?.startsWith('data:image/webp;base64,')) {
    return NextResponse.json({ error: 'bad input' }, { status: 400 });
  }
  const buf = Buffer.from(data.slice('data:image/webp;base64,'.length), 'base64');
  const dir = path.join(process.cwd(), 'public', 'renders');
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, `${name}.webp`), buf);
  return NextResponse.json({ ok: true, bytes: buf.length });
}
