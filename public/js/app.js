/* Handpicked by Harsha — storefront logic (no framework, no build step) */
(() => {
'use strict';

const S = window.STORE, P = window.PRODUCTS;
/* Apply CMS Category photo & name changes everywhere across the storefront */
(function syncCategoriesFromCms() {
  const cmsItems = window.SITE_SECTIONS?.categories?.items;
  if (Array.isArray(cmsItems) && cmsItems.length) {
    window.CATEGORIES = cmsItems
      .filter(c => c && (c.id || c.name))
      .map(c => ({ id: String(c.id || c.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), name: String(c.name || c.id), line: String(c.line || ''), img: String(c.img || ''), link: c.link || '' }));
  }
})();
/* Apply CMS Video overrides across the storefront */
(function syncVideosFromCms() {
  const cmsVideos = window.SITE_SECTIONS?.videos?.items;
  if (cmsVideos && typeof cmsVideos === 'object') {
    window.VIDEOS = window.VIDEOS || {};
    for (const [k, v] of Object.entries(cmsVideos)) {
      if (v && v.src) window.VIDEOS[k] = { ...(window.VIDEOS[k] || {}), ...v };
    }
  }
})();
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const byId = id => P.find(p => p.id === id);
const fmt = n => '₹' + Math.round(n).toLocaleString('en-IN');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pctOff = p => p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- saved state (browser only) ---------- */
const KEY = 'hbh-store-v1';
const state = Object.assign({ cart: [], wish: [], recent: [], coupon: '', seenWelcome: false, lastOrder: null, user: null, orders: [] }, load());
function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} syncSoon(); }

/* ---------- shop server (server/ folder). Without it the site still works from this browser alone. ---------- */
const API = !!window.HBH_API;
async function api(path, body, method) {
  const r = await fetch('/api' + path, { method: method || (body ? 'POST' : 'GET'), credentials: 'same-origin',
    headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  let data = {}; try { data = await r.json(); } catch {}
  return { ok: r.ok, status: r.status, data };
}
/* bag + wishlist follow a signed-in customer to any device */
let syncTimer, synced = '';
function syncSoon() {
  if (!API || !state.user) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    const now = JSON.stringify([state.cart, state.wish, state.coupon]);
    if (now === synced) return; synced = now;
    api('/me/cart', { lines: state.cart, coupon: state.coupon }, 'PUT').catch(() => {});
    api('/me/wishlist', { wishlist: state.wish }, 'PUT').catch(() => {});
  }, 700);
}
const mergeCart = (a, b) => { const out = [...a]; b.forEach(l => { if (!out.some(x => x.key === l.key)) out.push(l); }); return out; };
function setUser(u) {
  state.user = { provider: u.provider, name: u.name || u.email.split('@')[0], email: u.email, phone: u.phone || '', picture: u.picture || '', since: u.since || Date.now() };
  const f = state.form || {}, a = u.address || {};
  state.form = { ...a, ...f, name: f.name || a.name || u.name, email: f.email || u.email, phone: f.phone || a.phone || u.phone || '' };
}
async function loadAccount(fresh) {
  const r = await api('/me').catch(() => null); if (!r?.ok) return;
  if (!r.data.user) { if (state.user) { state.user = null; save(); updateAccount(); renderMenu(); } return; }
  setUser(r.data.user);
  state.wish = [...new Set([...(r.data.wishlist || []), ...state.wish])].filter(byId);
  state.cart = mergeCart(state.cart, r.data.cart?.lines || []);
  if (!state.coupon && r.data.cart?.coupon) state.coupon = r.data.cart.coupon;
  synced = ''; save(); await recheckCoupon();
  updateAccount(); renderMenu(); renderCartDrawer(); updateCounts();
  if (fresh || ['/account', '/wishlist', '/checkout'].includes(route().path)) render();
}
/* coupon codes aren't published — the server checks them */
async function recheckCoupon() {
  if (!API || !state.coupon || S.coupons[state.coupon]) return;
  const r = await api('/coupons/check', { code: state.coupon }).catch(() => null);
  if (r?.ok) S.coupons[r.data.code] = r.data; else if (r) { state.coupon = ''; save(); }
  refreshCart();
}

/* ---------- images ---------- */
/* photos: an Unsplash id (photo-…) or a local path (assets/…) */
const U = (id, w = 800, h = w, crop = 'entropy') => /^photo-/.test(id)
  ? `https://images.unsplash.com/${id}?w=${w}&h=${h}&q=72&auto=format&fit=crop&crop=${crop}`
  : new URL(id, document.baseURI).href; // absolute, so CSS url() doesn't resolve it against css/
function photo(id, alt = '', { w = 600, ratio = 1, crop = 'entropy', cls = '', eager = false, sizes = '(max-width:640px) 50vw, 25vw' } = {}) {
  if (!id) return '';
  const h = Math.round(w / ratio);
  const set = /^photo-/.test(id) ? ` srcset="${[400, 700, 1000, 1400].map(x => `${U(id, x, Math.round(x / ratio), crop)} ${x}w`).join(', ')}" sizes="${sizes}"` : '';
  return `<img class="${cls}" src="${U(id, w, h, crop)}"${set} alt="${esc(alt)}" loading="${eager ? 'eager' : 'lazy'}" decoding="async" width="${w}" height="${h}" onload="this.classList.add('loaded')" onerror="this.style.visibility='hidden'">`;
}
const bgStyle = (id, w = 900, crop = 'entropy') => `--img:url('${U(id, w, Math.round(w * 1.1), crop)}');--bs:cover;--bp:50% 40%`;
const video = (v, cls = '') => v && v.src ? `<video class="${cls}" data-src="${esc(v.src)}" muted loop playsinline preload="none" aria-hidden="true" disablepictureinpicture></video>` : '';
let vio;
function observeVideos() {
  vio?.disconnect();
  vio = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; if (!reduceMotion) v.play().catch(() => {}); }
    else v.pause();
  }), { rootMargin: '200px 0px' });
  $$('video[data-src]').forEach(v => vio.observe(v));
}
const ICONS = {
  card: '<path d="M10 16h28v20H10z"/><path d="m10 16 14 11 14-11"/><path d="M30 8c-3-3-8 0-6 4 2-4 9-3 6-4Z"/>',
  box: '<path d="M9 18h30v20H9z"/><path d="M7 13h34v5H7zM24 13v25"/><path d="M24 13c-3-6-10-5-8 0M24 13c3-6 10-5 8 0"/>',
  flower: '<path d="M24 40V22"/><circle cx="24" cy="15" r="4"/><circle cx="16" cy="19" r="3"/><circle cx="32" cy="19" r="3"/><circle cx="19" cy="11" r="2.5"/><circle cx="29" cy="11" r="2.5"/><path d="M24 30c-4-1-7-4-8-7M24 34c4-1 6-4 7-7"/>',
  photo: '<rect x="11" y="9" width="22" height="26" rx="1"/><rect x="15" y="13" width="14" height="14"/><rect x="17" y="15" width="22" height="26" rx="1" transform="rotate(8 28 28)"/>'
};
function media(p, cls = '', which = 'img', opts = {}) {
  const id = which === 'alt' ? (p.alt || p.img) : p.img;
  if (id) return `<span class="ph ${cls}${which === 'zoom' ? ' zoom' : ''}">${photo(id, p.name, opts)}</span>`;
  return `<span class="ph icon-tile ${cls}" role="img" aria-label="${esc(p.name)}"><svg viewBox="0 0 48 48">${ICONS[p.icon] || ICONS.box}</svg></span>`;
}
function hydratePh(root = document) {
  $$('[data-photo]', root).forEach(el => {
    const id = window.PHOTOS[el.dataset.photo] || el.dataset.photo;
    el.setAttribute('style', bgStyle(id, +el.dataset.w || 900, el.dataset.crop || 'entropy')); el.classList.add('ph');
  });
}

/* ---------- WhatsApp ---------- */
const waLink = text => `https://wa.me/${S.whatsapp || ''}?text=${encodeURIComponent(text)}`;
function hydrateWa(root = document) { $$('[data-wa]', root).forEach(a => { a.href = waLink(a.dataset.wa); }); }

/* ---------- pricing ---------- */
function lines(cartOverride = null) {
  const src = Array.isArray(cartOverride) ? cartOverride : state.cart;
  return src.map(l => {
    if (l.type === 'box') return { ...l, title: 'Your custom gift box', unit: l.price, img: 'photo-1592903297149-37fb25202dfa', addon: false };
    const p = byId(l.id); if (!p) return null;
    return { ...l, p, title: p.name, unit: p.price, img: p.img, addon: !!p.addon };
  }).filter(Boolean);
}
function totals(cartOverride = null) {
  const ls = lines(cartOverride);
  const subtotal = ls.reduce((a, l) => a + l.unit * l.qty, 0);
  const mrpTotal = ls.reduce((a, l) => a + (l.p ? l.p.mrp : l.unit) * l.qty, 0);
  const giftCount = ls.filter(l => !l.addon).reduce((a, l) => a + l.qty, 0);
  const tier = S.tiers.find(t => giftCount >= t.qty);
  const tierOff = tier ? Math.round(subtotal * tier.off / 100) : 0;
  let couponOff = 0, couponMsg = '';
  const c = S.coupons[state.coupon];
  if (state.coupon && c) {
    if (subtotal >= c.min) couponOff = c.type === 'pct' ? Math.round(subtotal * c.value / 100) : c.value;
    else couponMsg = `Add ${fmt(c.min - subtotal)} more to use ${state.coupon}`;
  }
  const useCoupon = couponOff >= tierOff && couponOff > 0;
  const discount = Math.max(tierOff, couponOff);
  const discountLabel = discount ? (useCoupon ? `Coupon ${state.coupon}` : tier.label) : '';
  const wrap = ls.reduce((a, l) => a + (l.wrap ? S.giftWrapFee * l.qty : 0), 0);
  const after = subtotal - discount;
  const freeAt = S.freeShippingAt ?? 1000;
  const fee = S.shippingFee ?? 100;
  const shipping = subtotal === 0 || subtotal >= freeAt ? 0 : fee;
  const freeGift = subtotal >= S.freeGiftAt;
  const nextTier = [...S.tiers].reverse().find(t => giftCount < t.qty);
  return { ls, subtotal, mrpTotal, giftCount, discount, discountLabel, couponMsg, wrap, shipping, freeGift, nextTier, total: after + wrap + shipping, count: ls.reduce((a, l) => a + l.qty, 0) };
}

/* ---------- cart & wishlist actions ---------- */
function addToCart(id, qty = 1, opts = {}, openDrawer = false) {
  const p = byId(id); if (!p) return false;
  if (API && p.stock !== undefined) { const inBag = state.cart.filter(l => l.id === id).reduce((n, l) => n + l.qty, 0); if (p.stock <= 0) { toast(`${p.name} is sold out right now`); return false; } if (inBag + qty > p.stock) { toast(`Only ${p.stock} of ${p.name} left`); return false; } }
  const key = id + (opts.wrap ? '|wrap' : '') + (opts.note ? '|' + opts.note.slice(0, 40) : '');
  const ex = state.cart.find(l => l.key === key);
  if (ex) ex.qty += qty; else state.cart.push({ key, id, qty, wrap: !!opts.wrap, note: opts.note || '' });
  save(); refreshCart();
  if (openDrawer) openPanel('cart');
  else toast('Added to cart', null, null, 1000);
  return true;
}
function addBox(box, existingKey = null) {
  const qty = Math.max(1, Math.min(20, parseInt(box.qty, 10) || 1));
  const idx = existingKey ? state.cart.findIndex(x => x.key === existingKey) : -1;
  if (idx > -1) {
    state.cart[idx] = { key: existingKey, type: 'box', ...box, qty };
    save(); refreshCart();
    return existingKey;
  }
  const key = 'box-' + Date.now();
  state.cart.push({ key, type: 'box', ...box, qty });
  save(); refreshCart();
  return key;
}
function setQty(key, delta) {
  const l = state.cart.find(x => x.key === key); if (!l) return;
  if (delta > 0 && API && l.id) {
    const p = byId(l.id);
    if (p && p.stock !== undefined) {
      const inBag = state.cart.filter(x => x.id === l.id).reduce((n, x) => n + x.qty, 0);
      if (inBag + delta > p.stock) { toast(`Only ${p.stock} of ${p.name} left`); return; }
    }
  }
  l.qty += delta; if (l.qty < 1) state.cart = state.cart.filter(x => x !== l);
  save(); refreshCart();
}
function removeLine(key) {
  state.cart = state.cart.filter(x => x.key !== key);
  if (key === editingBoxKey) editingBoxKey = null;
  save(); refreshCart();
}
function recalcBoxPrice(l) {
  const { packs } = builderCfg();
  const pack = packs.find(p => p.id === l.pack);
  l.price = (l.items || []).map(byId).filter(Boolean).reduce((a, p) => a + p.price, 0) + (pack?.price || 0);
}
function groupedBoxItems(l) {
  const map = new Map();
  for (const id of (l.items || [])) {
    const p = byId(id); if (!p) continue;
    const prev = map.get(id);
    if (prev) prev.qty++; else map.set(id, { p, qty: 1 });
  }
  return [...map.values()];
}
function setBoxItemQty(boxKey, prodId, delta) {
  const l = state.cart.find(x => x.key === boxKey && x.type === 'box'); if (!l) return;
  const { maxItems } = builderCfg();
  if (delta > 0) {
    if ((l.items || []).length >= maxItems) { toast(`Up to ${maxItems} items fit in one box.`); return; }
    const p = byId(prodId);
    if (API && p && p.stock !== undefined) {
      let inBag = 0;
      for (const line of state.cart) {
        if (line.type === 'box') inBag += (line.items || []).filter(id => id === prodId).length * (line.qty || 1);
        else if (line.id === prodId) inBag += line.qty || 0;
      }
      if (inBag + (l.qty || 1) > p.stock) { toast(`Only ${p.stock} of ${p.name} left`); return; }
    }
    l.items = [...(l.items || []), prodId];
  } else {
    const idx = (l.items || []).lastIndexOf(prodId);
    if (idx === -1) return;
    l.items = l.items.filter((_, i) => i !== idx);
  }
  if (!l.items.length) {
    state.cart = state.cart.filter(x => x !== l);
    if (boxKey === editingBoxKey) editingBoxKey = null;
  } else {
    recalcBoxPrice(l);
  }
  save(); refreshCart();
}
function removeBoxItem(boxKey, prodId) {
  const l = state.cart.find(x => x.key === boxKey && x.type === 'box'); if (!l) return;
  l.items = (l.items || []).filter(id => id !== prodId);
  if (!l.items.length) {
    state.cart = state.cart.filter(x => x !== l);
    if (boxKey === editingBoxKey) editingBoxKey = null;
  } else {
    recalcBoxPrice(l);
  }
  save(); refreshCart();
}
function toggleWish(id) {
  const i = state.wish.indexOf(id);
  if (i > -1) state.wish.splice(i, 1); else state.wish.push(id);
  save(); updateCounts();
  $$(`[data-wish="${id}"]`).forEach(b => { b.classList.toggle('on', i === -1); b.setAttribute('aria-pressed', i === -1); });
  toast(i === -1 ? 'Saved to your wishlist ♡' : 'Removed from your wishlist');
  if (route().path === '/wishlist') render();
}
function applyCoupon(code) {
  code = (code || '').trim().toUpperCase();
  if (!S.coupons[code] && API) {
    return api('/coupons/check', { code }).then(r => {
      if (!r.ok) { toast(r.data.error || 'That code doesn’t look right'); return false; }
      S.coupons[r.data.code] = r.data; state.coupon = r.data.code; save(); refreshCart(); toast(`${r.data.code} applied ♡`); return true;
    }).catch(() => { toast('Couldn’t check that code. Please try again.'); return false; });
  }
  if (!S.coupons[code]) { toast('That code doesn’t look right'); return false; }
  state.coupon = code; save(); refreshCart(); toast(`${code} applied ♡`); return true;
}
function updateCounts() {
  const t = totals();
  $$('[data-count="cart"]').forEach(b => { b.textContent = t.count; b.hidden = !t.count; });
  $$('[data-count="wish"]').forEach(b => { b.textContent = state.wish.length; b.hidden = !state.wish.length; });
}
function refreshCart() { updateCounts(); renderCartDrawer(); if (route().path === '/checkout') render(); }

/* ---------- UI helpers ---------- */
let toastTimer;
function toast(msg, action, fn, ms = 3200) {
  const t = $('.toast');
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button>${esc(action)}</button>` : ''}`;
  if (action) t.querySelector('button').onclick = () => { fn(); t.classList.remove('show'); };
  t.classList.toggle('sm', ms <= 1200);
  t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}
let lastFocus;
function openPanel(id) {
  closeAll(true); lastFocus = document.activeElement;
  const el = document.getElementById(id); if (!el) return;
  el.classList.add('open'); el.setAttribute('aria-hidden', 'false');
  if (id !== 'search' && !el.classList.contains('modal')) $('.scrim').classList.add('show');
  document.body.classList.add('locked');
  if (id === 'cart') renderCartDrawer();
  if (id === 'search') { renderSearch(''); setTimeout(() => $('#search-input').focus(), 60); }
  else setTimeout(() => el.querySelector('button, a, input')?.focus(), 60);
}
function closeAll(silent) {
  $$('.drawer.open, .modal.open, .search-overlay.open').forEach(el => { el.classList.remove('open'); el.setAttribute('aria-hidden', 'true'); });
  $('.scrim').classList.remove('show'); document.body.classList.remove('locked');
  if (!silent && lastFocus) lastFocus.focus?.();
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast(`Copied ${text}`); }
  catch { toast(`Your code: ${text}`); }
}
const heartSvg = '<svg viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z"/></svg>';
const arrowL = '<svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg>', arrowR = '<svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>';
const BADGE = { best: 'Bestseller', new: 'New in', limited: 'Few left' };

function card(p) {
  const off = pctOff(p), wished = state.wish.includes(p.id);
  const soldOut = p.stock !== undefined && p.stock <= 0;
  return `<article class="card bp-card reveal">
    <a class="card-media" href="#/product/${p.id}" aria-label="${esc(p.name)}">
      ${media(p, 'card-img')}${p.img ? `<span class="card-alt">${media(p, '', p.alt ? 'alt' : 'zoom')}</span>` : ''}
      ${soldOut ? `<span class="bp-badge bp-badge-sold">Sold out</span>` : off ? `<span class="bp-badge bp-badge-sale">Sale</span>` : ''}
      ${!soldOut && p.stock && p.stock <= 5 ? `<span class="low-stock">Only ${p.stock} left</span>` : ''}
    </a>
    ${p.badge ? `<span class="badge badge-${p.badge}">${BADGE[p.badge]}</span>` : p.tag && !p.addon ? `<span class="badge">${esc(p.tag)}</span>` : ''}
    <button class="heart bp-heart${wished ? ' on' : ''}" data-wish="${p.id}" aria-pressed="${wished}" aria-label="Save ${esc(p.name)} to wishlist">${heartSvg}</button>
    <div class="card-body bp-card-body">
      <p class="card-sub">${esc(p.sub)}</p>
      <h3><a href="#/product/${p.id}">${esc(p.name)}</a></h3>
      ${p.cat === 'hampers' ? `<p class="card-giftcard">Free gift card included</p>` : ''}
      <p class="price bp-price">${off ? `<s>${fmt(p.mrp)}</s> <b>${fmt(p.price)}</b>` : `<b>${fmt(p.price)}</b>`}</p>
      <div class="bp-card-actions">
        ${soldOut
          ? `<button class="bp-card-btn" type="button" disabled>Sold out</button>`
          : `<button class="bp-card-btn" type="button" data-add="${p.id}">Add to cart</button>`}
        <button class="quick-link" type="button" data-quick="${p.id}">Quick view</button>
      </div>
    </div>
  </article>`;
}
function scroller(items, id, cls = '') {
  return `<div class="scroller-wrap ${cls}">
    <button class="scroll-btn prev" data-scroll="${id}" data-dir="-1" aria-label="Previous">${arrowL}</button>
    <div class="scroller" id="${id}">${items}</div>
    <button class="scroll-btn next" data-scroll="${id}" data-dir="1" aria-label="Next">${arrowR}</button>
  </div>`;
}
const head = (eyebrow, title, sub = '', extra = '') => `<div class="sec-head reveal"><p class="eyebrow">${eyebrow}</p><h2>${title}</h2>${sub ? `<p class="sec-sub">${sub}</p>` : ''}${extra}</div>`;

/* ---------- router ---------- */
function route() {
  const h = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = h.split('?');
  return { path: path || '/', q: new URLSearchParams(qs || '') };
}
const ROUTES = {
  '/': viewHome, '/shop': viewShop, '/build': viewBuild, '/wishlist': viewWishlist, '/checkout': viewCheckout,
  '/order': viewOrder, '/account': viewAccount, '/about': viewAbout, '/corporate': viewCorporate, '/faq': viewFaq, '/contact': viewContact,
  '/bio': viewBio, '/links': viewBio,
  '/shipping': () => viewPolicy('shipping'), '/returns': () => viewPolicy('returns'), '/privacy': () => viewPolicy('privacy'), '/terms': () => viewPolicy('terms'), '/reset': q => viewReset(q)
};
function render() {
  const { path, q } = route(); const app = $('#app');
  if (path.startsWith('/product/')) app.innerHTML = viewProduct(path.split('/')[2]);
  else if (ROUTES[path]) app.innerHTML = ROUTES[path](q);
  else if (!path.startsWith('/')) { const el = document.getElementById(path); if (el) { el.scrollIntoView({ behavior: 'smooth' }); return; } app.innerHTML = viewHome(q); }
  else app.innerHTML = viewNotFound();
  afterRender(path, q);
}
let lastPath = '';
function afterRender(path, q) {
  hydratePh(); hydrateWa(); updateCounts(); observeReveal(); observeVideos();
  document.body.classList.toggle('on-pdp', path.startsWith('/product/'));
  document.body.classList.toggle('on-bio', path === '/bio' || path === '/links');
  $$('.main-nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === location.hash));
  if (path !== lastPath || !q.toString()) window.scrollTo({ top: 0, behavior: 'instant' });
  lastPath = path;
  if (path === '/') { startCountdown(); startRevolve(); }
  if (path === '/build') bindBuilder();
  if (path === '/checkout') bindCheckout(q.get('box') || '');
  if (path === '/account') { mountGoogleButton(); fillMyOrders(); }
  if (path === '/order') fillLiveOrder();
  if (path === '/reset') checkResetLink(q);
  updateAccount();
  if (path.startsWith('/product/')) bindProduct(path.split('/')[2]);
  if (path === '/shop') bindShop();
}

/* =================== CUSTOMISE A HAMPER FOR… =================== */
const richText = s => esc(s).replace(/&lt;em&gt;/gi, '<em>').replace(/&lt;\/em&gt;/gi, '</em>').replace(/&lt;br\s*\/?&gt;/gi, '<br>');
function cmsMedia(src, w = 480, crop = '') {
  if (!src) return '';
  if (/^(https?:\/\/|\/|assets\/)/.test(src)) {
    const url = /^assets\//.test(src) ? '/' + src : src;
    return `<img src="${esc(url)}" alt="" loading="lazy" decoding="async">`;
  }
  return `<span data-photo="${esc(src)}" data-w="${w}"${crop ? ` data-crop="${esc(crop)}"` : ''}></span>`;
}
function customiseSection() {
  const sb = SEC('gift_builder');
  const customItems = Array.isArray(sb.items) && sb.items.length ? sb.items : null;
  const tiles = customItems
    ? customItems.map((c, i) => {
        const href = c.href || `#/build${c.for ? `?for=${encodeURIComponent(c.for)}${c.occ ? '&occ=' + encodeURIComponent(c.occ) : ''}&as=${encodeURIComponent(c.name || '')}` : ''}`;
        return `<a class="cz-card reveal" href="${esc(href)}" style="--i:${i}"><span class="cz-tab">Hamper for</span>
          <span class="cz-pic">${c.img ? cmsMedia(c.img, 420, 'faces') : `<span class="ph icon-tile"><svg viewBox="0 0 48 48">${ICONS.box}</svg></span>`}<i class="cz-shine" aria-hidden="true"></i></span>
          <span class="cz-cap"><b>${esc(c.name || 'Custom box')}</b><span class="cz-line">${esc(c.line || '')}</span><small>Customise now <em aria-hidden="true">→</em></small></span></a>`;
      }).join('')
    : (window.CUSTOMISE || []).map((c, i) => `<button type="button" class="cz-card reveal" data-cz-open="${c.id}" style="--i:${i}" aria-haspopup="dialog"><span class="cz-tab">Hamper for</span>
        <span class="cz-pic"><span data-photo="${c.img}" data-w="420" data-crop="faces"></span><i class="cz-shine" aria-hidden="true"></i></span>
        <span class="cz-cap"><b>${c.name}</b><span class="cz-line">${c.line}</span><small>${c.options.length} ways to customise <em aria-hidden="true">→</em></small></span></button>`).join('');
  return `<section class="section customise" id="customise">
    ${head(esc(sb.eyebrow || 'Build your own hamper'), richText(sb.headline || 'Customise a hamper <em>for them.</em>'), esc(sb.subtitle || 'Pick who it’s for — then choose their favourites, the box and a little note. We wrap it all by hand.'))}
    <div class="cz-grid">${tiles}</div>
    <div class="center cz-more"><a class="btn-line" href="${esc(sb.ctaLink || '#/build')}">${esc(sb.ctaLabel || 'Start from scratch →')}</a></div>
  </section>`;
}
function czHref(o) { return o.href || `#/build?for=${o.for}${o.occ ? '&occ=' + o.occ : ''}&as=${encodeURIComponent(o.name)}`; }
function openCustomise(id) {
  const g = (window.CUSTOMISE || []).find(c => c.id === id); if (!g) return;
  closeCustomise();
  const m = document.createElement('div'); m.id = 'cz-modal'; m.className = 'rv-modal cz-modal';
  m.innerHTML = `<div class="rv-dialog cz-dialog" role="dialog" aria-modal="true" aria-labelledby="cz-title"><button class="rv-x" data-cz-close aria-label="Close">×</button>
    <p class="eyebrow">Customise a hamper</p><h2 id="cz-title">${g.name.replace(/^For /, 'For <em>') + (g.name.startsWith('For ') ? '</em>' : '')}</h2>
    <p class="cz-ask">Who is it for?</p>
    <div class="cz-opts">${g.options.map(o => `<a class="cz-opt${o.href ? ' cz-opt-alt' : ''}" href="${czHref(o)}" data-cz-close>${esc(o.name)}<em aria-hidden="true">→</em></a>`).join('')}</div></div>`;
  document.body.append(m); document.body.classList.add('locked');
  requestAnimationFrame(() => m.classList.add('open'));
  m.querySelector('.cz-opt')?.focus({ preventScroll: true });
}
function closeCustomise() { const m = $('#cz-modal'); if (!m) return; m.remove(); document.body.classList.remove('locked'); }

/* =================== REVIEWS & INSTAGRAM REELS =================== */
const RV = () => window.REVIEWS || { count: 0, average: 0, list: [] };
const starRow = (n, cls = '') => `<span class="stars ${cls}" aria-label="${n} out of 5 stars">${'★'.repeat(Math.round(n))}<i>${'★'.repeat(5 - Math.round(n))}</i></span>`;
const reelSrc = r => `https://www.instagram.com/${r.kind || 'reel'}/${r.code}/embed/`;
function reviewCard(r) {
  return `<figure class="rv-card"><span class="rv-quote" aria-hidden="true">“</span>${starRow(r.rating)}<blockquote>${esc(r.text)}</blockquote>
    <figcaption><b>${esc(r.name)}</b>${r.city ? `<small>${esc(r.city)}</small>` : ''}${r.verified ? '<em>✓ Verified buyer</em>' : ''}${r.productName ? `<a class="rv-prod" href="#/product/${esc(r.productId)}">${esc(r.productName)}</a>` : ''}</figcaption></figure>`;
}
function reelCard(r) {
  const p = r.productId ? byId(r.productId) : null;
  return `<div class="reel-card"><div class="reel-frame"><iframe src="${reelSrc(r)}" loading="lazy" title="${esc(r.caption || 'Instagram reel')}" allowtransparency="true" allow="encrypted-media; autoplay; clipboard-write" scrolling="no"></iframe></div>
    ${r.caption || p ? `<div class="reel-cap">${r.caption ? `<b>${esc(r.caption)}</b>` : ''}${p ? `<a class="text-link" href="#/product/${p.id}">Shop this · ${fmt(p.price)} →</a>` : ''}</div>` : ''}</div>`;
}
function loveSection() {
  const rv = RV(), reels = window.REELS || [], ig = S.instagram || '', sr = SEC('reviews_reels');
  return `<section class="section love" id="reviews">
    ${head(esc(sr.eyebrow || 'Little notes of love'), richText(sr.headline || 'Loved by <em>our people.</em>'), rv.count ? `${starRow(rv.average, 'big')} <b class="rv-avg">${rv.average.toFixed(1)}</b> from ${rv.count} happy ${rv.count === 1 ? 'review' : 'reviews'}` : esc(sr.subtitle || 'Every gift goes out with a little love — here’s what comes back.'))}
    ${rv.list.length ? scroller(rv.list.map(reviewCard).join(''), 'sc-reviews', 'rv-scroller') : `<div class="rv-empty reveal"><span>♡</span><p>Be the first to tell us how your gift made someone smile.</p></div>`}
    <div class="center rv-actions"><button class="btn btn-sage" data-review-open>Write a review</button></div>
    ${reels.length ? `<div class="reels-head reveal"><h3>Straight from <em>our Instagram</em></h3>${ig ? `<a class="text-link" href="${esc(ig)}" target="_blank" rel="noopener">Follow us on Instagram →</a>` : ''}</div>
    ${scroller(reels.map(reelCard).join(''), 'sc-reels', 'reels-scroller')}` : ''}
  </section>`;
}
function productReviews(p) {
  const list = RV().list.filter(r => r.productId === p.id);
  return `<section class="section love pdp-love">${head('Reviews', list.length ? `What they <em>said.</em>` : `Gifted this <em>before?</em>`, list.length ? `${starRow(list.reduce((a, r) => a + r.rating, 0) / list.length, 'big')} from ${list.length} ${list.length === 1 ? 'review' : 'reviews'}` : '')}
    ${list.length ? scroller(list.map(reviewCard).join(''), 'sc-pdp-reviews', 'rv-scroller') : ''}
    <div class="center rv-actions"><button class="btn btn-sage" data-review-open="${p.id}">Write a review</button></div></section>`;
}
function openReviewForm(productId = '') {
  $('#review-modal')?.remove();
  const u = state.user || {}, p = productId ? byId(productId) : null;
  const m = document.createElement('div'); m.id = 'review-modal'; m.className = 'rv-modal';
  m.innerHTML = `<div class="rv-dialog" role="dialog" aria-modal="true" aria-labelledby="rv-title"><button class="rv-x" data-review-close aria-label="Close">×</button>
    <p class="eyebrow">Your words mean the world</p><h2 id="rv-title">Write a <em>review</em></h2>
    <form data-form="review" novalidate>
      <div class="rv-rate" role="radiogroup" aria-label="Your rating">${[5, 4, 3, 2, 1].map(n => `<input type="radio" name="rating" id="rv${n}" value="${n}" ${n === 5 ? 'checked' : ''}><label for="rv${n}" title="${n} star${n > 1 ? 's' : ''}">★</label>`).join('')}</div>
      <label>Your name<input name="name" value="${esc(u.name || '')}" required autocomplete="name"></label>
      <label><span>City <small>optional</small></span><input name="city" autocomplete="address-level2"></label>
      <label><span>Which gift? <small>optional</small></span><select name="productId"><option value="">Just the experience</option>${P.filter(x => !x.addon).map(x => `<option value="${x.id}" ${x.id === p?.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
      <label>Your review<textarea name="text" rows="4" required minlength="10" placeholder="How did they react when they opened it?"></textarea></label>
      <p class="form-error" data-review-error hidden></p>
      <button class="btn btn-dark full" type="submit">Send review</button>
      <p class="fine">${API ? 'Harsha reads every review before it goes up.' : 'This opens WhatsApp so you can send it to Harsha.'}</p>
    </form></div>`;
  document.body.append(m); document.body.classList.add('locked');
  requestAnimationFrame(() => m.classList.add('open'));
  m.querySelector('textarea').focus({ preventScroll: true });
}
function closeReviewForm() { const m = $('#review-modal'); if (!m) return; m.remove(); document.body.classList.remove('locked'); }
function sendReview(f) {
  const d = Object.fromEntries(new FormData(f)), err = $('[data-review-error]');
  const bad = !d.name.trim() ? 'Please add your name.' : d.text.trim().length < 10 ? 'Please write a few more words.' : '';
  if (bad) { err.hidden = false; err.textContent = bad; return; }
  if (!API) { window.open(waLink(`Hi Harsha! A little review ♡\n${'★'.repeat(+d.rating)}\n"${d.text.trim()}"\n— ${d.name}${d.city ? ', ' + d.city : ''}`), '_blank', 'noopener'); closeReviewForm(); return; }
  const btn = f.querySelector('[type=submit]'); btn.disabled = true;
  api('/reviews', d).then(r => {
    btn.disabled = false;
    if (!r.ok) { err.hidden = false; err.textContent = r.data.error || 'That didn’t send. Please try again.'; return; }
    closeReviewForm(); toast(r.data.message || 'Thank you for your review ♡');
  }).catch(() => { btn.disabled = false; err.hidden = false; err.textContent = 'We couldn’t reach the shop. Please try again.'; });
}

/* =================== HOME =================== */
const SEC = k => (window.SITE_SECTIONS && window.SITE_SECTIONS[k]) || {};
function viewHome() {
  const sAnn = SEC('announcement_bar'), sHero = SEC('hero'), sJourney = SEC('journey'),
    sCat = SEC('categories'), sBuild = SEC('gift_builder'), sEdit = SEC('private_edit'),
    sHamp = SEC('curated_hampers'), sOffer = SEC('offer_split'), sWed = SEC('wedding'),
    sRev = SEC('reviews_reels'), sJewel = SEC('jewellery_edit'), sStory = SEC('story'),
    sCorp = SEC('corporate_band'), sTrust = SEC('trust'), sFaq = SEC('faq'), sClose = SEC('closing');
  const annHtml = (sAnn.enabled !== false && sAnn.text && !sessionStorage.getItem('hbh_ann_closed'))
    ? `<div id="hbh-ann-bar" style="background:#36382e;color:#fffdf8;text-align:center;padding:8px 36px;font-size:12.5px;position:relative;letter-spacing:.03em;">
        <a href="${esc(sAnn.link || '#/shop')}" style="color:inherit;text-decoration:none;">${esc(sAnn.text)}${sAnn.code ? ` <span style="background:#b39760;color:#fff;padding:2px 7px;border-radius:4px;font-weight:600;margin-left:6px;">${esc(sAnn.code)}</span>` : ''}</a>
        <button type="button" onclick="sessionStorage.setItem('hbh_ann_closed','1');this.parentElement.remove()" aria-label="Dismiss" style="position:absolute;right:12px;top:50%;transform:translateY(-50%);background:none;border:0;color:#fffdf8;font-size:15px;cursor:pointer;">✕</button>
      </div>` : '';
  const pickedHero = Array.isArray(sHero.productIds) && sHero.productIds.length
    ? sHero.productIds.map(byId).filter(p => p && p.img)
    : [];
  const gallery = pickedHero.length
    ? pickedHero
    : ['pearl-promise-box', 'amber-bloom', 'heart-charm', 'cognac-handbag', 'olive-teddy', 'petal-lip-trio', 'jewellery-symphony', 'amber-candle', 'pearl-drops'].map(byId).filter(p => p && p.img);
  if (!pickedHero.length) {
    for (const p of P) { if (gallery.length >= 21) break; if (!p.addon && p.img && !gallery.includes(p) && gallery.filter(g => g.cat === p.cat).length < 4) gallery.push(p); }
    for (const p of P) { if (gallery.length >= 21) break; if (!p.addon && p.img && !gallery.includes(p)) gallery.push(p); }
  }
  const pickedSale = Array.isArray(sEdit.productIds) && sEdit.productIds.length ? sEdit.productIds.map(byId).filter(Boolean) : [];
  const sale = pickedSale.length ? pickedSale : [...P].filter(p => !p.addon).sort((a, b) => pctOff(b) - pctOff(a));
  const pickedHampers = Array.isArray(sHamp.productIds) && sHamp.productIds.length ? sHamp.productIds.map(byId).filter(Boolean) : [];
  const hampers = pickedHampers.length ? pickedHampers : P.filter(p => p.cat === 'hampers');
  const pickedJewels = Array.isArray(sJewel.productIds) && sJewel.productIds.length ? sJewel.productIds.map(byId).filter(Boolean) : [];
  const jewels = pickedJewels.length ? pickedJewels : P.filter(p => ['jewellery', 'perfume', 'bags', 'cosmetics', 'accessories', 'soft-toys'].includes(p.cat) || p.id === 'pearl-amber-box');

  const journeySvgs = [
    '<svg viewBox="0 0 48 48"><g class="j-bag"><path d="M12 18h24l-2 22H14z"/><path d="M19 18v-3a5 5 0 0 1 10 0v3"/><path class="j-check" d="M19 29l4 4 7-8"/></g></svg>',
    '<svg viewBox="0 0 48 48"><path d="M11 25h26v15H11z"/><path d="M24 25v15"/><g class="j-lid"><path d="M9 19h30v6H9z"/><path d="M24 19v6"/><path d="M24 19c-3-6-10-6-7-1 2 2 5 1 7 1zM24 19c3-6 10-6 7-1-2 2-5 1-7 1z"/></g></svg>',
    '<svg viewBox="0 0 48 48"><g class="j-van"><path d="M8 15h20v18H8z"/><path d="M28 21h7l5 6v6H28z"/><circle cx="15" cy="35" r="3"/><circle cx="34" cy="35" r="3"/></g><g class="j-speed"><path d="M2 20h4M0 25h5M2 30h3"/></g></svg>',
    '<svg viewBox="0 0 48 48"><path d="M10 24L24 13l14 11v16H10z"/><path d="M21 40v-8h6v8"/><path class="j-heart" d="M24 11c-1.6-2.6-5.6-1.6-5.2 1.3.3 2.2 3 3.7 5.2 5.4 2.2-1.7 4.9-3.2 5.2-5.4.4-2.9-3.6-3.9-5.2-1.3z"/></svg>',
  ];
  const jSteps = Array.isArray(sJourney.steps) && sJourney.steps.length ? sJourney.steps : [
    { title: 'You place an order', subtitle: 'A few happy taps' },
    { title: 'We create your box', subtitle: 'Ivory box & satin' },
    { title: 'Dispatched', subtitle: 'Within 48 hours' },
    { title: 'Delivered with love', subtitle: 'Right to their door' },
  ];
  const catItems = Array.isArray(sCat.items) && sCat.items.length
    ? sCat.items
    : window.CATEGORIES.map(c => ({ ...c, link: `#/shop?cat=${c.id}` }));
  const liveTierCards = [...(Array.isArray(S.tiers) ? S.tiers : [])]
    .sort((a, b) => a.qty - b.qty)
    .slice(0, 2)
    .map((t, i) => ({ num: `${t.off}%`, title: `Buy any ${t.qty}`, subtitle: t.label || `Get ${t.off}% off, applied in your bag`, link: '#/shop', dark: i === 1 ? 'true' : 'false' }));
  if (Number.isFinite(S.freeGiftAt) && S.freeGiftAt > 0) {
    liveTierCards.push({ num: '♡', title: `Free gift above ${fmt(S.freeGiftAt)}`, subtitle: 'A satin scrunchie set, on us', link: '#/shop?cat=accessories', dark: 'false' });
  }
  const offerItems = Array.isArray(sOffer.items) && sOffer.items.length
    ? sOffer.items
    : (liveTierCards.length ? liveTierCards : [
        { num: '5%', title: 'Buy any 2', subtitle: 'Get 5% off, applied in your bag', link: '#/shop', dark: 'false' },
        { num: '10%', title: 'Buy any 3', subtitle: 'Get 10% off — mix and match anything', link: '#/shop', dark: 'true' },
        { num: '♡', title: 'Free gift above ₹1,499', subtitle: 'A satin scrunchie set, on us', link: '#/shop?cat=accessories', dark: 'false' },
      ]);
  const wedItems = Array.isArray(sWed.items) && sWed.items.length
    ? sWed.items
    : window.WEDDING.map(w => ({ ...w, link: `#/shop?for=${w.id}` }));
  const corpPoints = Array.isArray(sCorp.points) ? sCorp.points : [
    { big: '10+', text: 'gifts and up, custom quotes' },
    { big: 'Logo', text: 'cards & branded ribbon' },
    { big: 'Pan-India', text: 'delivery to every address' },
  ];
  const trustItems = Array.isArray(sTrust.items) ? sTrust.items : [
    { title: 'Handpicked', subtitle: 'Every piece chosen by Harsha' },
    { title: 'Packed by hand', subtitle: 'Ribbon, tissue & a little note' },
    { title: 'Ships in 48 hrs', subtitle: 'Ready-to-gift items' },
    { title: 'Easy ordering', subtitle: 'Confirm on WhatsApp · COD & UPI' },
  ];
  const faqItems = Array.isArray(sFaq.items) && sFaq.items.length
    ? sFaq.items.map(x => [x.q, x.a])
    : window.FAQS.slice(0, 5);

  return `${annHtml}
  ${sHero.enabled === false ? '' : `<section class="hero3d revolve-sec">
    <div class="h3-head">
      <p class="eyebrow">${esc(sHero.eyebrow || 'Good things come around')}</p>
      <h1>${richText(sHero.headline || 'Meet your next favourite.')}</h1>
      <p class="sec-sub">${esc(sHero.subtitle || 'A little lovely, always coming around. Tap to discover.')}</p>
      <div class="h3-ctas h3-ctas-top">
        <a class="btn btn-sage" href="${esc(sHero.ctaLink || '#/shop')}">${esc(sHero.ctaLabel || 'Discover the collection')}</a>
        <a class="btn-line" href="${esc(sHero.cta2Link || '#/build')}">${esc(sHero.cta2Label || 'Create a gift box')}</a>
      </div>
    </div>
    <div class="revolve" aria-roledescription="carousel" aria-label="Featured pieces">
      <svg class="h3-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs><linearGradient id="h3-satin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b713f"/><stop offset=".32" stop-color="#e6cf9c"/><stop offset=".52" stop-color="#fff4da"/><stop offset=".78" stop-color="#c9a96a"/><stop offset="1" stop-color="#8b713f"/></linearGradient></defs></svg>
      <span class="mirror-floor" aria-hidden="true"></span><span class="aura" aria-hidden="true"></span>
      <span class="sparkles" aria-hidden="true"><i>✦</i><i>✧</i><i>✦</i><i>✧</i><i>✦</i><i>✧</i></span>
      <button class="scroll-btn prev" data-rev="-1" aria-label="Previous">${arrowL}</button>
      <div class="revolve-stage">${gallery.map((p, i) => `<a class="rev-item" data-i="${i}" href="#/product/${p.id}"><span class="rev-frame"><span class="rev-img">${media(p, '', 'img', { w: 700, eager: i < 3, sizes: '(max-width:640px) 50vw, 340px' })}</span><i class="rev-shine" aria-hidden="true"></i><span class="rev-tag"><span class="rev-tag-in"><small>${(window.CATEGORIES.find(c => c.id === p.cat) || {}).name || 'Gift'}</small><b>${esc(p.name)}</b><em>${fmt(p.price)}</em></span></span></span></a>`).join('')}</div>
      <button class="scroll-btn next" data-rev="1" aria-label="Next">${arrowR}</button>
    </div>
    <div class="h3-pause-row"><button class="h3-pause" data-rev-pause>Pause autoplay</button></div>
  </section>`}

  ${sJourney.enabled === false || !jSteps.length ? '' : `<div class="journey" aria-label="How your gift reaches them"><p class="j-eyebrow">${esc(sJourney.eyebrow || 'How your gift travels')}</p><div class="j-track"><span class="j-line"><i class="j-fill"></i><i class="j-gift">🎁</i></span><ol class="j-steps">${jSteps.map((st, i) => `<li class="j-step" style="--i:${i}"><span class="j-ico">${journeySvgs[i % journeySvgs.length]}</span><b>${esc(st.title || '')}</b><small>${esc(st.subtitle || '')}</small></li>`).join('')}</ol></div></div>`}

  ${sCat.enabled === false || !catItems.length ? '' : `<section class="section cat-row-sec">
    <div class="cat-row">${catItems.map(c => `<a class="cat-dot reveal" href="${esc(c.link || `#/shop?cat=${c.id}`)}"><span class="cat-medal">${c.img ? cmsMedia(c.img, 300) : `<span class="ph icon-tile"><svg viewBox="0 0 48 48">${ICONS.card}</svg></span>`}<i class="cat-gloss"></i></span><b>${esc(c.name || '')}</b></a>`).join('')}</div>
  </section>`}

  ${sBuild.enabled === false ? '' : customiseSection()}

  ${sEdit.enabled === false || !sale.length ? '' : `<section class="section sale-sec">
    <div class="sale-head reveal">
      <div><p class="eyebrow">${esc(sEdit.eyebrow || 'The private edit')}</p><h2>${richText(sEdit.headline || 'Exquisite pieces, privately priced.')}</h2></div>
      <div class="countdown" aria-label="Sale ends at midnight"><small>Ends in</small><span data-cd="h">00</span>:<span data-cd="m">00</span>:<span data-cd="s">00</span></div>
      <a class="text-link" href="${esc(sEdit.ctaLink || '#/shop?sort=discount')}">${esc(sEdit.ctaLabel || 'View the edit →')}</a>
    </div>
    ${scroller(sale.map(card).join(''), 'sc-sale')}
  </section>`}

  ${sHamp.enabled === false || !hampers.length ? '' : `<section class="section tint" id="curated">
    ${head(esc(sHamp.eyebrow || 'Thoughtfully chosen. Beautifully together.'), richText(sHamp.headline || 'A whole box of <em>happiness.</em>'), esc(sHamp.subtitle || 'Find their little favourites, all wrapped up in one lovely gesture.'), `<a class="text-link" href="${esc(sHamp.ctaLink || '#/shop?cat=hampers')}">${esc(sHamp.ctaLabel || 'All hampers →')}</a>`)}
    ${scroller(hampers.map(card).join(''), 'sc-hampers', 'wide-cards')}
  </section>`}

  ${sOffer.enabled === false || !offerItems.length ? '' : `<section class="m-hide section offer-split">
    ${offerItems.map(o => `<a class="offer-tile${String(o.dark) === 'true' ? ' dark' : ''} reveal" href="${esc(o.link || '#/shop')}"><span class="offer-num">${esc(o.num || '')}</span><span><b>${esc(o.title || '')}</b><small>${esc(o.subtitle || '')}</small></span></a>`).join('')}
  </section>`}

  ${sWed.enabled === false ? '' : `<section class="section wedding" id="wedding">
    <div class="wed-banner reveal">${sWed.bannerType === 'image' && sWed.image ? `<span class="wed-banner-media">${cmsMedia(sWed.image, 1200, 'faces')}</span>` : video(sWed.video ? { ...(window.VIDEOS?.couple || {}), src: sWed.video } : window.VIDEOS?.couple)}<div><p class="eyebrow">${esc(sWed.eyebrow || 'For the yes. For the I do. For the forever.')}</p><h2>${richText(sWed.headline || 'Love, in all its <em>lovely forms.</em>')}</h2><p>${esc(sWed.subtitle || 'The wedding collection — for the bride, the groom and her bridesmaids.')}</p></div></div>
    ${wedItems.length ? `<div class="bridal-row">${wedItems.map(w => `<a class="bridal-card reveal" href="${esc(w.link || `#/shop?for=${w.id}`)}"><span class="bridal-pic">${w.img ? cmsMedia(w.img, 480, 'faces') : `<span class="ph icon-tile"><svg viewBox="0 0 48 48">${ICONS.ring || ICONS.box}</svg></span>`}</span><span class="bridal-cap"><small>${esc(w.line || '')}</small><b>${esc(w.name || '')}</b><i>${esc(w.cta || 'Shop now')}</i></span></a>`).join('')}</div>` : ''}
  </section>`}

  ${sRev.enabled === false ? '' : loveSection()}

  ${sJewel.enabled === false ? '' : `<section class="section tint" id="shop">
    ${head(esc(sJewel.eyebrow || 'The jewellery edit'), richText(sJewel.headline || 'Little treasures.<br><em>Lasting impressions.</em>'), esc(sJewel.subtitle || 'Let a little sparkle do the talking.'), `<a class="text-link" href="${esc(sJewel.ctaLink || '#/shop')}">${esc(sJewel.ctaLabel || 'Meet the gift atelier →')}</a>`)}
    <div class="chip-row reveal" data-filter-home>${['all', ...window.CATEGORIES.filter(x => x.id !== 'add-ons' && x.id !== 'build').map(x => x.id)].map((c, i) => `<button class="chip${i ? '' : ' on'}" data-homecat="${esc(c)}">${c === 'all' ? 'All' : esc(window.CATEGORIES.find(x => x.id === c)?.name || c)}</button>`).join('')}</div>
    <div class="grid" id="home-grid">${jewels.slice(0, 8).map(card).join('')}</div>
  </section>`}

  ${sStory.enabled === false ? '' : `<section class="m-hide story" id="story">
    <div class="story-art reveal">${sStory.image ? cmsMedia(sStory.image, 700) : `<span data-photo="story1" data-w="700"></span>`}<span class="story-vid">${video(sStory.video ? { ...(window.VIDEOS?.ring || {}), src: sStory.video } : window.VIDEOS?.ring)}</span></div>
    <div class="story-copy reveal">
      <p class="eyebrow">${esc(sStory.eyebrow || 'The heart behind the handpicked')}</p>
      <h2>${richText(sStory.headline || 'Beautiful things.<br><em>Even better feelings.</em>')}</h2>
      <p>${esc(sStory.body1 || 'Handpicked by Harsha is a little world of thoughtful finds. Jewellery takes centre stage, with fragrances, bags and charming extras to make every gift feel personal.')}</p>
      <p>${esc(sStory.body2 || 'Whether it’s a tiny thank-you or a whole box of celebration, the idea is simple: your choice, your budget, and a thoughtful finishing touch.')}</p>
      <p class="signature">${esc(sStory.signature || 'With love, Harsha ♡')}</p>
      <a class="text-link" href="${esc(sStory.ctaLink || '#/about')}">${esc(sStory.ctaLabel || 'Read our story →')}</a>
    </div>
  </section>`}

  ${sCorp.enabled === false ? '' : `<section class="m-hide section corporate-band">
    <div class="reveal">
      <p class="eyebrow">${esc(sCorp.eyebrow || 'A thoughtful gesture, multiplied.')}</p>
      <h2>${richText(sCorp.headline || 'Small details.<br><em>Big appreciation.</em>')}</h2>
      <p>${esc(sCorp.subtitle || 'Welcome a team. Thank a client. Celebrate a milestone. Create a coordinated collection of gifts with a personal touch in every box.')}</p>
      <a class="btn btn-light" href="${esc(sCorp.ctaLink || '#/corporate')}">${esc(sCorp.ctaLabel || 'Plan gifts for a group')}</a>
    </div>
    ${corpPoints.length ? `<ul class="corp-points reveal">${corpPoints.map(pt => `<li><b>${esc(pt.big || '')}</b>${esc(pt.text || '')}</li>`).join('')}</ul>` : ''}
  </section>`}

  ${sTrust.enabled === false || !trustItems.length ? '' : `<section class="m-hide section trust">
    ${trustItems.map(t => `<div class="trust-item reveal"><i>✧</i><b>${esc(t.title || '')}</b><small>${esc(t.subtitle || '')}</small></div>`).join('')}
  </section>`}

  ${sFaq.enabled === false || !faqItems.length ? '' : `<section class="m-hide section faq-sec" id="faq">
    ${head(esc(sFaq.eyebrow || 'A few little details'), richText(sFaq.headline || 'Wondering about <em>something?</em>'), esc(sFaq.subtitle || 'Thoughtful gifting starts with a conversation.'))}
    ${faqList(faqItems)}
    <div class="center"><a class="text-link" href="${esc(sFaq.ctaLink || '#/faq')}">${esc(sFaq.ctaLabel || 'All questions →')}</a></div>
  </section>`}

  ${sClose.enabled === false ? '' : `<section class="closing">
    ${video(sClose.video ? { ...(window.VIDEOS?.ribbons || {}), src: sClose.video } : window.VIDEOS?.ribbons, 'closing-bg')}
    <p class="reveal">${richText(sClose.headline || 'Because the best gifts<br><em>feel like a little love.</em>')}</p>
    <a class="btn btn-light reveal" href="${esc(sClose.ctaLink || '#/build')}">${esc(sClose.ctaLabel || 'Let’s make something lovely')}</a>
  </section>`}`;
}
function faqList(list) {
  return `<div class="faq">${list.map(([q, a]) => `<details class="reveal"><summary>${q}<i>+</i></summary><p>${a}</p></details>`).join('')}</div>`;
}

/* countdown to midnight */
let cdTimer;
function startCountdown() {
  clearInterval(cdTimer);
  const tick = () => {
    const now = new Date(), end = new Date(now); end.setHours(24, 0, 0, 0);
    let s = Math.max(0, Math.floor((end - now) / 1000));
    const h = Math.floor(s / 3600); s %= 3600; const m = Math.floor(s / 60); s %= 60;
    const set = (k, v) => { const el = $(`[data-cd="${k}"]`); if (el) el.textContent = String(v).padStart(2, '0'); };
    if (!$('[data-cd]')) return clearInterval(cdTimer);
    set('h', h); set('m', m); set('s', s);
  };
  tick(); cdTimer = setInterval(tick, 1000);
}

/* revolving coverflow */
let revTimer, revIdx = 0, revPaused = reduceMotion, revHover = false, revDragging = false;
function startRevolve() {
  clearInterval(revTimer); revIdx = 0; revHover = false; revDragging = false; layoutRevolve(); tiltRevolve();
  const btn = $('[data-rev-pause]'); if (btn) btn.textContent = revPaused ? 'Play autoplay' : 'Pause autoplay';
  revTimer = setInterval(() => { if (!revPaused && !revHover && !revDragging && $('.revolve-stage') && !document.hidden) { revIdx++; layoutRevolve(); } }, 1500);
}
function layoutRevolve() {
  const items = $$('.rev-item'); if (!items.length) return;
  const n = items.length, mob = innerWidth < 700, R = mob ? 330 : 760, step = mob ? 34 : 29;
  items.forEach((el, i) => {
    let d = ((i - revIdx) % n + n) % n; if (d > n / 2) d -= n;
    const a = Math.abs(d), ang = d * step, rad = ang * Math.PI / 180;
    el.style.transform = `translate3d(${Math.sin(rad) * R}px, 0px, ${(Math.cos(rad) - 1) * R}px) rotateY(${-ang * 0.85}deg)`;
    el.style.zIndex = 20 - a; el.style.opacity = a > 3 ? 0 : 1 - a * 0.1;
    el.style.filter = mob ? '' : `brightness(${1 - a * 0.07}) saturate(${1 - a * 0.1})`;
    el.style.pointerEvents = a > 3 ? 'none' : '';
    el.classList.toggle('front', a === 0); el.tabIndex = a === 0 ? 0 : -1;
  });
}
function tiltRevolve() {
  const st = $('.hero3d .revolve'); if (!st) return;
  const stage = $('.revolve-stage', st);
  let startX = 0, lastX = 0, dragAcc = 0, moved = false, wheelAcc = 0;

  st.style.touchAction = 'pan-y';
  if (stage) {
    stage.style.touchAction = 'pan-y';
    stage.ondragstart = e => e.preventDefault();
    stage.onpointerover = e => { if (e.pointerType !== 'touch' && e.target.closest('.rev-item')) revHover = true; };
    stage.onpointerout = e => {
      if (e.pointerType !== 'touch' && (!e.relatedTarget || !e.relatedTarget.closest?.('.rev-item'))) revHover = false;
    };
    const startDrag = e => {
      if (e.target.closest('.scroll-btn')) return;
      if (e.button && e.button !== 0) return;
      revDragging = true;
      startX = lastX = e.clientX;
      dragAcc = 0;
      moved = false;
    };
    const moveDrag = e => {
      if (!revDragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      if (Math.abs(e.clientX - startX) > 8) moved = true;
      dragAcc += dx;
      const stepPx = innerWidth < 700 ? 40 : 60;
      while (dragAcc <= -stepPx) { revIdx++; layoutRevolve(); dragAcc += stepPx; }
      while (dragAcc >= stepPx) { revIdx--; layoutRevolve(); dragAcc -= stepPx; }
    };
    const endDrag = () => { revDragging = false; setTimeout(() => { moved = false; }, 0); };
    st.onpointerdown = startDrag;
    st.onpointerup = endDrag;
    st.onpointercancel = endDrag;
    stage.onclick = e => { if (moved && e.target.closest('.rev-item')) e.preventDefault(); };

    st.addEventListener('wheel', e => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 1) return;
      e.preventDefault();
      wheelAcc += e.deltaX;
      const stepPx = 45;
      while (wheelAcc >= stepPx) { revIdx++; layoutRevolve(); wheelAcc -= stepPx; }
      while (wheelAcc <= -stepPx) { revIdx--; layoutRevolve(); wheelAcc += stepPx; }
    }, { passive: false });

    st.onpointermove = e => {
      moveDrag(e);
      if (reduceMotion || e.pointerType === 'touch') return;
      const r = st.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      st.style.setProperty('--ry', (x * 14).toFixed(2) + 'deg'); st.style.setProperty('--rx', (-y * 10).toFixed(2) + 'deg');
    };
    st.onpointerleave = () => { revHover = false; revDragging = false; st.style.setProperty('--ry', '0deg'); st.style.setProperty('--rx', '0deg'); };
    return;
  }
}

/* =================== SHOP =================== */
function subMatches(cat, sub) {
  const tree = (window.SUBCATEGORIES && window.SUBCATEGORIES[cat]) || [];
  const norm = s => String(s || '').trim().toLowerCase();
  const target = norm(sub);
  for (const node of tree) {
    if (norm(node.name) === target) {
      return new Set([target, ...(node.children || []).map(norm)]);
    }
    if ((node.children || []).some(c => norm(c) === target)) {
      return new Set([target]);
    }
  }
  return new Set([target]);
}
function filterProducts(q) {
  let list = P.slice();
  const cat = q.get('cat'), sub = q.get('sub'), who = q.get('for'), occ = q.get('occ'), budget = q.get('budget'), term = (q.get('q') || '').toLowerCase();
  if (cat) list = list.filter(p => p.cat === cat);
  else if (!q.get('addons')) list = list.filter(p => !p.addon || cat === 'add-ons');
  if (sub) {
    const allowed = subMatches(cat, sub);
    list = list.filter(p => allowed.has(String(p.sub || '').trim().toLowerCase()));
  }
  if (who) list = list.filter(p => suits(p, who) || (who === 'her' && p.for.some(f => ['girlfriend', 'wife', 'sister', 'mother', 'friend-f'].includes(f))) || (who === 'him' && p.for.some(f => ['boyfriend', 'husband', 'brother', 'father', 'friend-m'].includes(f))));
  if (occ) list = list.filter(p => p.occ.includes(occ));
  if (budget) { const b = window.BUDGETS.find(x => x.id === budget); if (b) list = list.filter(p => (b.max ? p.price <= b.max : true) && (b.min ? p.price >= b.min : true)); }
  if (q.get('sale')) list = list.filter(p => pctOff(p) >= 20);
  if (term) list = list.filter(p => matches(p, term));
  const sort = q.get('sort') || 'featured';
  const rank = { best: 0, new: 1, limited: 2 };
  if (sort === 'low') list.sort((a, b) => a.price - b.price);
  else if (sort === 'high') list.sort((a, b) => b.price - a.price);
  else if (sort === 'discount') list.sort((a, b) => pctOff(b) - pctOff(a));
  else if (sort === 'new') list.sort((a, b) => (b.badge === 'new') - (a.badge === 'new'));
  else list.sort((a, b) => (rank[a.badge] ?? 9) - (rank[b.badge] ?? 9));
  return list;
}
function matches(p, t) {
  const hay = [p.name, p.cat, p.sub, p.tag, p.desc, ...(p.for || []), ...(p.occ || []), ...(p.includes || [])].join(' ').toLowerCase()
    .replace(/friend-f/g, 'friend her').replace(/friend-m/g, 'friend him');
  const syn = { mom: 'mother', mum: 'mother', dad: 'father', gf: 'girlfriend', bf: 'boyfriend', bday: 'birthday', scent: 'perfume', fragrance: 'perfume', teddy: 'soft', toy: 'soft', makeup: 'cosmetics', hamper: 'hampers', earring: 'earrings', necklace: 'necklaces' };
  return t.split(/\s+/).filter(Boolean).every(w => hay.includes(syn[w] || w) || hay.includes(w));
}
function shopTitle(q) {
  const cat = window.CATEGORIES.find(c => c.id === q.get('cat'));
  const who = [...window.RECIPIENTS, ...window.WEDDING, { id: 'pair', name: 'For the couple' }, { id: 'corporate', name: 'Corporate gifts' }, { id: 'self', name: 'For you' }, { id: 'team', name: 'Team & clients' }].find(r => r.id === q.get('for'));
  const occ = window.OCCASIONS.find(o => o.id === q.get('occ'));
  if (q.get('q')) return ['Search', `Results for “${esc(q.get('q'))}”`];
  if (cat) return [cat.line, cat.name];
  if (who) return ['Gifts they’ll love', who.name.startsWith('For') ? who.name : `For your ${who.name.toLowerCase()}`];
  if (occ) return [occ.line, occ.name];
  if (q.get('sort') === 'discount') return ['The little sale', 'All offers'];
  return ['Meet the gift atelier', 'Shop all gifts'];
}
function viewShop(q) {
  if (q.get('cat') === 'build') { location.hash = '#/build'; return viewBuild(new URLSearchParams()); }
  const list = filterProducts(q);
  const [eb, title] = shopTitle(q);
  const opt = (name, items, label) => `<fieldset><legend>${label}</legend>${items.map(([v, t]) => `<label class="check"><input type="radio" name="${name}" value="${v}"${(q.get(name) || '') === v ? ' checked' : ''}><span>${t}</span></label>`).join('')}</fieldset>`;
  const active = ['cat', 'sub', 'for', 'occ', 'budget', 'sale', 'q'].filter(k => q.get(k));
  const curCat = q.get('cat') || '';
  const subTree = (window.SUBCATEGORIES && curCat && window.SUBCATEGORIES[curCat]) || [];
  return `
  <section class="page-head">
    <nav class="crumbs"><a href="#/">Home</a><span>/</span><a href="#/shop">Shop</a>${title !== 'Shop all gifts' ? `<span>/</span><b>${title}</b>` : ''}</nav>
    <p class="eyebrow">${eb}</p><h1>${title}</h1>
  </section>
  <section class="shop">
    <aside class="filters" id="filters">
      <div class="filters-head"><b>Filter</b><button class="icon-btn filters-close" data-filters-close aria-label="Close filters"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>
      <form data-form="filters">
        ${opt('cat', [['', 'All categories'], ...window.CATEGORIES.filter(c => c.id !== 'build').map(c => [c.id, c.name])], 'Category')}
        ${subTree.length ? opt('sub', [['', 'All subcategories'], ...subTree.flatMap(n => [[n.name, n.name], ...(n.children || []).map(ch => [ch, '— ' + ch])])], 'Subcategory') : ''}
        ${opt('for', [['', 'Anyone'], ['her', 'For her'], ['him', 'For him'], ...window.RECIPIENTS.slice(0, 8).map(r => [r.id, r.name]), ['bride', 'Bride'], ['groom', 'Groom'], ['couple', 'Couple'], ['kids', 'Kids']], 'Who it’s for')}
        ${opt('occ', [['', 'Any occasion'], ...window.OCCASIONS.map(o => [o.id, o.name])], 'Occasion')}
        ${opt('budget', [['', 'Any budget'], ...window.BUDGETS.map(b => [b.id, b.name])], 'Budget')}
        <fieldset><legend>Offers</legend><label class="check"><input type="checkbox" name="sale" value="1"${q.get('sale') ? ' checked' : ''}><span>20% off or more</span></label></fieldset>
        <a class="text-link" href="#/shop">Clear all</a>
      </form>
    </aside>
    <div class="shop-main">
      <div class="shop-bar">
        <p>${list.length} ${list.length === 1 ? 'gift' : 'gifts'}</p>
        <label class="sort">Sort by<select data-sort><option value="featured">Featured</option><option value="new">New in</option><option value="discount">Biggest discount</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></label>
      </div>
      ${active.length ? `<div class="active-chips">${active.map(k => `<button class="chip on" data-unset="${k}">${esc(chipLabel(k, q.get(k)))} ×</button>`).join('')}</div>` : ''}
      ${list.length ? `<div class="grid">${list.map(card).join('')}</div>` : `<div class="empty"><p class="eyebrow">Nothing here just yet</p><h2>Let us find it <em>for you.</em></h2><p>Try a different filter, or tell us what you have in mind — we love a gifting challenge.</p><a class="btn btn-sage" data-wa="Hi Harsha! I’m looking for a gift and couldn’t find it on the site." target="_blank" rel="noopener">Ask on WhatsApp</a></div>`}
      <p class="fine center">Prices include taxes. Free shipping above ${fmt(S.freeShippingAt)}.</p>
    </div>
  </section>`;
}
function chipLabel(k, v) {
  if (k === 'cat') return window.CATEGORIES.find(c => c.id === v)?.name || v;
  if (k === 'sub') return v;
  if (k === 'for') return v === 'her' ? 'For her' : v === 'him' ? 'For him' : [...window.RECIPIENTS, ...window.WEDDING].find(r => r.id === v)?.name || v;
  if (k === 'occ') return window.OCCASIONS.find(o => o.id === v)?.name || v;
  if (k === 'budget') return window.BUDGETS.find(b => b.id === v)?.name || v;
  if (k === 'sale') return '20%+ off';
  return `“${v}”`;
}
function bindShop() {
  const { q } = route();
  const sel = $('[data-sort]'); if (sel) sel.value = q.get('sort') || 'featured';
  const form = $('[data-form="filters"]');
  form?.addEventListener('change', () => {
    const fd = new FormData(form), nq = new URLSearchParams();
    for (const [k, v] of fd) if (v) nq.set(k, v);
    if ((nq.get('cat') || '') !== (q.get('cat') || '')) nq.delete('sub');
    if (q.get('sort')) nq.set('sort', q.get('sort'));
    if (q.get('q')) nq.set('q', q.get('q'));
    location.hash = '#/shop' + (nq.toString() ? '?' + nq : '');
  });
  sel?.addEventListener('change', () => { q.set('sort', sel.value); location.hash = '#/shop?' + q; });
}

/* =================== PRODUCT =================== */
function viewProduct(id) {
  const p = byId(id); if (!p) return viewNotFound();
  state.recent = [id, ...state.recent.filter(x => x !== id)].slice(0, 10); save();
  const off = pctOff(p), wished = state.wish.includes(id);
  const related = P.filter(x => x.id !== id && !x.addon && (x.cat === p.cat || x.for.some(f => p.for.includes(f)))).slice(0, 8);
  const addons = P.filter(x => x.addon);
  const cat = window.CATEGORIES.find(c => c.id === p.cat);
  const views = p.img ? [
    { html: media(p), label: 'Product' },
    ...(p.alt ? [{ html: media(p, '', 'alt', { w: 1000 }), label: 'Another look' }] : []),
    { html: `<span class="zoom-box">${media(p, '', 'zoom', { w: 1000 })}</span>`, label: 'Close-up' },
    { html: `<span class="ph" data-photo="arrives" data-w="1000"></span>`, label: 'How it arrives' }
  ] : [{ html: media(p), label: 'Add-on' }];
  return `
  <section class="pdp">
    <nav class="crumbs"><a href="#/">Home</a><span>/</span><a href="#/shop?cat=${p.cat}">${cat?.name}</a><span>/</span><b>${esc(p.name)}</b></nav>
    <div class="pdp-grid">
      <div class="gallery">
        <div class="gallery-main" data-zoomable>${views.map((v, i) => `<div class="g-view${i ? '' : ' on'}" data-view="${i}">${v.html}</div>`).join('')}
          ${p.badge ? `<span class="badge badge-${p.badge}">${BADGE[p.badge]}</span>` : ''}
        </div>
        ${views.length > 1 ? `<div class="thumbs">${views.map((v, i) => `<button class="thumb${i ? '' : ' on'}" data-thumb="${i}" aria-label="${v.label}">${v.html}</button>`).join('')}</div>` : ''}
      </div>
      <div class="pdp-info">
        <p class="eyebrow">${esc(p.tag)}</p>
        <h1>${esc(p.name)}</h1>
        <p class="pdp-sub">${esc(p.sub)}</p>
        <div class="pdp-price"><b>${fmt(p.price)}</b>${off ? `<s>MRP ${fmt(p.mrp)}</s><em>${off}% off</em>` : ''}<small>Inclusive of all taxes</small></div>
        ${!p.addon ? `<div class="best-price"><span>Best price <b>${fmt(p.price * 0.9)}</b> with code</span><button class="code-chip sm" data-copy="WELCOME10">WELCOME10</button></div>` : ''}
        <p class="pdp-desc">${esc(p.desc)}</p>
        ${p.includes ? `<div class="includes"><p class="eyebrow-sm">What’s inside</p><ul>${p.includes.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
        <form class="buy" data-form="buy">
          ${p.cat === 'hampers' ? `<div class="hamper-giftcard"><b>Free gift card included</b><small>Every hamper comes with a complimentary handwritten gift card.</small></div>` : ''}
          ${!p.addon ? `<label class="gift-opt"><input type="checkbox" name="wrap"><span><b>Add gift wrap</b> · tissue, ribbon & dried flower (+${fmt(S.giftWrapFee)})</span></label>
          <label class="note-field">${p.cat === 'hampers' ? 'Your gift card message' : 'Gift note'} <small>free · we’ll handwrite it</small><textarea name="note" maxlength="160" rows="2" placeholder="${p.cat === 'hampers' ? 'Write the message for your free gift card…' : 'Happy birthday, love! Here’s a little something…'}"></textarea><span class="char"><span data-char>0</span>/160</span></label>` : ''}
          <div class="buy-row">
            <div class="qty"><button type="button" data-q="-1" aria-label="Less">−</button><input name="qty" value="1" inputmode="numeric" aria-label="Quantity"><button type="button" data-q="1" aria-label="More">+</button></div>
            <button class="btn btn-sage grow" type="submit" name="act" value="add">Add to bag</button>
            <button class="icon-btn heart-lg${wished ? ' on' : ''}" type="button" data-wish="${p.id}" aria-pressed="${wished}" aria-label="Save to wishlist">${heartSvg}</button>
          </div>
          <button class="btn btn-dark full" type="submit" name="act" value="buy">Buy now</button>
        </form>
        <div class="pincode">
          <label for="pin">Check delivery</label>
          <div><input id="pin" inputmode="numeric" maxlength="6" placeholder="Enter pincode"><button class="btn-line sm" data-pin>Check</button></div>
          <p data-pin-out class="fine">Ships in 1–2 days · Free shipping above ${fmt(S.freeShippingAt)}</p>
        </div>
        <ul class="pdp-perks"><li>✧ Free handwritten note</li><li>✧ Cash on delivery available</li><li>✧ Packed by hand with love</li></ul>
        <div class="acc">
          ${p.details ? `<details open><summary>Details<i>+</i></summary><ul>${p.details.map(d => `<li>${esc(d)}</li>`).join('')}</ul></details>` : ''}
          <details><summary>Shipping & delivery<i>+</i></summary><p>Ready-to-gift items ship in 1–2 days. Delivery takes 2–4 days in metro cities and 4–7 days elsewhere. Free above ${fmt(S.freeShippingAt)}, otherwise ${fmt(S.shippingFee)}.</p></details>
          <details><summary>Returns<i>+</i></summary><p>Gifts are packed to order, so we accept returns for damaged or wrong items reported within 48 hours with an unboxing video.</p></details>
          <details><summary>Care<i>+</i></summary><p>Keep jewellery away from perfume, water and lotion. Store in the box it came in. Wipe gently with a soft dry cloth.</p></details>
        </div>
        <a class="wa-ask" data-wa="Hi Harsha! I have a question about ${esc(p.name)}." target="_blank" rel="noopener">Questions? Ask Harsha on WhatsApp →</a>
      </div>
    </div>
  </section>
  ${!p.addon ? `<section class="section tint">${head('Complete the gift', 'Tuck in <em>a little extra.</em>')}<div class="grid grid-4">${addons.map(card).join('')}</div></section>` : ''}
  ${productReviews(p)}
  <section class="section">${head('You may also love', 'More little <em>favourites.</em>')}${scroller(related.map(card).join(''), 'sc-related')}</section>
  <div class="sticky-buy"><div><b>${fmt(p.price)}</b>${off ? `<s>${fmt(p.mrp)}</s>` : ''}</div><button class="btn btn-sage" data-add="${p.id}">Add to bag</button></div>`;
}
function bindProduct(id) {
  const form = $('[data-form="buy"]'); if (!form) return;
  const qty = form.qty;
  form.addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) qty.value = Math.max(1, Math.min(20, (+qty.value || 1) + +b.dataset.q)); });
  form.note?.addEventListener('input', () => { $('[data-char]').textContent = form.note.value.length; });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const isBuy = e.submitter?.value === 'buy';
    const added = addToCart(id, Math.max(1, +qty.value || 1), { wrap: form.wrap?.checked, note: form.note?.value.trim() }, false);
    if (isBuy && added) location.hash = '#/checkout';
  });
  const main = $('[data-zoomable]');
  main?.addEventListener('mousemove', e => {
    const r = main.getBoundingClientRect(); main.style.setProperty('--zx', ((e.clientX - r.left) / r.width * 100) + '%'); main.style.setProperty('--zy', ((e.clientY - r.top) / r.height * 100) + '%');
  });
}
function pinEstimate(pin) {
  if (!/^[1-9]\d{5}$/.test(pin)) return null;
  const metro = ['11', '40', '56', '60', '70', '50', '41', '38', '12', '20'].includes(pin.slice(0, 2));
  const d = new Date(); d.setDate(d.getDate() + (metro ? 3 : 6));
  return `${metro ? 'Delivery in 2–4 days' : 'Delivery in 4–7 days'} · expected by ${d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}. Cash on delivery available.`;
}

/* =================== BUILDER =================== */
const DEFAULT_PACKS = [
  { id: 'keepsake', name: 'Ivory keepsake box', price: 0, line: 'Rigid box, satin ribbon, tissue', img: '' },
  { id: 'basket', name: 'Willow basket', price: 199, line: 'Woven basket with dried florals', img: '' },
  { id: 'pouch', name: 'Satin pouch', price: 0, line: 'Soft drawstring, for small gifts', img: '' }
];
const DEFAULT_RIBBONS = [
  ['olive', 'Olive', '#6e7a4c'],
  ['champagne', 'Champagne', '#d8c39a'],
  ['blush', 'Blush', '#e7c3c0'],
  ['ivory', 'Ivory', '#f6efe0']
];
const NOTE_PRESETS = ['Happy Birthday! ♡', 'Love you always', 'With love & thanks', 'Best wishes for your new chapter'];
function builderCfg() {
  const sb = SEC('gift_builder');
  const packs = Array.isArray(sb.packs) && sb.packs.length
    ? sb.packs.filter(p => p && p.id).map(p => ({ id: String(p.id), name: String(p.name || p.id), price: Math.max(0, Number(p.price) || 0), line: String(p.line || ''), img: String(p.img || '') }))
    : DEFAULT_PACKS;
  const ribbons = Array.isArray(sb.ribbons) && sb.ribbons.length
    ? sb.ribbons.filter(r => r && (r.id || typeof r === 'string')).map(r => Array.isArray(r) ? r : [String(r.id), String(r.name || r.id), String(r.color || '#6e7a4c')])
    : DEFAULT_RIBBONS;
  const minItems = Math.max(1, Math.round(Number(sb.minItems) || 1));
  const maxItems = Math.max(minItems, Math.min(24, Math.round(Number(sb.maxItems) || 12)));
  const eligibleIds = Array.isArray(sb.productIds) && sb.productIds.length ? new Set(sb.productIds) : null;
  return { sb, packs, ribbons, minItems, maxItems, eligibleIds };
}
let build = { step: 1, for: '', label: '', occ: '', budget: '', items: [], pack: 'keepsake', ribbon: 'olive', note: '', from: '', qty: 1, cat: 'all', q: '', showAll: false };
let bsOpen = false;
let editingBoxKey = null;
function ensureBuildDefaults() {
  const { packs, ribbons } = builderCfg();
  if (!packs.some(p => p.id === build.pack)) build.pack = packs[0]?.id || 'keepsake';
  if (!ribbons.some(r => r[0] === build.ribbon)) build.ribbon = ribbons[0]?.[0] || 'olive';
}
function viewBuild(q) {
  ensureBuildDefaults();
  const { sb } = builderCfg();
  if (q.get('for') || q.get('occ') || q.get('budget')) {
    const nextFor = q.get('for') || build.for;
    const nextOcc = q.get('occ') || (q.get('for') && q.get('for') !== build.for ? '' : build.occ);
    const nextBudget = q.get('budget') || build.budget;
    build = { ...build, label: q.get('for') ? (q.get('as') || '') : build.label, for: nextFor, occ: nextOcc, budget: nextBudget, cat: 'all', q: '', showAll: false, step: 2 };
  }
  return `<section class="page-head build-head"><p class="eyebrow">${esc(sb.builderEyebrow || 'The personal touch')}</p><h1>${richText(sb.builderHeadline || 'A box full of <em>you.</em>')}</h1><p class="sec-sub">${esc(sb.builderSubtitle || 'Choose the person, pick their favourites, and we’ll wrap it all up by hand.')}</p></section>
  <section class="builder"><div data-render="builder">${builderStep()}</div><aside class="build-summary" data-render="build-summary">${buildSummary()}</aside></section>`;
}
const forCouple = p => (Array.isArray(p.for) && p.for.includes('couple')) || (Array.isArray(p.occ) && p.occ.includes('anniversary'));
const suits = (p, who) => {
  const pf = Array.isArray(p.for) ? p.for : [], po = Array.isArray(p.occ) ? p.occ : [];
  return who === 'pair' ? forCouple(p) : who === 'corporate' ? (pf.includes('team') || po.includes('corporate')) : pf.includes(who);
};
function buildPoolUnfilteredByCat() {
  const { eligibleIds } = builderCfg();
  const b = window.BUDGETS.find(x => x.id === build.budget);
  let list = P.filter(p => eligibleIds ? eligibleIds.has(p.id) : !p.addon);
  if (!build.showAll) {
    if (build.for && build.for !== 'others') { const f = list.filter(p => suits(p, build.for)); if (build.cat !== 'all' || f.length >= 3) list = f; }
    if (b?.max) list = list.filter(p => p.price <= b.max);
    if (b?.min) list = list.filter(p => p.price >= b.min);
  }
  return list;
}
function buildCandidates() {
  let list = buildPoolUnfilteredByCat();
  if (build.cat && build.cat !== 'all') list = list.filter(p => p.cat === build.cat);
  if (!build.showAll && build.occ) {
    const f = list.filter(p => Array.isArray(p.occ) && p.occ.includes(build.occ));
    if (f.length >= (build.cat && build.cat !== 'all' ? 1 : 3)) list = f;
  }
  const query = (build.q || '').trim().toLowerCase();
  if (query) list = list.filter(p => `${p.name} ${p.cat || ''} ${p.sub || ''}`.toLowerCase().includes(query));
  return list.sort((a, b2) => (a.cat === 'hampers') - (b2.cat === 'hampers') || a.price - b2.price);
}
function buildUnitPrice() {
  const { packs } = builderCfg();
  const items = build.items.map(byId).filter(Boolean);
  const pack = packs.find(p => p.id === build.pack);
  return items.reduce((a, p) => a + p.price, 0) + (pack?.price || 0);
}
function buildPrice() { return buildUnitPrice() * Math.max(1, build.qty || 1); }
function builderStep() {
  ensureBuildDefaults();
  const { packs, ribbons, minItems, maxItems, eligibleIds } = builderCfg();
  const stepOk = i => i === 1 || i === 2 || (i === 3 && build.items.length >= minItems) || (i === 4 && build.items.length >= minItems);
  const bar = `<ol class="build-steps">${['Who & why', 'Their favourites', 'Box & note', 'Review'].map((s, i) => `<li class="${build.step === i + 1 ? 'on' : build.step > i + 1 ? 'done' : ''}${stepOk(i + 1) ? ' can-go' : ''}" data-bstep-tab="${i + 1}" role="button" tabindex="${stepOk(i + 1) ? 0 : -1}"><b>${build.step > i + 1 ? '✓' : i + 1}</b>${s}</li>`).join('')}</ol>`;
  const people = [...window.RECIPIENTS.slice(0, 8), { id: 'friend-f', name: 'Friend (her)' }, { id: 'friend-m', name: 'Friend (him)' }, { id: 'bride', name: 'Bride' }, { id: 'groom', name: 'Groom' }, { id: 'bridesmaid', name: 'Bridesmaid' }, { id: 'couple', name: 'Newlyweds' }, { id: 'pair', name: 'Couple' }, { id: 'kids', name: 'Kids' }, { id: 'self', name: 'Myself, of course' }, { id: 'team', name: 'Team / clients' }, { id: 'corporate', name: 'Corporate' }, { id: 'others', name: 'Others' }];
  if (build.step === 1) return bar + `<div class="build-card">
      <h2>Who are we making <em>smile?</em></h2>
      <p class="eyebrow-sm">The lucky one</p><div class="chip-row wrap">${people.map(r => `<button type="button" class="chip${build.for === r.id ? ' on' : ''}" data-b="for" data-v="${r.id}">${r.name}</button>`).join('')}</div>
      <p class="eyebrow-sm">The occasion</p><div class="chip-row wrap">${window.OCCASIONS.map(o => `<button type="button" class="chip${build.occ === o.id ? ' on' : ''}" data-b="occ" data-v="${o.id}">${o.name}</button>`).join('')}<button type="button" class="chip${build.occ === 'return' ? ' on' : ''}" data-b="occ" data-v="return">Return gifts</button></div>
      <p class="eyebrow-sm">Your budget</p><div class="chip-row wrap">${window.BUDGETS.map(b => `<button type="button" class="chip${build.budget === b.id ? ' on' : ''}" data-b="budget" data-v="${b.id}">${b.name}</button>`).join('')}</div>
      <div class="build-nav"><span></span><button type="button" class="btn btn-sage" data-bstep="2">Choose their favourites →</button></div>
    </div>`;
  if (build.step === 2) {
    const pool = buildPoolUnfilteredByCat();
    const poolCatCounts = pool.reduce((acc, p) => { if (p.cat) acc[p.cat] = (acc[p.cat] || 0) + 1; return acc; }, {});
    // If previously selected category has 0 items for this recipient/budget, auto-reset to All
    if (build.cat !== 'all' && !poolCatCounts[build.cat]) build.cat = 'all';
    const catOrder = window.CATEGORIES.map(c => c.id).filter(id => id !== 'build' && id !== 'add-ons');
    const orderedCats = [...new Set([...catOrder, ...Object.keys(poolCatCounts)])].filter(c => poolCatCounts[c]);
    const list = buildCandidates();
    return bar + `<div class="build-card">
      <div class="build-card-head">
        <div>
          <h2>Choose their <em>favourites.</em></h2>
          <p class="sec-sub">Tap to add or remove (${build.items.length}/${maxItems} selected${minItems > 1 ? ` · min ${minItems}` : ''}).</p>
        </div>
        <button type="button" class="chip${build.showAll ? ' on' : ''}" data-btoggle-all>${build.showAll ? 'Showing all gifts' : 'Show all gifts'}</button>
      </div>
      <div class="build-toolbar">
        <input type="search" class="build-search" data-bsearch value="${esc(build.q)}" placeholder="Search gifts in the builder…" aria-label="Search gifts" />
        <div class="chip-row wrap">
          <button type="button" class="chip${build.cat === 'all' ? ' on' : ''}" data-bcat="all">All (${pool.length})</button>
          ${orderedCats.map(c => `<button type="button" class="chip${build.cat === c ? ' on' : ''}" data-bcat="${esc(c)}">${esc(window.CATEGORIES.find(x => x.id === c)?.name || c)} (${poolCatCounts[c]})</button>`).join('')}
        </div>
      </div>
      <div class="pick-grid">${list.map(p => {
        const on = build.items.includes(p.id);
        const oos = API && p.stock !== undefined && p.stock <= 0;
        return `<button type="button" class="pick${on ? ' on' : ''}${oos ? ' oos' : ''}" data-pick="${p.id}" aria-pressed="${on}"${oos && !on ? ' disabled' : ''}>${media(p, '', 'img', { eager: true })}<span><b>${esc(p.name)}</b><small>${oos ? 'Sold out' : fmt(p.price)}</small></span><i>${on ? '✓' : '+'}</i></button>`;
      }).join('') || `<div class="build-empty"><p class="fine">No gifts match this filter right now.</p><button type="button" class="btn-line" data-btoggle-all>Show all gifts (${P.filter(p => !p.addon).length})</button></div>`}</div>
      <div class="build-nav"><button type="button" class="btn-line" data-bstep="1">← Back</button><button type="button" class="btn btn-sage" data-bstep="3"${build.items.length >= minItems ? '' : ' disabled'}>Box &amp; note →</button></div>
    </div>`;
  }
  if (build.step === 3) {
    const noteLen = (build.note || '').length;
    return bar + `<div class="build-card">
      <h2>Wrap it <em>beautifully.</em></h2>
      <p class="eyebrow-sm">Packaging</p><div class="pack-grid">${packs.map(k => `<button type="button" class="pack${build.pack === k.id ? ' on' : ''}" data-b="pack" data-v="${esc(k.id)}">${k.img ? `<span class="pack-img">${cmsMedia(k.img, 320)}</span>` : ''}<b>${esc(k.name)}</b><small>${esc(k.line)}</small><em>${k.price ? '+' + fmt(k.price) : 'Included'}</em></button>`).join('')}</div>
      <p class="eyebrow-sm">Ribbon</p><div class="chip-row wrap">${ribbons.map(([id, n, c]) => `<button type="button" class="swatch${build.ribbon === id ? ' on' : ''}" data-b="ribbon" data-v="${esc(id)}" style="--sw:${esc(c)}" aria-label="${esc(n)} ribbon"><i></i>${esc(n)}</button>`).join('')}</div>
      <label class="note-field">Your note <small>free · handwritten · <span data-bnote-count>${noteLen}</span>/200</small><textarea data-bnote maxlength="200" rows="3" placeholder="To my favourite person…">${esc(build.note)}</textarea></label>
      <div class="chip-row wrap build-presets">${NOTE_PRESETS.map(txt => `<button type="button" class="chip" data-bpreset="${esc(txt)}">${esc(txt)}</button>`).join('')}</div>
      <label class="note-field">From<input data-bfrom maxlength="40" value="${esc(build.from)}" placeholder="Your name"></label>
      <div class="build-nav"><button type="button" class="btn-line" data-bstep="2">← Back</button><button type="button" class="btn btn-sage" data-bstep="4">Review my box →</button></div>
    </div>`;
  }
  const items = build.items.map(byId).filter(Boolean), pack = packs.find(p => p.id === build.pack) || packs[0], rib = ribbons.find(r => r[0] === build.ribbon) || ribbons[0];
  return bar + `<div class="build-card review">
    <div class="build-card-head">
      <h2>Your box, <em>all ready.</em></h2>
      <div class="build-quick-links"><button type="button" class="text-link" data-bstep="2">Edit items</button> · <button type="button" class="text-link" data-bstep="3">Edit box &amp; note</button></div>
    </div>
    <div class="review-box" style="--rb:${esc(rib?.[2] || '#6e7a4c')}"><div class="rb-lid"></div><div class="rb-items"><span class="rb-gift-cover" title="${esc(pack?.name || 'Gift box')}">${pack?.img ? cmsMedia(pack.img, 420) : '<span data-photo="arrives" data-w="420"></span>'}</span></div></div>
    <ul class="review-list">${items.map(p => `<li><span>${esc(p.name)}</span><b>${fmt(p.price)}</b></li>`).join('')}<li><span>${esc(pack?.name || '')} · ${esc(rib?.[1] || '')} ribbon</span><b>${pack?.price ? fmt(pack.price) : 'Included'}</b></li>${build.note ? `<li class="note-li">“${esc(build.note)}”${build.from ? ` — ${esc(build.from)}` : ''}</li>` : ''}</ul>
    <div class="review-qty-row">
      <span>Quantity</span>
      <div class="bp-qty"><button type="button" data-bqty="-1" aria-label="Decrease quantity">−</button><span>${build.qty}</span><button type="button" data-bqty="1" aria-label="Increase quantity">+</button></div>
    </div>
    <div class="review-total"><span>Box total${build.qty > 1 ? ` (${build.qty} × ${fmt(buildUnitPrice())})` : ''}</span><b>${fmt(buildPrice())}</b></div>
    <div class="build-nav"><button type="button" class="btn-line" data-bstep="3">← Back</button><button type="button" class="btn btn-sage" data-addbox>Add my box to bag</button></div>
  </div>`;
}
function buildSummary() {
  ensureBuildDefaults();
  const { packs, ribbons } = builderCfg();
  const items = build.items.map(byId).filter(Boolean), b = window.BUDGETS.find(x => x.id === build.budget), unit = buildUnitPrice(), total = buildPrice();
  const pack = packs.find(p => p.id === build.pack), rib = ribbons.find(r => r[0] === build.ribbon);
  const pctUsed = b?.max ? Math.min(100, unit / b.max * 100) : 0;
  const over = !!(b?.max && unit > b.max);
  const who = build.label || [...window.RECIPIENTS, ...window.WEDDING, { id: 'couple', name: 'Newlyweds' }, { id: 'pair', name: 'Couple' }, { id: 'self', name: 'Myself' }, { id: 'team', name: 'Team / clients' }, { id: 'corporate', name: 'Corporate' }, { id: 'others', name: 'Others' }].find(r => r.id === build.for)?.name || build.for;
  const budgetPill = b?.max ? `<span class="bs-pill${over ? ' over' : ''}">${over ? `${fmt(unit - b.max)} over` : `${fmt(b.max - unit)} left`}</span>` : '';
  return `<div class="bs-wrap${bsOpen ? ' is-open' : ''}">
    <button type="button" class="bs-mobile-bar" data-bs-toggle aria-expanded="${bsOpen}">
      <span class="bs-mb-left"><b>Your box${items.length ? ` (${items.length})` : ''}</b><em>${fmt(total)}</em>${budgetPill}</span>
      <span class="bs-mb-toggle">${bsOpen ? 'Hide ▴' : 'Details ▾'}</span>
      ${b?.max ? `<span class="bs-mb-meter${over ? ' over' : ''}"><i style="width:${pctUsed}%"></i></span>` : ''}
    </button>
    <div class="bs-body">
      <div class="bs-head"><p class="eyebrow-sm">Your box so far</p>${items.length ? `<button type="button" class="text-link bs-clear" data-bclear>Clear</button>` : ''}</div>
      <p class="bs-meta">${who ? `For <b>${esc(who)}</b>` : 'Choose who it’s for'}${build.occ ? ` · ${esc(window.OCCASIONS.find(o => o.id === build.occ)?.name || 'Return gifts')}` : ''}</p>
      ${items.length ? `<ul class="bs-items">${items.map(p => `<li>${media(p)}<span>${esc(p.name)}</span><b>${fmt(p.price)}</b><button type="button" class="bs-rem" data-pick="${p.id}" aria-label="Remove ${esc(p.name)}" title="Remove">×</button></li>`).join('')}</ul>` : '<p class="fine">Nothing in your box yet.</p>'}
      <div class="bs-pack"><span>${esc(pack?.name || '')} · ${esc(rib?.[1] || '')} ribbon</span><b>${pack?.price ? '+' + fmt(pack.price) : 'Free'}</b></div>
      <div class="bs-total"><span>Total${build.qty > 1 ? ` (×${build.qty})` : ''}</span><b>${fmt(total)}</b></div>
      ${b?.max ? `<div class="meter${over ? ' over' : ''}"><i style="width:${pctUsed}%"></i></div><p class="fine">${over ? `${fmt(unit - b.max)} over your ${b.name.toLowerCase()} budget` : `${fmt(b.max - unit)} left in your budget`}</p>` : ''}
    </div>
  </div>`;
}
function rerenderBuild(keepFocus = false) {
  const a = $('[data-render="builder"]'), s = $('[data-render="build-summary"]');
  const pos = keepFocus ? document.activeElement?.selectionStart : null;
  if (a) a.innerHTML = builderStep();
  if (s) s.innerHTML = buildSummary();
  hydratePh();
  if (keepFocus) {
    const inp = $('[data-bsearch]');
    if (inp) { inp.focus(); if (pos != null) inp.setSelectionRange(pos, pos); }
  }
}
function bindBuilder() {
  const root = $('.builder'); if (!root) return;
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-b]'), pick = e.target.closest('[data-pick]'), st = e.target.closest('[data-bstep]'), tab = e.target.closest('[data-bstep-tab]');
    const cat = e.target.closest('[data-bcat]'), preset = e.target.closest('[data-bpreset]'), bqty = e.target.closest('[data-bqty]');
    const { minItems, maxItems } = builderCfg();
    if (b) {
      if (b.dataset.b === 'for') build.label = '';
      if (['for', 'occ', 'budget'].includes(b.dataset.b)) { build.cat = 'all'; build.q = ''; build.showAll = false; }
      build[b.dataset.b] = build[b.dataset.b] === b.dataset.v && b.dataset.b !== 'pack' && b.dataset.b !== 'ribbon' ? '' : b.dataset.v;
      rerenderBuild(); return;
    }
    if (cat) { build.cat = cat.dataset.bcat; rerenderBuild(); return; }
    if (e.target.closest('[data-btoggle-all]')) { build.showAll = !build.showAll; if (build.showAll) { build.cat = 'all'; build.q = ''; } rerenderBuild(); return; }
    if (e.target.closest('[data-bs-toggle]')) { bsOpen = !bsOpen; const s = $('[data-render="build-summary"]'); if (s) { s.innerHTML = buildSummary(); hydratePh(); } return; }
    if (e.target.closest('[data-bclear]')) { build.items = []; bsOpen = false; if (build.step > 2) build.step = 2; rerenderBuild(); toast('Box cleared'); return; }
    if (preset) { build.note = preset.dataset.bpreset; rerenderBuild(); return; }
    if (bqty) { build.qty = Math.max(1, Math.min(20, (build.qty || 1) + Number(bqty.dataset.bqty))); rerenderBuild(); return; }
    if (pick && !pick.disabled) {
      const id = pick.dataset.pick;
      if (build.items.includes(id)) build.items = build.items.filter(x => x !== id);
      else if (build.items.length >= maxItems) { toast(`Up to ${maxItems} items fit in one box.`); return; }
      else build.items = [...build.items, id];
      rerenderBuild(); return;
    }
    if (tab && tab.classList.contains('can-go')) { build.step = +tab.dataset.bstepTab; rerenderBuild(); root.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (st && !st.disabled) {
      const next = +st.dataset.bstep;
      if (next >= 3 && build.items.length < minItems) { toast(`Please choose at least ${minItems} gift${minItems > 1 ? 's' : ''}.`); return; }
      build.step = next; rerenderBuild(); root.scrollIntoView({ behavior: 'smooth', block: 'start' }); return;
    }
    if (e.target.closest('[data-addbox]')) {
      const items = build.items.slice(), { packs } = builderCfg();
      const boxKey = addBox({ items, pack: build.pack, ribbon: build.ribbon, note: build.note, from: build.from, for: build.for, occ: build.occ, price: buildUnitPrice(), qty: build.qty || 1 }, editingBoxKey);
      editingBoxKey = null;
      build = { step: 1, for: '', label: '', occ: '', budget: '', items: [], pack: packs[0]?.id || 'keepsake', ribbon: builderCfg().ribbons[0]?.[0] || 'olive', note: '', from: '', qty: 1, cat: 'all', q: '', showAll: false };
      bsOpen = false;
      toast('Added to cart', null, null, 1000);
      location.hash = `#/checkout?box=${encodeURIComponent(boxKey)}`;
    }
  });
  root.addEventListener('input', e => {
    if (e.target.matches('[data-bnote]')) {
      build.note = e.target.value;
      const cnt = $('[data-bnote-count]'); if (cnt) cnt.textContent = String(build.note.length);
    }
    if (e.target.matches('[data-bfrom]')) build.from = e.target.value;
    if (e.target.matches('[data-bsearch]')) { build.q = e.target.value; rerenderBuild(true); }
  });
}

/* =================== CART DRAWER =================== */
const trashSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V5h6v2M7 7l1 12h8l1-12M10 11v5M14 11v5"/></svg>';
const giftSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="9" width="18" height="12" rx="1"/><path d="M2 6h20v3H2zM12 6v15M12 6C10 2.5 6 3.5 7.5 6M12 6c2-3.5 6-2.5 4.5 0"/></svg>';
const sparkleSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.1 6.2L20 11.3l-5.9 2.1L12 20l-2.1-6.6L4 11.3l5.9-2.1Z"/></svg>';
function rewardsCardHtml(t) {
  const shipGoal = S.freeShippingAt ?? 1000;
  const giftGoal = S.freeGiftAt || 1499;
  const topTier = Array.isArray(S.tiers) && S.tiers.length ? [...S.tiers].sort((a, b) => b.qty - a.qty)[0] : null;
  const giftProd = byId(S.freeGiftId);
  const shipDone = t.subtotal >= shipGoal;
  const giftDone = t.freeGift;
  const tierDone = topTier ? t.giftCount >= topTier.qty : false;
  const shipLeft = Math.max(0, shipGoal - t.subtotal);
  const giftLeft = Math.max(0, giftGoal - t.subtotal);
  const tierLeft = topTier ? Math.max(0, topTier.qty - t.giftCount) : 0;

  let rewardMsg = 'Congratulations! You qualify for <b>FREE delivery</b>.';
  if (!shipDone) rewardMsg = `Add <b>${fmt(shipLeft)}</b> more to get <b>FREE delivery</b>.`;
  else if (!giftDone) rewardMsg = `Congratulations! You qualify for <b>FREE delivery</b>. Add <b>${fmt(giftLeft)}</b> more for a free <b>Surprise Gift</b>!`;
  else if (topTier && !tierDone) rewardMsg = `Congratulations! You qualify for <b>FREE delivery</b>. Add <b>${tierLeft}</b> more gift${tierLeft > 1 ? 's' : ''} for <b>${topTier.off}% off</b>!`;

  let fillPct = 0;
  if (!shipDone) fillPct = Math.min(1, t.subtotal / shipGoal) * 16.67;
  else if (!giftDone) fillPct = 16.67 + Math.min(1, Math.max(0, (t.subtotal - shipGoal) / Math.max(1, giftGoal - shipGoal))) * 33.33;
  else if (topTier && !tierDone) fillPct = 50 + Math.min(1, t.giftCount / topTier.qty) * 33.33;
  else fillPct = 100;

  return `
    <div class="bp-rewards">
      <p class="bp-rewards__title">A little more, a little lovelier ♡</p>
      <p class="bp-rewards__msg">${rewardMsg}</p>
      <div class="bp-rewards__track"><i class="bp-rewards__fill" style="width:${fillPct.toFixed(1)}%"></i></div>
      <div class="bp-rewards__steps">
        <div class="bp-step${shipDone ? ' is-done' : ''}">
          <span class="bp-step__icon">${heartSvg}</span>
          <b>${fmt(shipGoal)}</b>
          <small>Free Shipping</small>
        </div>
        <div class="bp-step${giftDone ? ' is-done' : ''}">
          <span class="bp-step__icon">${giftSvg}</span>
          <b>${fmt(giftGoal)}</b>
          <small>Free Gift${giftProd ? `<br>Worth ${fmt(giftProd.mrp || giftProd.price)}` : ''}</small>
        </div>
        ${topTier ? `<div class="bp-step${tierDone ? ' is-done' : ''}">
          <span class="bp-step__icon">${sparkleSvg}</span>
          <b>${topTier.qty} Gifts</b>
          <small>${topTier.off}% Off<br>Auto-applied</small>
        </div>` : ''}
      </div>
    </div>`;
}
function renderCartDrawer() {
  const el = $('[data-render="cart-drawer"]'); if (!el) return;
  const foot = $('[data-render="cart-footer"]');
  const t = totals();
  if (!t.ls.length) {
    el.innerHTML = `<div class="cart-empty bp-cart-empty"><h3>Your cart is empty</h3><p>Add something lovely to get started.</p><a class="bp-checkout-btn" href="#/shop" data-close>Continue shopping</a><a class="bp-empty-link" href="#/build" data-close>Create a custom gift box</a></div>`;
    if (foot) { foot.hidden = true; foot.innerHTML = ''; }
    return;
  }
  const afterDisc = t.subtotal - t.discount;
  const giftProd = byId(S.freeGiftId);
  const addons = P.filter(p => p.addon && !state.cart.some(l => l.id === p.id));
  const mrpSaved = Math.max(0, t.mrpTotal - t.subtotal + t.discount);

  el.innerHTML = `
    ${rewardsCardHtml(t)}

    <div class="bp-cart-cols"><span>PRODUCT</span><span>TOTAL</span></div>
    <ul class="bp-cart-lines">${t.ls.map(l => `<li>
      <${l.p ? `a href="#/product/${l.id}" data-close` : 'span'} class="bp-cl-img">${l.p ? media(l.p) : `<span data-photo="arrives" data-w="200"></span>`}</${l.p ? 'a' : 'span'}>
      <div class="bp-cl-info">
        <div class="bp-cl-head">
          <${l.p ? `a href="#/product/${l.id}" data-close` : 'span'} class="bp-cl-title">${esc(l.title)}</${l.p ? 'a' : 'span'}>
          <b class="bp-cl-total">${fmt(l.unit * l.qty)}</b>
        </div>
        <p class="bp-cl-unit">${fmt(l.unit)}</p>
        ${l.type === 'box' ? `<small>${l.items.map(i => byId(i)?.name).filter(Boolean).join(', ')} · ${esc(builderCfg().packs.find(p => p.id === l.pack)?.name || l.pack)}</small><small class="cl-giftcard">Free gift card included</small>` : ''}
        ${l.p?.cat === 'hampers' ? `<small class="cl-giftcard">Free gift card included</small>` : ''}
        ${l.wrap ? `<small>Gift wrap (+${fmt(S.giftWrapFee)})</small>` : ''}
        ${l.note ? `<small class="cl-note">Note: “${esc(l.note)}”</small>` : ''}
        <div class="bp-cl-actions">
          <div class="bp-qty"><button type="button" data-qty="${l.key}" data-d="-1" aria-label="Decrease quantity">−</button><span>${l.qty}</span><button type="button" data-qty="${l.key}" data-d="1" aria-label="Increase quantity">+</button></div>
          <button type="button" class="bp-trash" data-remove="${l.key}" aria-label="Remove ${esc(l.title)}">${trashSvg}</button>
        </div>
      </div>
    </li>`).join('')}
    ${t.freeGift && giftProd ? `<li class="bp-free-line"><span class="bp-cl-img">${media(giftProd)}</span><div class="bp-cl-info"><div class="bp-cl-head"><span class="bp-cl-title">${esc(giftProd.name)}</span><b class="bp-cl-free">FREE</b></div><small>Unlocked free gift ♡</small></div></li>` : ''}</ul>

    ${addons.length ? `<div class="bp-upsell"><p class="bp-upsell__label">Add a little extra</p><div class="bp-upsell__row">${addons.map(p => `<button type="button" class="bp-upsell__item" data-add-inline="${p.id}">${media(p)}<span>${esc(p.name)}<b>+ ${fmt(p.price)}</b></span></button>`).join('')}</div></div>` : ''}

    <details class="bp-coupon-details"${state.coupon || t.couponMsg ? ' open' : ''}>
      <summary>Have a coupon code?<i>+</i></summary>
      <form class="coupon" data-form="coupon"><input name="code" placeholder="Coupon code" value="${esc(state.coupon)}" aria-label="Coupon code"><button class="btn-line sm">${state.coupon ? 'Change' : 'Apply'}</button></form>
      ${t.couponMsg ? `<p class="fine warn">${t.couponMsg}</p>` : ''}
    </details>`;

  if (foot) {
    foot.hidden = false;
    foot.innerHTML = `
      <div class="bp-sum-extra">
        <p><span>Product subtotal</span><b>${fmt(t.subtotal)}</b></p>
        ${t.discount ? `<p class="save"><span>${esc(t.discountLabel)}</span><b>− ${fmt(t.discount)}</b></p>` : ''}
        ${t.wrap ? `<p><span>Gift wrap</span><b>${fmt(t.wrap)}</b></p>` : ''}
        <p><span>Delivery charge</span><b>${t.shipping ? fmt(t.shipping) : 'FREE'}</b></p>
      </div>
      <div class="bp-est-row"><span>Total</span><b>${fmt(t.total)}</b></div>
      ${mrpSaved > 0 ? `<p class="bp-save-pill">You save ${fmt(mrpSaved)} on this order ♡</p>` : ''}
      <p class="bp-tax-note">Taxes included. Discounts and <a href="#/shipping" data-close>shipping</a> calculated at checkout.</p>
      <a class="bp-checkout-btn" href="#/checkout" data-close>Check out</a>`;
  }
  hydratePh(el);
}

/* =================== CHECKOUT =================== */
function viewCheckout(q = new URLSearchParams()) {
  const boxKey = q?.get?.('box') || '';
  const activeCart = boxKey ? state.cart.filter(x => x.key === boxKey) : state.cart;
  const t = totals(activeCart);
  if (!t.ls.length) return boxKey
    ? `<section class="page-head slim co-head"><a class="icon-btn co-close" href="#/shop" aria-label="Continue shopping" title="Shop more products"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></a><p class="eyebrow">Gift box checkout</p><h1>Your box is <em>empty.</em></h1><p class="sec-sub">Add a few favourites to make it special.</p><div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;"><a class="btn btn-sage" href="#/build">Create a gift box</a><a class="btn-line" href="#/shop">Shop gifts</a></div></section>`
    : `<section class="page-head"><p class="eyebrow">Checkout</p><h1>Your bag is <em>empty.</em></h1><p class="sec-sub">Find something lovely first.</p><a class="btn btn-sage" href="#/shop">Shop gifts</a></section>`;
  const f = state.form || {};
  const boxLines = t.ls.filter(l => l.type === 'box');
  const regLines = t.ls.filter(l => l.type !== 'box');
  const giftProd = byId(S.freeGiftId);
  const mrpSaved = Math.max(0, t.mrpTotal - t.subtotal + t.discount);
  return `<section class="page-head slim co-head"><a class="icon-btn co-close" href="#/shop" aria-label="Continue shopping" title="Shop more products"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></a><nav class="crumbs"><a href="#/">Home</a><span>/</span>${boxKey ? '<a href="#/build">Create your own</a><span>/</span>' : ''}<b>${boxKey ? 'Gift box checkout' : 'Checkout'}</b></nav><h1>${boxKey ? 'Your box, <em>almost there.</em>' : 'Almost <em>there.</em>'}</h1>${state.user ? `<p class="co-user">Signed in as <b>${esc(state.user.email)}</b></p>` : `<p class="co-user"><a class="text-link" href="#/account?next=checkout">Sign in for a faster checkout</a></p>`}</section>
  <section class="checkout">
    <form class="co-form" data-form="checkout" novalidate>
      <fieldset><legend><b>1</b> Your details</legend>
        <div class="row2"><label>Full name<input name="name" required autocomplete="name" value="${esc(f.name)}"></label><label>WhatsApp number<input name="phone" required inputmode="tel" autocomplete="tel" placeholder="10-digit mobile" value="${esc(f.phone)}"></label></div>
        <label>Email <small>optional</small><input name="email" type="email" autocomplete="email" value="${esc(f.email)}"></label>
      </fieldset>
      <fieldset><legend><b>2</b> Delivery address</legend>
        <label class="check inline"><input type="checkbox" name="isGift"${f.isGift ? ' checked' : ''}><span>This is a gift — deliver to someone else</span></label>
        <div class="row2 gift-only"${f.isGift ? '' : ' hidden'}><label>Recipient’s name<input name="rname" value="${esc(f.rname)}"></label><label>Recipient’s phone<input name="rphone" inputmode="tel" value="${esc(f.rphone)}"></label></div>
        <label>Address<textarea name="address" required rows="2" autocomplete="street-address">${esc(f.address)}</textarea></label>
        <div class="row3"><label>City<input name="city" required autocomplete="address-level2" value="${esc(f.city)}"></label><label>State<input name="state" required autocomplete="address-level1" value="${esc(f.state)}"></label><label>Pincode<input name="pin" required inputmode="numeric" maxlength="6" autocomplete="postal-code" value="${esc(f.pin)}"></label></div>
        <label>Deliver by <small>optional — for birthdays & surprises</small><input name="date" type="date" value="${esc(f.date)}"></label>
      </fieldset>
      <fieldset><legend><b>3</b> Payment</legend>
        ${[
          ...(API && S.razorpayEnabled ? [['razorpay', 'Pay online (Razorpay)', 'UPI, cards, net banking & wallets — instant confirmation']] : []),
          ['upi', 'UPI on WhatsApp', 'We’ll send a UPI request or QR on WhatsApp'],
          ['card', 'Card / net banking link', 'We’ll send a secure payment link'],
          ['cod', 'Cash on delivery', 'Pay when it arrives']
        ].map(([v, n, d]) => {
          const defPay = (API && S.razorpayEnabled) ? 'razorpay' : 'upi';
          const checked = (f.pay || defPay) === v;
          return `<label class="pay"><input type="radio" name="pay" value="${v}"${checked ? ' checked' : ''}><span><b>${n}</b><small>${d}</small></span></label>`;
        }).join('')}
        ${qrBlockHtml({ compact: true })}
      </fieldset>
      <label class="note-field">Anything else? <small>optional</small><textarea name="extra" rows="2" placeholder="Colour preference, surprise instructions…">${esc(f.extra)}</textarea></label>
      <p class="form-error" data-error hidden></p>
      <button class="btn btn-sage full big" type="submit" data-co-submit>${(API && S.razorpayEnabled && (f.pay || 'razorpay') === 'razorpay') ? `Pay securely with Razorpay · ${fmt(t.total)}` : `<svg viewBox="0 0 32 32" class="wa-ico"><path d="M16 4a12 12 0 0 0-10.3 18.1L4 28l6.1-1.6A12 12 0 1 0 16 4Z"/></svg> Place order on WhatsApp · ${fmt(t.total)}`}</button>
      <p class="fine center" data-co-hint>${(API && S.razorpayEnabled && (f.pay || 'razorpay') === 'razorpay') ? 'You’ll complete your payment securely in Razorpay. ' : 'Your order opens in WhatsApp with everything filled in. Send it, and we’ll confirm stock, delivery and payment. '}By placing it you agree to our <a href="#/terms">Terms</a>, <a href="#/returns">Returns</a> and <a href="#/privacy">Privacy</a> policies.</p>
    </form>
    <aside class="co-summary">
      <p class="eyebrow-sm">${boxKey ? 'Order summary · Custom gift box' : 'Order summary'}</p>
      <ul class="co-items-list">${boxLines.map(l => {
        const { packs, ribbons } = builderCfg();
        const pack = packs.find(pk => pk.id === l.pack);
        const rib = ribbons.find(r => r[0] === l.ribbon);
        const boxItems = groupedBoxItems(l);
        return `${boxItems.map(({ p, qty: iq }) => `<li>
            <span class="cl-img">${media(p)}<i>${iq}</i></span>
            <span class="co-li-info">
              <span class="co-li-title">${esc(p.name)}</span>
              <span class="co-li-actions">
                <span class="bp-qty"><button type="button" data-box-qty="${l.key}" data-pid="${p.id}" data-d="-1" aria-label="Decrease ${esc(p.name)} quantity">−</button><span>${iq}</span><button type="button" data-box-qty="${l.key}" data-pid="${p.id}" data-d="1" aria-label="Increase ${esc(p.name)} quantity">+</button></span>
                <button type="button" class="bp-trash" data-box-rem="${l.key}" data-pid="${p.id}" aria-label="Remove ${esc(p.name)}">${trashSvg}</button>
              </span>
            </span>
            <b>${fmt(p.price * iq * l.qty)}</b>
          </li>`).join('')}
          <li class="co-pack-row">
            <span class="cl-img">${pack?.img ? cmsMedia(pack.img, 200) : '<span data-photo="arrives" data-w="200"></span>'}<i>${l.qty}</i></span>
            <span class="co-li-info">
              <span class="co-li-title">${esc(pack?.name || 'Gift box')}${rib ? ` · ${esc(rib[1])} ribbon` : ''}</span>
              <small>Free gift card included${l.note ? ` · “${esc(l.note)}”` : ''}</small>
              <button type="button" class="text-link co-edit-link" data-edit-box="${l.key}">+ Add / edit items</button>
            </span>
            <b>${pack?.price ? fmt(pack.price * l.qty) : 'Included'}</b>
          </li>`;
      }).join('')}${regLines.map(l => `<li>
          <span class="cl-img">${media(l.p)}<i>${l.qty}</i></span>
          <span class="co-li-info">
            <span class="co-li-title">${esc(l.title)}</span>
            ${l.p?.cat === 'hampers' ? '<small>Free gift card included</small>' : ''}
            ${l.wrap ? `<small>Gift wrap (+${fmt(S.giftWrapFee)})</small>` : ''}
            ${l.note ? `<small>Note: “${esc(l.note)}”</small>` : ''}
            <span class="co-li-actions">
              <span class="bp-qty"><button type="button" data-qty="${l.key}" data-d="-1" aria-label="Decrease quantity">−</button><span>${l.qty}</span><button type="button" data-qty="${l.key}" data-d="1" aria-label="Increase quantity">+</button></span>
              <button type="button" class="bp-trash" data-remove="${l.key}" aria-label="Remove ${esc(l.title)}">${trashSvg}</button>
            </span>
          </span>
          <b>${fmt(l.unit * l.qty)}</b>
        </li>`).join('')}${t.freeGift && giftProd ? `<li><span class="cl-img">${media(giftProd)}</span><span class="co-li-info"><span class="co-li-title">${esc(giftProd.name)}</span><small>Free gift</small></span><b>FREE</b></li>` : ''}</ul>
      <form class="coupon" data-form="coupon"><input name="code" placeholder="Coupon code" value="${esc(state.coupon)}" aria-label="Coupon code"><button class="btn-line sm">${state.coupon ? 'Change' : 'Apply'}</button></form>
      ${t.couponMsg ? `<p class="fine warn">${t.couponMsg}</p>` : ''}
      <div class="sum">
        <p><span>Product subtotal</span><b>${fmt(t.subtotal)}</b></p>
        ${t.discount ? `<p class="save"><span>${esc(t.discountLabel)}</span><b>− ${fmt(t.discount)}</b></p>` : ''}
        ${t.wrap ? `<p><span>Gift wrap</span><b>${fmt(t.wrap)}</b></p>` : ''}
        <p><span>Delivery charge</span><b>${t.shipping ? fmt(t.shipping) : 'FREE'}</b></p>
        <p class="sum-total"><span>Total</span><b>${fmt(t.total)}</b></p>
      </div>
      ${mrpSaved > 0 ? `<p class="bp-save-pill co-save-pill">You save ${fmt(mrpSaved)} on this order ♡</p>` : ''}
      <p class="fine" style="margin:8px 0 0;">${t.subtotal >= (S.freeShippingAt ?? 1000) ? 'Congratulations! You qualify for FREE delivery.' : `Add ${fmt(Math.max(0, (S.freeShippingAt ?? 1000) - t.subtotal))} more to get FREE delivery.`}</p>
      ${!t.freeGift && Number.isFinite(S.freeGiftAt) && S.freeGiftAt > 0 ? `<p class="fine" style="margin:4px 0 0;">Add ${fmt(Math.max(0, S.freeGiftAt - t.subtotal))} more for a FREE gift.</p>` : ''}
      <ul class="pdp-perks"><li>✧ Free handwritten note</li><li>✧ Packed by hand</li><li>✧ Order confirmed personally on WhatsApp</li></ul>
    </aside>
  </section>`;
}
function finishCheckoutCart(onlyKey = '') {
  state.cart = onlyKey ? state.cart.filter(x => x.key !== onlyKey) : [];
  if (!onlyKey || onlyKey === editingBoxKey) editingBoxKey = null;
  state.coupon = '';
  synced = JSON.stringify([state.cart, state.wish, state.coupon]);
  save(); updateCounts(); renderCartDrawer();
}
function bindCheckout(boxKey = '') {
  const form = $('[data-form="checkout"]'); if (!form) return;
  const activeCart = () => boxKey ? state.cart.filter(x => x.key === boxKey) : state.cart;
  const keep = () => { state.form = Object.fromEntries(new FormData(form)); state.form.isGift = form.isGift.checked; save(); };
  const syncPayBtn = () => {
    const btn = $('[data-co-submit]', form), hint = $('[data-co-hint]', form), t = totals(activeCart());
    const isRzp = API && S.razorpayEnabled && (form.pay?.value === 'razorpay');
    if (btn && !btn.disabled) {
      btn.innerHTML = isRzp
        ? `Pay securely with Razorpay · ${fmt(t.total)}`
        : `<svg viewBox="0 0 32 32" class="wa-ico"><path d="M16 4a12 12 0 0 0-10.3 18.1L4 28l6.1-1.6A12 12 0 1 0 16 4Z"/></svg> Place order on WhatsApp · ${fmt(t.total)}`;
    }
    if (hint) {
      hint.innerHTML = (isRzp ? 'You’ll complete your payment securely in Razorpay. ' : 'Your order opens in WhatsApp with everything filled in. Send it, and we’ll confirm stock, delivery and payment. ') +
        'By placing it you agree to our <a href="#/terms">Terms</a>, <a href="#/returns">Returns</a> and <a href="#/privacy">Privacy</a> policies.';
    }
  };
  form.addEventListener('input', () => { keep(); syncPayBtn(); });
  form.isGift.addEventListener('change', () => { $('.gift-only').hidden = !form.isGift.checked; });
  form.addEventListener('submit', e => {
    e.preventDefault(); keep();
    const f = state.form, err = $('[data-error]');
    const phone = (f.phone || '').replace(/\D/g, '').slice(-10);
    const problems = [];
    if (!f.name?.trim()) problems.push('your name');
    if (phone.length !== 10) problems.push('a 10-digit WhatsApp number');
    if (!f.address?.trim() || !f.city?.trim() || !f.state?.trim()) problems.push('the full address');
    if (!/^[1-9]\d{5}$/.test(f.pin || '')) problems.push('a 6-digit pincode');
    if (problems.length) { err.hidden = false; err.textContent = 'Please add ' + problems.join(', ') + '.'; err.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    err.hidden = true;
    if (API && S.razorpayEnabled && f.pay === 'razorpay') return placeRazorpayOrder(f, err, form, boxKey);
    if (API) return placeOrder(f, err, form, boxKey);
    const t = totals(activeCart()), id = 'HBH-' + Date.now().toString(36).slice(-5).toUpperCase();
    const pay = { upi: 'UPI', card: 'Card / net banking link', cod: 'Cash on delivery' }[f.pay || 'upi'];
    const itemLines = t.ls.map(l => `• ${l.title} × ${l.qty} — ${fmt(l.unit * l.qty)}` +
      (l.type === 'box' ? `\n   (${l.items.map(i => byId(i)?.name).join(', ')}; ${builderCfg().packs.find(p => p.id === l.pack)?.name || l.pack}, ${l.ribbon} ribbon${l.note ? `; gift card note: "${l.note}"` : ''})` : '') +
      ((l.type === 'box' || l.p?.cat === 'hampers') ? ' · Free gift card included' : '') +
      (l.wrap ? ' + gift wrap' : '') + (l.note && l.type !== 'box' ? `\n   Gift card note: "${l.note}"` : '')).join('\n');
    const msg = `Hi Harsha! I'd like to place an order ♡\n\nOrder ${id}\n${itemLines}${t.freeGift ? '\n• Free satin scrunchie set' : ''}\n\nSubtotal: ${fmt(t.subtotal)}${t.discount ? `\nDiscount (${t.discountLabel}): −${fmt(t.discount)}` : ''}${t.wrap ? `\nGift wrap: ${fmt(t.wrap)}` : ''}\nShipping: ${t.shipping ? fmt(t.shipping) : 'Free'}\nTotal: ${fmt(t.total)}\nPayment: ${pay}\n\nName: ${f.name}\nPhone: ${phone}${f.email ? `\nEmail: ${f.email}` : ''}${f.isGift ? `\nGift for: ${f.rname || '-'} ${f.rphone || ''}` : ''}\nAddress: ${f.address}, ${f.city}, ${f.state} ${f.pin}${f.date ? `\nDeliver by: ${f.date}` : ''}${f.extra ? `\nNotes: ${f.extra}` : ''}`;
    state.lastOrder = { id, total: t.total, msg, name: f.name.split(' ')[0], at: Date.now(), items: t.ls.reduce((n, l) => n + l.qty, 0) };
    state.orders = [state.lastOrder, ...(state.orders || [])].slice(0, 20);
    finishCheckoutCart(boxKey);
    window.open(waLink(msg), '_blank', 'noopener');
    location.hash = '#/order';
  });
}
function loadRazorpayScript() {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Could not load Razorpay checkout.'));
    document.head.appendChild(s);
  });
}
async function placeRazorpayOrder(f, err, form, boxKey = '') {
  const btn = form.querySelector('[type="submit"]');
  const origHtml = btn ? btn.innerHTML : '';
  if (btn) { btn.disabled = true; btn.textContent = 'Opening Razorpay…'; }
  const stop = msg => {
    if (btn) { btn.disabled = false; btn.innerHTML = origHtml; }
    err.hidden = false; err.textContent = msg; err.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  try { await loadRazorpayScript(); }
  catch (e) { return stop(e.message || 'Could not load Razorpay. Please try again.'); }
  const cartToBuy = boxKey ? state.cart.filter(x => x.key === boxKey) : state.cart;
  let r;
  try { r = await api('/payments/razorpay/order', { cart: cartToBuy, coupon: state.coupon, customer: f }); }
  catch { return stop('We couldn’t reach the shop just now. Please check your connection and try again.'); }
  if (!r.ok) {
    if (r.status === 409) (r.data.stock || []).forEach(x => { const p = byId(x.id); if (p) p.stock = x.available; });
    return stop(r.data.error || 'Something went wrong. Please try again.');
  }
  const o = r.data.order, rzp = r.data.razorpay;
  let settled = false;
  const rz = new window.Razorpay({
    key: rzp.keyId,
    amount: rzp.amount,
    currency: rzp.currency || 'INR',
    name: rzp.name || 'Handpicked by Harsha',
    description: `Order ${o.id}`,
    order_id: rzp.orderId,
    prefill: {
      name: f.name || '',
      email: f.email || '',
      contact: (f.phone || '').replace(/\D/g, '').slice(-10)
    },
    theme: { color: '#740E12' },
    handler: async resp => {
      settled = true;
      if (btn) btn.textContent = 'Confirming payment…';
      const vr = await api('/payments/razorpay/verify', {
        orderId: o.id,
        accessToken: o.token,
        razorpay_order_id: resp.razorpay_order_id,
        razorpay_payment_id: resp.razorpay_payment_id,
        razorpay_signature: resp.razorpay_signature
      }).catch(() => null);
      if (!vr?.ok) return stop(vr?.data?.error || 'Payment verification failed. Please contact Harsha with your payment ID.');
      const verified = vr.data.order;
      state.lastOrder = { id: verified.id, token: verified.token || o.token, total: verified.total, msg: verified.message, name: f.name.split(' ')[0], at: verified.createdAt, items: verified.count, paid: true };
      state.orders = [state.lastOrder, ...(state.orders || []).filter(x => x.id !== verified.id)].slice(0, 20);
      finishCheckoutCart(boxKey);
      verified.items.forEach(i => { const p = byId(i.productId); if (p && p.stock !== undefined && i.kind === 'product') p.stock -= i.qty; });
      location.hash = '#/order';
    },
    modal: {
      ondismiss: async () => {
        if (settled) return;
        await api('/payments/razorpay/cancel', { orderId: o.id, accessToken: o.token }).catch(() => {});
        stop('Payment window closed — your bag is still saved. You can try again or choose another method.');
      }
    }
  });
  rz.on('payment.failed', async resp => {
    if (settled) return;
    settled = true;
    await api('/payments/razorpay/cancel', { orderId: o.id, accessToken: o.token }).catch(() => {});
    stop(resp?.error?.description || 'Payment failed. Please try again.');
  });
  rz.open();
}
async function placeOrder(f, err, form, boxKey = '') {
  const btn = form.querySelector('[type="submit"]'); if (btn) { btn.disabled = true; btn.dataset.label ??= btn.textContent; btn.textContent = 'Placing your order…'; }
  const win = window.open('about:blank', '_blank'); // opened now so pop-up blockers allow it
  const stop = msg => { if (win) win.close(); if (btn) { btn.disabled = false; btn.textContent = btn.dataset.label; } err.hidden = false; err.textContent = msg; err.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  const cartToBuy = boxKey ? state.cart.filter(x => x.key === boxKey) : state.cart;
  let r;
  try { r = await api('/orders', { cart: cartToBuy, coupon: state.coupon, payment: f.pay || 'upi', customer: f }); }
  catch { return stop('We couldn’t reach the shop just now. Please check your connection and try again.'); }
  if (!r.ok) {
    if (r.status === 409) (r.data.stock || []).forEach(x => { const p = byId(x.id); if (p) p.stock = x.available; });
    return stop(r.data.error || 'Something went wrong. Please try again.');
  }
  const o = r.data.order;
  state.lastOrder = { id: o.id, token: o.token, total: o.total, msg: o.message, name: f.name.split(' ')[0], at: o.createdAt, items: o.count };
  state.orders = [state.lastOrder, ...(state.orders || []).filter(x => x.id !== o.id)].slice(0, 20);
  finishCheckoutCart(boxKey);
  o.items.forEach(i => { const p = byId(i.productId); if (p && p.stock !== undefined && i.kind === 'product') p.stock -= i.qty; });
  if (win) { try { win.opener = null; win.location.href = waLink(o.message); } catch { window.open(waLink(o.message), '_blank', 'noopener'); } }
  else window.open(waLink(o.message), '_blank', 'noopener');
  location.hash = '#/order';
}
/* live status for an order: timeline, tracking, payment */
const STEPS = ['placed', 'confirmed', 'packed', 'shipped', 'delivered'];
function orderTrack(o) {
  const at = STEPS.indexOf(o.status), cancelled = o.status === 'cancelled';
  return `<div class="track">
    <div class="track-head"><b>${esc(o.statusLabel || o.status)}</b><span>${o.paymentStatus === 'paid' ? 'Payment received' : o.paymentStatus === 'refunded' ? 'Refunded' : 'Payment pending'} · ${esc(o.paymentLabel || '')}</span></div>
    ${cancelled ? '' : `<ol class="track-steps">${STEPS.map((s, i) => `<li class="${i <= at ? 'done' : ''}${i === at ? ' now' : ''}"><i></i><span>${['Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered'][i]}</span></li>`).join('')}</ol>`}
    ${o.tracking ? `<p class="track-no">Courier &amp; tracking: <b>${esc(o.tracking)}</b></p>` : ''}
    <ul class="track-log">${[...o.events].reverse().map(e => `<li><b>${esc(e.label)}</b>${e.note ? ` — ${esc(e.note)}` : ''}<small>${new Date(e.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</small></li>`).join('')}</ul>
  </div>`;
}
async function fillLiveOrder() {
  const el = $('[data-live-order]'), o = state.lastOrder; if (!el || !API || !o) return;
  const r = await api(`/orders/${encodeURIComponent(o.id)}${o.token ? '?t=' + encodeURIComponent(o.token) : ''}`).catch(() => null);
  if (r?.ok && document.body.contains(el)) el.innerHTML = orderTrack(r.data.order);
}
async function fillMyOrders() {
  const el = $('[data-my-orders]'); if (!el || !API || !state.user) return;
  const r = await api('/me/orders').catch(() => null);
  if (!r?.ok || !document.body.contains(el)) return;
  const list = r.data.orders;
  el.innerHTML = list.length ? `<ul class="acc-orders live">${list.map(o => `<li><details><summary><b>${esc(o.id)}</b><span>${new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} · ${o.count} item${o.count === 1 ? '' : 's'}</span><em>${fmt(o.total)}</em><span class="st st-${esc(o.status)}">${esc(o.statusLabel)}</span></summary>
      <div class="acc-order-body"><p class="fine">${o.items.map(i => `${esc(i.title)} × ${i.qty}`).join(' · ')}</p>${orderTrack(o)}<a class="text-link" href="${waLink(`Hi Harsha! About my order ${o.id}`)}" target="_blank" rel="noopener">Ask about this order →</a></div></details></li>`).join('')}</ul>`
    : `<p class="fine">No orders yet.</p><a class="text-link" href="#/shop">Start shopping →</a>`;
  el.closest('.acc-card')?.classList.toggle('wide', !!list.length);
}
function viewOrder() {
  const o = state.lastOrder;
  if (!o) return viewNotFound();
  return `<section class="order-done">
    <span class="done-seal">♡</span>
    <p class="eyebrow">Order ${esc(o.id)}</p>
    <h1>Thank you, <em>${esc(o.name)}.</em></h1>
    <p class="sec-sub">${o.paid ? 'Your payment is confirmed! Harsha has received your order and will pack it with love.' : 'Your order opened in WhatsApp. Press send, and Harsha will confirm stock, delivery date and payment personally — usually within a few hours.'}</p>
    ${API && o.token !== undefined ? `<div class="order-live" data-live-order><p class="fine">Loading your order status…</p></div>${state.user ? '<p class="fine">You can follow this order any time from <a class="text-link" href="#/account">your account</a>.</p>' : ''}` : ''}
    <div class="done-actions"><a class="btn btn-sage" href="${waLink(o.msg)}" target="_blank" rel="noopener">${o.paid ? 'Message Harsha on WhatsApp' : 'Open WhatsApp again'}</a><button class="btn-line" data-copy-order>Copy order details</button></div>
    ${qrBlockHtml({ compact: false })}
    <ol class="done-steps">${o.paid ? '<li><b>1</b>Payment confirmed online</li><li><b>2</b>Packed by hand with a note</li><li><b>3</b>Shipped within 48 hrs</li>' : '<li><b>1</b>Send the WhatsApp message</li><li><b>2</b>We confirm & share payment</li><li><b>3</b>Packed by hand, shipped in 48 hrs</li>'}</ol>
    <a class="text-link" href="#/shop">Continue shopping →</a>
  </section>`;
}


/* =================== ACCOUNT: Google sign-in, email sign-in, logout =================== */
/* Everything is kept in this browser only (there is no server). Google sign-in needs a
   Client ID in js/data.js → STORE.googleClientId; see README. */
const gsiId = () => (window.STORE.googleClientId || '').trim();
const G_LOGO = '<svg class="g-logo" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.8 6.1C12.3 13.6 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.4 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.8-6.1C1 16.6 0 20.2 0 24s1 7.4 2.6 10.7l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.4 0-11.7-4.1-13.6-9.9l-7.8 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';
function decodeJwt(t) {
  try { const b = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); return JSON.parse(decodeURIComponent([...atob(b)].map(c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''))); } catch { return null; }
}
function signIn(user, server) {
  if (server) setUser(server); else {
    state.user = { ...user, since: Date.now() };
    const f = state.form || {};
    state.form = { ...f, name: f.name || user.name, email: f.email || user.email, phone: f.phone || user.phone || '' };
  }
  save(); updateAccount(); renderMenu();
  if (server) loadAccount();
  toast(`Welcome, ${(state.user.name || '').split(' ')[0]} ♡`);
  const next = sessionStorage.getItem('hbh-next'); sessionStorage.removeItem('hbh-next');
  if (next) location.hash = '#/' + next; else render();
}
function signOut() {
  const wasGoogle = state.user?.provider === 'google';
  state.user = null; synced = ''; save();
  if (API) api('/auth/logout', {}).catch(() => {});
  if (wasGoogle) try { google.accounts.id.disableAutoSelect(); } catch {}
  updateAccount(); renderMenu(); closeAll();
  toast('You’re logged out. See you soon ♡');
  if (route().path === '/account') render(); else location.hash = '#/account';
}
function onGoogleCredential(resp) {
  if (API) {
    api('/auth/google', { credential: resp?.credential || '' }).then(r => r.ok ? signIn(null, r.data.user) : toast(r.data.error || 'Google sign-in didn’t work. Please try again.'))
      .catch(() => toast('Google sign-in didn’t work. Please try again.'));
    return;
  }
  const p = decodeJwt(resp?.credential || '');
  if (!p?.email) { toast('Google sign-in didn’t work. Please try again.'); return; }
  signIn({ provider: 'google', name: p.name || p.email.split('@')[0], email: p.email, picture: p.picture || '' });
}
let gsiLoading = null;
function loadGsi() {
  gsiLoading ??= new Promise((ok, fail) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = ok; s.onerror = fail; document.head.append(s); });
  return gsiLoading;
}
function mountGoogleButton() {
  const el = $('#gsi-btn'); if (!el || !gsiId()) return;
  loadGsi().then(() => {
    if (!window.google?.accounts?.id || !document.body.contains(el)) return;
    if (!mountGoogleButton.ready) { google.accounts.id.initialize({ client_id: gsiId(), callback: onGoogleCredential, auto_select: false, cancel_on_tap_outside: true }); mountGoogleButton.ready = true; }
    el.innerHTML = '';
    google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', shape: 'rectangular', text: 'continue_with', logo_alignment: 'center', width: Math.min(360, el.clientWidth || 320) });
  }).catch(() => { el.innerHTML = '<p class="fine warn">Couldn’t reach Google. Check your connection and try again.</p>'; });
}
const avatar = (u, cls = '') => u.picture ? `<img class="${cls}" src="${esc(u.picture)}" alt="" referrerpolicy="no-referrer">` : `<span class="${cls} av-initial">${esc((u.name || '?').trim()[0].toUpperCase())}</span>`;
function updateAccount() {
  const u = state.user;
  $$('[data-account]').forEach(a => {
    a.classList.toggle('signed-in', !!u);
    a.setAttribute('aria-label', u ? `My account (${u.name})` : 'Sign in');
    const slot = a.querySelector('.acc-slot'); if (slot) slot.innerHTML = u ? avatar(u, 'acc-av') : '';
    const lbl = a.querySelector('.acc-label'); if (lbl) lbl.textContent = u ? 'Account' : 'Sign in';
  });
}
function viewAccount(q) {
  const next = q.get('next'); if (next) sessionStorage.setItem('hbh-next', next);
  const u = state.user;
  if (!u) return `<section class="account">
    <div class="auth-card">
      <p class="eyebrow">Your account</p>
      <h1>Welcome <em>in.</em></h1>
      <p class="sec-sub">Sign in to keep your details, wishlist and orders together for a quicker checkout.</p>
      ${gsiId() ? `<div id="gsi-btn" class="gsi-btn"></div>` : `<button class="g-btn" type="button" data-g-missing>${G_LOGO}<span>Continue with Google</span></button>`}
      <div class="or"><span>or</span></div>
      <form class="login-form" data-form="login" novalidate>
        ${API ? `<label>Email<input name="email" type="email" autocomplete="email" required></label>
        <label>Password <small>at least 8 characters</small><input name="password" type="password" autocomplete="current-password" minlength="8" required></label>
        <label>Your name <small>new here? we’ll make your account</small><input name="name" autocomplete="name"></label>
        <label>WhatsApp number <small>optional</small><input name="phone" inputmode="tel" autocomplete="tel" placeholder="10-digit mobile"></label>` : `<label>Your name<input name="name" autocomplete="name" required></label>
        <label>Email<input name="email" type="email" autocomplete="email" required></label>
        <label>WhatsApp number <small>optional</small><input name="phone" inputmode="tel" autocomplete="tel" placeholder="10-digit mobile"></label>`}
        <p class="form-error" data-login-error hidden></p>
        <button class="btn btn-dark full" type="submit">Continue with email</button>
      </form>
      <p class="fine">${API ? 'Already have an account? Just your email and password. <button type="button" class="link-btn" data-forgot>Forgot your password?</button>' : 'Your details stay on this device and are only used to fill in your orders.'}</p>
    </div>
  </section>`;
  const f = state.form || {}, orders = state.orders || [];
  return `<section class="account">
    <div class="acc-head">
      ${avatar(u, 'acc-big')}
      <div><p class="eyebrow">Your account</p><h1>Hello, <em>${esc(u.name.split(' ')[0])}.</em></h1>
      <p class="acc-meta">${esc(u.email)} · <span class="acc-prov">${u.provider === 'google' ? `${G_LOGO} Signed in with Google` : 'Signed in with email'}</span></p></div>
    </div>
    <div class="acc-grid">
      <div class="acc-card${orders.length ? ' wide' : ''}"><h3>Your orders</h3>${API ? '<div data-my-orders><p class="fine">Loading your orders…</p></div>' : orders.length ? `<ul class="acc-orders">${orders.map(o => `<li><b>${esc(o.id)}</b><span>${new Date(o.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}${o.items ? ` · ${o.items} item${o.items > 1 ? 's' : ''}` : ''}</span><em>${fmt(o.total)}</em><a class="text-link" href="${waLink(o.msg)}" target="_blank" rel="noopener">WhatsApp</a></li>`).join('')}</ul>` : `<p class="fine">No orders yet.</p><a class="text-link" href="#/shop">Start shopping →</a>`}</div>
      <div class="acc-card"><h3>Saved details</h3><p>${esc(f.name || u.name)}<br>${f.phone ? esc(f.phone) + '<br>' : ''}${esc(f.email || u.email)}</p>${f.address ? `<p class="fine">${esc(f.address)}, ${esc(f.city || '')} ${esc(f.pin || '')}</p>` : '<p class="fine">Your address is saved after your first checkout.</p>'}</div>
      <div class="acc-card"><h3>Wishlist</h3><p>${state.wish.length} saved piece${state.wish.length === 1 ? '' : 's'}</p><a class="text-link" href="#/wishlist">View wishlist →</a></div>
      <div class="acc-card"><h3>Need help?</h3><p class="fine">Harsha replies personally on WhatsApp.</p><a class="text-link" data-wa="Hi Harsha! I have a question about my order." target="_blank" rel="noopener">Chat with us →</a></div>
    </div>
    <div class="center"><button class="btn btn-dark" data-logout>Log out</button></div>
  </section>`;
}

/* =================== OTHER PAGES =================== */
function viewWishlist() {
  const list = state.wish.map(byId).filter(Boolean);
  return `<section class="page-head"><p class="eyebrow">Saved with love</p><h1>Your <em>wishlist.</em></h1></section>
  <section class="section">${list.length ? `<div class="wish-actions"><button class="btn btn-sage" data-wish-all>Move all to bag</button><a class="btn-line" data-wa="Hi Harsha! Here’s my wishlist: ${list.map(p => p.name).join(', ')}" target="_blank" rel="noopener">Share on WhatsApp</a></div><div class="grid">${list.map(card).join('')}</div>` :
    `<div class="empty"><span class="empty-heart">♡</span><h2>Nothing saved <em>yet.</em></h2><p>Tap the heart on anything you love and it will wait for you here.</p><a class="btn btn-sage" href="#/shop">Discover the collection</a></div>`}</section>`;
}
function viewAbout() {
  return `<section class="page-head"><p class="eyebrow">The heart behind the handpicked</p><h1>Beautiful things.<br><em>Even better feelings.</em></h1></section>
  <section class="story">
    <div class="story-art"><span data-photo="story2"></span><span data-photo="hero"></span></div>
    <div class="story-copy"><p>Handpicked by Harsha began with a simple belief: the best gifts are the ones that feel like they could only be for that one person.</p><p>Every pearl, every fragrance and every ribbon here is chosen by hand. Jewellery takes centre stage, with perfumes, bags and charming little extras to make each box feel personal.</p><p>Whether it’s a tiny thank-you or a whole box of celebration, you choose the person and the budget — we add the care, the wrapping and the handwritten note.</p><p class="signature">With love, Harsha ♡</p><a class="btn btn-sage" href="#/build">Create a gift box</a></div>
  </section>
  <section class="section trust">${[['Handpicked', 'Every piece chosen by Harsha'], ['Packed by hand', 'Ribbon, tissue & a little note'], ['Made for them', 'Build any box, any budget'], ['Personal service', 'Real replies on WhatsApp']].map(([a, b]) => `<div class="trust-item"><i>✧</i><b>${a}</b><small>${b}</small></div>`).join('')}</section>`;
}
function viewCorporate() {
  return `<section class="corp-hero"><div><p class="eyebrow">A thoughtful gesture, multiplied.</p><h1>Small details.<br><em>Big appreciation.</em></h1><p class="sec-sub">Welcome a team. Thank a client. Celebrate a milestone. Wedding favours and return gifts too — coordinated, personal and beautifully packed.</p></div><span data-photo="corporate"></span></section>
  <section class="section corp-body">
    <ul class="corp-points light"><li><b>10+</b>gifts and up, custom quotes</li><li><b>Logo</b>cards & branded ribbon</li><li><b>₹299+</b>per gift, any budget</li><li><b>Pan-India</b>delivery to every address</li></ul>
    <form class="co-form corp-form" data-form="corporate">
      <h2>Tell us about your <em>gifting.</em></h2>
      <div class="row2"><label>Your name<input name="name" required></label><label>Company / event<input name="company"></label></div>
      <div class="row2"><label>Phone<input name="phone" required inputmode="tel"></label><label>Number of gifts<input name="qty" type="number" min="10" value="25" required></label></div>
      <div class="row2"><label>Budget per gift<select name="budget">${window.BUDGETS.map(b => `<option>${b.name}</option>`).join('')}</select></label><label>Needed by<input name="date" type="date"></label></div>
      <label>Occasion<select name="occ"><option>Employee onboarding</option><option>Client thank-you</option><option>Diwali / festive</option><option>Wedding favours</option><option>Return gifts</option><option>Something else</option></select></label>
      <label>Notes<textarea name="notes" rows="3" placeholder="Logo card, colours, delivery to multiple addresses…"></textarea></label>
      <button class="btn btn-sage full" type="submit">Send enquiry on WhatsApp</button>
    </form>
  </section>`;
}
function viewFaq() { return `<section class="page-head"><p class="eyebrow">A few little details</p><h1>Wondering about <em>something?</em></h1></section><section class="section faq-sec">${faqList(window.FAQS)}<div class="center"><a class="btn btn-sage" data-wa="Hi Harsha! I have a question." target="_blank" rel="noopener">Still curious? Ask on WhatsApp</a></div></section>`; }
function policyContact() {
  const S = window.STORE || {}, bits = [];
  if (S.whatsapp) bits.push(`WhatsApp +${esc(S.whatsapp)}`);
  if (S.email) bits.push(`<a href="mailto:${esc(S.email)}">${esc(S.email)}</a>`);
  if (S.instagram) bits.push(`<a href="${esc(S.instagram)}" target="_blank" rel="noopener">Instagram</a>`);
  return bits.join(' · ') || '<a href="#/contact">our contact page</a>';
}
function policyText(t) {
  const S = window.STORE || {};
  const vals = { contact: policyContact(), freeShippingAt: fmt(S.freeShippingAt ?? 799), shippingFee: fmt(S.shippingFee ?? 79),
    legalName: esc(S.legalName || S.name || 'Handpicked by Harsha'), address: S.address ? ', ' + esc(S.address) : '' };
  return esc(t).replace(/\{(\w+)\}/g, (m, k) => vals[k] ?? m);
}
function viewPolicy(id) {
  const all = window.POLICIES || [], pol = all.find(x => x.id === id);
  if (!pol) return viewNotFound();
  return `<section class="page-head"><p class="eyebrow">The fine print, kept simple</p><h1>${pol.name.replace(/ (Policy|& Conditions)$/, ' <em>$1</em>').replace(/^(Returns) & (Refund)/, '$1 &amp; $2')}</h1><p class="sec-sub">${pol.intro}</p></section>
  <section class="section policy">
    <nav class="policy-nav" aria-label="Policies">${all.map(x => `<a href="#/${x.id}"${x.id === id ? ' aria-current="page"' : ''}>${x.short}</a>`).join('')}</nav>
    <article class="policy-body">${pol.sections.map(([h, t], i) => `<h2><span>${String(i + 1).padStart(2, '0')}</span>${h}</h2><p>${policyText(t)}</p>`).join('')}
      <p class="policy-date">Last updated ${window.POLICIES_UPDATED || ''}. Questions? ${policyContact()}</p></article>
  </section>`;
}
/* ---------- forgot / reset password ---------- */
function openForgot() {
  closeCustomise(); $('#review-modal')?.remove();
  const email = $('.login-form [name=email]')?.value || '';
  const m = document.createElement('div'); m.id = 'review-modal'; m.className = 'rv-modal';
  m.innerHTML = `<div class="rv-dialog" role="dialog" aria-modal="true" aria-labelledby="fp-title"><button class="rv-x" data-review-close aria-label="Close">×</button>
    <p class="eyebrow">It happens to all of us</p><h2 id="fp-title">Forgot your <em>password?</em></h2>
    <form data-form="forgot" novalidate>
      <p class="fine" style="margin:0">Tell us the email you signed up with. Harsha will send you a one-time link on WhatsApp to set a new password.</p>
      <label>Your email<input name="email" type="email" value="${esc(email)}" required autocomplete="email"></label>
      <p class="form-error" data-forgot-error hidden></p>
      <button class="btn btn-dark full" type="submit">Ask for a reset link</button>
    </form></div>`;
  document.body.append(m); document.body.classList.add('locked');
  requestAnimationFrame(() => m.classList.add('open'));
  m.querySelector('input').focus({ preventScroll: true });
}
function sendForgot(f) {
  const email = f.email.value.trim(), err = $('[data-forgot-error]');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.hidden = false; err.textContent = 'Please add a valid email.'; return; }
  const btn = f.querySelector('[type=submit]'); btn.disabled = true;
  api('/auth/forgot', { email }).then(r => {
    if (!r.ok) { btn.disabled = false; err.hidden = false; err.textContent = r.data.error || 'That didn’t work. Please try again.'; return; }
    f.outerHTML = `<div class="fp-done"><p>${esc(r.data.message)}</p>
      <p class="fine">Want it sooner? Send Harsha a quick message too.</p>
      <a class="btn btn-sage full" data-wa="${esc(`Hi Harsha! I forgot my password. My account email is ${email}. Could you send me a reset link?`)}" target="_blank" rel="noopener">Message Harsha on WhatsApp</a></div>`;
    hydrateWa($('#review-modal'));
  }).catch(() => { btn.disabled = false; err.hidden = false; err.textContent = 'We couldn’t reach the shop. Please try again.'; });
}
function viewReset(q) {
  const token = q.get('token') || '';
  if (!API || !token) return `<section class="page-head"><p class="eyebrow">Reset password</p><h1>This link isn’t <em>complete.</em></h1><p class="sec-sub">Please open the full link Harsha sent you, or ask for a new one.</p><a class="btn btn-sage" href="#/account">Back to sign in</a></section>`;
  return `<section class="account"><div class="auth-card">
      <p class="eyebrow">Reset password</p><h1 data-reset-hello>Choose a new <em>password.</em></h1>
      <form class="login-form" data-form="reset" novalidate>
        <input type="hidden" name="token" value="${esc(token)}">
        <label>New password <small>at least 8 characters</small><input name="password" type="password" autocomplete="new-password" minlength="8" required></label>
        <label>Type it again<input name="again" type="password" autocomplete="new-password" minlength="8" required></label>
        <p class="form-error" data-reset-error hidden></p>
        <button class="btn btn-dark full" type="submit">Save and sign in</button>
      </form>
      <p class="fine">This link works once and expires 24 hours after Harsha made it. You’ll be signed out on other devices.</p>
    </div></section>`;
}
function checkResetLink(q) {
  const token = q.get('token'); if (!API || !token) return;
  api('/auth/reset?token=' + encodeURIComponent(token)).then(r => {
    const h = $('[data-reset-hello]'); if (!h) return;
    if (r.ok) { h.innerHTML = `Hi ${esc(r.data.name)}, choose a new <em>password.</em>`; return; }
    const f = $('[data-form="reset"]'); if (f) f.outerHTML = `<p class="fine">${esc(r.data.error || 'This link has expired.')}</p><button type="button" class="btn btn-sage full" data-forgot>Ask for a new link</button>`;
    $('.auth-card > p.fine:last-child')?.remove();
    h.innerHTML = 'This link has <em>expired.</em>';
  }).catch(() => {});
}
function sendReset(f) {
  const d = Object.fromEntries(new FormData(f)), err = $('[data-reset-error]');
  const bad = d.password.length < 8 ? 'Your password needs at least 8 characters.' : d.password !== d.again ? 'The two passwords don’t match.' : '';
  if (bad) { err.hidden = false; err.textContent = bad; return; }
  const btn = f.querySelector('[type=submit]'); btn.disabled = true;
  api('/auth/reset', { token: d.token, password: d.password }).then(r => {
    btn.disabled = false;
    if (!r.ok) { err.hidden = false; err.textContent = r.data.error || 'That didn’t work. Please try again.'; return; }
    sessionStorage.setItem('hbh-next', 'account'); signIn(null, r.data.user); toast('Password changed. You’re signed in ♡');
  }).catch(() => { btn.disabled = false; err.hidden = false; err.textContent = 'We couldn’t reach the shop. Please try again.'; });
}
function qrInfo() {
  const b = SEC('bio_links');
  const img = b.qrImage || S.upiQr || '';
  const upiId = b.upiId || S.upiId || '';
  const label = b.qrLabel || 'Scan to pay via UPI or connect on WhatsApp';
  const showBio = String(b.showQrOnBio ?? 'true') !== 'false';
  const showCheckout = String(b.showQrOnCheckout ?? 'true') !== 'false';
  const waNum = (b.whatsapp || S.whatsapp || '').replace(/\D/g, '');
  const waMsg = b.whatsappMsg || 'Hi Harsha! I saw your link and would love to order ♡';
  const ig = b.instagram || S.instagram || '';
  return { b, img, upiId, label, showBio, showCheckout, waNum, waMsg, ig };
}
function qrBlockHtml({ compact = false, force = false } = {}) {
  const { img, upiId, label, showCheckout } = qrInfo();
  if (!img && !upiId) return '';
  if (!force && !showCheckout) return '';
  return `<div class="qr-card${compact ? ' compact' : ''}">
    ${img ? `<img class="qr-img" src="${esc(img)}" alt="Payment & WhatsApp QR code" loading="lazy" />` : ''}
    <div class="qr-meta">
      <b>Scan QR Code</b>
      <small>${esc(label)}</small>
      ${upiId ? `<button type="button" class="code-chip qr-upi" data-copy="${esc(upiId)}">${esc(upiId)} <span>Tap to copy UPI ID</span></button>` : ''}
    </div>
  </div>`;
}
function viewBio() {
  const { b, img, upiId, label, showBio, waNum, waMsg, ig } = qrInfo();
  const waHref = `https://wa.me/${waNum}?text=${encodeURIComponent(waMsg)}`;
  const rawLinks = Array.isArray(b.links) && b.links.length ? b.links : [
    { title: 'DIY — Build Your Own Box', subtitle: 'Pick favourites, packaging & handwritten note', url: '#/build', group: 'DIY', badge: 'Popular' },
    { title: 'Cosmetics Collection', subtitle: 'Lip trios, compacts & beauty tools', url: '#/shop?cat=cosmetics', group: 'Cosmetics', badge: '' },
    { title: 'Curated Hampers', subtitle: 'Ready-to-gift boxes wrapped in satin', url: '#/shop?cat=hampers', group: 'Shop', badge: '' },
    { title: 'Jewellery Edit', subtitle: 'Pearls, pendants & everyday sparkle', url: '#/shop?cat=jewellery', group: 'Shop', badge: '' },
  ];
  const groups = ['DIY', 'Cosmetics', 'Bio', 'Shop', 'Social'];
  const orderedGroups = [...new Set([...groups, ...rawLinks.map(l => l.group || 'Links')])];
  const linkSections = orderedGroups.map(g => {
    const items = rawLinks.filter(l => (l.group || 'Links') === g && l.title && l.url);
    if (!items.length) return '';
    return `<div class="bio-group">
      <p class="eyebrow-sm">${esc(g)}</p>
      <div class="bio-list">${items.map(l => {
        const ext = /^https?:\/\//i.test(l.url);
        return `<a class="bio-link" href="${esc(l.url)}"${ext ? ' target="_blank" rel="noopener"' : ''}>
          <span><b>${esc(l.title)}${l.badge ? ` <em>${esc(l.badge)}</em>` : ''}</b>${l.subtitle ? `<small>${esc(l.subtitle)}</small>` : ''}</span>
          <i aria-hidden="true">→</i>
        </a>`;
      }).join('')}</div>
    </div>`;
  }).join('');
  return `<section class="bio-page${String(b.cleanMode ?? 'true') !== 'false' ? ' bio-clean' : ''}">
    <div class="bio-card">
      <div class="bio-head">
        ${b.profileImage ? `<span class="bio-avatar">${cmsMedia(b.profileImage, 240, 'faces')}</span>` : `<span class="bio-avatar bio-monogram">H</span>`}
        <h1>${esc(b.title || S.name || 'Handpicked by Harsha')}</h1>
        <p>${esc(b.bio || 'Curated jewellery, hampers, cosmetics & DIY gift boxes — wrapped by hand with love.')}</p>
        <div class="bio-quick-btns">
          <a class="btn btn-sage" href="${esc(waHref)}" target="_blank" rel="noopener">WhatsApp</a>
          ${ig ? `<a class="btn-line" href="${esc(ig)}" target="_blank" rel="noopener">Instagram</a>` : ''}
        </div>
      </div>
      ${linkSections}
      ${showBio && (img || upiId) ? `<div class="bio-qr-wrap">${qrBlockHtml({ force: true })}</div>` : ''}
      <p class="bio-foot">Direct links · No ads · <a href="#/">Visit full shop</a></p>
    </div>
  </section>`;
}
function viewContact() {
  const { ig, waNum } = qrInfo();
  const waHref = `https://wa.me/${waNum}?text=${encodeURIComponent('Hi Harsha!')}`;
  return `<section class="page-head"><p class="eyebrow">Come say hello</p><h1>Let’s make something <em>lovely.</em></h1><p class="sec-sub">For orders, custom boxes or anything at all — we reply personally.</p></section>
  <section class="section contact-grid">
    <a class="contact-card" href="${esc(waHref)}" target="_blank" rel="noopener"><i>✆</i><b>WhatsApp</b><small>${waNum ? '+' + esc(waNum) : 'Fastest — orders & questions'}</small></a>
    ${ig ? `<a class="contact-card" href="${esc(ig)}" target="_blank" rel="noopener"><i>◎</i><b>Instagram</b><small>New arrivals & unboxings</small></a>` : `<div class="contact-card"><i>◎</i><b>Instagram</b><small>Coming soon</small></div>`}
    ${S.email ? `<a class="contact-card" href="mailto:${esc(S.email)}"><i>✉</i><b>Email</b><small>${esc(S.email)}</small></a>` : `<a class="contact-card" href="#/bio"><i>✦</i><b>DIY &amp; Bio Links</b><small>Cosmetics, DIY box, QR &amp; direct links</small></a>`}
  </section>
  <section class="section contact-qr">${qrBlockHtml({ force: true })}</section>`;
}
function viewNotFound() { return `<section class="page-head"><p class="eyebrow">Oops</p><h1>This little page <em>wandered off.</em></h1><a class="btn btn-sage" href="#/">Back home</a></section>`; }

/* =================== SEARCH, MENU, QUICK VIEW =================== */
const SUGGEST = ['pearl earrings', 'hamper for mom', 'birthday', 'perfume', 'for him', 'bride', 'under 999'];
function renderSearch(term) {
  const el = $('[data-render="search"]'); term = term.trim().toLowerCase();
  if (!term) { el.innerHTML = `<p class="eyebrow-sm">Popular searches</p><div class="chip-row wrap">${SUGGEST.map(s => `<button class="chip" data-suggest="${s}">${s}</button>`).join('')}</div><p class="eyebrow-sm">Trending gifts</p><div class="s-list">${P.filter(p => p.badge === 'best').slice(0, 4).map(sItem).join('')}</div>`; hydratePh(el); return; }
  let res = P.filter(p => matches(p, term));
  const m = term.match(/under\s*₹?\s*(\d+)/); if (m) res = P.filter(p => p.price <= +m[1] && !p.addon);
  if (term === 'for him') res = P.filter(p => p.for.some(f => ['boyfriend', 'husband', 'brother', 'father', 'groom'].includes(f)));
  el.innerHTML = res.length ? `<p class="eyebrow-sm">${res.length} result${res.length > 1 ? 's' : ''}</p><div class="s-list">${res.slice(0, 8).map(sItem).join('')}</div><a class="text-link" href="#/shop?q=${encodeURIComponent(term)}">See all results →</a>` : `<p>No gifts match “${esc(term)}”. Try “pearl”, “hamper” or “birthday”.</p>`;
  hydratePh(el);
}
const sItem = p => `<a class="s-item" href="#/product/${p.id}">${media(p)}<span><b>${esc(p.name)}</b><small>${fmt(p.price)}${pctOff(p) ? ` · ${pctOff(p)}% off` : ''}</small></span></a>`;
function renderMenu() {
  const el = $('[data-render="menu"]');
  const u = state.user;
  el.innerHTML = `${u ? `<div class="menu-acc">${avatar(u, 'acc-av')}<a href="#/account"><b>${esc(u.name)}</b><small>My account</small></a><button class="link-btn" data-logout>Log out</button></div>` : `<a class="menu-acc" href="#/account"><span class="acc-av av-initial">♡</span><span><b>Sign in</b><small>With Google or email</small></span></a>`}<a class="btn btn-sage full" href="#/build">Create your own box</a>
    <details open><summary>Shop by category<i>+</i></summary>${window.CATEGORIES.map(c => `<a href="${esc(c.link || `#/shop?cat=${c.id}`)}">${esc(c.name)}</a>`).join('')}</details>
    <details><summary>Shop by person<i>+</i></summary><a href="#/shop?for=her">For her</a><a href="#/shop?for=him">For him</a>${window.RECIPIENTS.slice(0, 8).map(r => `<a href="#/shop?for=${r.id}">${r.name}</a>`).join('')}<a href="#/shop?for=kids">Kids</a></details>
    <details><summary>Shop by occasion<i>+</i></summary>${window.OCCASIONS.map(o => `<a href="${o.id === 'corporate' ? '#/corporate' : '#/shop?occ=' + o.id}">${o.name}</a>`).join('')}</details>
    <details><summary>Shop by budget<i>+</i></summary>${window.BUDGETS.map(b => `<a href="#/shop?budget=${b.id}">${b.name}</a>`).join('')}</details>
    <a href="#/shop?occ=wedding">Wedding gifts</a><a href="#/corporate">Corporate gifting</a><a href="#/about">Our story</a><a href="#/faq">FAQs</a><a href="#/contact">Contact</a>`;
  const fill = (k, html) => { const m = $(`[data-mega="${k}"]`); if (m) m.innerHTML = html; };
  fill('cats', window.CATEGORIES.map(c => `<a href="${esc(c.link || `#/shop?cat=${c.id}`)}">${esc(c.name)}</a>`).join(''));
  fill('people', `<a href="#/shop?for=her">For her</a><a href="#/shop?for=him">For him</a>` + ['mother', 'father', 'sister', 'brother', 'kids'].map(id => `<a href="#/shop?for=${id}">${window.RECIPIENTS.find(r => r.id === id).name}</a>`).join('') + '<a href="#/shop?for=couple">Couples</a><a href="#/shop?for=kids">Kids</a>');
  fill('occasions', window.OCCASIONS.map(o => `<a href="${o.id === 'corporate' ? '#/corporate' : '#/shop?occ=' + o.id}">${o.name}</a>`).join(''));
  fill('budgets', window.BUDGETS.map(b => `<a href="#/shop?budget=${b.id}">${b.name}</a>`).join('') + '<a href="#/shop?sort=discount">On sale</a>');
}
function quickView(id) {
  const p = byId(id); if (!p) return;
  const off = pctOff(p), wished = state.wish.includes(id), soldOut = p.stock !== undefined && p.stock <= 0;
  $('[data-render="quick"]').innerHTML = `<button class="icon-btn modal-x bp-modal-x" data-close aria-label="Close"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
    <div class="quick-img bp-quick-img">${media(p)}</div>
    <form class="quick-info bp-quick-info" data-form="quick-add" data-pid="${p.id}">
      <p class="bp-quick-brand">${esc(S.name)}</p>
      <h2>${esc(p.name)}</h2>
      <p class="bp-quick-price">${off ? `<s>${fmt(p.mrp)}</s> ` : ''}<b>${fmt(p.price)}</b>${off ? ` <span class="bp-badge bp-badge-sale inline">Sale</span>` : ''}</p>
      <p class="bp-quick-tax">Taxes included. <a href="#/shipping" data-close>Shipping</a> calculated at checkout.</p>
      <label class="bp-quick-qty-label">Quantity
        <div class="bp-qty lg"><button type="button" data-qv-q="-1" aria-label="Decrease quantity">−</button><input name="qty" value="1" inputmode="numeric" aria-label="Quantity"><button type="button" data-qv-q="1" aria-label="Increase quantity">+</button></div>
      </label>
      ${soldOut
        ? `<button class="bp-card-btn full" type="button" disabled>Sold out</button>`
        : `<button class="bp-card-btn full" type="submit">Add to cart</button>`}
      ${!p.addon ? `<button class="bp-note-toggle" type="button" data-qv-note-toggle>💌 Add a Personalised Note &amp; Wrap (+${fmt(S.giftWrapFee)})</button>
        <div class="bp-qv-note-box" hidden>
          <label class="check inline"><input type="checkbox" name="wrap"><span>Add gift wrap (+${fmt(S.giftWrapFee)})</span></label>
          <textarea name="note" maxlength="160" rows="2" placeholder="Write your heartfelt message (free)…"></textarea>
        </div>` : ''}
      <button class="bp-wish-btn${wished ? ' on' : ''}" type="button" data-wish="${p.id}" aria-pressed="${wished}">${heartSvg} <span>${wished ? 'Saved to wishlist' : 'Add to wishlist'}</span></button>
      <a class="bp-quick-more" href="#/product/${p.id}" data-close>View full details →</a>
    </form>`;
  openPanel('quick');
}

/* =================== reveal on scroll =================== */
let io;
function observeReveal() {
  if (reduceMotion || !('IntersectionObserver' in window)) { $$('.reveal').forEach(el => el.classList.add('in')); return; }
  io?.disconnect();
  io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal:not(.in)').forEach(el => io.observe(el));
}

/* =================== global events =================== */
document.addEventListener('click', e => {
  const t = e.target;
  const open = t.closest('[data-open]'); if (open) { e.preventDefault(); openPanel(open.dataset.open); if (open.dataset.open === 'menu') renderMenu(); return; }
  const add = t.closest('[data-add]'); if (add) { e.preventDefault(); addToCart(add.dataset.add); return; }
  const addInline = t.closest('[data-add-inline]'); if (addInline) { e.preventDefault(); addToCart(addInline.dataset.addInline, 1, {}, false); return; }
  const qvq = t.closest('[data-qv-q]'); if (qvq) { const inp = qvq.closest('form')?.qty; if (inp) inp.value = Math.max(1, Math.min(20, (+inp.value || 1) + +qvq.dataset.qvQ)); return; }
  const qvn = t.closest('[data-qv-note-toggle]'); if (qvn) { const box = qvn.nextElementSibling; if (box) { box.hidden = !box.hidden; if (!box.hidden) { const cb = box.querySelector('input[name="wrap"]'); if (cb && !cb.checked) cb.checked = true; box.querySelector('textarea')?.focus(); } } return; }
  const apply = t.closest('[data-apply]'); if (apply) applyCoupon(apply.dataset.apply);
  if (t.closest('[data-close]') || t.classList.contains('modal') || t.classList.contains('search-overlay')) { closeAll(); return; }
  const wish = t.closest('[data-wish]'); if (wish) { e.preventDefault(); toggleWish(wish.dataset.wish); const span = wish.querySelector('span'); if (span && wish.classList.contains('bp-wish-btn')) span.textContent = wish.classList.contains('on') ? 'Saved to wishlist' : 'Add to wishlist'; return; }
  const quick = t.closest('[data-quick]'); if (quick) { quickView(quick.dataset.quick); return; }
  const cp = t.closest('[data-copy]'); if (cp) { copy(cp.dataset.copy); return; }
  const applyNow = t.closest('[data-apply-now]'); if (applyNow) { applyCoupon(applyNow.dataset.applyNow); return; }
  const bq = t.closest('[data-box-qty]'); if (bq) { setBoxItemQty(bq.dataset.boxQty, bq.dataset.pid, +bq.dataset.d); return; }
  const br = t.closest('[data-box-rem]'); if (br) { removeBoxItem(br.dataset.boxRem, br.dataset.pid); return; }
  const eb = t.closest('[data-edit-box]'); if (eb) {
    const l = state.cart.find(x => x.key === eb.dataset.editBox && x.type === 'box');
    if (l) {
      const { packs, ribbons } = builderCfg();
      editingBoxKey = l.key;
      build = { step: 2, for: l.for || '', label: '', occ: l.occ || '', budget: '', items: [...(l.items || [])], pack: l.pack || packs[0]?.id || 'keepsake', ribbon: l.ribbon || ribbons[0]?.[0] || 'olive', note: l.note || '', from: l.from || '', qty: l.qty || 1, cat: 'all', q: '', showAll: false };
      location.hash = '#/build';
    }
    return;
  }
  const q = t.closest('[data-qty]'); if (q) { setQty(q.dataset.qty, +q.dataset.d); return; }
  const rm = t.closest('[data-remove]'); if (rm) { removeLine(rm.dataset.remove); return; }
  const sc = t.closest('[data-scroll]'); if (sc) { const el = document.getElementById(sc.dataset.scroll); el?.scrollBy({ left: +sc.dataset.dir * el.clientWidth * 0.8, behavior: 'smooth' }); return; }
  const tab = t.closest('[data-tab]'); if (tab) { const sec = tab.closest('section'); $$('[data-tab]', sec).forEach(b => { b.classList.toggle('on', b === tab); b.setAttribute('aria-selected', b === tab); }); $$('[data-panel]', sec).forEach(p => { p.hidden = p.dataset.panel !== tab.dataset.tab; }); return; }
  const tog = t.closest('[data-toggle]'); if (tog) { const el = document.getElementById(tog.dataset.toggle); el.hidden = !el.hidden; tog.setAttribute('aria-expanded', !el.hidden); tog.querySelector('i').textContent = el.hidden ? '+' : '−'; return; }
  const hc = t.closest('[data-homecat]'); if (hc) { $$('[data-homecat]').forEach(b => b.classList.toggle('on', b === hc)); const c = hc.dataset.homecat; const list = P.filter(p => !p.addon && (c === 'all' || p.cat === c)).slice(0, 8); $('#home-grid').innerHTML = list.map(card).join(''); observeReveal(); return; }
  const rev = t.closest('[data-rev]'); if (rev) { revIdx += +rev.dataset.rev; layoutRevolve(); return; }
  if (t.closest('[data-rev-pause]')) { revPaused = !revPaused; t.closest('[data-rev-pause]').textContent = revPaused ? 'Play autoplay' : 'Pause autoplay'; return; }
  const th = t.closest('[data-thumb]'); if (th) { $$('[data-thumb]').forEach(b => b.classList.toggle('on', b === th)); $$('[data-view]').forEach(v => v.classList.toggle('on', v.dataset.view === th.dataset.thumb)); return; }
  if (t.closest('[data-pin]')) { const v = $('#pin').value.trim(), out = $('[data-pin-out]'), est = pinEstimate(v); out.textContent = est || 'Please enter a valid 6-digit pincode.'; out.classList.toggle('ok', !!est); return; }
  if (t.closest('[data-filters-open]')) { $('#filters').classList.add('open'); document.body.classList.add('locked'); return; }
  if (t.closest('[data-filters-close]')) { $('#filters').classList.remove('open'); document.body.classList.remove('locked'); return; }
  const un = t.closest('[data-unset]'); if (un) { const { q: qq } = route(); qq.delete(un.dataset.unset); location.hash = '#/shop' + (qq.toString() ? '?' + qq : ''); return; }
  const sg = t.closest('[data-suggest]'); if (sg) { $('#search-input').value = sg.dataset.suggest; renderSearch(sg.dataset.suggest); return; }
  if (t.closest('[data-wish-all]')) { let any = false; state.wish.forEach(id => { if (addToCart(id, 1, {}, false)) any = true; }); if (any) toast('Added to cart', null, null, 1000); return; }
  if (t.closest('[data-copy-order]')) { copy(state.lastOrder?.msg || ''); return; }
  if (t.closest('[data-logout]')) { signOut(); return; }
  const co = t.closest('[data-cz-open]'); if (co) { openCustomise(co.dataset.czOpen); return; }
  if (t.closest('[data-cz-close]') || t.id === 'cz-modal') { closeCustomise(); return; }
  if (t.closest('[data-forgot]')) { openForgot(); return; }
  const ro = t.closest('[data-review-open]'); if (ro) { openReviewForm(ro.dataset.reviewOpen || ''); return; }
  if (t.closest('[data-review-close]') || t.id === 'review-modal') { closeReviewForm(); return; }
  if (t.closest('[data-g-missing]')) { toast('Google sign-in isn’t switched on yet. Please continue with email for now.'); return; }
});
document.addEventListener('submit', e => {
  const f = e.target, k = f.dataset.form;
  if (k === 'coupon') { e.preventDefault(); const code = f.code.value; if (!code.trim()) { state.coupon = ''; save(); refreshCart(); } else applyCoupon(code); }
  if (k === 'quick-add') {
    e.preventDefault();
    const id = f.dataset.pid, qty = Math.max(1, Math.min(20, +f.qty?.value || 1));
    if (addToCart(id, qty, { wrap: !!f.wrap?.checked, note: f.note?.value.trim() || '' }, false)) closeAll();
    return;
  }
  if (k === 'forgot') { e.preventDefault(); sendForgot(f); return; }
  if (k === 'reset') { e.preventDefault(); sendReset(f); return; }
  if (k === 'login') {
    e.preventDefault(); const d = Object.fromEntries(new FormData(f)), err = $('[data-login-error]');
    if (API) {
      const probs = []; if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) probs.push('a valid email'); if ((d.password || '').length < 8) probs.push('a password of at least 8 characters');
      if (probs.length) { err.hidden = false; err.textContent = 'Please add ' + probs.join(' and ') + '.'; return; }
      const btn = f.querySelector('[type="submit"]'); btn.disabled = true;
      api('/auth/email', { name: d.name.trim(), email: d.email.trim(), password: d.password, phone: d.phone }).then(r => {
        btn.disabled = false;
        if (!r.ok) { err.hidden = false; err.textContent = r.data.error || 'That didn’t work. Please try again.'; return; }
        signIn(null, r.data.user);
      }).catch(() => { btn.disabled = false; err.hidden = false; err.textContent = 'We couldn’t reach the shop. Please try again.'; });
      return;
    }
    const probs = []; if (!d.name.trim()) probs.push('your name'); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) probs.push('a valid email');
    if (d.phone && d.phone.replace(/\D/g, '').length < 10) probs.push('a 10-digit WhatsApp number');
    if (probs.length) { err.hidden = false; err.textContent = 'Please add ' + probs.join(' and ') + '.'; return; }
    signIn({ provider: 'email', name: d.name.trim(), email: d.email.trim().toLowerCase(), phone: d.phone.replace(/\D/g, '').slice(-10) });
  }
  if (k === 'review') { e.preventDefault(); sendReview(f); return; }
  if (k === 'newsletter') {
    e.preventDefault(); const email = (f.querySelector('input[type="email"]')?.value || '').trim();
    if (API) api('/newsletter', { email, source: 'footer' }).then(r => r.ok ? (f.reset(), toast('Thank you! Little letters are on their way ♡')) : toast(r.data.error || 'Please add a valid email')).catch(() => toast('Couldn’t sign you up just now. Please try again.'));
    else { f.reset(); toast('Thank you! Little letters are on their way ♡'); }
  }
  if (k === 'quickbuild') { e.preventDefault(); const fd = new URLSearchParams(new FormData(f)); [...fd.keys()].forEach(x => { if (!fd.get(x)) fd.delete(x); }); location.hash = '#/build?' + fd; }
  if (k === 'corporate') {
    e.preventDefault(); const d = Object.fromEntries(new FormData(f));
    if (!d.name || !d.phone) { toast('Please add your name and phone'); return; }
    if (API) api('/enquiries', { ...d, kind: 'corporate' }).catch(() => {});
    window.open(waLink(`Hi Harsha! Group gifting enquiry:\nName: ${d.name}\nCompany/event: ${d.company || '-'}\nPhone: ${d.phone}\nGifts: ${d.qty}\nBudget per gift: ${d.budget}\nNeeded by: ${d.date || '-'}\nOccasion: ${d.occ}\nNotes: ${d.notes || '-'}`), '_blank', 'noopener');
    toast('Your enquiry opened in WhatsApp ♡');
  }
});
let phTimer, phI = 0;
$('#search-input').addEventListener('input', e => renderSearch(e.target.value));
$('#search-input').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.value.trim()) { location.hash = '#/shop?q=' + encodeURIComponent(e.target.value.trim()); } });
phTimer = setInterval(() => { const i = $('#search-input'); if (i && document.activeElement !== i) i.placeholder = `Try “${SUGGEST[phI++ % SUGGEST.length]}”`; }, 2600);
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeReviewForm(); closeCustomise(); closeAll(); $('#filters')?.classList.remove('open'); } });
window.addEventListener('hashchange', () => { closeAll(true); $('#filters')?.classList.remove('open'); document.body.classList.remove('locked'); render(); });
window.addEventListener('resize', () => layoutRevolve());
let lastY = 0;
window.addEventListener('scroll', () => { const y = scrollY; document.body.classList.toggle('scrolled', y > 40); lastY = y; }, { passive: true });

/* expose for 3D scene */
window.HarshaStore = { applyCoupon, toast };

/* logo: hand-written ink animation */
function inkLogo() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fit = svg => {
    const t1 = svg.querySelector('.ink-1'), t2 = svg.querySelector('.ink-2'), hrt = svg.querySelector('.ink-heart');
    try {
      if (svg.dataset.inline) { // one-line signature: 'by Harsha' follows 'Handpicked' on the same baseline
        const b0 = t1.getBBox(), nx = (b0.x + b0.width + 10).toFixed(1), ny = t1.getAttribute('y');
        svg.querySelectorAll('.ink-2, .ink-g2').forEach(t => { t.setAttribute('x', nx); t.setAttribute('y', ny); });
      }
      const b2 = svg.dataset.inline ? t1.getBBox() : t2.getBBox(); hrt.setAttribute('x', (b2.x + b2.width + 5).toFixed(1)); if (svg.dataset.inline) hrt.setAttribute('y', t1.getAttribute('y'));
      const b1 = t1.getBBox(), bh = hrt.getBBox();
      const x = Math.min(b1.x, b2.x) - 4, y = Math.min(b1.y, b2.y) - 2;
      const w = Math.max(b1.x + b1.width, bh.x + bh.width) - x + 8, h = Math.max(b2.y + b2.height, bh.y + bh.height) - y + 2;
      svg.setAttribute('viewBox', `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
      svg.style.aspectRatio = `${w} / ${h}`;
    } catch (e) {}
  };
  const play = logo => { logo.classList.remove('ink-go'); void logo.offsetWidth; logo.classList.add('ink-go'); logo._last = Date.now(); };
  const setup = () => {
    document.querySelectorAll('.logo-ink').forEach(logo => {
      if (logo._inked) return; logo._inked = true;
      fit(logo.querySelector('.ink-svg'));
      // hover the logo: it writes itself again
      logo.addEventListener('mouseenter', () => { if (!reduce && Date.now() - (logo._last || 0) > 4600) play(logo); });
      if (!logo.matches('.logo-ink-foot, .logo-ink-big') || !('IntersectionObserver' in window)) { play(logo); return; }
      // footer: write when it comes into view
      const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); play(logo); } }, { threshold: 0.6 });
      io.observe(logo);
    });
  };
  (document.fonts && document.fonts.load ? Promise.all([document.fonts.load('40px Allura'), document.fonts.ready]) : Promise.resolve()).then(setup, setup);

  setTimeout(setup, 2500);
}
inkLogo();

/* boot */
$$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
renderMenu(); render(); renderCartDrawer();
if (API) { loadAccount(); recheckCoupon(); }
if (!state.seenWelcome) setTimeout(() => { if (!document.querySelector('.drawer.open, .modal.open') && !/^#\/(account|checkout|bio|links)/.test(location.hash)) { openPanel('welcome'); hydratePh($('#welcome')); } state.seenWelcome = true; save(); }, 6000);
})();
