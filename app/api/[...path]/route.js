// Every /api/* request: the shop's catalogue, accounts, bag, orders, reviews and the owner dashboard.
// The actual routes live in lib/server/api.js; this file adds the safety checks around them.
import { boot } from '@/lib/server/boot.js';
import { userFromToken, COOKIE } from '@/lib/server/auth.js';
import { handle, HttpError, PriceError } from '@/lib/server/api.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BODY = 256 * 1024;

// gentle rate limits for sign-in, orders and forms (per IP, per minute)
const hits = globalThis.__hbhHits || (globalThis.__hbhHits = new Map());
function limited(key, max) {
  const t = Date.now(), win = 60_000, list = (hits.get(key) || []).filter(x => t - x < win);
  list.push(t); hits.set(key, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some(x => t - x < win)) hits.delete(k);
  return list.length > max;
}
const LIMITS = [[/^\/api\/auth\//, 12], [/^\/api\/orders$/, 10], [/^\/api\/(newsletter|enquiries|reviews)$/, 6], [/^\/api\/coupons\/check$/, 20]];

const cookies = h => Object.fromEntries((h || '').split(';').map(c => c.trim().split('=')).filter(([k]) => k).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));

function send(status, body, type = 'application/json; charset=utf-8', headers = {}) {
  const data = typeof body === 'string' ? body : JSON.stringify(body);
  return new Response(data, { status, headers: { 'Content-Type': type, 'Cache-Control': 'no-store', ...headers } });
}

async function readBody(req) {
  const text = await req.text();
  if (text.length > MAX_BODY) throw new HttpError(413, 'That request is too large.');
  if (!text) return {};
  try { return JSON.parse(text); } catch { throw new HttpError(400, 'Couldn’t read that request.'); }
}

async function run(req) {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, '');
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'local';
  try {
    boot();
    const mutating = !['GET', 'HEAD'].includes(req.method);
    if (mutating) {
      // requests that change something must come from this site (stops other websites posting on a customer's behalf)
      const origin = req.headers.get('origin');
      if (origin && new URL(origin).host !== (req.headers.get('x-forwarded-host') || req.headers.get('host'))) throw new HttpError(403, 'Request blocked.');
      if (!(req.headers.get('content-type') || '').includes('application/json')) throw new HttpError(415, 'Please send JSON.');
      const rule = LIMITS.find(([re]) => re.test(path));
      if (rule && limited(ip + path, rule[1])) throw new HttpError(429, 'Too many tries. Please wait a minute and try again.');
    }
    const token = cookies(req.headers.get('cookie'))[COOKIE];
    const user = userFromToken(token);
    const body = mutating ? await readBody(req) : {};
    const out = await handle({ method: req.method, path, query: url.searchParams, body, user, token });
    if (!out) throw new HttpError(404, 'Not found.');
    const headers = { ...(out.headers || {}) };
    if (out.cookie) headers['Set-Cookie'] = out.cookie;
    return send(out.status || 200, out.body, out.type, headers);
  } catch (e) {
    if (e instanceof HttpError) return send(e.status, { error: e.message, ...(e.stock ? { stock: e.stock } : {}) });
    if (e instanceof PriceError) return send(400, { error: e.message, code: e.code });
    console.error(new Date().toISOString(), req.method, path, e);
    return send(500, { error: 'Something went wrong on our side. Please try again.' });
  }
}

export { run as GET, run as POST, run as PUT, run as PATCH, run as DELETE };
