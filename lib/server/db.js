// SQLite database (built into Node 22+, no install needed). One file: data/harsha.db
// On first start it is filled from the storefront's own js/data.js, so the shop looks the same.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { config } from './config.js';

// Opened on first use (not while Next.js builds), and kept on globalThis so dev reloads reuse one connection.
const G = globalThis;
function open() {
  mkdirSync(config.dataDir, { recursive: true });
  const d = new DatabaseSync(path.join(config.dataDir, 'harsha.db'));
  d.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  d.exec(SCHEMA);
  const cols = new Set(d.prepare('PRAGMA table_info(orders)').all().map(c => c.name));
  if (!cols.has('razorpay_order_id')) d.exec('ALTER TABLE orders ADD COLUMN razorpay_order_id TEXT');
  if (!cols.has('razorpay_payment_id')) d.exec('ALTER TABLE orders ADD COLUMN razorpay_payment_id TEXT');
  if (!cols.has('package_weight')) d.exec('ALTER TABLE orders ADD COLUMN package_weight REAL');
  if (!cols.has('package_length')) d.exec('ALTER TABLE orders ADD COLUMN package_length REAL');
  if (!cols.has('package_breadth')) d.exec('ALTER TABLE orders ADD COLUMN package_breadth REAL');
  if (!cols.has('package_height')) d.exec('ALTER TABLE orders ADD COLUMN package_height REAL');
  if (!cols.has('shipping_amount')) d.exec('ALTER TABLE orders ADD COLUMN shipping_amount INTEGER');
  if (!cols.has('shiprocket_order_id')) d.exec('ALTER TABLE orders ADD COLUMN shiprocket_order_id TEXT');
  if (!cols.has('shiprocket_shipment_id')) d.exec('ALTER TABLE orders ADD COLUMN shiprocket_shipment_id TEXT');
  if (!cols.has('courier_id')) d.exec('ALTER TABLE orders ADD COLUMN courier_id INTEGER');
  if (!cols.has('courier_name')) d.exec('ALTER TABLE orders ADD COLUMN courier_name TEXT');
  return d;
}
export const db = new Proxy({}, {
  get(_, k) { const d = G.__hbhDb || (G.__hbhDb = open()); const v = d[k]; return typeof v === 'function' ? v.bind(d) : v; }
});

const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  picture TEXT NOT NULL DEFAULT '',
  password_hash TEXT,                       -- null for Google-only accounts
  google_sub TEXT UNIQUE,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','admin')),
  address TEXT NOT NULL DEFAULT '{}',       -- last used delivery details (JSON)
  created_at INTEGER NOT NULL,
  last_login_at INTEGER
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  cat TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  mrp INTEGER NOT NULL CHECK (mrp >= 0),
  stock INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  data TEXT NOT NULL DEFAULT '{}',          -- everything else the storefront shows (photos, tags, who/occasion, description…)
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS coupons (
  code TEXT PRIMARY KEY COLLATE NOCASE,
  type TEXT NOT NULL CHECK (type IN ('pct','flat')),
  value INTEGER NOT NULL,
  min_total INTEGER NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  max_uses INTEGER,                         -- null = unlimited
  used INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,                      -- HBH-XXXXX
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  access_token TEXT NOT NULL,               -- lets a guest track their own order
  status TEXT NOT NULL DEFAULT 'placed' CHECK (status IN ('placed','confirmed','packed','shipped','delivered','cancelled')),
  payment_method TEXT NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending','paid','refunded')),
  customer TEXT NOT NULL,                   -- name, phone, email, address, gift details (JSON)
  subtotal INTEGER NOT NULL, discount INTEGER NOT NULL, discount_label TEXT NOT NULL DEFAULT '',
  coupon_code TEXT REFERENCES coupons(code) ON DELETE SET NULL,
  wrap INTEGER NOT NULL, shipping INTEGER NOT NULL, shipping_amount INTEGER, total INTEGER NOT NULL,
  free_gift INTEGER NOT NULL DEFAULT 0,
  tracking TEXT NOT NULL DEFAULT '',
  admin_note TEXT NOT NULL DEFAULT '',
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  package_weight REAL,
  package_length REAL,
  package_breadth REAL,
  package_height REAL,
  shiprocket_order_id TEXT,
  shiprocket_shipment_id TEXT,
  courier_id INTEGER,
  courier_name TEXT,
  message TEXT NOT NULL,                    -- the WhatsApp summary
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS orders_user ON orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_status ON orders(status, created_at DESC);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT REFERENCES products(id) ON DELETE SET NULL,   -- null for a custom gift box line
  kind TEXT NOT NULL DEFAULT 'product' CHECK (kind IN ('product','box','gift')),
  title TEXT NOT NULL,
  unit_price INTEGER NOT NULL,
  qty INTEGER NOT NULL CHECK (qty > 0),
  wrap INTEGER NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT '',
  box TEXT                                  -- custom box contents (JSON)
);

CREATE TABLE IF NOT EXISTS order_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  by_admin INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS wishlists (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  added_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, product_id)
);

CREATE TABLE IF NOT EXISTS carts (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  lines TEXT NOT NULL DEFAULT '[]',
  coupon TEXT NOT NULL DEFAULT '',
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS subscribers (
  email TEXT PRIMARY KEY COLLATE NOCASE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  source TEXT NOT NULL DEFAULT 'footer',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS enquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  kind TEXT NOT NULL DEFAULT 'corporate',
  name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL DEFAULT '',
  details TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','won','closed')),
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS password_resets (
  token_hash TEXT PRIMARY KEY,            -- sha256 of the one-time link token
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, used_at INTEGER
);
CREATE TABLE IF NOT EXISTS reset_requests (   -- "Forgot password?" asks, shown to the owner
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL, handled_at INTEGER
);
CREATE TABLE IF NOT EXISTS reels (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,              -- the Instagram shortcode from the pasted link
  kind TEXT NOT NULL DEFAULT 'reel' CHECK (kind IN ('reel','p','tv')),
  caption TEXT NOT NULL DEFAULT '',
  product_id TEXT REFERENCES products(id) ON DELETE SET NULL,  -- optional "Shop this" link
  active INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
  name TEXT NOT NULL, city TEXT NOT NULL DEFAULT '',
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  text TEXT NOT NULL,
  verified INTEGER NOT NULL DEFAULT 0,    -- wrote it from an account with a delivered order
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','hidden')),
  source TEXT NOT NULL DEFAULT 'website',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS reviews_status ON reviews(status, created_at);

CREATE TABLE IF NOT EXISTS collections (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE COLLATE NOCASE,
  description TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  badge TEXT NOT NULL DEFAULT '',
  products TEXT NOT NULL DEFAULT '[]',
  is_active INTEGER NOT NULL DEFAULT 1,
  featured INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS site_sections (
  section_key TEXT PRIMARY KEY,
  data TEXT NOT NULL DEFAULT '{}',
  updated_at INTEGER NOT NULL
);
`;

/* ---------- helpers ---------- */
export const now = () => Date.now();
export const json = (s, fallback = null) => { try { return JSON.parse(s); } catch { return fallback; } };
export function tx(fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
}

export function getSetting(key, fallback = null) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? json(row.value, fallback) : fallback;
}
export function setSetting(key, value) {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, JSON.stringify(value));
}

/** Store-wide settings used by pricing and the storefront. */
export function store() {
  return getSetting('store', {});
}

/** A product row → the shape the storefront uses. */
export function productOut(row) {
  if (!row) return null;
  const d = json(row.data, {});
  const img = d.img || d.image || d.thumb || '';
  return {
    ...d,
    id: row.id,
    name: row.name,
    cat: row.cat,
    price: row.price,
    mrp: row.mrp,
    stock: row.stock,
    active: !!row.active,
    img,
    photos: Array.isArray(d.photos) ? d.photos : (img ? [img] : []),
    for: Array.isArray(d.for) ? d.for : ['girlfriend', 'wife', 'sister', 'mother', 'friend-f'],
    occ: Array.isArray(d.occ) ? d.occ : ['birthday', 'festive', 'anniversary'],
    tags: Array.isArray(d.tags) ? d.tags : [],
    subtitle: d.subtitle || d.description || '',
  };
}
export const getProduct = id => productOut(db.prepare('SELECT * FROM products WHERE id = ?').get(id));
export const listProducts = (all = false) =>
  db.prepare(`SELECT * FROM products ${all ? '' : 'WHERE active = 1'} ORDER BY sort, rowid`).all().map(productOut);

/* ---------- first run: copy the storefront's data into the database ---------- */
function readStorefrontData() {
  const src = readFileSync(path.join(config.siteRoot, 'js', 'data.js'), 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(src, sandbox, { timeout: 2000 });
  return sandbox.window;
}

export function seedIfEmpty() {
  const have = db.prepare('SELECT COUNT(*) AS n FROM products').get().n;
  if (have) {
    // Migrate legacy default shipping thresholds (799 / 79) to the confirmed policy (1000 / 100)
    const cur = getSetting('store', null);
    if (cur && cur.freeShippingAt === 799 && cur.shippingFee === 79) {
      setSetting('store', { ...cur, freeShippingAt: 1000, shippingFee: 100 });
    }
    return false;
  }
  const w = readStorefrontData();
  const S = w.STORE || {};
  tx(() => {
    const ins = db.prepare('INSERT INTO products (id, name, cat, price, mrp, stock, active, sort, data, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)');
    (w.PRODUCTS || []).forEach((p, i) => {
      const { id, name, cat, price, mrp, stock, active, ...rest } = p;
      const isActive = (active === false || active === 0) ? 0 : 1;
      ins.run(id, name, cat, Math.round(price), Math.round(mrp ?? price), Number.isFinite(stock) ? stock : 25, isActive, i, JSON.stringify(rest), now());
    });
    const cIns = db.prepare('INSERT OR IGNORE INTO coupons (code, type, value, min_total, note, active) VALUES (?,?,?,?,?,1)');
    for (const [code, c] of Object.entries(S.coupons || {})) cIns.run(code.toUpperCase(), c.type, c.value, c.min || 0, c.note || '');
    const { coupons, ...storeRest } = S;
    setSetting('store', storeRest);
  });
  return true;
}
