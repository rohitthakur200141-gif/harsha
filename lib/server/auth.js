// Accounts and sessions: email + password, Google sign-in, HttpOnly session cookies.
import { scryptSync, randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { db, now, store } from './db.js';
import { config } from './config.js';

export const COOKIE = 'hbh_sid';
const sha = s => createHash('sha256').update(s).digest('hex');

export function hashPassword(pw) {
  const salt = randomBytes(16);
  const key = scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
}
export function checkPassword(pw, stored) {
  if (!stored || !stored.startsWith('scrypt$')) return false;
  const [, salt, key] = stored.split('$');
  const want = Buffer.from(key, 'base64');
  const got = scryptSync(pw, Buffer.from(salt, 'base64'), want.length, { N: 16384, r: 8, p: 1 });
  return timingSafeEqual(want, got);
}

export function createSession(userId) {
  const token = randomBytes(32).toString('base64url');
  const t = now();
  db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?,?,?,?)')
    .run(sha(token), userId, t, t + config.sessionDays * 864e5);
  db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').run(t, userId);
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(t);
  return token;
}
export function endSession(token) { if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(token)); }
export function userFromToken(token) {
  if (!token) return null;
  return db.prepare(`SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?`).get(sha(token), now()) || null;
}

export function sessionCookie(token, maxAgeSec = config.sessionDays * 86400) {
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${config.secureCookies ? '; Secure' : ''}`;
}
export const clearCookie = () => `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${config.secureCookies ? '; Secure' : ''}`;

/** What the browser is allowed to see about a user. */
export function publicUser(u) {
  if (!u) return null;
  let address = {}; try { address = JSON.parse(u.address || '{}'); } catch {}
  return { id: u.id, name: u.name, email: u.email, phone: u.phone, picture: u.picture, role: u.role,
    provider: u.google_sub && !u.password_hash ? 'google' : 'email', hasPassword: !!u.password_hash, address, since: u.created_at };
}

export const validEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);

/** Email sign-in: logs in an existing account, or creates one if the email is new. */
export function emailAuth({ name, email, password, phone }) {
  email = String(email || '').trim().toLowerCase();
  name = String(name || '').trim().slice(0, 80);
  phone = String(phone || '').replace(/\D/g, '').slice(-10);
  password = String(password || '');
  if (!validEmail(email)) return { error: 'Please add a valid email.' };
  if (password.length < 8) return { error: 'Your password needs at least 8 characters.' };
  const existing = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (existing) {
    if (!existing.password_hash) return { error: 'This email signs in with Google. Please use “Continue with Google”.' };
    if (!checkPassword(password, existing.password_hash)) return { error: 'That email and password don’t match.' };
    if (phone && !existing.phone) db.prepare('UPDATE users SET phone = ? WHERE id = ?').run(phone, existing.id);
    return { user: db.prepare('SELECT * FROM users WHERE id = ?').get(existing.id), created: false };
  }
  if (!name) return { error: 'Please add your name to create your account.' };
  const r = db.prepare('INSERT INTO users (email, name, phone, password_hash, created_at) VALUES (?,?,?,?,?)')
    .run(email, name, phone, hashPassword(password), now());
  linkGuestData(Number(r.lastInsertRowid), email);
  return { user: db.prepare('SELECT * FROM users WHERE id = ?').get(r.lastInsertRowid), created: true };
}

/** Google sign-in: the browser sends Google's ID token; Google confirms it is genuine and for this shop. */
export async function googleAuth(credential) {
  const clientId = (store().googleClientId || '').trim();
  if (!clientId) return { error: 'Google sign-in isn’t switched on yet.' };
  if (!credential || typeof credential !== 'string' || credential.length > 4096) return { error: 'Google sign-in didn’t work. Please try again.' };
  let info;
  try {
    const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential));
    if (!r.ok) return { error: 'Google sign-in didn’t work. Please try again.' };
    info = await r.json();
  } catch { return { error: 'Couldn’t reach Google. Please try again.' }; }
  if (info.aud !== clientId || !['accounts.google.com', 'https://accounts.google.com'].includes(info.iss) || String(info.email_verified) !== 'true' || Number(info.exp) * 1000 < now())
    return { error: 'Google sign-in didn’t work. Please try again.' };
  const email = info.email.toLowerCase();
  let u = db.prepare('SELECT * FROM users WHERE google_sub = ? OR email = ?').get(info.sub, email);
  if (u) {
    db.prepare('UPDATE users SET google_sub = ?, picture = COALESCE(NULLIF(?, \'\'), picture), name = CASE WHEN name = \'\' THEN ? ELSE name END WHERE id = ?')
      .run(info.sub, info.picture || '', info.name || '', u.id);
  } else {
    const r = db.prepare('INSERT INTO users (email, name, picture, google_sub, created_at) VALUES (?,?,?,?,?)')
      .run(email, info.name || email.split('@')[0], info.picture || '', info.sub, now());
    linkGuestData(Number(r.lastInsertRowid), email);
    u = { id: Number(r.lastInsertRowid) };
  }
  return { user: db.prepare('SELECT * FROM users WHERE id = ?').get(u.id) };
}

/** A new account picks up the orders and newsletter sign-up made earlier as a guest with the same email. */
function linkGuestData(userId, email) {
  db.prepare(`UPDATE orders SET user_id = ? WHERE user_id IS NULL AND lower(json_extract(customer, '$.email')) = ?`).run(userId, email);
  db.prepare('UPDATE subscribers SET user_id = ? WHERE email = ?').run(userId, email);
  db.prepare('UPDATE enquiries SET user_id = ? WHERE user_id IS NULL AND lower(email) = ?').run(userId, email);
}

/** First run: make sure there is an admin account. */
export function ensureAdmin() {
  const hasAdmin = db.prepare("SELECT 1 FROM users WHERE role = 'admin'").get();
  if (hasAdmin && !config.adminEmail) return null;
  const email = config.adminEmail || 'admin@handpickedbyharsha.local';
  const existing = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (existing) {
    if (existing.role !== 'admin') db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(existing.id);
    if (config.adminPassword) db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(config.adminPassword), existing.id);
    return null;
  }
  const password = config.adminPassword || randomBytes(9).toString('base64url');
  db.prepare("INSERT INTO users (email, name, password_hash, role, created_at) VALUES (?, 'Harsha', ?, 'admin', ?)")
    .run(email, hashPassword(password), now());
  return config.adminPassword ? { email } : { email, password };
}

/* ---------- password reset ----------
   No email server: the customer asks ("Forgot password?"), the owner sees it in the dashboard,
   makes a one-time link (valid 24 h) and sends it on WhatsApp. Only the link's hash is stored. */
const RESET_HOURS = 24;
export function requestReset(email) {
  email = String(email || '').trim().toLowerCase();
  const u = validEmail(email) && db.prepare("SELECT id FROM users WHERE email = ? AND role = 'customer'").get(email);
  if (u && !db.prepare('SELECT 1 FROM reset_requests WHERE user_id = ? AND handled_at IS NULL').get(u.id))
    db.prepare('INSERT INTO reset_requests (user_id, created_at) VALUES (?,?)').run(u.id, now());
  return true;  // same answer either way, so nobody can test which emails have accounts
}
export function makeResetLink(userId) {
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!u) return { error: 'Customer not found.', status: 404 };
  if (u.role === 'admin') return { error: 'The owner’s password is changed from the server settings, not with a link.', status: 400 };
  const t = now(), token = randomBytes(32).toString('base64url');
  db.prepare('DELETE FROM password_resets WHERE user_id = ? OR expires_at < ?').run(u.id, t);   // one live link at a time
  db.prepare('INSERT INTO password_resets (token_hash, user_id, created_at, expires_at) VALUES (?,?,?,?)').run(sha(token), u.id, t, t + RESET_HOURS * 36e5);
  return { token, expiresAt: t + RESET_HOURS * 36e5, user: u };
}
function liveReset(token) {
  if (!token || typeof token !== 'string' || token.length > 100) return null;
  return db.prepare(`SELECT r.*, u.name, u.email FROM password_resets r JOIN users u ON u.id = r.user_id
    WHERE r.token_hash = ? AND r.used_at IS NULL AND r.expires_at > ?`).get(sha(token), now()) || null;
}
export function checkReset(token) { const r = liveReset(token); return r ? { name: r.name.split(' ')[0], email: r.email } : null; }
export function useReset(token, password) {
  password = String(password || '');
  const r = liveReset(token);
  if (!r) return { error: 'This link has expired or was already used. Please ask Harsha for a new one.' };
  if (password.length < 8) return { error: 'Your password needs at least 8 characters.' };
  const t = now();
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(password), r.user_id);
  db.prepare('UPDATE password_resets SET used_at = ? WHERE token_hash = ?').run(t, r.token_hash);
  db.prepare('UPDATE reset_requests SET handled_at = ? WHERE user_id = ? AND handled_at IS NULL').run(t, r.user_id);
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(r.user_id);   // sign out everywhere else
  return { user: db.prepare('SELECT * FROM users WHERE id = ?').get(r.user_id) };
}
