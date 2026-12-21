// End-to-end check of the whole backend against a throwaway database.  Run:  npm run build && npm test
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const dir = mkdtempSync(path.join(tmpdir(), 'hbh-test-'));
const PORT = 5199, base = `http://127.0.0.1:${PORT}`;
// runs against the built app (npm run build first): next start on a spare port with a throwaway database
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const srv = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', path.join(root, 'node_modules/next/dist/bin/next'), 'start', '-p', String(PORT), '-H', '127.0.0.1'], {
  cwd: root,
  env: { ...process.env, DATA_DIR: dir, ADMIN_EMAIL: 'owner@test.local', ADMIN_PASSWORD: 'owner-pass-123' }, stdio: ['ignore', 'pipe', 'inherit']
});
await new Promise(ok => srv.stdout.on('data', d => /ready|started/i.test(String(d)) && ok()));

function client() {
  let cookie = '';
  return async (method, p, body) => {
    const r = await fetch(base + p, { method, headers: { 'content-type': 'application/json', cookie, origin: base }, body: body ? JSON.stringify(body) : undefined });
    const set = r.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    const type = r.headers.get('content-type') || '';
    return { status: r.status, body: type.includes('json') ? await r.json() : await r.text() };
  };
}
const ok = (name) => console.log('  ✓ ' + name);
const shopper = client(), guest = client(), owner = client();
const addr = { name: 'Asha Rao', phone: '9876543210', email: 'asha@test.local', address: '12 Lake Road', city: 'Pune', state: 'Maharashtra', pin: '411001' };

try {
  let r = await guest('GET', '/api/catalog');
  assert.equal(r.status, 200); assert.ok(r.body.products.length > 10); assert.deepEqual(r.body.store.coupons, {});
  const prod = r.body.products.find(p => !p.addon && p.price >= 500);
  ok('catalogue loads from the database (coupon codes kept private)');

  r = await guest('GET', '/server/db.js'); assert.equal(r.status, 404);
  r = await guest('GET', '/server/data/harsha.db'); assert.equal(r.status, 404);
  r = await guest('GET', '/data/harsha.db'); assert.equal(r.status, 404);
  r = await guest('GET', '/lib/server/db.js'); assert.equal(r.status, 404);
  ok('server code and database are not downloadable');

  r = await shopper('POST', '/api/auth/email', { name: 'Asha', email: 'ASHA@test.local', password: 'short' }); assert.equal(r.status, 400);
  r = await shopper('POST', '/api/auth/email', { name: 'Asha', email: 'ASHA@test.local', password: 'gifts-for-all', phone: '98765 43210' });
  assert.equal(r.status, 201); assert.equal(r.body.user.email, 'asha@test.local');
  r = await shopper('GET', '/api/me'); assert.equal(r.body.user.name, 'Asha');
  r = await client()('POST', '/api/auth/email', { email: 'asha@test.local', password: 'wrong-password' }); assert.equal(r.status, 400);
  ok('create account, stay signed in, wrong password refused');

  r = await shopper('PUT', '/api/me/wishlist', { wishlist: [prod.id, 'not-a-product'] }); assert.deepEqual(r.body.wishlist, [prod.id]);
  r = await shopper('PUT', '/api/me/cart', { lines: [{ key: prod.id, id: prod.id, qty: 2 }], coupon: 'welcome10' });
  r = await shopper('GET', '/api/me'); assert.equal(r.body.cart.lines[0].qty, 2); assert.equal(r.body.cart.coupon, 'WELCOME10'); assert.deepEqual(r.body.wishlist, [prod.id]);
  ok('wishlist and bag are saved to the account');

  r = await guest('POST', '/api/coupons/check', { code: 'nope' }); assert.equal(r.status, 404);
  r = await guest('POST', '/api/coupons/check', { code: 'welcome10' }); assert.equal(r.body.value, 10);
  r = await guest('POST', '/api/cart/quote', { cart: [{ id: prod.id, qty: 2, wrap: true }], coupon: 'WELCOME10' });
  const expectSub = prod.price * 2;
  assert.equal(r.body.subtotal, expectSub); assert.ok(r.body.discount > 0); assert.ok(r.body.wrap > 0);
  ok('coupons and prices are worked out on the server');

  r = await owner('POST', '/api/auth/email', { email: 'owner@test.local', password: 'owner-pass-123' }); assert.equal(r.body.user.role, 'admin');
  const before = (await owner('GET', '/api/admin/products/' + prod.id)).body.product.stock;
  r = await shopper('GET', '/api/admin/stats'); assert.equal(r.status, 403);
  ok('owner signs in to the dashboard; customers can’t');

  r = await shopper('POST', '/api/orders', { cart: [{ id: prod.id, qty: 2, wrap: true, price: 1 }], coupon: 'WELCOME10', payment: 'upi', customer: addr });
  assert.equal(r.status, 201); const order = r.body.order;
  assert.equal(order.subtotal, expectSub, 'browser can’t change prices'); assert.match(order.message, /Order HBH-/);
  r = await owner('GET', '/api/admin/products/' + prod.id); assert.equal(r.body.product.stock, before - 2);
  r = await shopper('GET', '/api/me'); assert.equal(r.body.cart.lines.length, 0);
  r = await owner('GET', '/api/admin/coupons'); assert.equal(r.body.coupons.find(c => c.code === 'WELCOME10').used, 1);
  ok('placing an order: saved, stock goes down, coupon counted, bag cleared');

  r = await guest('POST', '/api/orders', { cart: [{ id: prod.id, qty: 1 }], customer: { ...addr, pin: '12' } }); assert.equal(r.status, 400);
  r = await guest('POST', '/api/orders', { cart: [{ id: prod.id, qty: 20 }, { id: prod.id, qty: 20 }], customer: { ...addr, email: 'guest@test.local' } });
  if (before - 2 < 40) assert.equal(r.status, 409);
  r = await guest('POST', '/api/orders', { cart: [{ id: prod.id, qty: 1 }], payment: 'cod', customer: { ...addr, email: 'guest@test.local' } });
  const guestOrder = r.body.order; assert.ok(guestOrder.token);
  r = await guest('GET', `/api/orders/${guestOrder.id}`); assert.equal(r.status, 404);
  r = await guest('GET', `/api/orders/${guestOrder.id}?t=${guestOrder.token}`); assert.equal(r.status, 200);
  ok('guest checkout with private tracking link; bad address and too much quantity refused');

  r = await owner('PATCH', `/api/admin/orders/${order.id}`, { status: 'confirmed', paymentStatus: 'paid', note: 'Payment received on UPI' });
  r = await owner('PATCH', `/api/admin/orders/${order.id}`, { status: 'shipped', tracking: 'DTDC 123456' });
  r = await shopper('GET', '/api/me/orders'); const mine = r.body.orders.find(o => o.id === order.id);
  assert.equal(mine.status, 'shipped'); assert.equal(mine.paymentStatus, 'paid'); assert.equal(mine.tracking, 'DTDC 123456'); assert.equal(mine.events.length, 3);
  ok('owner updates status → customer sees it with a timeline');

  const mid = (await owner('GET', '/api/admin/products/' + prod.id)).body.product.stock;
  r = await owner('PATCH', `/api/admin/orders/${guestOrder.id}`, { status: 'cancelled', note: 'Customer changed their mind' });
  r = await owner('GET', '/api/admin/products/' + prod.id); assert.equal(r.body.product.stock, mid + 1);
  ok('cancelling puts the stock back');

  r = await client()('POST', '/api/auth/email', { name: 'Guest', email: 'guest@test.local', password: 'new-account-1' });
  r = await client()('POST', '/api/auth/email', { email: 'guest@test.local', password: 'new-account-1' });
  const linked = (await owner('GET', '/api/admin/customers')).body.customers.find(c => c.email === 'guest@test.local');
  assert.equal(linked.orders, 1);
  ok('a guest who later makes an account gets their earlier orders');

  r = await owner('PATCH', '/api/admin/products/' + prod.id, { price: prod.price + 100 });
  r = await guest('GET', '/api/catalog'); assert.equal(r.body.products.find(p => p.id === prod.id).price, prod.price + 100);
  r = await owner('PATCH', '/api/admin/products/' + prod.id, { active: false });
  r = await guest('GET', '/api/catalog'); assert.ok(!r.body.products.find(p => p.id === prod.id));
  r = await guest('POST', '/api/cart/quote', { cart: [{ id: prod.id, qty: 1 }] }); assert.equal(r.status, 400);
  ok('product edits and hiding show on the shop straight away');

  r = await owner('POST', '/api/admin/coupons', { code: 'diwali25', type: 'pct', value: 25, min: 999, maxUses: 1 }); assert.equal(r.body.coupon.code, 'DIWALI25');
  r = await guest('POST', '/api/coupons/check', { code: 'DIWALI25' }); assert.equal(r.status, 200);
  ok('new coupons work immediately');

  r = await guest('POST', '/api/newsletter', { email: 'asha@test.local' }); assert.equal(r.status, 201);
  r = await guest('POST', '/api/enquiries', { name: 'Acme', phone: '9000000000', qty: '50', budget: '₹500–₹1000' }); assert.equal(r.status, 201);
  r = await owner('GET', '/api/admin/customers'); assert.ok(r.body.customers.find(c => c.email === 'asha@test.local').subscribed);
  r = await owner('GET', '/api/admin/stats'); assert.equal(r.body.newEnquiries, 1); assert.ok(r.body.revenue30 > 0);
  ok('newsletter and group-gifting enquiries reach the dashboard, linked to the customer');

  r = await owner('PATCH', '/api/admin/settings', { shippingFee: 99, freeShippingAt: 999, whatsapp: '+91 98765 43210' });
  r = await guest('GET', '/api/catalog'); assert.equal(r.body.store.shippingFee, 99); assert.equal(r.body.store.whatsapp, '919876543210');
  ok('shop settings (shipping, WhatsApp) update the storefront');

  r = await owner('POST', '/api/admin/reels', { url: 'not a link' }); assert.equal(r.status, 400);
  r = await owner('POST', '/api/admin/reels', { url: 'https://www.instagram.com/reel/C8xYz123abc/?igsh=abc\nhttps://instagram.com/harsha.gifts/p/DA1b2C3d4E5/\nhttps://www.instagram.com/reel/C8xYz123abc/', caption: 'Unboxing', productId: prod.id });
  assert.equal(r.status, 201); assert.equal(r.body.reels.length, 2); assert.equal(r.body.skipped.length, 1);
  r = await guest('GET', '/api/catalog'); assert.equal(r.body.reels.length, 2); assert.equal(r.body.reels[1].code, 'C8xYz123abc'); assert.equal(r.body.reels[0].kind, 'p');
  await owner('PATCH', '/api/admin/reels/' + r.body.reels[0].id, { active: false });
  r = await guest('GET', '/api/catalog'); assert.equal(r.body.reels.length, 1);
  ok('owner pastes Instagram links (many at once, duplicates skipped); hidden reels leave the site');

  r = await guest('POST', '/api/reviews', { name: 'Riya', rating: 5, text: 'short' }); assert.equal(r.status, 400);
  r = await shopper('POST', '/api/reviews', { name: 'Asha', city: 'Pune', rating: 5, text: 'My sister cried happy tears opening it!', productId: prod.id });
  assert.equal(r.status, 201); assert.equal(r.body.review.verified, false, 'order was shipped, not delivered');
  const rid = r.body.review.id;
  r = await guest('GET', '/api/catalog'); assert.equal(r.body.reviews.count, 0, 'waits for approval');
  await owner('PATCH', '/api/admin/orders/' + order.id, { status: 'delivered' });
  r = await shopper('POST', '/api/reviews', { rating: 4, text: 'Second gift was just as lovely.' }); assert.equal(r.body.review.verified, true);
  await owner('PATCH', '/api/admin/reviews/' + rid, { status: 'approved' });
  await owner('POST', '/api/admin/reviews', { name: 'Neha', rating: 5, text: 'Sent on WhatsApp: loved the hamper!', source: 'whatsapp' });
  r = await guest('GET', '/api/catalog'); assert.equal(r.body.reviews.count, 2); assert.equal(r.body.reviews.average, 5); assert.equal(r.body.reviews.list.find(x => x.id === rid).productName, prod.name);
  r = await owner('GET', '/api/admin/stats'); assert.equal(r.body.pendingReviews, 1);
  ok('customer reviews wait for approval; delivered buyers are marked verified; owner can add WhatsApp reviews');

  r = await fetch(base + '/api/newsletter', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://evil.example' }, body: '{"email":"x@y.zz"}' });
  assert.equal(r.status, 403);
  ok('requests from other websites are blocked');

  r = await guest('POST', '/api/auth/forgot', { email: 'nobody@test.local' }); assert.equal(r.status, 200);
  const sameAnswer = r.body.message;
  r = await guest('POST', '/api/auth/forgot', { email: 'Asha@test.local' }); assert.equal(r.status, 200); assert.equal(r.body.message, sameAnswer, 'no hint whether the email exists');
  await guest('POST', '/api/auth/forgot', { email: 'asha@test.local' });
  r = await owner('GET', '/api/admin/stats'); assert.equal(r.body.resetRequests, 1, 'asking twice makes one request');
  r = await owner('GET', '/api/admin/customers'); const asha = r.body.customers.find(c => c.email === 'asha@test.local'); assert.ok(asha.resetAsked);
  const boss = r.body.customers.find(c => c.role === 'admin');
  r = await owner('POST', `/api/admin/customers/${boss.id}/reset-link`, {}); assert.equal(r.status, 400, 'no reset links for the owner account');
  r = await shopper('POST', `/api/admin/customers/${asha.id}/reset-link`, {}); assert.equal(r.status, 403, 'customers can’t make links');
  r = await owner('POST', `/api/admin/customers/${asha.id}/reset-link`, {}); assert.equal(r.status, 201);
  const oldLink = r.body.token;
  r = await owner('POST', `/api/admin/customers/${asha.id}/reset-link`, {}); const link = r.body.token;
  r = await guest('GET', '/api/auth/reset?token=' + oldLink); assert.equal(r.status, 400, 'a newer link replaces the old one');
  r = await guest('GET', '/api/auth/reset?token=' + link); assert.equal(r.status, 200); assert.equal(r.body.name, 'Asha');
  r = await guest('GET', '/api/auth/reset?token=made-up'); assert.equal(r.status, 400);
  const phone = client();
  r = await phone('POST', '/api/auth/reset', { token: link, password: 'short' }); assert.equal(r.status, 400);
  r = await phone('POST', '/api/auth/reset', { token: link, password: 'new-secret-99' }); assert.equal(r.status, 200);
  r = await phone('GET', '/api/me'); assert.equal(r.body.user.email, 'asha@test.local', 'signed in after resetting');
  r = await shopper('GET', '/api/me'); assert.equal(r.body.user, null, 'other devices are signed out');
  r = await guest('POST', '/api/auth/reset', { token: link, password: 'another-one-1' }); assert.equal(r.status, 400, 'links work once');
  r = await client()('POST', '/api/auth/email', { email: 'asha@test.local', password: 'gifts-for-all' }); assert.equal(r.status, 400);
  r = await shopper('POST', '/api/auth/email', { email: 'asha@test.local', password: 'new-secret-99' }); assert.equal(r.status, 200);
  r = await owner('GET', '/api/admin/stats'); assert.equal(r.body.resetRequests, 0, 'request cleared once used');
  ok('forgot password: request shows for the owner; one-time 24h link; old sessions signed out');

  r = await shopper('POST', '/api/auth/logout', {}); r = await shopper('GET', '/api/me'); assert.equal(r.body.user, null);
  ok('log out');
  console.log('\n  All backend checks passed.\n');
} catch (e) {
  console.error('\n  ✗ ' + (e.message || e)); process.exitCode = 1;
} finally {
  srv.kill(); rmSync(dir, { recursive: true, force: true });
}
