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
    const files = [...form.getAll('images'), ...form.getAll('image'), ...form.getAll('files')].filter(f => f && typeof f !== 'string');
    if (!files.length) return NextResponse.json({ error: 'No image files provided.' }, { status: 400 });

    const dir = path.join(process.cwd(), 'public', 'uploads', 'sarees');
    await fs.mkdir(dir, { recursive: true });
    const urls = [];
    for (const file of files) {
      const buf = Buffer.from(await file.arrayBuffer());
      if (buf.length > 10 * 1024 * 1024) continue;
      const ext = path.extname(file.name || '.jpg').toLowerCase() || '.jpg';
      const base = path.basename(file.name || 'gift', ext).replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 40) || 'gift';
      const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${base}${ext}`;
      await fs.writeFile(path.join(dir, filename), buf);
      urls.push(`/uploads/sarees/${filename}`);
    }
    return NextResponse.json({ success: true, urls });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Multi-upload failed.' }, { status: 500 });
  }
}
