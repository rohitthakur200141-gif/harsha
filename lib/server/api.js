// Every API route. Storefront routes live under /api, the admin dashboard's under /api/admin.
import { randomBytes } from 'node:crypto';
import { db, now, json, tx, store, setSetting, getProduct, listProducts, productOut } from './db.js';
import { quote, stockProblems, PriceError, findCoupon } from './pricing.js';
import { emailAuth, googleAuth, createSession, endSession, sessionCookie, clearCookie, publicUser, validEmail, hashPassword, checkPassword, requestReset, makeResetLink, checkReset, useReset } from './auth.js';
import { handleBlueprint, getMergedSections } from './blueprint.js';
import { config } from './config.js';
import { isRazorpayEnabled, createRazorpayOrder, verifyRazorpaySignature } from './razorpay.js';
import { getShiprocketToken, getShiprocketPickupLocations } from './services/shiprocketService.js';

const STATUSES = ['placed', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];
const STATUS_TEXT = {
  placed: 'Order received', confirmed: 'Confirmed by Harsha', packed: 'Packed by hand',
  shipped: 'On its way', delivered: 'Delivered with love', cancelled: 'Cancelled'
};
const PAY = { upi: 'UPI', card: 'Card / net banking link', cod: 'Cash on delivery', razorpay: 'Razorpay (Online)' };
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
const str = (v, n = 200) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, n);

export class HttpError extends Error { constructor(status, message, extra = {}) { super(message); this.status = status; Object.assign(this, extra); } }
const need = (cond, status, msg) => { if (!cond) throw new HttpError(status, msg); };

/* ---------- public catalogue (also served as a script that the storefront loads before app.js) ---------- */
function publicStore() {
  const { adminNotes, ...S } = store();
  return { ...S, coupons: {}, razorpayEnabled: isRazorpayEnabled(), razorpayKeyId: isRazorpayEnabled() ? config.razorpayKeyId : '' };   // coupon codes stay private; the browser checks them with /api/coupons/check
}
export function catalog() {
  return { store: publicStore(), products: listProducts().map(({ active, ...p }) => p), reels: publicReels(), reviews: publicReviews(), at: now() };
}
export function catalogScript() {
  const c = catalog();
  return `/* live catalogue from the shop's database */\nwindow.HBH_API = true;\n` +
    `window.STORE = Object.assign(window.STORE || {}, ${JSON.stringify(c.store)});\n` +
    `window.PRODUCTS = ${JSON.stringify(c.products)};\n` +
    `window.REELS = ${JSON.stringify(c.reels)};\nwindow.REVIEWS = ${JSON.stringify(c.reviews)};\n` +
    `window.SITE_SECTIONS = ${JSON.stringify(getMergedSections())};\n`;
}

/* ---------- Instagram reels (owner pastes a link) & customer reviews ---------- */
/** instagram.com/reel/ABC…, /reels/ABC…, /p/ABC…, /tv/ABC… (with or without a username before it) → { kind, code } */
export function parseInstagram(url) {
  const m = String(url || '').trim().match(/^(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\/(?:[A-Za-z0-9._]+\/)?(reels?|p|tv)\/([A-Za-z0-9_-]{5,40})/i);
  if (!m) return null;
  return { kind: m[1].toLowerCase().startsWith('reel') ? 'reel' : m[1].toLowerCase(), code: m[2] };
}
const reelOut = r => ({ id: r.id, code: r.code, kind: r.kind, url: `https://www.instagram.com/${r.kind}/${r.code}/`, caption: r.caption, productId: r.product_id, active: !!r.active, sort: r.sort, createdAt: r.created_at });
const publicReels = () => db.prepare('SELECT * FROM reels WHERE active = 1 ORDER BY sort, created_at DESC LIMIT 60').all().map(reelOut).map(({ active, sort, ...r }) => r);
const reviewOut = (r, admin = false) => {
  const o = { id: r.id, name: r.name, city: r.city, rating: r.rating, text: r.text, productId: r.product_id, verified: !!r.verified, at: r.created_at };
  if (r.product_id) o.productName = getProduct(r.product_id)?.name || '';
  if (admin) Object.assign(o, { status: r.status, source: r.source, userId: r.user_id });
  return o;
};
function publicReviews() {
  const stats = db.prepare(`SELECT COUNT(*) n, COALESCE(AVG(rating),0) avg FROM reviews WHERE status = 'approved'`).get();
  const list = db.prepare(`SELECT * FROM reviews WHERE status = 'approved' ORDER BY created_at DESC LIMIT 60`).all().map(r => reviewOut(r));
  return { count: stats.n, average: Math.round(stats.avg * 10) / 10, list };
}
function saveReel(id, b) {
  const cur = id ? db.prepare('SELECT * FROM reels WHERE id = ?').get(id) : null;
  need(!id || cur, 404, 'Reel not found.');
  let kind = cur?.kind, code = cur?.code;
  if (!id || b.url !== undefined) {
    const parsed = parseInstagram(b.url);
    need(parsed, 400, 'Paste an Instagram reel or post link, like https://www.instagram.com/reel/ABC123/');
    ({ kind, code } = parsed);
    const dupe = db.prepare('SELECT id FROM reels WHERE code = ?').get(code);
    need(!dupe || dupe.id === cur?.id, 400, 'That reel is already on the website.');
  }
  const productId = b.productId === undefined ? cur?.product_id ?? null : (b.productId ? str(b.productId, 60) : null);
  need(!productId || getProduct(productId), 400, 'That product id doesn’t exist.');
  const row = { caption: str(b.caption ?? cur?.caption ?? '', 120), active: b.active === undefined ? (cur?.active ?? 1) : (b.active ? 1 : 0),
    sort: b.sort === undefined ? (cur?.sort ?? 0) : Math.round(Number(b.sort) || 0) };
  if (cur) db.prepare('UPDATE reels SET kind=?, code=?, caption=?, product_id=?, active=?, sort=? WHERE id=?').run(kind, code, row.caption, productId, row.active, row.sort, id);
  else id = Number(db.prepare('INSERT INTO reels (code, kind, caption, product_id, active, sort, created_at) VALUES (?,?,?,?,?,?,?)').run(code, kind, row.caption, productId, row.active, (db.prepare('SELECT MIN(sort) v FROM reels').get().v ?? 1) - 1, now()).lastInsertRowid);
  return reelOut(db.prepare('SELECT * FROM reels WHERE id = ?').get(id));
}
function addReview(b, user, { admin = false } = {}) {
  const name = str(b.name || user?.name, 60), text = str(b.text, 800), rating = Math.round(Number(b.rating));
  need(name, 400, 'Please add your name.');
  need(rating >= 1 && rating <= 5, 400, 'Please choose 1 to 5 stars.');
  need(text.length >= 10, 400, 'Please write a few words (at least 10 characters).');
  const productId = b.productId && getProduct(str(b.productId, 60)) ? str(b.productId, 60) : null;
  // a "verified" review comes from an account that has received an order (of that product, if one is chosen)
  const verified = user && !admin ? !!db.prepare(`SELECT 1 FROM orders o ${productId ? 'JOIN order_items i ON i.order_id = o.id AND i.product_id = ?' : ''} WHERE o.user_id = ? AND o.status = 'delivered' LIMIT 1`)
    .get(...(productId ? [productId, user.id] : [user.id])) : !!b.verified;
  const r = db.prepare('INSERT INTO reviews (user_id, product_id, name, city, rating, text, verified, status, source, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .run(admin ? null : user?.id ?? null, productId, name, str(b.city, 40), rating, text, verified ? 1 : 0, admin ? 'approved' : 'pending', admin ? str(b.source || 'whatsapp', 20) : 'website', now());
  return reviewOut(db.prepare('SELECT * FROM reviews WHERE id = ?').get(Number(r.lastInsertRowid)), admin);
}

/* ---------- orders ---------- */
function orderMessage(o, items, c) {
  const lines = items.map(l => {
    const isHamper = l.kind === 'product' && l.product_id && getProduct(l.product_id)?.cat === 'hampers';
    const giftCardTag = (l.kind === 'box' || isHamper) ? ' · Free gift card included' : '';
    return `• ${l.title} × ${l.qty} — ${inr(l.unit_price * l.qty)}` +
      (l.kind === 'box' ? `\n   (${l.boxData.names.join(', ')}; ${l.boxData.packName}, ${l.boxData.ribbon} ribbon${l.boxData.note ? `; gift card note: "${l.boxData.note}"` : ''})` : '') +
      giftCardTag + (l.wrap ? ' + gift wrap' : '') + (l.note && l.kind !== 'box' ? `\n   Gift card note: "${l.note}"` : '');
  }).join('\n');
  return `Hi Harsha! I'd like to place an order ♡\n\nOrder ${o.id}\n${lines}${o.free_gift ? '\n• Free satin scrunchie set' : ''}\n\n` +
    `Subtotal: ${inr(o.subtotal)}${o.discount ? `\nDiscount (${o.discount_label}): −${inr(o.discount)}` : ''}${o.wrap ? `\nGift wrap: ${inr(o.wrap)}` : ''}\n` +
    `Shipping: ${o.shipping ? inr(o.shipping) : 'Free'}\nTotal: ${inr(o.total)}\nPayment: ${PAY[o.payment_method]}\n\n` +
    `Name: ${c.name}\nPhone: ${c.phone}${c.email ? `\nEmail: ${c.email}` : ''}${c.isGift ? `\nGift for: ${c.rname || '-'} ${c.rphone || ''}` : ''}\n` +
    `Address: ${c.address}, ${c.city}, ${c.state} ${c.pin}${c.date ? `\nDeliver by: ${c.date}` : ''}${c.extra ? `\nNotes: ${c.extra}` : ''}`;
}

function newOrderId() {
  for (;;) {
    const id = 'HBH-' + randomBytes(4).toString('hex').slice(0, 6).toUpperCase();
    if (!db.prepare('SELECT 1 FROM orders WHERE id = ?').get(id)) return id;
  }
}

function parseCustomer(body) {
  const f = body?.customer || {};
  const c = {
    name: str(f.name, 80), phone: String(f.phone || '').replace(/\D/g, '').slice(-10), email: str(f.email, 120).toLowerCase(),
    address: str(f.address, 300), city: str(f.city, 60), state: str(f.state, 60), pin: str(f.pin, 6),
    isGift: !!f.isGift, rname: str(f.rname, 80), rphone: String(f.rphone || '').replace(/\D/g, '').slice(-10),
    date: str(f.date, 20), extra: str(f.extra, 500)
  };
  const probs = [];
  if (!c.name) probs.push('your name');
  if (c.phone.length !== 10) probs.push('a 10-digit WhatsApp number');
  if (!c.address || !c.city || !c.state) probs.push('the full address');
  if (!/^[1-9]\d{5}$/.test(c.pin)) probs.push('a 6-digit pincode');
  if (c.email && !validEmail(c.email)) probs.push('a valid email');
  if (probs.length) throw new HttpError(400, 'Please add ' + probs.join(', ') + '.');
  return c;
}

function placeOrder(body, user, { clearCart = true, razorpayOrderId = null } = {}) {
  const c = parseCustomer(body);
  const pay = PAY[body.payment] ? body.payment : 'upi';

  return tx(() => {
    const q = quote(body.cart, body.coupon);
    if (!q.lines.length) throw new HttpError(400, 'Your bag is empty.');
    const { need: stockNeed, problems } = stockProblems(q.lines);
    if (problems.length) throw new HttpError(409, problems.map(p => p.available ? `Only ${p.available} left of ${p.name}.` : `${p.name} just sold out.`).join(' '), { stock: problems });

    const id = newOrderId(), t = now();
    const order = {
      id, user_id: user?.id ?? null, access_token: randomBytes(18).toString('base64url'), status: 'placed',
      payment_method: pay, subtotal: q.subtotal, discount: q.discount, discount_label: q.discountLabel,
      coupon_code: q.couponApplied || null, wrap: q.wrap, shipping: q.shipping, total: q.total, free_gift: q.freeGift ? 1 : 0
    };
    const items = q.lines.map(l => ({ kind: l.kind, product_id: l.productId || null, title: l.title, unit_price: l.unit, qty: l.qty, wrap: l.wrap ? 1 : 0, note: l.note, boxData: l.box }));
    const S = store();
    if (q.freeGift && S.freeGiftId && getProduct(S.freeGiftId)) items.push({ kind: 'gift', product_id: S.freeGiftId, title: getProduct(S.freeGiftId).name + ' (free gift)', unit_price: 0, qty: 1, wrap: 0, note: '' });
    const message = orderMessage(order, items.filter(i => i.kind !== 'gift'), c);

    db.prepare(`INSERT INTO orders (id, user_id, access_token, status, payment_method, customer, subtotal, discount, discount_label, coupon_code, wrap, shipping, shipping_amount, total, free_gift, razorpay_order_id, message, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(order.id, order.user_id, order.access_token, order.status, pay, JSON.stringify(c),
      order.subtotal, order.discount, order.discount_label, order.coupon_code, order.wrap, order.shipping, order.shipping, order.total, order.free_gift, razorpayOrderId, message, t, t);
    const ins = db.prepare('INSERT INTO order_items (order_id, product_id, kind, title, unit_price, qty, wrap, note, box) VALUES (?,?,?,?,?,?,?,?,?)');
    for (const i of items) ins.run(id, i.product_id, i.kind, i.title, i.unit_price, i.qty, i.wrap, i.note || '', i.boxData ? JSON.stringify(i.boxData) : null);
    // stock goes down as soon as the order is placed (and back up if it is cancelled)
    const dec = db.prepare('UPDATE products SET stock = stock - ?, updated_at = ? WHERE id = ?');
    for (const [pid, n] of stockNeed) dec.run(n, t, pid);
    if (order.free_gift && S.freeGiftId) db.prepare('UPDATE products SET stock = MAX(0, stock - 1) WHERE id = ?').run(S.freeGiftId);
    if (order.coupon_code) db.prepare('UPDATE coupons SET used = used + 1 WHERE code = ?').run(order.coupon_code);
    db.prepare('INSERT INTO order_events (order_id, status, note, created_at) VALUES (?,?,?,?)').run(id, 'placed', 'Order placed on the website', t);
    // remember delivery details, clear the saved bag
    if (user) {
      db.prepare('UPDATE users SET address = ?, phone = CASE WHEN phone = \'\' THEN ? ELSE phone END WHERE id = ?')
        .run(JSON.stringify({ name: c.name, phone: c.phone, email: c.email, address: c.address, city: c.city, state: c.state, pin: c.pin }), c.phone, user.id);
      if (clearCart) db.prepare('DELETE FROM carts WHERE user_id = ?').run(user.id);
    }
    return orderOut(db.prepare('SELECT * FROM orders WHERE id = ?').get(id), { withToken: true });
  });
}

function orderOut(o, { withToken = false, admin = false } = {}) {
  if (!o) return null;
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id').all(o.id)
    .map(i => ({ kind: i.kind, productId: i.product_id, title: i.title, name: i.title, unit: i.unit_price, price: i.unit_price, qty: i.qty, wrap: !!i.wrap, note: i.note, box: json(i.box) }));
  const events = db.prepare('SELECT status, note, created_at FROM order_events WHERE order_id = ? ORDER BY id').all(o.id)
    .map(e => ({ status: e.status, label: STATUS_TEXT[e.status] || e.status, note: e.note, at: e.created_at }));
  const out = {
    id: o.id, orderId: o.id, status: o.status, statusLabel: STATUS_TEXT[o.status], payment: o.payment_method, paymentLabel: PAY[o.payment_method], paymentStatus: o.payment_status,
    customer: json(o.customer, {}), items, events, subtotal: o.subtotal, discount: o.discount, discountLabel: o.discount_label, coupon: o.coupon_code,
    wrap: o.wrap, shipping: o.shipping, shippingAmount: o.shipping_amount ?? o.shipping ?? 0, total: o.total, totalAmount: o.total, freeGift: !!o.free_gift, tracking: o.tracking, message: o.message,
    razorpayOrderId: o.razorpay_order_id || '', razorpayPaymentId: o.razorpay_payment_id || '',
    shiprocketOrderId: o.shiprocket_order_id || '', shiprocketShipmentId: o.shiprocket_shipment_id || '',
    courierId: o.courier_id ?? null, courierName: o.courier_name || '',
    package: {
      weight: o.package_weight ?? null,
      length: o.package_length ?? null,
      breadth: o.package_breadth ?? null,
      height: o.package_height ?? null
    },
    createdAt: o.created_at, updatedAt: o.updated_at, count: items.filter(i => i.kind !== 'gift').reduce((a, i) => a + i.qty, 0)
  };
  if (withToken) out.token = o.access_token;
  if (admin) { out.adminNote = o.admin_note; out.userId = o.user_id; }
  return out;
}

function setOrderStatus(id, { status, paymentStatus, tracking, note, adminNote }) {
  return tx(() => {
    const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    need(o, 404, 'Order not found.');
    const t = now();
    if (status && status !== o.status) {
      need(STATUSES.includes(status), 400, 'Unknown status.');
      need(o.status !== 'cancelled', 400, 'A cancelled order can’t be reopened. Please create a new order instead.');
      if (status === 'cancelled') {
        // put the stock back and give the coupon use back
        for (const i of db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(id)) {
          if (i.kind === 'box') for (const pid of (json(i.box, {}).items || [])) db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?').run(i.qty, pid);
          else if (i.product_id) db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?').run(i.qty, i.product_id);
        }
        if (o.coupon_code) db.prepare('UPDATE coupons SET used = MAX(0, used - 1) WHERE code = ?').run(o.coupon_code);
      }
      db.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').run(status, t, id);
      db.prepare('INSERT INTO order_events (order_id, status, note, by_admin, created_at) VALUES (?,?,?,1,?)').run(id, status, str(note, 300), t);
    } else if (note) {
      db.prepare('INSERT INTO order_events (order_id, status, note, by_admin, created_at) VALUES (?,?,?,1,?)').run(id, o.status, str(note, 300), t);
    }
    if (paymentStatus) { need(['pending', 'paid', 'refunded'].includes(paymentStatus), 400, 'Unknown payment status.'); db.prepare('UPDATE orders SET payment_status = ?, updated_at = ? WHERE id = ?').run(paymentStatus, t, id); }
    if (tracking !== undefined) db.prepare('UPDATE orders SET tracking = ?, updated_at = ? WHERE id = ?').run(str(tracking, 200), t, id);
    if (adminNote !== undefined) db.prepare('UPDATE orders SET admin_note = ?, updated_at = ? WHERE id = ?').run(str(adminNote, 1000), t, id);
    return orderOut(db.prepare('SELECT * FROM orders WHERE id = ?').get(id), { admin: true });
  });
}

/* ---------- carts & wishlists for signed-in customers ---------- */
function cleanCart(lines) {
  if (!Array.isArray(lines)) return [];
  return lines.slice(0, 50).map(l => l?.type === 'box'
    ? { key: str(l.key, 40), type: 'box', qty: Math.max(1, Math.min(20, parseInt(l?.qty, 10) || 1)), items: (l.items || []).slice(0, 24).map(String), pack: str(l.pack, 40), ribbon: str(l.ribbon, 40), note: str(l.note, 300), from: str(l.from, 60), for: str(l.for, 40), occ: str(l.occ, 40), price: Number(l.price) || 0 }
    : { key: str(l?.key, 120), id: str(l?.id, 60), qty: Math.max(1, Math.min(20, parseInt(l?.qty, 10) || 1)), wrap: !!l?.wrap, note: str(l?.note, 300) })
    .filter(l => l.type === 'box' || getProduct(l.id));
}
const getWish = uid => db.prepare('SELECT product_id FROM wishlists WHERE user_id = ? ORDER BY added_at').all(uid).map(r => r.product_id);
function setWish(uid, ids) {
  const list = [...new Set((Array.isArray(ids) ? ids : []).map(String))].filter(id => getProduct(id)).slice(0, 200);
  tx(() => {
    db.prepare('DELETE FROM wishlists WHERE user_id = ?').run(uid);
    const ins = db.prepare('INSERT INTO wishlists (user_id, product_id, added_at) VALUES (?,?,?)');
    list.forEach((id, i) => ins.run(uid, id, now() + i));
  });
  return list;
}
function getCart(uid) {
  const r = db.prepare('SELECT * FROM carts WHERE user_id = ?').get(uid);
  return r ? { lines: json(r.lines, []), coupon: r.coupon } : { lines: [], coupon: '' };
}
function setCart(uid, lines, coupon) {
  const clean = cleanCart(lines);
  db.prepare('INSERT INTO carts (user_id, lines, coupon, updated_at) VALUES (?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET lines = excluded.lines, coupon = excluded.coupon, updated_at = excluded.updated_at')
    .run(uid, JSON.stringify(clean), str(coupon, 30).toUpperCase(), now());
  return { lines: clean, coupon: str(coupon, 30).toUpperCase() };
}

/* ---------- admin helpers ---------- */
const PRODUCT_FIELDS = ['name', 'cat', 'price', 'mrp', 'stock', 'active', 'sort'];
const EXTRA_DATA_KEYS = ['sku', 'type', 'category', 'categoryName', 'badge', 'image', 'thumb', 'img', 'photos', 'gallery', 'variants', 'material', 'description', 'care', 'authenticity', 'sub', 'for', 'occ', 'tag', 'desc', 'details', 'alt', 'inStock'];
function saveProduct(id, body, isNew) {
  const cur = isNew ? null : db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  need(isNew || cur, 404, 'Product not found.');
  const data = { ...(cur ? json(cur.data, {}) : {}) };
  for (const k of EXTRA_DATA_KEYS) if (body[k] !== undefined) data[k] = body[k];
  for (const [k, v] of Object.entries(body.data || {})) if (!['id', ...PRODUCT_FIELDS].includes(k)) data[k] = v;
  const catVal = str(body.cat ?? body.type ?? cur?.cat, 40);
  const stockVal = body.stock !== undefined
    ? Math.round(Number(body.stock))
    : (body.inStock !== undefined ? (body.inStock ? Math.max(1, cur?.stock ?? 10) : 0) : Math.round(Number(cur?.stock ?? 10)));
  if (body.image !== undefined) {
    data.image = String(body.image || '');
    data.img = data.img || data.image;
    data.thumb = data.thumb || data.image;
  }
  if (Array.isArray(body.gallery)) {
    data.gallery = body.gallery.filter(Boolean);
    if (!data.photos || !data.photos.length) data.photos = data.gallery;
    if (!data.img && data.gallery[0]) data.img = data.image = data.thumb = data.gallery[0];
  }
  data.inStock = stockVal > 0;
  const row = {
    name: str(body.name ?? cur?.name, 120), cat: catVal,
    price: Math.round(Number(body.price ?? cur?.price)), mrp: Math.round(Number(body.mrp ?? cur?.mrp ?? body.price)),
    stock: stockVal, active: body.active === undefined ? (cur?.active ?? 1) : (body.active ? 1 : 0),
    sort: Math.round(Number(body.sort ?? cur?.sort ?? 999))
  };
  need(row.name && row.cat, 400, 'Name and category are required.');
  need(Number.isFinite(row.price) && row.price >= 0 && Number.isFinite(row.mrp) && row.mrp >= 0, 400, 'Price and MRP must be numbers.');
  need(Number.isFinite(row.stock), 400, 'Stock must be a number.');
  if (isNew) {
    id = str(body.id || row.name, 60).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (id && db.prepare('SELECT 1 FROM products WHERE id = ?').get(id)) {
      if (body.id) throw new HttpError(400, 'That product id already exists.');
      id = `${id}-${Date.now().toString(36).slice(-4)}`;
    }
    need(id, 400, 'Product name is required.');
    db.prepare('INSERT INTO products (id, name, cat, price, mrp, stock, active, sort, data, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)')
      .run(id, row.name, row.cat, row.price, row.mrp, row.stock, row.active, row.sort, JSON.stringify(data), now());
  } else {
    db.prepare('UPDATE products SET name=?, cat=?, price=?, mrp=?, stock=?, active=?, sort=?, data=?, updated_at=? WHERE id=?')
      .run(row.name, row.cat, row.price, row.mrp, row.stock, row.active, row.sort, JSON.stringify(data), now(), id);
  }
  return adminProduct(id);
}
function adminProduct(id) {
  const p = productOut(db.prepare('SELECT * FROM products WHERE id = ?').get(id));
  const sold = db.prepare(`SELECT COALESCE(SUM(i.qty),0) AS n FROM order_items i JOIN orders o ON o.id = i.order_id WHERE i.product_id = ? AND o.status != 'cancelled'`).get(id).n;
  const wished = db.prepare('SELECT COUNT(*) AS n FROM wishlists WHERE product_id = ?').get(id).n;
  return { ...p, sold, wished };
}
function couponOut(c) { return { code: c.code, type: c.type, value: c.value, min: c.min_total, note: c.note, active: !!c.active, maxUses: c.max_uses, used: c.used, expiresAt: c.expires_at }; }
function saveCoupon(code, b, isNew) {
  code = str(isNew ? b.code : code, 30).toUpperCase().replace(/[^A-Z0-9]/g, '');
  need(code, 400, 'Add a coupon code (letters and numbers).');
  const cur = db.prepare('SELECT * FROM coupons WHERE code = ?').get(code);
  need(isNew ? !cur : cur, isNew ? 400 : 404, isNew ? 'That code already exists.' : 'Coupon not found.');
  const c = {
    type: b.type ?? cur?.type, value: Math.round(Number(b.value ?? cur?.value)), min: Math.round(Number(b.min ?? cur?.min_total ?? 0)),
    note: str(b.note ?? cur?.note ?? '', 160), active: b.active === undefined ? (cur?.active ?? 1) : (b.active ? 1 : 0),
    maxUses: b.maxUses === undefined ? cur?.max_uses ?? null : (b.maxUses === '' || b.maxUses === null ? null : Math.round(Number(b.maxUses))),
    expiresAt: b.expiresAt === undefined ? cur?.expires_at ?? null : (b.expiresAt ? Number(new Date(b.expiresAt)) || null : null)
  };
  need(['pct', 'flat'].includes(c.type), 400, 'Type must be % off or flat ₹ off.');
  need(c.value > 0 && (c.type !== 'pct' || c.value <= 90), 400, 'Value must be above 0 (and at most 90%).');
  if (isNew) db.prepare('INSERT INTO coupons (code, type, value, min_total, note, active, max_uses, expires_at) VALUES (?,?,?,?,?,?,?,?)').run(code, c.type, c.value, c.min, c.note, c.active, c.maxUses, c.expiresAt);
  else db.prepare('UPDATE coupons SET type=?, value=?, min_total=?, note=?, active=?, max_uses=?, expires_at=? WHERE code=?').run(c.type, c.value, c.min, c.note, c.active, c.maxUses, c.expiresAt, code);
  return couponOut(db.prepare('SELECT * FROM coupons WHERE code = ?').get(code));
}
const SETTING_KEYS = ['name', 'whatsapp', 'instagram', 'email', 'legalName', 'address', 'upiId', 'upiQr', 'googleClientId', 'freeShippingAt', 'shippingFee', 'freeGiftAt', 'freeGiftId', 'giftWrapFee', 'tiers'];
function saveSettings(b) {
  const S = store();
  for (const k of SETTING_KEYS) if (k in b) {
    if (['freeShippingAt', 'shippingFee', 'freeGiftAt', 'giftWrapFee'].includes(k)) { const n = Math.round(Number(b[k])); need(Number.isFinite(n) && n >= 0, 400, `${k} must be a number.`); S[k] = n; }
    else if (k === 'whatsapp') S[k] = String(b[k] || '').replace(/\D/g, '').slice(0, 15);
    else if (k === 'tiers') { need(Array.isArray(b.tiers), 400, 'Tiers must be a list.'); S.tiers = b.tiers.map(t => ({ qty: Math.round(+t.qty), off: Math.round(+t.off), label: str(t.label, 60) })).filter(t => t.qty > 0 && t.off > 0).sort((a, c) => c.qty - a.qty); }
    else S[k] = str(b[k], 300);
  }
  setSetting('store', S);
  return S;
}
function csv(rows) {
  const cell = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return rows.map(r => r.map(cell).join(',')).join('\n');
}

/* =================== router =================== */
/**
 * handle(req, ctx) → { status, body, headers } | undefined (not an API route)
 * ctx: { method, path, query, body, user, token }
 */
export async function handle(ctx) {
  const { method: m, path: p, query: q, body: b, user } = ctx;
  const parts = p.split('/').filter(Boolean); // ['api', ...]
  const me = () => { need(user, 401, 'Please sign in.'); return user; };
  const admin = () => { need(user, 401, 'Please sign in.'); need(user.role === 'admin', 403, 'Only the shop owner can do that.'); return user; };

  /* ----- public ----- */
  if (p === '/api/health' && m === 'GET') return { body: { ok: true, products: db.prepare('SELECT COUNT(*) n FROM products').get().n } };
  if (p === '/api/shiprocket/test' && m === 'GET') {
    if (process.env.NODE_ENV === 'production') admin();
    try {
      await getShiprocketToken();
      return { body: { success: true, message: 'Shiprocket connected successfully' } };
    } catch (e) {
      return { status: e.status || 502, body: { success: false, message: e.publicMessage || 'Shiprocket authentication failed.' } };
    }
  }
  if (p === '/api/shiprocket/pickup-locations' && m === 'GET') {
    if (process.env.NODE_ENV === 'production') admin();
    try {
      const pickupLocations = await getShiprocketPickupLocations();
      return { body: { success: true, pickupLocations } };
    } catch (e) {
      return { status: e.status || 502, body: { success: false, message: e.publicMessage || 'Unable to fetch Shiprocket pickup locations.' } };
    }
  }
  if (p === '/api/catalog' && m === 'GET') return { body: catalog() };
  if (p === '/api/catalog.js' && m === 'GET') return { body: catalogScript(), type: 'application/javascript; charset=utf-8' };

  if (p === '/api/cart/quote' && m === 'POST') {
    const qt = quote(b.cart, b.coupon);
    const { problems } = stockProblems(qt.lines);
    return { body: { ...qt, lines: qt.lines.map(({ stockNeeds, ...l }) => l), stock: problems } };
  }
  if (p === '/api/coupons/check' && m === 'POST') {
    const c = findCoupon(b.code);
    if (!c) throw new HttpError(404, 'That code doesn’t look right.');
    return { body: { code: c.code, type: c.type, value: c.value, min: c.min_total, note: c.note } };
  }
  if (p === '/api/orders' && m === 'POST') {
    const order = placeOrder(b, user);
    return { status: 201, body: { order } };
  }
  if (p === '/api/payments/razorpay/order' && m === 'POST') {
    need(isRazorpayEnabled(), 400, 'Online payment via Razorpay is not configured.');
    const c = parseCustomer(b);
    const q = quote(b.cart, b.coupon);
    need(q.lines.length, 400, 'Your bag is empty.');
    const { problems } = stockProblems(q.lines);
    if (problems.length) throw new HttpError(409, problems.map(pr => pr.available ? `Only ${pr.available} left of ${pr.name}.` : `${pr.name} just sold out.`).join(' '), { stock: problems });
    const amountPaise = Math.max(100, Math.round(q.total * 100));
    let rzp;
    try {
      rzp = await createRazorpayOrder({ amountPaise, receipt: `hbh-${Date.now()}`, notes: { customer: c.name, phone: c.phone } });
    } catch (e) {
      throw new HttpError(502, e.message || 'Could not initiate Razorpay checkout.');
    }
    const order = placeOrder({ ...b, payment: 'razorpay' }, user, { clearCart: false, razorpayOrderId: rzp.id });
    return {
      status: 201,
      body: {
        order,
        razorpay: {
          keyId: config.razorpayKeyId,
          orderId: rzp.id,
          amount: rzp.amount,
          currency: rzp.currency || 'INR',
          name: store().name || 'Handpicked by Harsha'
        }
      }
    };
  }
  if (p === '/api/payments/razorpay/verify' && m === 'POST') {
    need(isRazorpayEnabled(), 400, 'Razorpay is not configured.');
    const orderId = str(b.orderId, 40).toUpperCase();
    const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    const mine = o && ((user && o.user_id === user.id) || (b.accessToken && b.accessToken === o.access_token));
    need(o && mine, 404, 'Order not found.');
    const rzpOrderId = str(b.razorpay_order_id, 80);
    const rzpPaymentId = str(b.razorpay_payment_id, 80);
    const rzpSignature = str(b.razorpay_signature, 200);
    need(rzpOrderId && o.razorpay_order_id === rzpOrderId, 400, 'Order ID mismatch.');
    need(verifyRazorpaySignature({ orderId: rzpOrderId, paymentId: rzpPaymentId, signature: rzpSignature }), 400, 'Payment verification failed. Please contact support if money was debited.');
    tx(() => {
      const t = now();
      const nextStatus = o.status === 'placed' ? 'confirmed' : o.status;
      db.prepare('UPDATE orders SET payment_status = ?, status = ?, razorpay_payment_id = ?, updated_at = ? WHERE id = ?')
        .run('paid', nextStatus, rzpPaymentId, t, o.id);
      db.prepare('INSERT INTO order_events (order_id, status, note, created_at) VALUES (?,?,?,?)')
        .run(o.id, nextStatus, `Paid online via Razorpay (${rzpPaymentId})`, t);
      if (user) db.prepare('DELETE FROM carts WHERE user_id = ?').run(user.id);
    });
    return { body: { ok: true, order: orderOut(db.prepare('SELECT * FROM orders WHERE id = ?').get(o.id), { withToken: true }) } };
  }
  if (p === '/api/payments/razorpay/cancel' && m === 'POST') {
    const orderId = str(b.orderId, 40).toUpperCase();
    const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    const mine = o && ((user && o.user_id === user.id) || (b.accessToken && b.accessToken === o.access_token));
    need(o && mine, 404, 'Order not found.');
    if (o.payment_method === 'razorpay' && o.payment_status === 'pending' && o.status === 'placed') {
      setOrderStatus(o.id, { status: 'cancelled', note: 'Payment window closed before completion' });
    }
    return { body: { ok: true } };
  }
  if (parts[1] === 'orders' && parts[2] && m === 'GET') {
    const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(parts[2].toUpperCase());
    const mine = o && user && (o.user_id === user.id || user.role === 'admin');
    need(o && (mine || (q.get('t') && q.get('t') === o.access_token)), 404, 'We couldn’t find that order.');
    return { body: { order: orderOut(o) } };
  }
  if (p === '/api/newsletter' && m === 'POST') {
    const email = str(b.email, 120).toLowerCase();
    need(validEmail(email), 400, 'Please add a valid email.');
    const u = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    db.prepare('INSERT INTO subscribers (email, user_id, source, created_at) VALUES (?,?,?,?) ON CONFLICT(email) DO NOTHING').run(email, u?.id ?? user?.id ?? null, str(b.source || 'footer', 30), now());
    return { status: 201, body: { ok: true } };
  }
  if (p === '/api/reviews' && m === 'GET') return { body: publicReviews() };
  if (p === '/api/reviews' && m === 'POST') return { status: 201, body: { review: addReview(b, user), message: 'Thank you! Your review will appear once Harsha has seen it.' } };
  if (p === '/api/enquiries' && m === 'POST') {
    const name = str(b.name, 80), phone = String(b.phone || '').replace(/\D/g, '').slice(-10);
    need(name && phone.length === 10, 400, 'Please add your name and a 10-digit phone number.');
    const { name: _n, phone: _p, email, kind, ...details } = b;
    const r = db.prepare('INSERT INTO enquiries (user_id, kind, name, phone, email, details, created_at) VALUES (?,?,?,?,?,?,?)')
      .run(user?.id ?? null, str(kind || 'corporate', 20), name, phone, str(email, 120), JSON.stringify(Object.fromEntries(Object.entries(details).map(([k, v]) => [str(k, 30), str(v, 500)]))), now());
    return { status: 201, body: { id: Number(r.lastInsertRowid) } };
  }

  /* ----- accounts ----- */
  if (p === '/api/auth/email' && m === 'POST') {
    const r = emailAuth(b);
    if (r.error) throw new HttpError(400, r.error);
    const token = createSession(r.user.id);
    return { status: r.created ? 201 : 200, body: { user: publicUser(r.user), created: r.created }, cookie: sessionCookie(token) };
  }
  if (p === '/api/auth/google' && m === 'POST') {
    const r = await googleAuth(b.credential);
    if (r.error) throw new HttpError(400, r.error);
    return { body: { user: publicUser(r.user) }, cookie: sessionCookie(createSession(r.user.id)) };
  }
  if (p === '/api/auth/forgot' && m === 'POST') {
    requestReset(b.email);
    return { body: { ok: true, message: 'Thanks — if that email has an account, Harsha will send you a reset link on WhatsApp.' } };
  }
  if (p === '/api/auth/reset' && m === 'GET') {
    const r = checkReset(q.get('token'));
    need(r, 400, 'This link has expired or was already used. Please ask Harsha for a new one.');
    return { body: r };
  }
  if (p === '/api/auth/reset' && m === 'POST') {
    const r = useReset(b.token, b.password);
    if (r.error) throw new HttpError(400, r.error);
    return { body: { user: publicUser(r.user) }, cookie: sessionCookie(createSession(r.user.id)) };
  }
  if (p === '/api/auth/logout' && m === 'POST') { endSession(ctx.token); return { body: { ok: true }, cookie: clearCookie() }; }

  if ((p === '/api/me' || p === '/api/auth/me') && m === 'GET') {
    if (!user) return { body: { user: null } };
    return { body: { user: publicUser(user), wishlist: getWish(user.id), cart: getCart(user.id) } };
  }
  if (p === '/api/me' && m === 'PATCH') {
    const u = me();
    const name = b.name !== undefined ? str(b.name, 80) : u.name;
    const phone = b.phone !== undefined ? String(b.phone).replace(/\D/g, '').slice(-10) : u.phone;
    need(name, 400, 'Please add your name.');
    const address = b.address !== undefined ? JSON.stringify(Object.fromEntries(Object.entries(b.address || {}).map(([k, v]) => [str(k, 20), str(v, 300)]))) : u.address;
    db.prepare('UPDATE users SET name = ?, phone = ?, address = ? WHERE id = ?').run(name, phone, address, u.id);
    return { body: { user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(u.id)) } };
  }
  if (p === '/api/me/password' && m === 'POST') {
    const u = me();
    need(String(b.next || '').length >= 8, 400, 'Your new password needs at least 8 characters.');
    need(!u.password_hash || checkPassword(String(b.current || ''), u.password_hash), 400, 'Your current password isn’t right.');
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(String(b.next)), u.id);
    return { body: { ok: true } };
  }
  if (p === '/api/me/orders' && m === 'GET') {
    const u = me();
    return { body: { orders: db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 50').all(u.id).map(o => orderOut(o)) } };
  }
  if (p === '/api/me/wishlist' && m === 'GET') return { body: { wishlist: getWish(me().id) } };
  if (p === '/api/me/wishlist' && m === 'PUT') return { body: { wishlist: setWish(me().id, b.wishlist) } };
  if (p === '/api/me/cart' && m === 'GET') return { body: getCart(me().id) };
  if (p === '/api/me/cart' && m === 'PUT') return { body: setCart(me().id, b.lines, b.coupon) };

  /* ----- admin dashboard ----- */
  if (parts[1] === 'admin') {
    admin();
    const sub = parts.slice(2);

    if (sub[0] === 'stats' && m === 'GET') {
      const since = now() - 30 * 864e5, today = new Date(); today.setHours(0, 0, 0, 0);
      const live = "status != 'cancelled'";
      const S = store();
      return { body: {
        revenue30: db.prepare(`SELECT COALESCE(SUM(total),0) v FROM orders WHERE ${live} AND created_at > ?`).get(since).v,
        orders30: db.prepare(`SELECT COUNT(*) v FROM orders WHERE created_at > ?`).get(since).v,
        ordersToday: db.prepare(`SELECT COUNT(*) v FROM orders WHERE created_at > ?`).get(+today).v,
        toConfirm: db.prepare(`SELECT COUNT(*) v FROM orders WHERE status = 'placed'`).get().v,
        toShip: db.prepare(`SELECT COUNT(*) v FROM orders WHERE status IN ('confirmed','packed')`).get().v,
        unpaid: db.prepare(`SELECT COUNT(*) v FROM orders WHERE ${live} AND payment_status = 'pending'`).get().v,
        avgOrder: db.prepare(`SELECT COALESCE(AVG(total),0) v FROM orders WHERE ${live}`).get().v,
        customers: db.prepare(`SELECT COUNT(*) v FROM users WHERE role = 'customer'`).get().v,
        resetRequests: db.prepare('SELECT COUNT(*) v FROM reset_requests WHERE handled_at IS NULL').get().v,
        subscribers: db.prepare(`SELECT COUNT(*) v FROM subscribers`).get().v,
        newEnquiries: db.prepare(`SELECT COUNT(*) v FROM enquiries WHERE status = 'new'`).get().v,
        pendingReviews: db.prepare(`SELECT COUNT(*) v FROM reviews WHERE status = 'pending'`).get().v,
        reels: db.prepare(`SELECT COUNT(*) v FROM reels WHERE active = 1`).get().v,
        lowStock: db.prepare(`SELECT id, name, stock FROM products WHERE active = 1 AND stock <= 3 ORDER BY stock, name`).all(),
        topProducts: db.prepare(`SELECT i.product_id id, i.title name, SUM(i.qty) sold, SUM(i.qty*i.unit_price) revenue FROM order_items i JOIN orders o ON o.id = i.order_id
          WHERE ${live.replace('status', 'o.status')} AND i.kind = 'product' GROUP BY i.product_id ORDER BY sold DESC LIMIT 5`).all(),
        byDay: db.prepare(`SELECT strftime('%Y-%m-%d', created_at/1000, 'unixepoch', 'localtime') day, COUNT(*) orders, SUM(CASE WHEN ${live} THEN total ELSE 0 END) revenue
          FROM orders WHERE created_at > ? GROUP BY day ORDER BY day`).all(now() - 14 * 864e5),
        recent: db.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 6').all().map(o => orderOut(o, { admin: true })),
        storeName: S.name
      } };
    }

    if (sub[0] === 'orders') {
      if (!sub[1] && m === 'GET') {
        const status = q.get('status'), search = (q.get('q') || '').trim();
        let sql = 'SELECT * FROM orders WHERE 1=1', args = [];
        if (status && STATUSES.includes(status)) { sql += ' AND status = ?'; args.push(status); }
        if (search) { sql += ` AND (id LIKE ? OR customer LIKE ?)`; args.push(`%${search}%`, `%${search}%`); }
        sql += ' ORDER BY created_at DESC LIMIT 200';
        return { body: { orders: db.prepare(sql).all(...args).map(o => orderOut(o, { admin: true })) } };
      }
      if (sub[1] === 'export.csv' && m === 'GET') {
        const rows = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all().map(o => { const c = json(o.customer, {}); return [o.id, new Date(o.created_at).toISOString(), o.status, o.payment_method, o.payment_status, c.name, c.phone, c.email, `${c.address}, ${c.city}, ${c.state} ${c.pin}`, o.subtotal, o.discount, o.coupon_code || '', o.wrap, o.shipping, o.total, o.tracking]; });
        return { body: csv([['Order', 'Placed', 'Status', 'Payment', 'Paid', 'Name', 'Phone', 'Email', 'Address', 'Subtotal', 'Discount', 'Coupon', 'Gift wrap', 'Shipping', 'Total', 'Tracking'], ...rows]),
          type: 'text/csv; charset=utf-8', headers: { 'Content-Disposition': 'attachment; filename="harsha-orders.csv"' } };
      }
      const id = sub[1]?.toUpperCase();
      if (m === 'GET') {
        const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(id); need(o, 404, 'Order not found.');
        const out = orderOut(o, { admin: true });
        const customer = o.user_id ? publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(o.user_id)) : null;
        const history = o.user_id ? db.prepare('SELECT COUNT(*) n, COALESCE(SUM(total),0) spent FROM orders WHERE user_id = ? AND status != \'cancelled\'').get(o.user_id) : null;
        return { body: { order: out, account: customer, history } };
      }
      if (m === 'PATCH') return { body: { order: setOrderStatus(id, b) } };
    }

    if (sub[0] === 'products') {
      if (!sub[1] && m === 'GET') return { body: { products: db.prepare('SELECT id FROM products ORDER BY sort, rowid').all().map(r => adminProduct(r.id)) } };
      if (!sub[1] && m === 'POST') return { status: 201, body: { product: saveProduct(null, b, true) } };
      if (sub[1] && m === 'GET') { need(getProduct(sub[1]), 404, 'Product not found.'); return { body: { product: adminProduct(sub[1]) } }; }
      if (sub[1] && m === 'PATCH') return { body: { product: saveProduct(sub[1], b, false) } };
      if (sub[1] && m === 'DELETE') {
        // products that were ordered are hidden instead of deleted, so old orders keep their details
        const used = db.prepare('SELECT 1 FROM order_items WHERE product_id = ?').get(sub[1]);
        if (used) db.prepare('UPDATE products SET active = 0, updated_at = ? WHERE id = ?').run(now(), sub[1]);
        else db.prepare('DELETE FROM products WHERE id = ?').run(sub[1]);
        return { body: { ok: true, hidden: !!used } };
      }
    }

    if (sub[0] === 'coupons') {
      if (!sub[1] && m === 'GET') return { body: { coupons: db.prepare('SELECT * FROM coupons ORDER BY active DESC, code').all().map(couponOut) } };
      if (!sub[1] && m === 'POST') return { status: 201, body: { coupon: saveCoupon(null, b, true) } };
      if (sub[1] && m === 'PATCH') return { body: { coupon: saveCoupon(sub[1], b, false) } };
      if (sub[1] && m === 'DELETE') {
        const used = db.prepare('SELECT 1 FROM orders WHERE coupon_code = ?').get(sub[1].toUpperCase());
        if (used) db.prepare('UPDATE coupons SET active = 0 WHERE code = ?').run(sub[1].toUpperCase());
        else db.prepare('DELETE FROM coupons WHERE code = ?').run(sub[1].toUpperCase());
        return { body: { ok: true, hidden: !!used } };
      }
    }

    if (sub[0] === 'customers' && sub[2] === 'reset-link' && m === 'POST') {
      const r = makeResetLink(Number(sub[1]));
      if (r.error) throw new HttpError(r.status, r.error);
      return { status: 201, body: { token: r.token, expiresAt: r.expiresAt, name: r.user.name, phone: r.user.phone } };
    }
    if (sub[0] === 'customers' && sub[2] === 'reset-request' && m === 'DELETE') {
      db.prepare('UPDATE reset_requests SET handled_at = ? WHERE user_id = ? AND handled_at IS NULL').run(now(), Number(sub[1]));
      return { body: { ok: true } };
    }
    if (sub[0] === 'customers' && m === 'GET') {
      if (sub[1]) {
        const u = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(sub[1])); need(u, 404, 'Customer not found.');
        return { body: { customer: publicUser(u), orders: db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC').all(u.id).map(o => orderOut(o, { admin: true })),
          wishlist: getWish(u.id).map(id => getProduct(id)).filter(Boolean).map(p => ({ id: p.id, name: p.name, price: p.price })), cart: getCart(u.id),
          subscribed: !!db.prepare('SELECT 1 FROM subscribers WHERE email = ?').get(u.email),
          resetAsked: db.prepare('SELECT MAX(created_at) v FROM reset_requests WHERE user_id = ? AND handled_at IS NULL').get(u.id).v } };
      }
      const rows = db.prepare(`SELECT u.*, COUNT(o.id) orders, COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total END),0) spent, MAX(o.created_at) last_order,
        (SELECT COUNT(*) FROM wishlists w WHERE w.user_id = u.id) wished, (SELECT MAX(created_at) FROM reset_requests rr WHERE rr.user_id = u.id AND rr.handled_at IS NULL) reset_asked, EXISTS(SELECT 1 FROM subscribers s WHERE s.email = u.email) subscribed
        FROM users u LEFT JOIN orders o ON o.user_id = u.id GROUP BY u.id ORDER BY u.created_at DESC`).all();
      return { body: { customers: rows.map(r => ({ ...publicUser(r), orders: r.orders, spent: r.spent, lastOrder: r.last_order, wished: r.wished, subscribed: !!r.subscribed, lastLogin: r.last_login_at, resetAsked: r.reset_asked })) } };
    }

    if (sub[0] === 'subscribers') {
      if (m === 'GET' && sub[1] === 'export.csv') return { body: csv([['Email', 'Joined', 'Has account'], ...db.prepare('SELECT * FROM subscribers ORDER BY created_at DESC').all().map(s => [s.email, new Date(s.created_at).toISOString(), s.user_id ? 'yes' : 'no'])]), type: 'text/csv; charset=utf-8', headers: { 'Content-Disposition': 'attachment; filename="harsha-subscribers.csv"' } };
      if (m === 'GET') return { body: { subscribers: db.prepare('SELECT s.*, u.name FROM subscribers s LEFT JOIN users u ON u.id = s.user_id ORDER BY s.created_at DESC').all() } };
      if (m === 'DELETE' && sub[1]) { db.prepare('DELETE FROM subscribers WHERE email = ?').run(decodeURIComponent(sub[1])); return { body: { ok: true } }; }
    }

    if (sub[0] === 'enquiries') {
      if (m === 'GET') return { body: { enquiries: db.prepare('SELECT * FROM enquiries ORDER BY created_at DESC').all().map(e => ({ ...e, details: json(e.details, {}) })) } };
      if (m === 'PATCH' && sub[1]) {
        need(['new', 'contacted', 'won', 'closed'].includes(b.status), 400, 'Unknown status.');
        db.prepare('UPDATE enquiries SET status = ? WHERE id = ?').run(b.status, Number(sub[1]));
        return { body: { ok: true } };
      }
    }

    if (sub[0] === 'reels') {
      if (!sub[1] && m === 'GET') return { body: { reels: db.prepare('SELECT * FROM reels ORDER BY sort, created_at DESC').all().map(reelOut) } };
      if (!sub[1] && m === 'POST') {
        // paste one link, or many (one per line / separated by spaces) at once
        const urls = String(b.url || '').split(/[\s,]+/).filter(Boolean);
        need(urls.length, 400, 'Paste at least one Instagram link.');
        const added = [], skipped = [];
        for (const url of urls.slice(0, 50)) { try { added.push(saveReel(null, { ...b, url })); } catch (e) { skipped.push({ url, reason: e.message }); } }
        need(added.length, 400, skipped[0]?.reason || 'Nothing was added.');
        return { status: 201, body: { reels: added, skipped } };
      }
      if (sub[1] === 'order' && m === 'PUT') {
        const ids = (b.ids || []).map(Number);
        tx(() => ids.forEach((id, i) => db.prepare('UPDATE reels SET sort = ? WHERE id = ?').run(i, id)));
        return { body: { ok: true } };
      }
      if (sub[1] && m === 'PATCH') return { body: { reel: saveReel(Number(sub[1]), b) } };
      if (sub[1] && m === 'DELETE') { db.prepare('DELETE FROM reels WHERE id = ?').run(Number(sub[1])); return { body: { ok: true } }; }
    }

    if (sub[0] === 'reviews') {
      if (!sub[1] && m === 'GET') {
        const st = q.get('status');
        const rows = st ? db.prepare('SELECT * FROM reviews WHERE status = ? ORDER BY created_at DESC').all(st) : db.prepare(`SELECT * FROM reviews ORDER BY status = 'pending' DESC, created_at DESC`).all();
        return { body: { reviews: rows.map(r => reviewOut(r, true)) } };
      }
      if (!sub[1] && m === 'POST') return { status: 201, body: { review: addReview(b, null, { admin: true }) } };
      if (sub[1] === 'samples' && m === 'DELETE') return { body: { removed: Number(db.prepare(`DELETE FROM reviews WHERE source = 'sample'`).run().changes) } };
      if (sub[1] && m === 'PATCH') {
        const r = db.prepare('SELECT * FROM reviews WHERE id = ?').get(Number(sub[1])); need(r, 404, 'Review not found.');
        if (b.status !== undefined) need(['pending', 'approved', 'hidden'].includes(b.status), 400, 'Unknown status.');
        db.prepare('UPDATE reviews SET status = ?, name = ?, city = ?, text = ?, rating = ?, product_id = ? WHERE id = ?').run(
          b.status ?? r.status, str(b.name ?? r.name, 60), str(b.city ?? r.city, 40), str(b.text ?? r.text, 800),
          Math.min(5, Math.max(1, Math.round(Number(b.rating ?? r.rating)))), b.productId === undefined ? r.product_id : (getProduct(b.productId) ? b.productId : null), r.id);
        return { body: { review: reviewOut(db.prepare('SELECT * FROM reviews WHERE id = ?').get(r.id), true) } };
      }
      if (sub[1] && m === 'DELETE') { db.prepare('DELETE FROM reviews WHERE id = ?').run(Number(sub[1])); return { body: { ok: true } }; }
    }

    if (sub[0] === 'settings') {
      if (m === 'GET') return { body: { settings: store() } };
      if (m === 'PATCH') return { body: { settings: saveSettings(b) } };
    }
  }

  const bp = await handleBlueprint(m, p, q, b, user, HttpError);
  if (bp !== undefined) return bp;

  if (p.startsWith('/api/')) throw new HttpError(404, 'Not found.');
  return undefined;
}

export { PriceError };
