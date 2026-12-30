import { db, now, json, listProducts, getProduct, store } from './db.js';
import { checkShiprocketServiceability, createShiprocketOrder, assignShiprocketAwb, getShiprocketPickupLocation } from './services/shiprocketService.js';

export const DEFAULT_PACKS = [
  { id: 'keepsake', name: 'Ivory keepsake box', price: 0, line: 'Rigid box, satin ribbon, tissue', img: '' },
  { id: 'basket', name: 'Willow basket', price: 199, line: 'Woven basket with dried florals', img: '' },
  { id: 'pouch', name: 'Satin pouch', price: 0, line: 'Soft drawstring, for small gifts', img: '' },
];

export const DEFAULT_RIBBONS = [
  { id: 'olive', name: 'Olive', color: '#6e7a4c' },
  { id: 'champagne', name: 'Champagne', color: '#d8c39a' },
  { id: 'blush', name: 'Blush', color: '#e7c3c0' },
  { id: 'ivory', name: 'Ivory', color: '#f6efe0' },
];

export const DEFAULT_SECTIONS = {
  announcement_bar: {
    enabled: true,
    text: 'Free shipping on orders above ₹799 · Handcrafted with love',
    code: 'HARSHA10',
    link: '#/shop',
  },
  hero: {
    enabled: true,
    eyebrow: 'Good things come around',
    headline: 'Meet your next favourite.',
    subtitle: 'A little lovely, always coming around. Tap to discover.',
    ctaLabel: 'Discover the collection',
    ctaLink: '#/shop',
    cta2Label: 'Create a gift box',
    cta2Link: '#/build',
    productIds: [],
  },
  journey: {
    enabled: true,
    eyebrow: 'How your gift travels',
    steps: [
      { title: 'You place an order', subtitle: 'A few happy taps' },
      { title: 'We create your box', subtitle: 'Ivory box & satin' },
      { title: 'Dispatched', subtitle: 'Within 48 hours' },
      { title: 'Delivered with love', subtitle: 'Right to their door' },
    ],
  },
  categories: {
    enabled: true,
    items: [],
  },
  gift_builder: {
    enabled: true,
    eyebrow: 'Build your own hamper',
    headline: 'Customise a hamper <em>for them.</em>',
    subtitle: 'Pick who it’s for — then choose their favourites, the box and a little note. We wrap it all by hand.',
    ctaLabel: 'Start from scratch →',
    ctaLink: '#/build',
    items: [],
    builderEyebrow: 'The personal touch',
    builderHeadline: 'A box full of <em>you.</em>',
    builderSubtitle: 'Choose the person, pick their favourites, and we’ll wrap it all up by hand.',
    minItems: 1,
    maxItems: 12,
    packs: DEFAULT_PACKS,
    ribbons: DEFAULT_RIBBONS,
    productIds: [],
  },
  private_edit: {
    enabled: true,
    eyebrow: 'The private edit',
    headline: 'Exquisite pieces, privately priced.',
    ctaLabel: 'View the edit →',
    ctaLink: '#/shop?sort=discount',
    productIds: [],
  },
  curated_hampers: {
    enabled: true,
    eyebrow: 'Thoughtfully chosen. Beautifully together.',
    headline: 'A whole box of <em>happiness.</em>',
    subtitle: 'Find their little favourites, all wrapped up in one lovely gesture.',
    ctaLabel: 'All hampers →',
    ctaLink: '#/shop?cat=hampers',
    productIds: [],
  },
  offer_split: {
    enabled: true,
    items: [],
  },
  wedding: {
    enabled: true,
    eyebrow: 'For the yes. For the I do. For the forever.',
    headline: 'Love, in all its <em>lovely forms.</em>',
    subtitle: 'The wedding collection — for the bride, the groom and her bridesmaids.',
    bannerType: 'video',
    video: '',
    image: '',
    items: [],
  },
  reviews_reels: {
    enabled: true,
    eyebrow: 'Little notes of love',
    headline: 'Loved by <em>our people.</em>',
    subtitle: 'Every gift goes out with a little love — here’s what comes back.',
  },
  jewellery_edit: {
    enabled: true,
    eyebrow: 'The jewellery edit',
    headline: 'Little treasures.<br><em>Lasting impressions.</em>',
    subtitle: 'Let a little sparkle do the talking.',
    ctaLabel: 'Meet the gift atelier →',
    ctaLink: '#/shop',
    productIds: [],
  },
  story: {
    enabled: true,
    eyebrow: 'The heart behind the handpicked',
    headline: 'Beautiful things.<br><em>Even better feelings.</em>',
    body1: 'Handpicked by Harsha is a little world of thoughtful finds. Jewellery takes centre stage, with fragrances, bags and charming extras to make every gift feel personal.',
    body2: 'Whether it’s a tiny thank-you or a whole box of celebration, the idea is simple: your choice, your budget, and a thoughtful finishing touch.',
    signature: 'With love, Harsha ♡',
    ctaLabel: 'Read our story →',
    ctaLink: '#/about',
    image: '',
    video: '',
  },
  corporate_band: {
    enabled: true,
    eyebrow: 'A thoughtful gesture, multiplied.',
    headline: 'Small details.<br><em>Big appreciation.</em>',
    subtitle: 'Welcome a team. Thank a client. Celebrate a milestone. Create a coordinated collection of gifts with a personal touch in every box.',
    ctaLabel: 'Plan gifts for a group',
    ctaLink: '#/corporate',
    points: [
      { big: '10+', text: 'gifts and up, custom quotes' },
      { big: 'Logo', text: 'cards & branded ribbon' },
      { big: 'Pan-India', text: 'delivery to every address' },
    ],
  },
  trust: {
    enabled: true,
    items: [
      { title: 'Handpicked', subtitle: 'Every piece chosen by Harsha' },
      { title: 'Packed by hand', subtitle: 'Ribbon, tissue & a little note' },
      { title: 'Ships in 48 hrs', subtitle: 'Ready-to-gift items' },
      { title: 'Easy ordering', subtitle: 'Confirm on WhatsApp · COD & UPI' },
    ],
  },
  faq: {
    enabled: true,
    eyebrow: 'A few little details',
    headline: 'Wondering about <em>something?</em>',
    subtitle: 'Thoughtful gifting starts with a conversation.',
    ctaLabel: 'All questions →',
    ctaLink: '#/faq',
    items: [],
  },
  closing: {
    enabled: true,
    headline: 'Because the best gifts<br><em>feel like a little love.</em>',
    ctaLabel: 'Let’s make something lovely',
    ctaLink: '#/build',
    video: '',
  },
  videos: {
    enabled: true,
    items: {},
  },
  bio_links: {
    enabled: true,
    title: 'Handpicked by Harsha',
    bio: 'Curated jewellery, hampers, cosmetics & DIY gift boxes — wrapped by hand with love.',
    profileImage: '',
    whatsapp: '',
    whatsappMsg: 'Hi Harsha! I saw your link and would love to order ♡',
    instagram: '',
    qrImage: '',
    qrLabel: 'Scan to pay via UPI or connect on WhatsApp',
    upiId: '',
    showQrOnBio: 'true',
    showQrOnCheckout: 'true',
    cleanMode: 'true',
    links: [
      { title: 'DIY — Build Your Own Box', subtitle: 'Pick favourites, packaging & handwritten note', url: '#/build', group: 'DIY', badge: 'Popular' },
      { title: 'Cosmetics Collection', subtitle: 'Lip trios, compacts & beauty tools', url: '#/shop?cat=cosmetics', group: 'Cosmetics', badge: '' },
      { title: 'Curated Hampers', subtitle: 'Ready-to-gift boxes wrapped in satin', url: '#/shop?cat=hampers', group: 'Shop', badge: '' },
      { title: 'Jewellery Edit', subtitle: 'Pearls, pendants & everyday sparkle', url: '#/shop?cat=jewellery', group: 'Shop', badge: '' },
      { title: 'Explore All Gifts', subtitle: 'Browse the full store — no clutter', url: '#/shop', group: 'Shop', badge: '' },
    ],
  },
  header_footer: {
    enabled: true,
    brandTagline: 'Jewellery, hampers & thoughtful gifts',
    whatsapp: '',
    instagram: '',
    supportEmail: '',
    footerNote: 'Handpicked by Harsha · Crafted for thoughtful gifting',
  },
};

export function getSection(key) {
  const row = db.prepare('SELECT * FROM site_sections WHERE section_key = ?').get(key);
  const base = structuredClone(DEFAULT_SECTIONS[key] || {});
  if (!row) return base;
  return { ...base, ...json(row.data, {}) };
}

export function getMergedSections() {
  const rows = db.prepare('SELECT * FROM site_sections').all();
  const out = structuredClone(DEFAULT_SECTIONS);
  for (const r of rows) {
    out[r.section_key] = { ...(out[r.section_key] || {}), ...json(r.data, {}) };
  }
  return out;
}

function slugify(s) {
  return String(s || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'collection';
}

function uniqueSku(type, existingSkus) {
  const map = {
    'mangalgiri-pattu-sarees': 'MG',
    'pure-handloom-kanchi': 'KP',
    'banaras-sarees': 'BN',
    'mysore-crape-sarees': 'MC',
    'cotton-sarees': 'CT',
    'party-wear-sarees': 'PW',
    'fancy-sarees': 'FN',
    'chinon-fabric-sarees': 'CH',
  };
  const prefix = map[type] || String(type || 'HB').replace(/[^a-zA-Z]/g, '').slice(0, 2).toUpperCase().padEnd(2, 'H');
  for (let i = 0; i < 50; i++) {
    const code = `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
    if (!existingSkus.has(code)) return code;
  }
  return `${prefix}-${Date.now().toString().slice(-4)}`;
}

function linkProductToCollection(productId, typeSlug) {
  if (!typeSlug) return;
  const col = db.prepare('SELECT * FROM collections WHERE LOWER(slug) = LOWER(?)').get(typeSlug);
  if (!col) return;
  const list = json(col.products, []);
  if (!list.includes(productId)) {
    list.push(productId);
    db.prepare('UPDATE collections SET products = ?, updated_at = ? WHERE id = ?').run(JSON.stringify(list), now(), col.id);
  }
}

function collectionOut(row, productMap) {
  const ids = json(row.products, []);
  const previewImages = [];
  for (const id of ids) {
    const p = productMap.get(id);
    if (p && (p.image || p.thumb || p.img)) {
      previewImages.push(p.image || p.thumb || p.img);
      if (previewImages.length >= 4) break;
    }
  }
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    image: row.image,
    badge: row.badge,
    products: ids,
    productCount: ids.length,
    previewImages,
    isActive: !!row.is_active,
    featured: !!row.featured,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function handleBlueprint(m, p, q, b, user, HttpError) {
  const requireAdmin = () => {
    if (!user || user.role !== 'admin') throw new HttpError(403, 'Admin sign-in required.');
  };

  /* ---------- Homepage CMS Sections (/api/sections) ---------- */
  if (p === '/api/sections' && m === 'GET') {
    return { body: getMergedSections() };
  }
  if (p.startsWith('/api/sections/')) {
    const key = decodeURIComponent(p.slice('/api/sections/'.length));
    if (m === 'GET') {
      return { body: { sectionKey: key, data: getSection(key) } };
    }
    if (m === 'PUT') {
      requireAdmin();
      const payload = b?.data && typeof b.data === 'object' ? b.data : b;
      db.prepare(`
        INSERT INTO site_sections (section_key, data, updated_at)
        VALUES (?, ?, ?)
        ON CONFLICT(section_key) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at
      `).run(key, JSON.stringify(payload || {}), now());
      return { body: { ok: true, sectionKey: key, data: payload } };
    }
    if (m === 'DELETE') {
      requireAdmin();
      db.prepare('DELETE FROM site_sections WHERE section_key = ?').run(key);
      return { body: { ok: true, sectionKey: key, data: structuredClone(DEFAULT_SECTIONS[key] || { enabled: true }) } };
    }
  }

  /* ---------- Collections (/api/collections) ---------- */
  if (p === '/api/collections' && m === 'GET') {
    const showAll = q.get('all') === 'true';
    const rows = db.prepare(`SELECT * FROM collections ${showAll ? '' : 'WHERE is_active = 1'} ORDER BY sort_order ASC, created_at DESC`).all();
    const prods = listProducts(true);
    const pMap = new Map(prods.map(pr => [pr.id, pr]));
    return { body: { collections: rows.map(r => collectionOut(r, pMap)) } };
  }
  if (p === '/api/collections' && m === 'POST') {
    requireAdmin();
    const name = String(b.name || '').trim();
    if (!name) throw new HttpError(400, 'Collection name is required.');
    let slug = slugify(b.slug || name);
    if (db.prepare('SELECT 1 FROM collections WHERE LOWER(slug) = LOWER(?)').get(slug)) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }
    const id = `col-${Date.now()}`;
    const prods = Array.isArray(b.products) ? b.products : [];
    const t = now();
    db.prepare(`
      INSERT INTO collections (id, name, slug, description, image, badge, products, is_active, featured, sort_order, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, name, slug, String(b.description || ''), String(b.image || ''), String(b.badge || ''), JSON.stringify(prods), b.isActive === false ? 0 : 1, b.featured ? 1 : 0, Number(b.sortOrder || 0), t, t);
    const row = db.prepare('SELECT * FROM collections WHERE id = ?').get(id);
    const pMap = new Map(listProducts(true).map(pr => [pr.id, pr]));
    return { status: 201, body: { collection: collectionOut(row, pMap) } };
  }
  if (p.startsWith('/api/collections/')) {
    const key = decodeURIComponent(p.slice('/api/collections/'.length));
    if (m === 'GET') {
      const row = db.prepare('SELECT * FROM collections WHERE LOWER(slug) = LOWER(?) OR id = ?').get(key, key);
      if (!row) throw new HttpError(404, 'Collection not found.');
      const prods = listProducts(true);
      const pMap = new Map(prods.map(pr => [pr.id, pr]));
      const ids = json(row.products, []);
      return { body: { collection: collectionOut(row, pMap), products: ids.map(id => pMap.get(id)).filter(Boolean) } };
    }
    if (m === 'PUT') {
      requireAdmin();
      const row = db.prepare('SELECT * FROM collections WHERE id = ? OR LOWER(slug) = LOWER(?)').get(key, key);
      if (!row) throw new HttpError(404, 'Collection not found.');
      const name = String(b.name ?? row.name).trim();
      const slug = b.slug ? slugify(b.slug) : row.slug;
      const prods = Array.isArray(b.products) ? b.products : json(row.products, []);
      db.prepare(`
        UPDATE collections SET name = ?, slug = ?, description = ?, image = ?, badge = ?, products = ?, is_active = ?, featured = ?, updated_at = ?
        WHERE id = ?
      `).run(name, slug, String(b.description ?? row.description), String(b.image ?? row.image), String(b.badge ?? row.badge), JSON.stringify(prods), b.isActive === undefined ? row.is_active : (b.isActive ? 1 : 0), b.featured === undefined ? row.featured : (b.featured ? 1 : 0), now(), row.id);
      const updated = db.prepare('SELECT * FROM collections WHERE id = ?').get(row.id);
      const pMap = new Map(listProducts(true).map(pr => [pr.id, pr]));
      return { body: { collection: collectionOut(updated, pMap) } };
    }
    if (m === 'DELETE') {
      requireAdmin();
      db.prepare('DELETE FROM collections WHERE id = ? OR LOWER(slug) = LOWER(?)').run(key, key);
      return { body: { ok: true } };
    }
  }

  /* ---------- Admin Stats ---------- */
  if (p === '/api/admin/stats' && m === 'GET') {
    requireAdmin();
    const prods = listProducts(true);
    const totalProducts = prods.length;
    const inStockProducts = prods.filter(x => x.stock > 0 && x.active).length;
    const orderStats = db.prepare(`SELECT COUNT(*) AS cnt, COALESCE(SUM(total), 0) AS rev FROM orders WHERE status != 'cancelled'`).get();
    const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
    const todayOrders = db.prepare(`SELECT COUNT(*) AS cnt FROM orders WHERE created_at >= ?`).get(startOfDay.getTime()).cnt;
    const userStats = db.prepare(`SELECT COUNT(*) AS cnt FROM users`).get();
    const recentOrders = db.prepare(`SELECT id, status, payment_method, payment_status, customer, total, created_at FROM orders ORDER BY created_at DESC LIMIT 6`).all().map(o => ({
      orderId: o.id,
      status: o.status,
      paymentMethod: o.payment_method,
      paymentStatus: o.payment_status,
      customer: json(o.customer, {}),
      totalAmount: o.total,
      createdAt: o.created_at,
    }));
    return {
      body: {
        totalProducts,
        inStockProducts,
        totalOrders: orderStats.cnt,
        todayOrders,
        totalRevenue: orderStats.rev,
        totalUsers: userStats.cnt,
        recentOrders,
      },
    };
  }

  /* ---------- Admin Products (Blueprint contract + auto-SKU + collection link) ---------- */
  if (p === '/api/admin/products' && m === 'GET') {
    requireAdmin();
    return { body: { products: listProducts(true) } };
  }
  if (p === '/api/admin/products' && m === 'POST') {
    requireAdmin();
    const existing = listProducts(true);
    const skus = new Set(existing.map(x => x.sku).filter(Boolean));
    const type = String(b.type || b.cat || 'mangalgiri-pattu-sarees');
    const sku = String(b.sku || '').trim() || uniqueSku(type, skus);
    const id = String(b.id || `prod-${Date.now()}`);
    const price = Math.max(0, Math.round(Number(b.price || 0)));
    const mrp = Math.max(price, Math.round(Number(b.mrp || price)));
    const stock = b.inStock === false ? 0 : Math.max(1, Number(b.stock ?? 10));
    const gallery = Array.isArray(b.gallery) ? b.gallery.filter(Boolean) : [];
    const variants = Array.isArray(b.variants) ? b.variants : [];
    const active = b.active === false ? 0 : (price > 0 ? 1 : 0);
    const data = {
      sku,
      type,
      sub: String(b.sub ?? b.subcategory ?? '').trim(),
      category: type,
      categoryName: String(b.categoryName || type),
      badge: String(b.badge || ''),
      image: String(b.image || gallery[0] || ''),
      thumb: String(b.thumb || b.image || gallery[0] || ''),
      img: String(b.image || gallery[0] || ''),
      photos: gallery.length ? gallery : (b.image ? [String(b.image)] : []),
      gallery,
      variants,
      material: String(b.material || ''),
      description: String(b.description || ''),
      care: String(b.care || ''),
      authenticity: String(b.authenticity || ''),
      inStock: stock > 0,
    };
    db.prepare(`
      INSERT INTO products (id, name, cat, price, mrp, stock, active, sort, data, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, String(b.name || 'Untitled Gift').trim(), type, price, mrp, stock, active, existing.length + 1, JSON.stringify(data), now());
    linkProductToCollection(id, type);
    return { status: 201, body: { product: getProduct(id) } };
  }
  if (p.startsWith('/api/admin/products/')) {
    const id = decodeURIComponent(p.slice('/api/admin/products/'.length));
    if (m === 'PUT') {
      requireAdmin();
      const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
      if (!row) throw new HttpError(404, 'Product not found.');
      const curData = json(row.data, {});
      const type = String(b.type ?? b.cat ?? row.cat);
      const price = b.price !== undefined ? Math.max(0, Math.round(Number(b.price))) : row.price;
      const mrp = b.mrp !== undefined ? Math.max(price, Math.round(Number(b.mrp))) : row.mrp;
      const stock = b.inStock !== undefined ? (b.inStock ? Math.max(1, row.stock || 10) : 0) : (b.stock !== undefined ? Number(b.stock) : row.stock);
      const gallery = Array.isArray(b.gallery) ? b.gallery.filter(Boolean) : (curData.gallery || []);
      const variants = Array.isArray(b.variants) ? b.variants : (curData.variants || []);
      const active = b.active === undefined ? (price > 0 ? 1 : row.active) : (b.active ? 1 : 0);
      const data = {
        ...curData,
        sku: String(b.sku ?? curData.sku ?? ''),
        type,
        sub: String(b.sub ?? b.subcategory ?? curData.sub ?? '').trim(),
        category: type,
        categoryName: String(b.categoryName ?? curData.categoryName ?? type),
        badge: String(b.badge ?? curData.badge ?? ''),
        image: String(b.image ?? curData.image ?? curData.img ?? ''),
        thumb: String(b.thumb ?? b.image ?? curData.thumb ?? curData.image ?? ''),
        img: String(b.image ?? curData.img ?? curData.image ?? ''),
        photos: gallery.length ? gallery : (b.image ? [String(b.image)] : (curData.photos || [])),
        gallery,
        variants,
        material: String(b.material ?? curData.material ?? ''),
        description: String(b.description ?? curData.description ?? ''),
        care: String(b.care ?? curData.care ?? ''),
        authenticity: String(b.authenticity ?? curData.authenticity ?? ''),
        inStock: stock > 0,
      };
      db.prepare(`UPDATE products SET name = ?, cat = ?, price = ?, mrp = ?, stock = ?, active = ?, data = ?, updated_at = ? WHERE id = ?`)
        .run(String(b.name ?? row.name).trim(), type, price, mrp, stock, active, JSON.stringify(data), now(), id);
      linkProductToCollection(id, type);
      return { body: { product: getProduct(id) } };
    }
    if (m === 'DELETE') {
      requireAdmin();
      db.prepare('DELETE FROM products WHERE id = ?').run(id);
      return { body: { ok: true } };
    }
  }

  /* ---------- Admin Orders & Shipping ---------- */
  if (p === '/api/admin/orders' && m === 'GET') {
    requireAdmin();
    const rows = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
    const orders = rows.map(r => {
      const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(r.id);
      return {
        orderId: r.id,
        status: r.status,
        paymentMethod: r.payment_method,
        paymentStatus: r.payment_status,
        customer: json(r.customer, {}),
        items,
        subtotal: r.subtotal,
        discount: r.discount,
        shipping: r.shipping,
        totalAmount: r.total,
        tracking: r.tracking,
        createdAt: r.created_at,
      };
    });
    return { body: { orders } };
  }
  if (p.match(/^\/api\/admin\/orders\/[^/]+\/status$/) && m === 'PUT') {
    requireAdmin();
    const orderId = decodeURIComponent(p.split('/')[4]);
    db.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').run(String(b.orderStatus || b.status || 'confirmed').toLowerCase(), now(), orderId);
    return { body: { ok: true } };
  }
  if (p.match(/^\/api\/admin\/orders\/[^/]+\/payment$/) && m === 'PUT') {
    requireAdmin();
    const orderId = decodeURIComponent(p.split('/')[4]);
    db.prepare('UPDATE orders SET payment_status = ?, updated_at = ? WHERE id = ?').run(String(b.paymentStatus || b.status || 'paid').toLowerCase(), now(), orderId);
    return { body: { ok: true } };
  }
  if (p.match(/^\/api\/admin\/orders\/[^/]+\/package$/) && m === 'PUT') {
    requireAdmin();
    const orderId = decodeURIComponent(p.split('/')[4]);
    const ord = db.prepare('SELECT id, status FROM orders WHERE id = ?').get(orderId);
    if (!ord) throw new HttpError(404, 'Order not found.');
    if (ord.status === 'cancelled') throw new HttpError(400, 'Cancelled orders cannot be updated.');

    const parseDim = val => {
      if (val === '' || val === null || val === undefined) return NaN;
      return Number(val);
    };
    const weight = parseDim(b.weight);
    const length = parseDim(b.length);
    const breadth = parseDim(b.breadth);
    const height = parseDim(b.height);
    if (![weight, length, breadth, height].every(n => Number.isFinite(n) && n > 0)) {
      throw new HttpError(400, 'Weight, length, breadth and height must all be positive numbers.');
    }

    db.prepare('UPDATE orders SET package_weight = ?, package_length = ?, package_breadth = ?, package_height = ?, updated_at = ? WHERE id = ?')
      .run(weight, length, breadth, height, now(), orderId);

    return { body: { ok: true, package: { weight, length, breadth, height } } };
  }
  if (p.startsWith('/api/shipping/dispatch/') && m === 'POST') {
    requireAdmin();
    const orderId = decodeURIComponent(p.slice('/api/shipping/dispatch/'.length));
    const ord = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    if (!ord) throw new HttpError(404, 'Order not found.');
    if (ord.status === 'cancelled') throw new HttpError(400, 'Cancelled orders cannot be dispatched.');
    if (String(ord.tracking || '').trim()) {
      throw new HttpError(409, `Order is already dispatched (AWB: ${ord.tracking}).`);
    }
    if (!['confirmed', 'packed'].includes(ord.status)) throw new HttpError(400, 'Only confirmed or packed orders can be dispatched.');

    const isCod = ord.payment_method === 'cod';
    if (!isCod && ord.payment_status !== 'paid') {
      throw new HttpError(400, 'Only paid prepaid orders or COD orders can be dispatched.');
    }

    const courierId = Number(b?.courierId);
    if (!Number.isInteger(courierId) || courierId <= 0) {
      throw new HttpError(400, 'Please select a valid courier before dispatching.');
    }

    const c = json(ord.customer, {});
    const phoneDigits = String(c.phone || '').replace(/\D/g, '');
    const missing = [];
    if (!String(c.name || '').trim()) missing.push('name');
    if (!/^(\d{10}|91\d{10})$/.test(phoneDigits)) missing.push('phone');
    if (!String(c.address || '').trim()) missing.push('address');
    if (!String(c.city || '').trim()) missing.push('city');
    if (!String(c.state || '').trim()) missing.push('state');
    if (!/^[1-9]\d{5}$/.test(String(c.pin || '').trim())) missing.push('PIN code');
    if (missing.length) {
      throw new HttpError(400, `Cannot dispatch: missing or invalid shipping details (${missing.join(', ')}).`);
    }

    const weight = Number(ord.package_weight);
    const length = Number(ord.package_length);
    const breadth = Number(ord.package_breadth);
    const height = Number(ord.package_height);
    if (
      ord.package_weight == null || ord.package_length == null ||
      ord.package_breadth == null || ord.package_height == null ||
      ![weight, length, breadth, height].every(n => Number.isFinite(n) && n > 0)
    ) {
      throw new HttpError(400, 'Please save valid package weight, length, breadth and height before dispatching.');
    }

    const rawItems = db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id').all(ord.id);
    if (!rawItems.length) throw new HttpError(400, 'Order has no items to dispatch.');

    const orderItems = rawItems.map(it => {
      let sku = it.product_id || (it.kind === 'box' ? 'CUSTOM-BOX' : 'ITEM');
      if (it.product_id) {
        const prodRow = db.prepare('SELECT data FROM products WHERE id = ?').get(it.product_id);
        const prodData = prodRow ? json(prodRow.data, {}) : {};
        if (prodData.sku) sku = String(prodData.sku);
      }
      return {
        name: String(it.title || 'Gift Item').slice(0, 120),
        sku: String(sku).slice(0, 50),
        units: it.qty,
        selling_price: it.unit_price
      };
    });

    const itemsSum = orderItems.reduce((s, it) => s + it.selling_price * it.units, 0);
    const shippingCharges = Number(ord.shipping_amount ?? ord.shipping ?? 0);
    const giftwrapCharges = Number(ord.wrap || 0);
    const totalDiscount = Number(ord.discount || 0);
    const computedTotal = Math.round(itemsSum + shippingCharges + giftwrapCharges - totalDiscount);
    if (computedTotal !== Math.round(ord.total)) {
      throw new HttpError(400, `Order total mismatch (${computedTotal} vs ${ord.total}); cannot create Shiprocket order.`);
    }

    let shiprocketOrderId = ord.shiprocket_order_id ? String(ord.shiprocket_order_id) : '';
    let shiprocketShipmentId = ord.shiprocket_shipment_id ? String(ord.shiprocket_shipment_id) : '';

    if (!shiprocketShipmentId) {
      const pickupLocation = getShiprocketPickupLocation();
      const nameParts = String(c.name || '').trim().split(/\s+/);
      const billingFirstName = nameParts[0] || 'Customer';
      const billingLastName = nameParts.slice(1).join(' ');
      const billingPhone = phoneDigits.slice(-10);
      const storeEmail = String(store().email || '').trim();
      const billingEmail = String(c.email || '').trim() || storeEmail || 'orders@handpickedbyharsha.in';
      const isGiftRecipient = Boolean(c.isGift && String(c.rname || '').trim());
      const rPhoneDigits = String(c.rphone || '').replace(/\D/g, '');
      const shippingPhone = /^(\d{10}|91\d{10})$/.test(rPhoneDigits) ? rPhoneDigits.slice(-10) : billingPhone;

      const payload = {
        order_id: ord.id,
        order_date: new Date(ord.created_at).toISOString().slice(0, 16).replace('T', ' '),
        pickup_location: pickupLocation,
        billing_customer_name: billingFirstName,
        billing_last_name: billingLastName,
        billing_address: String(c.address).trim(),
        billing_city: String(c.city).trim(),
        billing_pincode: String(c.pin).trim(),
        billing_state: String(c.state).trim(),
        billing_country: 'India',
        billing_email: billingEmail,
        billing_phone: billingPhone,
        shipping_is_billing: !isGiftRecipient,
        ...(isGiftRecipient ? {
          shipping_customer_name: String(c.rname).trim(),
          shipping_address: String(c.address).trim(),
          shipping_city: String(c.city).trim(),
          shipping_pincode: String(c.pin).trim(),
          shipping_state: String(c.state).trim(),
          shipping_country: 'India',
          shipping_phone: shippingPhone
        } : {}),
        order_items: orderItems,
        payment_method: isCod ? 'COD' : 'Prepaid',
        shipping_charges: shippingCharges,
        giftwrap_charges: giftwrapCharges,
        total_discount: totalDiscount,
        sub_total: itemsSum,
        length,
        breadth,
        height,
        weight
      };

      let created;
      try {
        created = await createShiprocketOrder(payload);
      } catch (e) {
        throw new HttpError(e.status || 502, e.publicMessage || 'Unable to create Shiprocket order.');
      }

      shiprocketOrderId = created.shiprocketOrderId;
      shiprocketShipmentId = created.shiprocketShipmentId;
      const tCreate = now();
      db.prepare('UPDATE orders SET shiprocket_order_id = ?, shiprocket_shipment_id = ?, updated_at = ? WHERE id = ?')
        .run(shiprocketOrderId, shiprocketShipmentId, tCreate, ord.id);
      db.prepare('INSERT INTO order_events (order_id, status, note, by_admin, created_at) VALUES (?,?,?,?,?)')
        .run(ord.id, ord.status, `Shiprocket order created (Shipment ID: ${shiprocketShipmentId})`, 1, tCreate);
    }

    let assigned;
    try {
      assigned = await assignShiprocketAwb({ shipmentId: shiprocketShipmentId, courierId });
    } catch (e) {
      throw new HttpError(e.status || 502, e.publicMessage || 'Shiprocket order created, but AWB assignment failed. Please retry.');
    }

    const tShip = now();
    db.prepare('UPDATE orders SET status = ?, tracking = ?, courier_id = ?, courier_name = ?, updated_at = ? WHERE id = ?')
      .run('shipped', assigned.awbCode, assigned.courierId, assigned.courierName, tShip, ord.id);
    db.prepare('INSERT INTO order_events (order_id, status, note, by_admin, created_at) VALUES (?,?,?,?,?)')
      .run(ord.id, 'shipped', `Shipped via ${assigned.courierName || 'Shiprocket'} (AWB: ${assigned.awbCode})`, 1, tShip);

    return {
      body: {
        ok: true,
        orderId: ord.id,
        shiprocketOrderId,
        shiprocketShipmentId,
        courierId: assigned.courierId,
        courierName: assigned.courierName,
        awbCode: assigned.awbCode,
        status: 'shipped'
      }
    };
  }
  if ((p.startsWith('/api/shipping/live/') || p.startsWith('/api/shipping/track/')) && m === 'GET') {
    requireAdmin();
    const key = decodeURIComponent(p.split('/').pop());
    const ord = db.prepare('SELECT id, status, tracking, courier_name, updated_at FROM orders WHERE id = ? OR tracking = ?').get(key, key);
    if (!ord) throw new HttpError(404, 'Shipment not found.');
    return {
      body: {
        orderId: ord.id,
        awbCode: ord.tracking || 'Pending dispatch',
        status: ord.status,
        courierName: ord.courier_name || (ord.tracking ? 'Shiprocket' : 'Not assigned'),
        updatedAt: ord.updated_at,
      },
    };
  }
  if (p.startsWith('/api/shipping/serviceability/') && m === 'GET') {
    requireAdmin();
    const orderId = decodeURIComponent(p.slice('/api/shipping/serviceability/'.length));
    const ord = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    if (!ord) throw new HttpError(404, 'Order not found.');
    if (ord.status === 'cancelled') throw new HttpError(400, 'Cancelled orders are not eligible for courier checking.');

    const c = json(ord.customer, {});
    const deliveryPostcode = String(c.pin || '').trim();
    if (!/^[1-9]\d{5}$/.test(deliveryPostcode)) {
      throw new HttpError(400, 'Order has a missing or invalid 6-digit delivery PIN code.');
    }

    const weight = Number(ord.package_weight);
    const length = Number(ord.package_length);
    const breadth = Number(ord.package_breadth);
    const height = Number(ord.package_height);
    if (
      ord.package_weight == null || ord.package_length == null ||
      ord.package_breadth == null || ord.package_height == null ||
      ![weight, length, breadth, height].every(n => Number.isFinite(n) && n > 0)
    ) {
      throw new HttpError(400, 'Please save valid package weight, length, breadth and height before checking couriers.');
    }

    const cod = ord.payment_method === 'cod';
    try {
      const result = await checkShiprocketServiceability({
        deliveryPostcode,
        weight,
        length,
        breadth,
        height,
        cod
      });
      return {
        body: {
          ok: true,
          orderId: ord.id,
          pickupLocation: result.pickupLocation,
          pickupPostcode: result.pickupPostcode,
          pickup: result.pickup,
          deliveryPostcode,
          cod,
          couriers: result.couriers
        }
      };
    } catch (e) {
      throw new HttpError(e.status || 502, e.publicMessage || 'Unable to check Shiprocket courier serviceability.');
    }
  }

  /* ---------- Admin Users ---------- */
  if (p === '/api/admin/users' && m === 'GET') {
    requireAdmin();
    const rows = db.prepare('SELECT id, email, name, phone, role, created_at FROM users ORDER BY created_at DESC').all();
    return { body: { users: rows } };
  }
  if (p.match(/^\/api\/admin\/users\/[^/]+\/role$/) && m === 'PUT') {
    requireAdmin();
    const id = Number(p.split('/')[4]);
    const role = b.role === 'admin' ? 'admin' : 'customer';
    db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
    return { body: { ok: true, role } };
  }
  if (p.match(/^\/api\/admin\/users\/[^/]+$/) && m === 'DELETE') {
    requireAdmin();
    const id = Number(p.split('/')[4]);
    if (user && user.id === id) throw new HttpError(400, 'Cannot delete your own admin account.');
    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    return { body: { ok: true } };
  }

  return undefined;
}
