// Server-side pricing. Mirrors totals() in js/app.js, but uses prices, stock and coupons from the
// database, so a customer can never change what they pay from the browser.
import { db, getProduct, store } from './db.js';
import { getSection, DEFAULT_PACKS, DEFAULT_RIBBONS } from './blueprint.js';

export const PACKS = {
  keepsake: { name: 'Ivory keepsake box', price: 0 },
  basket: { name: 'Willow basket', price: 199 },
  pouch: { name: 'Satin pouch', price: 0 }
};
export const RIBBONS = ['olive', 'champagne', 'blush', 'ivory'];
const MAX_QTY = 20;

function getBuilderConfig() {
  const sec = getSection('gift_builder') || {};
  const packsList = Array.isArray(sec.packs) && sec.packs.length ? sec.packs : DEFAULT_PACKS;
  const packs = {};
  for (const pk of packsList) {
    const id = String(pk?.id || '').trim();
    if (!id) continue;
    packs[id] = { name: String(pk.name || id), price: Math.max(0, Math.round(Number(pk.price) || 0)) };
  }
  const ribbonsList = Array.isArray(sec.ribbons) && sec.ribbons.length ? sec.ribbons : DEFAULT_RIBBONS;
  const ribbons = ribbonsList.map(r => String(typeof r === 'string' ? r : r?.id || '').trim()).filter(Boolean);
  const maxItems = Math.max(1, Math.min(24, Math.round(Number(sec.maxItems) || 12)));
  const eligibleIds = Array.isArray(sec.productIds) && sec.productIds.length ? new Set(sec.productIds) : null;
  return {
    packs: Object.keys(packs).length ? packs : PACKS,
    ribbons: ribbons.length ? ribbons : RIBBONS,
    maxItems,
    eligibleIds,
  };
}

export class PriceError extends Error {
  constructor(message, code = 'invalid_cart', extra = {}) { super(message); this.code = code; Object.assign(this, extra); }
}

export function findCoupon(code) {
  if (!code) return null;
  const c = db.prepare('SELECT * FROM coupons WHERE code = ? AND active = 1').get(String(code).trim().toUpperCase());
  if (!c) return null;
  if (c.expires_at && c.expires_at < Date.now()) return null;
  if (c.max_uses != null && c.used >= c.max_uses) return null;
  return c;
}

const clean = (s, n = 140) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);

/**
 * Turn the browser's cart into priced lines.
 * Accepts: { id, qty, wrap, note } for products and { type:'box', items:[ids], pack, ribbon, note, from, for, occ } for custom boxes.
 */
export function priceLines(cart) {
  if (!Array.isArray(cart)) throw new PriceError('Your bag is empty.');
  const out = [];
  for (const raw of cart.slice(0, 50)) {
    const qty = Math.max(1, Math.min(MAX_QTY, parseInt(raw?.qty, 10) || 1));
    if (raw?.type === 'box') {
      const cfg = getBuilderConfig();
      const ids = (Array.isArray(raw.items) ? raw.items : []).slice(0, cfg.maxItems).map(String);
      const items = ids.map(getProduct).filter(p => p && p.active && (cfg.eligibleIds ? cfg.eligibleIds.has(p.id) : !p.addon));
      if (!items.length) throw new PriceError('One of your custom boxes has no pieces in it any more.');
      const firstPack = Object.keys(cfg.packs)[0] || 'keepsake';
      const pack = cfg.packs[raw.pack] ? raw.pack : firstPack;
      const ribbon = cfg.ribbons.includes(raw.ribbon) ? raw.ribbon : cfg.ribbons[0];
      const unit = items.reduce((a, p) => a + p.price, 0) + cfg.packs[pack].price;
      out.push({ kind: 'box', title: 'Your custom gift box', unit, qty, wrap: false, addon: false, mrp: unit,
        box: { items: items.map(p => p.id), names: items.map(p => p.name), pack, packName: cfg.packs[pack].name, ribbon, note: clean(raw.note, 300), from: clean(raw.from, 60), for: clean(raw.for, 40), occ: clean(raw.occ, 40) },
        note: clean(raw.note, 300), stockNeeds: items.map(p => [p.id, qty]) });
      continue;
    }
    const p = getProduct(String(raw?.id || ''));
    if (!p || !p.active) throw new PriceError(`“${clean(raw?.id, 40)}” is no longer available. Please remove it from your bag.`, 'unavailable', { productId: raw?.id });
    out.push({ kind: 'product', productId: p.id, title: p.name, unit: p.price, mrp: p.mrp || p.price, qty, wrap: !!raw.wrap && !p.addon, addon: !!p.addon, note: clean(raw.note, 300), stockNeeds: [[p.id, qty]] });
  }
  return out;
}

/** Totals exactly like the storefront shows them. */
export function quote(cart, couponCode = '') {
  const S = store();
  const ls = priceLines(cart);
  const subtotal = ls.reduce((a, l) => a + l.unit * l.qty, 0);
  const mrpTotal = ls.reduce((a, l) => a + l.mrp * l.qty, 0);
  const giftCount = ls.filter(l => !l.addon).reduce((a, l) => a + l.qty, 0);
  const tiers = Array.isArray(S.tiers) ? S.tiers : [];
  const tier = tiers.find(t => giftCount >= t.qty);
  const tierOff = tier ? Math.round(subtotal * tier.off / 100) : 0;

  let couponOff = 0, couponMsg = '', coupon = null;
  const code = String(couponCode || '').trim().toUpperCase();
  if (code) {
    coupon = findCoupon(code);
    if (!coupon) couponMsg = 'That code isn’t valid any more.';
    else if (subtotal >= coupon.min_total) couponOff = coupon.type === 'pct' ? Math.round(subtotal * coupon.value / 100) : Math.min(coupon.value, subtotal);
    else couponMsg = `Add ₹${(coupon.min_total - subtotal).toLocaleString('en-IN')} more to use ${code}`;
  }
  const useCoupon = couponOff > 0 && couponOff >= tierOff;
  const discount = Math.max(tierOff, couponOff);
  const discountLabel = discount ? (useCoupon ? `Coupon ${code}` : tier.label) : '';
  const wrap = ls.reduce((a, l) => a + (l.wrap ? (S.giftWrapFee || 0) * l.qty : 0), 0);
  const after = subtotal - discount;
  const freeAt = S.freeShippingAt ?? 1000;
  const fee = S.shippingFee ?? 100;
  const shipping = subtotal === 0 || subtotal >= freeAt ? 0 : fee;
  const freeGift = subtotal >= (S.freeGiftAt ?? Infinity);
  return {
    lines: ls, subtotal, mrpTotal, giftCount, discount, discountLabel, couponMsg,
    couponApplied: useCoupon ? code : '', couponValid: !!coupon,
    wrap, shipping, freeGift, total: after + wrap + shipping, count: ls.reduce((a, l) => a + l.qty, 0)
  };
}

/** Check stock for all lines (sums the same product across lines and boxes). */
export function stockProblems(lines) {
  const need = new Map();
  for (const l of lines) for (const [id, q] of l.stockNeeds) need.set(id, (need.get(id) || 0) + q);
  const problems = [];
  for (const [id, q] of need) {
    const row = db.prepare('SELECT name, stock FROM products WHERE id = ?').get(id);
    if (!row || row.stock < q) problems.push({ id, name: row?.name || id, available: Math.max(0, row?.stock || 0), wanted: q });
  }
  return { need, problems };
}
