import { NextResponse } from 'next/server';
import fs from 'node:fs/promises';
import path from 'node:path';
import { boot } from '@/lib/server/boot.js';
import { userFromToken, COOKIE } from '@/lib/server/auth.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const cookies = h => Object.fromEntries((h || '').split(';').map(c => c.trim().split('=')).filter(([k]) => k).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));

export async function POST(req) {
  try {
    boot();
    const user = userFromToken(cookies(req.headers.get('cookie'))[COOKIE]);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Admin sign-in required.' }, { status: 403 });
    }
    const form = await req.formData();
    const file = form.get('image') || form.get('file');
    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'No image file provided.' }, { status: 400 });
    }
    const buf = Buffer.from(await file.arrayBuffer());
    if (buf.length > 10 * 1024 * 1024) {
      return NextResponse.json({ error: 'Image must be under 10 MB.' }, { status: 413 });
    }
    const ext = path.extname(file.name || '.jpg').toLowerCase() || '.jpg';
    const base = path.basename(file.name || 'saree', ext).replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 40) || 'saree';
    const filename = `${Date.now()}-${base}${ext}`;
    const dir = path.join(process.cwd(), 'public', 'uploads', 'sarees');
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, filename), buf);
    return NextResponse.json({ success: true, url: `/uploads/sarees/${filename}` });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Upload failed.' }, { status: 500 });
  }
}
