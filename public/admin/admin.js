/* Handpicked by Harsha — Luxury Admin Portal */
(() => {
  const app = document.getElementById('app');
  const toastEl = document.getElementById('toast');

  const LOGO_SVG = `
    <svg class="ink-svg" viewBox="0 0 172 66" aria-hidden="true">
      <defs>
        <linearGradient id="ink-gold-admin" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#a8843f"/><stop offset=".5" stop-color="#f3e1b4"/><stop offset="1" stop-color="#b8924f"/>
        </linearGradient>
      </defs>
      <text class="ink-t" x="3" y="36">Handpicked</text>
      <text class="ink-t" x="41" y="60">by Harsha</text>
      <text class="ink-heart" x="118" y="59">♡</text>
    </svg>`;

  const STANDARD_CATS = [
    { slug: 'jewellery', label: 'Jewellery', prefix: 'JW' },
    { slug: 'cosmetics', label: 'Cosmetics & Makeup', prefix: 'MK' },
    { slug: 'bags', label: 'Bags & wallets', prefix: 'BG' },
    { slug: 'hampers', label: 'Hampers', prefix: 'HM' },
    { slug: 'perfume', label: 'Perfumes & Fragrances', prefix: 'PF' },
    { slug: 'accessories', label: 'Accessories', prefix: 'AC' },
    { slug: 'soft-toys', label: 'Soft Toys', prefix: 'ST' },
    { slug: 'candles', label: 'Candles', prefix: 'CN' },
    { slug: 'add-ons', label: 'Cute Add-ons', prefix: 'AO' },
    { slug: 'keepsakes', label: 'Keepsakes & Notes', prefix: 'KS' },
    { slug: 'corporate', label: 'Corporate Gifting', prefix: 'CP' },
    { slug: 'mehendi', label: 'Mehendi & Wedding Favours', prefix: 'MH' },
  ];

  const FIELD_LABELS = {
    text: 'Announcement Text',
    code: 'Promo Code',
    link: 'Link URL',
    eyebrow: 'Eyebrow Label',
    headline: 'Headline (supports <em> & <br>)',
    subtitle: 'Subtitle',
    ctaLabel: 'Button Label',
    ctaLink: 'Button Link',
    cta2Label: 'Secondary Button Label',
    cta2Link: 'Secondary Button Link',
    builderEyebrow: 'Builder Page Eyebrow',
    builderHeadline: 'Builder Page Headline',
    builderSubtitle: 'Builder Page Subtitle',
    minItems: 'Min Items in Box',
    maxItems: 'Max Items in Box',
    body1: 'Paragraph 1',
    body2: 'Paragraph 2',
    signature: 'Signature Line',
    image: 'Image',
    img: 'Image',
    video: 'Banner Video (MP4 / WebM / MOV)',
    bannerType: 'Banner Media Type',
    cta: 'Card Button Label',
    brandTagline: 'Brand Tagline',
    whatsapp: 'WhatsApp Number',
    instagram: 'Instagram URL',
    supportEmail: 'Support Email',
    footerNote: 'Footer Note',
    id: 'ID / Slug',
    name: 'Name',
    title: 'Title',
    line: 'Short Caption',
    num: 'Highlight / Stat',
    big: 'Highlight Value',
    for: 'Recipient Key (e.g. girlfriend)',
    occ: 'Occasion Key (optional)',
    href: 'Custom Link (optional)',
    dark: 'Card Theme',
    price: 'Extra Price (₹)',
    color: 'Color Hex',
    q: 'Question',
    a: 'Answer',
    bio: 'Bio Description',
    profileImage: 'Profile / Brand Photo',
    whatsappMsg: 'Default WhatsApp Message',
    qrImage: 'QR Code Image (UPI / WhatsApp)',
    qrLabel: 'QR Code Caption',
    upiId: 'UPI ID (optional)',
    showQrOnBio: 'Show QR Code on Bio Page',
    showQrOnCheckout: 'Show QR Code on Checkout & Order',
    cleanMode: 'No-Add / Ad-Free Bio Mode',
    url: 'Link URL',
    group: 'Group',
    badge: 'Badge (optional)',
  };

  const SECTION_META = [
    {
      key: 'announcement_bar',
      label: 'Announcement Bar',
      fields: [
        { k: 'text', type: 'text' },
        { k: 'code', type: 'text' },
        { k: 'link', type: 'text' },
      ],
    },
    {
      key: 'hero',
      label: 'Hero 3D Carousel',
      fields: [
        { k: 'eyebrow', type: 'text' },
        { k: 'headline', type: 'text' },
        { k: 'subtitle', type: 'text' },
        { k: 'ctaLabel', type: 'text' },
        { k: 'ctaLink', type: 'text' },
        { k: 'cta2Label', type: 'text' },
        { k: 'cta2Link', type: 'text' },
      ],
      productPicker: { label: 'Featured Carousel Products', hint: 'Leave empty to use automatic selection (up to 21 products).' },
    },
    {
      key: 'journey',
      label: 'Gift Journey Bar',
      fields: [{ k: 'eyebrow', type: 'text' }],
      lists: [
        {
          key: 'steps',
          itemLabel: 'Step',
          title: 'Journey Steps',
          template: () => ({ title: 'New step', subtitle: 'Short detail' }),
          schema: [
            { k: 'title', type: 'text' },
            { k: 'subtitle', type: 'text' },
          ],
        },
      ],
    },
    {
      key: 'categories',
      label: 'Category Medals',
      fields: [],
      lists: [
        {
          key: 'items',
          itemLabel: 'Category',
          title: 'Homepage Categories',
          hint: 'Load defaults to edit, reorder, or remove individual category medals.',
          seedFn: () => (window.CATEGORIES || []).map(c => ({ id: c.id, name: c.name, line: c.line || '', img: c.img || '', link: `#/shop?cat=${c.id}` })),
          template: () => ({ id: `cat-${Date.now().toString(36)}`, name: 'New category', line: '', img: '', link: '#/shop' }),
          schema: [
            { k: 'id', type: 'text' },
            { k: 'name', type: 'text' },
            { k: 'line', type: 'text' },
            { k: 'link', type: 'text' },
            { k: 'img', type: 'image' },
          ],
        },
      ],
    },
    {
      key: 'gift_builder',
      label: 'Build Your Box',
      fields: [
        { k: 'eyebrow', type: 'text' },
        { k: 'headline', type: 'text' },
        { k: 'subtitle', type: 'text' },
        { k: 'ctaLabel', type: 'text' },
        { k: 'ctaLink', type: 'text' },
        { k: 'builderEyebrow', type: 'text' },
        { k: 'builderHeadline', type: 'text' },
        { k: 'builderSubtitle', type: 'text' },
        { k: 'minItems', type: 'number' },
        { k: 'maxItems', type: 'number' },
      ],
      lists: [
        {
          key: 'packs',
          itemLabel: 'Packaging Box',
          title: 'Box Packaging Options',
          hint: 'Customers choose one packaging option in Step 3. Price is added automatically on server & storefront.',
          template: () => ({ id: `pack-${Date.now().toString(36)}`, name: 'Luxury Gift Box', price: 0, line: 'Rigid box with satin tissue', img: '' }),
          schema: [
            { k: 'id', type: 'text' },
            { k: 'name', type: 'text' },
            { k: 'price', type: 'number' },
            { k: 'line', type: 'text' },
            { k: 'img', type: 'image' },
          ],
        },
        {
          key: 'ribbons',
          itemLabel: 'Ribbon',
          title: 'Ribbon Colors',
          template: () => ({ id: `ribbon-${Date.now().toString(36)}`, name: 'Gold', color: '#b39760' }),
          schema: [
            { k: 'id', type: 'text' },
            { k: 'name', type: 'text' },
            { k: 'color', type: 'color' },
          ],
        },
        {
          key: 'items',
          itemLabel: 'Hamper Tile',
          title: 'Homepage “Customise a Hamper” Tiles',
          hint: 'Leave empty to use default tiles (For Her, For Him, Kids, Couple, Corporate), or load defaults to edit/delete.',
          seedFn: () => (window.CUSTOMISE || []).map(c => ({ id: c.id, name: c.name, line: c.line || '', img: c.img || '', for: c.options?.[0]?.for || '', occ: c.options?.[0]?.occ || '', href: '' })),
          template: () => ({ id: `tile-${Date.now().toString(36)}`, name: 'For Someone Special', line: 'Thoughtfully picked', img: '', for: 'girlfriend', occ: '', href: '' }),
          schema: [
            { k: 'id', type: 'text' },
            { k: 'name', type: 'text' },
            { k: 'line', type: 'text' },
            { k: 'for', type: 'text' },
            { k: 'occ', type: 'text' },
            { k: 'href', type: 'text' },
            { k: 'img', type: 'image' },
          ],
        },
      ],
      productPicker: { label: 'Eligible Products for Build Your Box', hint: 'Leave empty to allow all non-add-on active products.' },
    },
    {
      key: 'private_edit',
      label: 'The Private Edit',
      fields: [
        { k: 'eyebrow', type: 'text' },
        { k: 'headline', type: 'text' },
        { k: 'ctaLabel', type: 'text' },
        { k: 'ctaLink', type: 'text' },
      ],
      productPicker: { label: 'Products in Private Edit', hint: 'Leave empty to auto-sort by highest discount.' },
    },
    {
      key: 'curated_hampers',
      label: 'Curated Hampers',
      fields: [
        { k: 'eyebrow', type: 'text' },
        { k: 'headline', type: 'text' },
        { k: 'subtitle', type: 'text' },
        { k: 'ctaLabel', type: 'text' },
        { k: 'ctaLink', type: 'text' },
      ],
      productPicker: { label: 'Hampers to Show', hint: 'Leave empty to show all products in the hampers category.' },
    },
    {
      key: 'offer_split',
      label: 'Offer Split Cards',
      fields: [],
      lists: [
        {
          key: 'items',
          itemLabel: 'Offer Card',
          title: 'Promotional Offer Cards',
          template: () => ({ num: 'NEW', title: 'Special offer', subtitle: 'Add offer details', link: '#/shop', dark: 'false' }),
          schema: [
            { k: 'num', type: 'text' },
            { k: 'title', type: 'text' },
            { k: 'subtitle', type: 'text' },
            { k: 'link', type: 'text' },
            { k: 'dark', type: 'select', options: [['false', 'Light Card'], ['true', 'Dark Card']] },
          ],
        },
      ],
    },
    {
      key: 'wedding',
      label: 'Wedding Collection',
      fields: [
        { k: 'eyebrow', type: 'text' },
        { k: 'headline', type: 'text' },
        { k: 'subtitle', type: 'textarea' },
        { k: 'bannerType', type: 'select', label: 'Banner Media Type', options: [['video', 'Banner Video'], ['image', 'Banner Photo']] },
        { k: 'video', type: 'video', label: 'Banner Video (MP4 / WebM / MOV)', defaultSrc: () => window.VIDEOS?.couple?.src || '' },
        { k: 'image', type: 'image', label: 'Banner Photo (used when Banner Media Type is "Banner Photo")' },
      ],
      lists: [
        {
          key: 'items',
          itemLabel: 'Wedding Card',
          title: 'Wedding Collection Cards',
          seedFn: () => (window.WEDDING || []).map(w => ({ id: w.id, name: w.name, line: w.line || '', cta: 'Shop now', img: w.img || '', link: `#/shop?for=${w.id}` })),
          template: () => ({ id: `wed-${Date.now().toString(36)}`, name: 'For the family', line: 'Thoughtful keepsakes', cta: 'Shop now', img: '', link: '#/shop?occ=wedding' }),
          schema: [
            { k: 'id', type: 'text' },
            { k: 'name', type: 'text' },
            { k: 'line', type: 'text' },
            { k: 'cta', type: 'text' },
            { k: 'link', type: 'text' },
            { k: 'img', type: 'image' },
          ],
        },
      ],
    },
    {
      key: 'reviews_reels',
      label: 'Reviews & Reels',
      fields: [
        { k: 'eyebrow', type: 'text' },
        { k: 'headline', type: 'text' },
        { k: 'subtitle', type: 'text' },
      ],
    },
    {
      key: 'jewellery_edit',
      label: 'The Jewellery Edit',
      fields: [
        { k: 'eyebrow', type: 'text' },
        { k: 'headline', type: 'text' },
        { k: 'subtitle', type: 'text' },
        { k: 'ctaLabel', type: 'text' },
        { k: 'ctaLink', type: 'text' },
      ],
      productPicker: { label: 'Featured Grid Products', hint: 'Leave empty to show the default 8 pieces.' },
    },
    {
      key: 'story',
      label: 'Brand Story',
      fields: [
        { k: 'eyebrow', type: 'text' },
        { k: 'headline', type: 'text' },
        { k: 'body1', type: 'textarea' },
        { k: 'body2', type: 'textarea' },
        { k: 'signature', type: 'text' },
        { k: 'ctaLabel', type: 'text' },
        { k: 'ctaLink', type: 'text' },
        { k: 'image', type: 'image', label: 'Main Story Photo' },
        { k: 'video', type: 'video', label: 'Story Inset Video (MP4 / WebM / MOV)', defaultSrc: () => window.VIDEOS?.ring?.src || '' },
      ],
    },
    {
      key: 'corporate_band',
      label: 'Corporate Band',
      fields: [
        { k: 'eyebrow', type: 'text' },
        { k: 'headline', type: 'text' },
        { k: 'subtitle', type: 'textarea' },
        { k: 'ctaLabel', type: 'text' },
        { k: 'ctaLink', type: 'text' },
      ],
      lists: [
        {
          key: 'points',
          itemLabel: 'Highlight',
          title: 'Corporate Highlights',
          template: () => ({ big: '50+', text: 'custom branded boxes' }),
          schema: [
            { k: 'big', type: 'text' },
            { k: 'text', type: 'text' },
          ],
        },
      ],
    },
    {
      key: 'trust',
      label: 'Trust Strip',
      fields: [],
      lists: [
        {
          key: 'items',
          itemLabel: 'Trust Item',
          title: 'Trust Badges',
          template: () => ({ title: 'New promise', subtitle: 'Short reassuring detail' }),
          schema: [
            { k: 'title', type: 'text' },
            { k: 'subtitle', type: 'text' },
          ],
        },
      ],
    },
    {
      key: 'faq',
      label: 'Homepage FAQs',
      fields: [
        { k: 'eyebrow', type: 'text' },
        { k: 'headline', type: 'text' },
        { k: 'subtitle', type: 'text' },
        { k: 'ctaLabel', type: 'text' },
        { k: 'ctaLink', type: 'text' },
      ],
      lists: [
        {
          key: 'items',
          itemLabel: 'FAQ',
          title: 'FAQ Items',
          hint: 'Leave empty to show the first 5 default FAQs, or load defaults to edit/delete.',
          seedFn: () => (window.FAQS || []).map(([q, a]) => ({ q, a })),
          template: () => ({ q: '', a: '' }),
          schema: [
            { k: 'q', type: 'text' },
            { k: 'a', type: 'textarea' },
          ],
        },
      ],
    },
    {
      key: 'closing',
      label: 'Closing Banner',
      fields: [
        { k: 'headline', type: 'text' },
        { k: 'ctaLabel', type: 'text' },
        { k: 'ctaLink', type: 'text' },
        { k: 'video', type: 'video', label: 'Background Video (MP4 / WebM / MOV)', defaultSrc: () => window.VIDEOS?.ribbons?.src || '' },
      ],
    },
    {
      key: 'bio_links',
      label: 'Bio, DIY & QR Links',
      fields: [
        { k: 'title', type: 'text' },
        { k: 'bio', type: 'textarea' },
        { k: 'profileImage', type: 'image' },
        { k: 'whatsapp', type: 'text' },
        { k: 'whatsappMsg', type: 'text' },
        { k: 'instagram', type: 'text' },
        { k: 'qrImage', type: 'image' },
        { k: 'qrLabel', type: 'text' },
        { k: 'upiId', type: 'text' },
        { k: 'showQrOnBio', type: 'select', options: [['true', 'Show on #/bio'], ['false', 'Hide']] },
        { k: 'showQrOnCheckout', type: 'select', options: [['true', 'Show on Checkout & Contact'], ['false', 'Hide']] },
        { k: 'cleanMode', type: 'select', options: [['true', 'On (Clean · No Ads)'], ['false', 'Standard']] },
      ],
      lists: [
        {
          key: 'links',
          itemLabel: 'Link',
          title: 'Cosmetic, DIY & Bio Links (No Ads)',
          hint: 'Shown on your #/bio (and #/links) page with zero popups or ads.',
          template: () => ({ title: 'New link', subtitle: '', url: '#/shop?cat=cosmetics', group: 'Cosmetics', badge: '' }),
          schema: [
            { k: 'title', type: 'text' },
            { k: 'subtitle', type: 'text' },
            { k: 'url', type: 'text' },
            { k: 'group', type: 'select', options: [['DIY', 'DIY'], ['Cosmetics', 'Cosmetics'], ['Bio', 'Bio'], ['Shop', 'Shop'], ['Social', 'Social']] },
            { k: 'badge', type: 'text' },
          ],
        },
      ],
    },
    {
      key: 'header_footer',
      label: 'Header & Footer',
      fields: [
        { k: 'brandTagline', type: 'text' },
        { k: 'whatsapp', type: 'text' },
        { k: 'instagram', type: 'text' },
        { k: 'supportEmail', type: 'text' },
        { k: 'footerNote', type: 'text' },
      ],
    },
  ];

  let sectionDraft = null;

  let modalGallery = [];
  let modalVariants = [];
  let orderPollTimer = null;

  let me = null;
  let currentView = 'view-dashboard';
  let allProducts = [];
  let allCollections = [];
  let allOrders = [];
  let allUsers = [];
  let allSections = {};
  let activeSectionKey = 'hero';
  let prodPage = 1;
  const PROD_PER_PAGE = 10;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtMoney = n => '₹' + Number(n || 0).toLocaleString('en-IN');
  const fmtDate = ts => ts ? new Date(ts).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
  const resolveImg = src => {
    if (!src) return '/assets/src/0A2ADC02-7EBF-4F8E-944C-3134619A8E84 2.PNG';
    if (/^photo-/.test(src)) return `https://images.unsplash.com/${src}?w=200&h=200&q=72&auto=format&fit=crop&crop=entropy`;
    if (/^assets\//.test(src)) return '/' + src;
    return src;
  };

  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(() => toastEl.classList.remove('show'), 2800);
  }

  async function api(path, opts = {}) {
    const res = await fetch('/api' + path, {
      method: opts.method || 'GET',
      headers: opts.body instanceof FormData ? {} : { 'Content-Type': 'application/json' },
      body: opts.body instanceof FormData ? opts.body : (opts.body ? JSON.stringify(opts.body) : undefined),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    return data;
  }

  async function uploadImageFile(file) {
    const fd = new FormData();
    fd.append('image', file);
    const res = await api('/upload', { method: 'POST', body: fd });
    toast('Image uploaded successfully');
    return res.url;
  }

  function generateUniqueSku(typeSlug) {
    const found = STANDARD_CATS.find(c => c.slug === typeSlug);
    const prefix = found ? found.prefix : (String(typeSlug || 'HB').replace(/[^a-zA-Z]/g, '').slice(0, 2).toUpperCase().padEnd(2, 'H'));
    const existing = new Set(allProducts.map(p => p.sku).filter(Boolean));
    for (let i = 0; i < 60; i++) {
      const candidate = `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
      if (!existing.has(candidate)) return candidate;
    }
    return `${prefix}-${Date.now().toString().slice(-4)}`;
  }

  /* ---------- Auth ---------- */
  function renderLogin(msg = '') {
    app.innerHTML = `
      <div class="login-wrap">
        <div class="login-card">
          <div class="login-logo">${LOGO_SVG}</div>
          <h1>Owner Portal</h1>
          <p class="sub">Sign in to manage gifts, orders, collections &amp; homepage.</p>
          <form class="login-form" id="loginForm">
            <div class="field"><label>Admin Email</label><input id="loginEmail" type="email" required value="admin@handpickedbyharsha.in" placeholder="owner@handpickedbyharsha.in" /></div>
            <div class="field"><label>Password</label><input id="loginPass" type="password" required value="Harsha@2026" placeholder="••••••••" /></div>
            <button class="btn btn-primary" type="submit">Sign In to Dashboard</button>
            <div class="login-msg" id="loginMsg">${esc(msg)}</div>
          </form>
        </div>
      </div>`;
    document.getElementById('loginForm').onsubmit = async e => {
      e.preventDefault();
      const email = document.getElementById('loginEmail').value.trim();
      const password = document.getElementById('loginPass').value;
      try {
        const r = await api('/auth/email', { method: 'POST', body: { email, password } });
        if (r.user.role !== 'admin') {
          await api('/auth/logout', { method: 'POST', body: {} });
          return renderLogin('This account is not an admin.');
        }
        me = r.user;
        bootShell();
      } catch (err) {
        document.getElementById('loginMsg').textContent = err.message;
      }
    };
  }

  /* ---------- Main Shell ---------- */
  function bootShell() {
    app.innerHTML = `
      <div class="admin-shell">
        <aside class="sidebar" id="sidebar">
          <div class="sb-brand">
            <div>
              ${LOGO_SVG}
              <div class="sb-badge">Owner Dashboard</div>
            </div>
          </div>
          <nav class="sb-nav">
            <button class="nav-btn active" data-view="view-dashboard">📊 Executive Dashboard</button>
            <button class="nav-btn" data-view="view-products">🎁 Products &amp; Gifts</button>
            <button class="nav-btn" data-view="view-orders">📦 Orders Management</button>
            <button class="nav-btn" data-view="view-customers">👥 Customers &amp; Users</button>
            <button class="nav-btn" data-view="view-collections">🪔 Collections</button>
            <button class="nav-btn" data-view="view-categories">🏷️ Categories (Photo &amp; Name)</button>
            <button class="nav-btn" data-view="view-discounts">💸 Discounts &amp; Coupons</button>
            <button class="nav-btn" data-view="view-videos">🎬 Videos &amp; Reels</button>
            <button class="nav-btn" data-view="view-bio">🔗 Bio, DIY &amp; QR Links</button>
            <button class="nav-btn" data-view="view-sections">✨ Homepage CMS</button>
            <button class="nav-btn" data-view="view-uploads">🖼️ Media Uploads</button>
          </nav>
          <div class="sb-foot">
            <a class="sb-link" href="/" target="_blank"><span>Live Storefront</span><span>↗</span></a>
            <button class="sb-link" id="logoutBtn"><span>Sign Out</span><span>→</span></button>
          </div>
        </aside>
        <div class="main-area">
          <header class="topbar">
            <div style="display:flex;align-items:center;gap:12px;">
              <button class="menu-toggle" id="menuToggle">☰</button>
              <div class="topbar-title" id="topbarTitle">Executive Dashboard</div>
            </div>
            <div class="pill gold">${esc(me?.email || 'Admin')}</div>
          </header>
          <main class="content" id="viewContainer"></main>
        </div>
      </div>

      <!-- Product Modal -->
      <div class="modal-backdrop" id="productModal">
        <div class="modal">
          <div class="modal-head">
            <h3 id="prodModalTitle">Add New Product</h3>
            <button class="btn btn-sm" data-close-modal="productModal">✕</button>
          </div>
          <form id="productForm" style="display:grid;gap:12px;">
            <input type="hidden" id="modalProdId" />
            <div class="field"><label>Product Name *</label><input id="modalProdName" required /></div>
            <div class="grid-3">
              <div class="field"><label>Sale Price (₹) *</label><input id="modalProdPrice" type="number" min="0" required /></div>
              <div class="field"><label>MRP (₹)</label><input id="modalProdMrp" type="number" min="0" /></div>
              <div class="field"><label>Discount (%)</label><input id="modalProdDiscountPct" type="number" min="0" max="95" placeholder="0" /></div>
            </div>
            <div class="grid-2">
              <div class="field">
                <label>Loom Category / Collection *</label>
                <select id="modalProdType" required></select>
              </div>
              <div class="field" id="modalProdSubWrap">
                <label>Subcategory</label>
                <select id="modalProdSub"></select>
                <input id="modalProdSubCustom" placeholder="Type subcategory (optional)…" style="display:none;margin-top:6px;" />
              </div>
            </div>
            <div class="grid-2">
              <div class="field">
                <label style="display:flex;justify-content:space-between;align-items:center;">
                  <span>SKU Code</span>
                  <button type="button" class="btn btn-sm" id="regenSkuBtn" style="padding:2px 8px;font-size:11px;">⚡ Auto-Generate</button>
                </label>
                <input id="modalProdSku" />
              </div>
              <div class="field"><label>Special Offer Badge</label><input id="modalProdBadge" placeholder="e.g. New Arrival, Festive" /></div>
            </div>
            <div class="field">
              <label>Stock &amp; Visibility</label>
              <div style="display:flex;gap:8px;">
                <select id="modalProdStock" style="flex:1;"><option value="true">In Stock</option><option value="false">Out of Stock</option></select>
                <select id="modalProdActive" style="flex:1;"><option value="true">Live</option><option value="false">Draft</option></select>
              </div>
            </div>
            <div class="field">
              <label>Primary Image Source</label>
              <div style="display:flex;gap:8px;align-items:center;">
                <input id="modalProdImage" placeholder="/uploads/sarees/..." style="flex:1;" />
                <label class="btn btn-sm" style="margin:0;">Upload File<input type="file" id="modalProdFile" accept="image/*" hidden /></label>
              </div>
              <img id="modalProdPreview" style="margin-top:8px;max-height:110px;border-radius:6px;display:none;border:1px solid var(--border);" />
            </div>
            <div class="field">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <label style="margin:0;">Multi-Photo Gallery</label>
                <label class="btn btn-sm" style="margin:0;">+ Upload Multiple<input type="file" id="modalProdMultiFile" accept="image/*" multiple hidden /></label>
              </div>
              <div id="modalProdGalleryList" style="display:flex;flex-wrap:wrap;gap:8px;"></div>
            </div>
            <div class="field">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <label style="margin:0;">Color Variants</label>
                <button type="button" class="btn btn-sm" id="addVariantBtn">+ Add Color Variant</button>
              </div>
              <div id="modalProdVariantsList" style="display:grid;gap:8px;"></div>
            </div>
            <div class="field"><label>Product Description / Heritage Story</label><textarea id="modalProdDesc" rows="3"></textarea></div>
            <div class="grid-2">
              <div class="field"><label>Material &amp; Specifications</label><textarea id="modalProdMaterial" rows="2"></textarea></div>
              <div class="field"><label>Care Instructions</label><textarea id="modalProdCare" rows="2" placeholder="Keep away from water &amp; perfume..."></textarea></div>
            </div>
            <div class="field"><label>Authenticity &amp; Shipping Policy</label><textarea id="modalProdAuth" rows="2" placeholder="Handcrafted quality check · Ships in 24-48h"></textarea></div>
            <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:6px;">
              <button type="button" class="btn" data-close-modal="productModal">Cancel</button>
              <button type="submit" class="btn btn-primary">Save Product</button>
            </div>
          </form>
        </div>
      </div>

      <!-- Collection Modal -->
      <div class="modal-backdrop" id="collectionModal">
        <div class="modal">
          <div class="modal-head">
            <h3 id="colModalTitle">New Collection</h3>
            <button class="btn btn-sm" data-close-modal="collectionModal">✕</button>
          </div>
          <form id="collectionForm" style="display:grid;gap:12px;">
            <input type="hidden" id="colModalId" />
            <div class="grid-2">
              <div class="field"><label>Collection Name *</label><input id="colModalName" required /></div>
              <div class="field"><label>URL Slug</label><input id="colModalSlug" placeholder="auto-generated" /></div>
            </div>
            <div class="field">
              <label>Collection Thumbnail (Optional)</label>
              <div style="display:flex;gap:8px;align-items:center;">
                <input id="colModalImage" placeholder="Image URL or upload" style="flex:1;" />
                <label class="btn btn-sm" style="margin:0;">Upload Photo<input type="file" id="colModalFile" accept="image/*" hidden /></label>
              </div>
              <img id="colThumbPreview" style="margin-top:8px;max-height:100px;border-radius:6px;display:none;border:1px solid var(--border);" />
            </div>
            <div class="field">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <label style="margin:0;">Select Products to Add <span class="pill" id="colSelectedCount">0 Products Selected</span></label>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="btn btn-sm" id="colSelectAllBtn">Select All</button>
                  <button type="button" class="btn btn-sm" id="colClearBtn">Clear</button>
                </div>
              </div>
              <input id="colPickerSearch" type="search" placeholder="Filter products by name, SKU, material..." style="margin-bottom:8px;" />
              <div class="checklist" id="colProductChecklist"></div>
            </div>
            <div style="display:flex;justify-content:flex-end;gap:10px;">
              <button type="button" class="btn" data-close-modal="collectionModal">Cancel</button>
              <button type="submit" class="btn btn-primary">Save Collection</button>
            </div>
          </form>
        </div>
      </div>

      <!-- Category Modal -->
      <div class="modal-backdrop" id="categoryModal">
        <div class="modal" style="max-width:540px;">
          <div class="modal-head">
            <h3 id="catModalTitle">Edit Category</h3>
            <button class="btn btn-sm" data-close-modal="categoryModal">✕</button>
          </div>
          <form id="categoryForm" style="display:grid;gap:14px;">
            <input type="hidden" id="catModalIdx" />
            <div class="grid-2">
              <div class="field"><label>Category Name *</label><input id="catModalName" required placeholder="e.g. Jewellery" /></div>
              <div class="field"><label>ID / Slug *</label><input id="catModalId" required placeholder="e.g. jewellery" /></div>
            </div>
            <div class="field"><label>Short Caption / Tagline</label><input id="catModalLine" placeholder="e.g. Little treasures" /></div>
            <div class="field"><label>Link URL</label><input id="catModalLink" placeholder="#/shop?cat=jewellery" /></div>
            <div class="field">
              <label>Category Photo</label>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                <img id="catThumbPreview" class="sec-img-prev" src="" alt="" style="width:52px;height:52px;border-radius:50%;display:none;" />
                <input id="catModalImage" placeholder="/uploads/... or photo-... id" style="flex:1;min-width:180px;" />
                <label class="btn btn-gold btn-sm" style="margin:0;white-space:nowrap;">Upload Photo<input type="file" id="catModalFile" accept="image/*" hidden /></label>
                <button type="button" class="btn btn-sm" id="catModalClearImg" title="Clear photo">✕</button>
              </div>
            </div>
            <div style="display:flex;justify-content:flex-end;gap:10px;">
              <button type="button" class="btn" data-close-modal="categoryModal">Cancel</button>
              <button type="submit" class="btn btn-primary">Save Category</button>
            </div>
          </form>
        </div>
      </div>

      <!-- Order Invoice / Packing Slip Modal -->
      <div class="modal-backdrop" id="adminOrderDetailsModal">
        <div class="modal">
          <div class="modal-head no-print">
            <h3>Order Invoice &amp; Packing Slip</h3>
            <div style="display:flex;gap:8px;">
              <button class="btn btn-gold btn-sm" onclick="window.print()">🖨️ Print Packing Slip / Invoice</button>
              <button class="btn btn-sm" data-close-modal="adminOrderDetailsModal">✕</button>
            </div>
          </div>
          <div id="orderInvoiceBody"></div>
        </div>
      </div>
    `;

    document.getElementById('menuToggle').onclick = () => document.getElementById('sidebar').classList.toggle('open');
    document.getElementById('logoutBtn').onclick = async () => {
      await api('/auth/logout', { method: 'POST', body: {} }).catch(() => {});
      me = null;
      renderLogin('Signed out.');
    };
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.onclick = () => switchView(btn.dataset.view);
    });
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.onclick = () => document.getElementById(btn.dataset.closeModal).classList.remove('open');
    });

    wireModals();
    switchView('view-dashboard');
  }

  function switchView(viewId) {
    currentView = viewId;
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.view === viewId));
    document.getElementById('sidebar').classList.remove('open');
    const titles = {
      'view-dashboard': 'Executive Dashboard',
      'view-products': 'Products & Gifts',
      'view-orders': 'Orders Management',
      'view-customers': 'Customers & Users',
      'view-collections': 'Collections',
      'view-categories': 'Categories — Photo & Name',
      'view-discounts': 'Discounts, Coupons & Offers',
      'view-videos': 'Videos & Instagram Reels',
      'view-bio': 'Bio, DIY & Cosmetic Links · QR & WhatsApp',
      'view-sections': 'Front Page Section Editing CMS',
      'view-uploads': 'Media Uploads',
    };
    document.getElementById('topbarTitle').textContent = titles[viewId] || 'Dashboard';

    if (viewId === 'view-dashboard') renderDashboard();
    else if (viewId === 'view-products') renderProducts();
    else if (viewId === 'view-orders') renderOrders();
    else if (viewId === 'view-customers') renderCustomers();
    else if (viewId === 'view-collections') renderCollections();
    else if (viewId === 'view-categories') renderCategories();
    else if (viewId === 'view-discounts') renderDiscounts();
    else if (viewId === 'view-videos') renderVideos();
    else if (viewId === 'view-bio') { activeSectionKey = 'bio_links'; sectionDraft = null; renderSections(false); }
    else if (viewId === 'view-sections') renderSections();
    else if (viewId === 'view-uploads') renderUploads();
  }

  /* ---------- View 1: Executive Dashboard ---------- */
  async function renderDashboard() {
    const vc = document.getElementById('viewContainer');
    vc.innerHTML = '<div class="panel">Loading dashboard…</div>';
    try {
      const s = await api('/admin/stats');
      const rev = s.totalRevenue ?? s.revenue30 ?? 0;
      const ord = s.totalOrders ?? s.orders30 ?? 0;
      const todayOrd = s.todayOrders ?? 0;
      const prod = s.totalProducts ?? s.products ?? 0;
      const inStock = s.inStockProducts ?? s.inStock ?? prod;
      const users = s.totalUsers ?? s.customers ?? 0;
      vc.innerHTML = `
        <div id="todayOrdersAlertBox" class="panel" style="display:${todayOrd > 0 ? 'flex' : 'none'};align-items:center;justify-content:space-between;background:var(--sage);border-color:#c8d2bb;margin-bottom:18px;">
          <div><strong>🔔 ${todayOrd} New Order${todayOrd === 1 ? '' : 's'} Today</strong> · Auto-checking every 30s</div>
          <button class="btn btn-primary btn-sm" id="alertViewOrdersBtn">Review Orders →</button>
        </div>
        <div class="kpi-grid">
          <div class="kpi-card"><div class="kpi-label">Total Revenue</div><div class="kpi-val" id="kpiRevenue">${fmtMoney(rev)}</div><div class="kpi-sub">Confirmed &amp; active orders</div></div>
          <div class="kpi-card"><div class="kpi-label">Total Orders</div><div class="kpi-val" id="kpiOrders">${ord}</div><div class="kpi-sub">${todayOrd} placed today</div></div>
          <div class="kpi-card"><div class="kpi-label">Total Products</div><div class="kpi-val" id="kpiProducts">${prod}</div><div class="kpi-sub" id="kpiStockStatus">${inStock} in stock</div></div>
          <div class="kpi-card"><div class="kpi-label">VIP Customers</div><div class="kpi-val" id="kpiUsers">${users}</div><div class="kpi-sub">Registered accounts</div></div>
        </div>
        <div class="panel">
          <div class="panel-head">
            <h2>Recent Customer Orders</h2>
            <button class="btn btn-primary btn-sm" id="viewAllOrdersBtn">View All Orders →</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Order Ref</th><th>Customer</th><th>Total Value</th><th>Status</th><th>Order Date</th></tr></thead>
              <tbody>
                ${(s.recentOrders || []).length ? s.recentOrders.map(o => `
                  <tr>
                    <td><span class="sku-code">${esc(o.orderId)}</span></td>
                    <td>${esc(o.customer?.name || 'Guest')}</td>
                    <td><strong>${fmtMoney(o.totalAmount)}</strong></td>
                    <td><span class="pill">${esc(o.status)}</span></td>
                    <td>${fmtDate(o.createdAt)}</td>
                  </tr>`).join('') : '<tr><td colspan="5">No orders yet.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>`;
      document.getElementById('viewAllOrdersBtn').onclick = () => switchView('view-orders');
      if (document.getElementById('alertViewOrdersBtn')) {
        document.getElementById('alertViewOrdersBtn').onclick = () => switchView('view-orders');
      }
      clearInterval(orderPollTimer);
      orderPollTimer = setInterval(async () => {
        if (currentView !== 'view-dashboard') return;
        try {
          const fresh = await api('/admin/stats');
          const box = document.getElementById('todayOrdersAlertBox');
          if (box && (fresh.todayOrders || 0) > 0) {
            box.style.display = 'flex';
            box.querySelector('strong').textContent = `🔔 ${fresh.todayOrders} New Order${fresh.todayOrders === 1 ? '' : 's'} Today`;
          }
        } catch {}
      }, 30000);
    } catch (e) {
      vc.innerHTML = `<div class="panel">Error: ${esc(e.message)}</div>`;
    }
  }

  /* ---------- View 2: Products & Gifts ---------- */
  async function renderProducts() {
    const vc = document.getElementById('viewContainer');
    vc.innerHTML = '<div class="panel">Loading products…</div>';
    try {
      const [pRes, cRes] = await Promise.all([api('/admin/products'), api('/collections?all=true')]);
      allProducts = pRes.products || [];
      allCollections = cRes.collections || [];
      populateCategoryDropdowns();

      vc.innerHTML = `
        <div class="panel">
          <div class="panel-head">
            <h2>Product Catalog (${allProducts.length})</h2>
            <button class="btn btn-primary" id="addSareeBtn">+ Add New Product</button>
          </div>
          <div class="toolbar">
            <input type="search" id="prodSearchInput" placeholder="Search by Name, SKU, or Category..." />
            <select id="prodStatusFilter">
              <option value="">All (Live &amp; Drafts)</option>
              <option value="live">Live on Storefront</option>
              <option value="draft">Drafts (₹0 / Hidden)</option>
            </select>
            <select id="prodCategoryFilter"></select>
            <select id="prodSortFilter">
              <option value="default">Default Catalog Order</option>
              <option value="price-asc">Price: Low → High</option>
              <option value="price-desc">Price: High → Low</option>
              <option value="name-asc">Name: A → Z</option>
            </select>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
              <tbody id="prodTableBody"></tbody>
            </table>
          </div>
          <div class="pagination">
            <span id="adminProdPageInfo"></span>
            <div class="page-btns" id="adminProdPaginationBtns"></div>
          </div>
        </div>`;

      populateFilterDropdown();
      document.getElementById('addSareeBtn').onclick = () => openProductModal(null);
      document.getElementById('prodSearchInput').oninput = () => { prodPage = 1; drawProductTable(); };
      document.getElementById('prodStatusFilter').onchange = () => { prodPage = 1; drawProductTable(); };
      document.getElementById('prodCategoryFilter').onchange = () => { prodPage = 1; drawProductTable(); };
      document.getElementById('prodSortFilter').onchange = () => { prodPage = 1; drawProductTable(); };
      drawProductTable();
    } catch (e) {
      vc.innerHTML = `<div class="panel">Error: ${esc(e.message)}</div>`;
    }
  }

  function populateCategoryDropdowns() {
    const sel = document.getElementById('modalProdType');
    if (!sel) return;
    sel.innerHTML = `
      <optgroup label="Standard Loom Categories">
        ${STANDARD_CATS.map(c => `<option value="${c.slug}">${esc(c.label)}</option>`).join('')}
      </optgroup>
      ${allCollections.length ? `<optgroup label="Your Created Collections">
        ${allCollections.map(c => `<option value="${esc(c.slug)}">${esc(c.name)}</option>`).join('')}
      </optgroup>` : ''}`;
  }

  function populateFilterDropdown() {
    const sel = document.getElementById('prodCategoryFilter');
    if (!sel) return;
    sel.innerHTML = `
      <option value="">All Categories &amp; Collections</option>
      <optgroup label="Standard Loom Categories">
        ${STANDARD_CATS.map(c => `<option value="${c.slug}">${esc(c.label)}</option>`).join('')}
      </optgroup>
      ${allCollections.length ? `<optgroup label="Created Collections">
        ${allCollections.map(c => `<option value="${esc(c.slug)}">${esc(c.name)}</option>`).join('')}
      </optgroup>` : ''}`;
  }

  function drawProductTable() {
    const q = (document.getElementById('prodSearchInput')?.value || '').toLowerCase().trim();
    const st = document.getElementById('prodStatusFilter')?.value || '';
    const cat = document.getElementById('prodCategoryFilter')?.value || '';
    const sort = document.getElementById('prodSortFilter')?.value || 'default';

    let list = allProducts.filter(p => {
      const hay = `${p.name} ${p.sku || ''} ${p.categoryName || ''} ${p.cat || ''}`.toLowerCase();
      if (q && !hay.includes(q)) return false;
      if (st === 'live' && (!p.active || p.price <= 0)) return false;
      if (st === 'draft' && (p.active && p.price > 0)) return false;
      if (cat && (p.type !== cat && p.cat !== cat)) return false;
      return true;
    });

    if (sort === 'price-asc') list.sort((a, b) => a.price - b.price);
    else if (sort === 'price-desc') list.sort((a, b) => b.price - a.price);
    else if (sort === 'name-asc') list.sort((a, b) => a.name.localeCompare(b.name));

    const total = list.length;
    const pages = Math.max(1, Math.ceil(total / PROD_PER_PAGE));
    if (prodPage > pages) prodPage = pages;
    const slice = list.slice((prodPage - 1) * PROD_PER_PAGE, prodPage * PROD_PER_PAGE);

    const tbody = document.getElementById('prodTableBody');
    tbody.innerHTML = slice.length ? slice.map(p => `
      <tr>
        <td>
          <div style="display:flex;align-items:center;gap:10px;">
            <img class="thumb" src="${esc(resolveImg(p.image || p.thumb || p.img))}" alt="" />
            <div>
              <strong>${esc(p.name)}</strong>
              ${p.badge ? `<div><span class="pill gold">${esc(p.badge)}</span></div>` : ''}
            </div>
          </div>
        </td>
        <td><code class="sku-code">${esc(p.sku || '—')}</code></td>
        <td><span class="pill">${esc(p.categoryName || p.type || p.cat)}</span></td>
        <td><strong>${fmtMoney(p.price)}</strong> ${p.mrp > p.price ? `<s style="color:var(--muted);font-size:12px;">${fmtMoney(p.mrp)}</s> <span class="pill ok">${Math.round((1 - p.price / p.mrp) * 100)}% OFF</span>` : ''}</td>
        <td><span class="pill ${p.stock > 0 ? 'ok' : 'danger'}">${p.stock > 0 ? 'In Stock' : 'Out of Stock'}</span></td>
        <td>
          <button class="btn btn-sm" data-edit-prod="${esc(p.id)}">Edit</button>
          <button class="btn btn-danger btn-sm" data-del-prod="${esc(p.id)}">Delete</button>
        </td>
      </tr>`).join('') : '<tr><td colspan="6">No products match your filter.</td></tr>';

    document.getElementById('adminProdPageInfo').textContent = `Showing ${slice.length} of ${total} products (Page ${prodPage} of ${pages})`;
    const pBtns = document.getElementById('adminProdPaginationBtns');
    pBtns.innerHTML = `
      <button class="btn btn-sm" ${prodPage <= 1 ? 'disabled' : ''} id="prevProdPage">Prev</button>
      <button class="btn btn-sm" ${prodPage >= pages ? 'disabled' : ''} id="nextProdPage">Next</button>`;
    if (prodPage > 1) document.getElementById('prevProdPage').onclick = () => { prodPage--; drawProductTable(); };
    if (prodPage < pages) document.getElementById('nextProdPage').onclick = () => { prodPage++; drawProductTable(); };

    tbody.querySelectorAll('[data-edit-prod]').forEach(b => {
      b.onclick = () => openProductModal(allProducts.find(x => x.id === b.dataset.editProd));
    });
    tbody.querySelectorAll('[data-del-prod]').forEach(b => {
      b.onclick = async () => {
        if (!confirm('Delete this product?')) return;
        await api(`/admin/products/${encodeURIComponent(b.dataset.delProd)}`, { method: 'DELETE' });
        toast('Product deleted');
        renderProducts();
      };
    });
  }

  function renderGalleryEditor() {
    const box = document.getElementById('modalProdGalleryList');
    if (!box) return;
    box.innerHTML = modalGallery.length ? modalGallery.map((url, idx) => `
      <div style="position:relative;">
        <img src="${esc(resolveImg(url))}" style="width:56px;height:64px;object-fit:cover;border-radius:6px;border:1px solid var(--border);" />
        <button type="button" data-rem-gal="${idx}" style="position:absolute;top:-6px;right:-6px;width:18px;height:18px;border-radius:50%;background:var(--danger);color:#fff;border:0;font-size:11px;line-height:1;">×</button>
      </div>`).join('') : '<span style="font-size:12px;color:var(--muted);">No extra gallery photos yet.</span>';
    box.querySelectorAll('[data-rem-gal]').forEach(b => {
      b.onclick = () => { modalGallery.splice(Number(b.dataset.remGal), 1); renderGalleryEditor(); renderVariantsEditor(); };
    });
  }

  function renderVariantsEditor() {
    const box = document.getElementById('modalProdVariantsList');
    if (!box) return;
    box.innerHTML = modalVariants.length ? modalVariants.map((v, idx) => {
      const imgs = Array.isArray(v.images) ? v.images : (v.image ? [v.image] : []);
      v.images = imgs;
      return `
      <div style="display:grid;gap:10px;padding:12px;border:1px solid var(--border);border-radius:8px;background:var(--cream-2);">
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <input type="color" class="var-color" data-idx="${idx}" value="${esc(v.color || '#b39760')}" title="Swatch color" style="width:36px;height:34px;padding:2px;border:1px solid var(--border);border-radius:4px;flex-shrink:0;" />
          <input type="text" class="var-name" data-idx="${idx}" value="${esc(v.name || '')}" placeholder="Color name (e.g. Rose Gold, Sage Green)" style="flex:1;min-width:160px;padding:7px 10px;border:1px solid var(--border);border-radius:6px;background:#fff;" />
          <select class="var-stock" data-idx="${idx}" style="padding:7px 10px;border:1px solid var(--border);border-radius:6px;background:#fff;">
            <option value="true" ${v.inStock !== false ? 'selected' : ''}>In Stock</option>
            <option value="false" ${v.inStock === false ? 'selected' : ''}>Out of Stock</option>
          </select>
          <button type="button" class="btn btn-danger btn-sm" data-rem-var="${idx}">🗑️ Remove</button>
        </div>
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <span style="font-size:12px;font-weight:600;color:var(--muted);">Variant Photos (${imgs.length})</span>
            <label class="btn btn-sm" style="margin:0;">+ Upload Variant Photos<input type="file" class="var-upload" data-idx="${idx}" accept="image/*" multiple hidden /></label>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
            ${imgs.map((url, pIdx) => `
              <div style="position:relative;">
                <img src="${esc(resolveImg(url))}" style="width:52px;height:60px;object-fit:cover;border-radius:6px;border:1px solid var(--border);background:#fff;" />
                <button type="button" data-rem-var-img="${idx}:${pIdx}" title="Remove photo" style="position:absolute;top:-6px;right:-6px;width:18px;height:18px;border-radius:50%;background:var(--danger);color:#fff;border:0;font-size:11px;line-height:1;">×</button>
              </div>`).join('')}
            ${!imgs.length ? '<span style="font-size:12px;color:var(--muted);">No photos selected for this variant yet.</span>' : ''}
          </div>
          ${modalGallery.length ? `
            <div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--border);">
              <span style="font-size:11px;color:var(--muted);display:block;margin-bottom:4px;">Or quick-pick from product gallery:</span>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${modalGallery.map(gUrl => `
                  <img src="${esc(resolveImg(gUrl))}" data-pick-var-img="${idx}" data-url="${esc(gUrl)}" title="Click to add to this variant" style="width:34px;height:40px;object-fit:cover;border-radius:4px;border:1px solid ${imgs.includes(gUrl) ? 'var(--maroon)' : 'var(--border)'};cursor:pointer;opacity:${imgs.includes(gUrl) ? '1' : '0.65'};" />`).join('')}
              </div>
            </div>` : ''}
        </div>
      </div>`;
    }).join('') : '<span style="font-size:12px;color:var(--muted);">No color variants added (Default only).</span>';

    box.querySelectorAll('.var-color').forEach(el => { el.oninput = () => { modalVariants[el.dataset.idx].color = el.value; }; });
    box.querySelectorAll('.var-name').forEach(el => { el.oninput = () => { modalVariants[el.dataset.idx].name = el.value; }; });
    box.querySelectorAll('.var-stock').forEach(el => { el.onchange = () => { modalVariants[el.dataset.idx].inStock = el.value === 'true'; }; });
    box.querySelectorAll('[data-rem-var]').forEach(b => {
      b.onclick = () => { modalVariants.splice(Number(b.dataset.remVar), 1); renderVariantsEditor(); };
    });
    box.querySelectorAll('[data-rem-var-img]').forEach(b => {
      b.onclick = () => {
        const [vIdx, pIdx] = b.dataset.remVarImg.split(':').map(Number);
        modalVariants[vIdx].images.splice(pIdx, 1);
        modalVariants[vIdx].image = modalVariants[vIdx].images[0] || '';
        renderVariantsEditor();
      };
    });
    box.querySelectorAll('[data-pick-var-img]').forEach(img => {
      img.onclick = () => {
        const vIdx = Number(img.dataset.pickVarImg);
        const url = img.dataset.url;
        if (!modalVariants[vIdx].images.includes(url)) modalVariants[vIdx].images.push(url);
        modalVariants[vIdx].image = modalVariants[vIdx].images[0] || '';
        renderVariantsEditor();
      };
    });
    box.querySelectorAll('.var-upload').forEach(inp => {
      inp.onchange = async e => {
        const files = [...(e.target.files || [])];
        if (!files.length) return;
        const fd = new FormData();
        files.forEach(f => fd.append('images', f));
        const res = await api('/upload/multiple', { method: 'POST', body: fd });
        const vIdx = Number(inp.dataset.idx);
        modalVariants[vIdx].images.push(...(res.urls || []));
        modalVariants[vIdx].image = modalVariants[vIdx].images[0] || '';
        renderVariantsEditor();
        toast(`Added ${res.urls?.length || 0} photo(s) to variant`);
      };
    });
  }

  function populateSubcategoryDropdown(catSlug, selectedSub = '') {
    const sel = document.getElementById('modalProdSub');
    const customInp = document.getElementById('modalProdSubCustom');
    if (!sel || !customInp) return;
    const tree = (window.SUBCATEGORIES && window.SUBCATEGORIES[catSlug]) || [];
    const cur = String(selectedSub || '').trim();
    if (!tree.length) {
      sel.style.display = 'none';
      sel.innerHTML = '';
      customInp.style.display = 'block';
      customInp.style.marginTop = '0';
      customInp.placeholder = 'Custom / Other subcategory (optional)';
      customInp.value = cur;
      return;
    }
    const flatValues = new Set();
    let html = `<option value="">— Select subcategory —</option>`;
    for (const node of tree) {
      if (Array.isArray(node.children) && node.children.length) {
        flatValues.add(node.name);
        node.children.forEach(ch => flatValues.add(ch));
        html += `<optgroup label="${esc(node.name)}">` +
          `<option value="${esc(node.name)}">${esc(node.name)} (All)</option>` +
          node.children.map(ch => `<option value="${esc(ch)}">${esc(ch)}</option>`).join('') +
          `</optgroup>`;
      } else {
        flatValues.add(node.name);
        html += `<option value="${esc(node.name)}">${esc(node.name)}</option>`;
      }
    }
    html += `<option value="__custom__">+ Custom / Other…</option>`;
    sel.innerHTML = html;
    sel.style.display = 'block';
    customInp.style.marginTop = '6px';
    customInp.placeholder = 'Type custom subcategory…';
    if (!cur) {
      sel.value = '';
      customInp.style.display = 'none';
      customInp.value = '';
    } else if (flatValues.has(cur)) {
      sel.value = cur;
      customInp.style.display = 'none';
      customInp.value = '';
    } else {
      sel.value = '__custom__';
      customInp.style.display = 'block';
      customInp.value = cur;
    }
  }

  function openProductModal(prod) {
    populateCategoryDropdowns();
    const isEdit = !!prod;
    document.getElementById('prodModalTitle').textContent = isEdit ? 'Edit Product' : 'Add New Product';
    document.getElementById('modalProdId').value = prod?.id || '';
    document.getElementById('modalProdName').value = prod?.name || '';
    document.getElementById('modalProdPrice').value = prod?.price ?? '';
    document.getElementById('modalProdMrp').value = prod?.mrp ?? '';
    const dPctEl = document.getElementById('modalProdDiscountPct');
    if (dPctEl) dPctEl.value = prod?.mrp > prod?.price && prod.mrp > 0 ? Math.round((1 - prod.price / prod.mrp) * 100) : 0;
    const typeVal = prod?.type || prod?.cat || STANDARD_CATS[0].slug;
    document.getElementById('modalProdType').value = typeVal;
    populateSubcategoryDropdown(typeVal, prod?.sub || '');
    document.getElementById('modalProdSku').value = isEdit ? (prod.sku || generateUniqueSku(typeVal)) : generateUniqueSku(typeVal);
    document.getElementById('modalProdBadge').value = prod?.badge || '';
    document.getElementById('modalProdStock').value = (prod ? prod.stock > 0 : true) ? 'true' : 'false';
    document.getElementById('modalProdActive').value = (prod ? !!prod.active : true) ? 'true' : 'false';
    const img = prod?.image || prod?.thumb || prod?.img || '';
    document.getElementById('modalProdImage').value = img;
    const prev = document.getElementById('modalProdPreview');
    prev.src = img ? resolveImg(img) : '';
    prev.style.display = img ? 'block' : 'none';
    modalGallery = Array.isArray(prod?.gallery) ? [...prod.gallery] : (Array.isArray(prod?.photos) ? [...prod.photos] : []);
    modalVariants = Array.isArray(prod?.variants) ? structuredClone(prod.variants) : [];
    renderGalleryEditor();
    renderVariantsEditor();
    document.getElementById('modalProdDesc').value = prod?.description || '';
    document.getElementById('modalProdMaterial').value = prod?.material || '';
    document.getElementById('modalProdCare').value = prod?.care || '';
    document.getElementById('modalProdAuth').value = prod?.authenticity || '';

    document.getElementById('modalProdType').onchange = e => {
      const catVal = e.target.value;
      populateSubcategoryDropdown(catVal, '');
      if (!isEdit) document.getElementById('modalProdSku').value = generateUniqueSku(catVal);
    };
    document.getElementById('productModal').classList.add('open');
  }

  /* ---------- View 3: Orders Management ---------- */
  async function renderOrders() {
    const vc = document.getElementById('viewContainer');
    vc.innerHTML = '<div class="panel">Loading orders…</div>';
    try {
      const res = await api('/admin/orders');
      allOrders = res.orders || [];
      vc.innerHTML = `
        <div class="panel">
          <div class="panel-head">
            <h2>Orders Management <span class="pill">${allOrders.length}</span></h2>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <input type="search" id="orderSearchInput" placeholder="Search customer, order #, or SKU..." style="padding:8px 12px;border:1px solid var(--border);border-radius:6px;min-width:220px;" />
              <select id="orderStatusFilter">
                <option value="">All Statuses</option>
                <option value="placed">PLACED</option>
                <option value="confirmed">CONFIRMED</option>
                <option value="packed">PREPARING / PACKED</option>
                <option value="shipped">DISPATCHED</option>
                <option value="delivered">DELIVERED</option>
              </select>
            </div>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Order # &amp; Date</th><th>Customer</th><th>Total</th><th>Payment</th><th>Fulfillment</th><th>Actions</th></tr></thead>
              <tbody id="ordersTableBody"></tbody>
            </table>
          </div>
        </div>`;
      document.getElementById('orderSearchInput').oninput = drawOrdersTable;
      document.getElementById('orderStatusFilter').onchange = drawOrdersTable;
      drawOrdersTable();
    } catch (e) {
      vc.innerHTML = `<div class="panel">Error: ${esc(e.message)}</div>`;
    }
  }

  function drawOrdersTable() {
    const st = document.getElementById('orderStatusFilter')?.value || '';
    const q = (document.getElementById('orderSearchInput')?.value || '').toLowerCase().trim();
    const list = allOrders.filter(o => {
      if (st && o.status !== st) return false;
      if (q) {
        const hay = `${o.orderId} ${o.customer?.name || ''} ${o.customer?.phone || ''} ${(o.items || []).map(i => i.name).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const tbody = document.getElementById('ordersTableBody');
    tbody.innerHTML = list.length ? list.map(o => `
      <tr>
        <td><span class="sku-code">${esc(o.orderId)}</span><div style="font-size:11.5px;color:var(--muted);">${fmtDate(o.createdAt)}</div></td>
        <td><strong>${esc(o.customer?.name || 'Guest')}</strong><div style="font-size:12px;color:var(--muted);">${esc(o.customer?.phone || '')}</div></td>
        <td><strong>${fmtMoney(o.totalAmount)}</strong></td>
        <td>
          <select class="ord-pay" data-id="${esc(o.orderId)}">
            ${['pending', 'paid', 'refunded'].map(s => `<option value="${s}" ${o.paymentStatus === s ? 'selected' : ''}>${s.toUpperCase()}</option>`).join('')}
          </select>
        </td>
        <td>
          <select class="ord-stat" data-id="${esc(o.orderId)}">
            ${['placed', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'].map(s => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s.toUpperCase()}</option>`).join('')}
          </select>
        </td>
        <td style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-gold btn-sm" data-dispatch="${esc(o.orderId)}">🚚 Dispatch</button>
          ${o.tracking ? `<button class="btn btn-sm" data-track="${esc(o.orderId)}">📍 Track</button>` : ''}
          <button class="btn btn-sm" data-invoice="${esc(o.orderId)}">🧾 Invoice</button>
        </td>
      </tr>`).join('') : '<tr><td colspan="6">No orders found.</td></tr>';

    tbody.querySelectorAll('.ord-pay').forEach(sel => {
      sel.onchange = async () => {
        await api(`/admin/orders/${encodeURIComponent(sel.dataset.id)}/payment`, { method: 'PUT', body: { paymentStatus: sel.value } });
        toast('Payment status updated');
      };
    });
    tbody.querySelectorAll('.ord-stat').forEach(sel => {
      sel.onchange = async () => {
        await api(`/admin/orders/${encodeURIComponent(sel.dataset.id)}/status`, { method: 'PUT', body: { orderStatus: sel.value } });
        toast('Order status updated');
      };
    });
    tbody.querySelectorAll('[data-dispatch]').forEach(b => {
      b.onclick = () => openInvoiceModal(allOrders.find(x => x.orderId === b.dataset.dispatch));
    });
    tbody.querySelectorAll('[data-track]').forEach(b => {
      b.onclick = async () => {
        const r = await api(`/shipping/live/${encodeURIComponent(b.dataset.track)}`);
        toast(`${r.courierName} · AWB: ${r.awbCode} (${r.status})`);
      };
    });
    tbody.querySelectorAll('[data-invoice]').forEach(b => {
      b.onclick = () => openInvoiceModal(allOrders.find(x => x.orderId === b.dataset.invoice));
    });
  }

  function openInvoiceModal(o) {
    if (!o) return;
    const c = o.customer || {};
    const statePin = [c.state, c.pin].map(v => String(v ?? '').trim()).filter(Boolean).join(' - ');
    const fullAddress = [c.address, c.city, statePin].map(v => String(v ?? '').trim()).filter(Boolean).join(', ');
    document.getElementById('orderInvoiceBody').innerHTML = `
      <div style="border:1px solid var(--border);padding:20px;border-radius:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border);padding-bottom:12px;margin-bottom:14px;">
          <div>${LOGO_SVG}</div>
          <div style="text-align:right;">
            <strong>Order #${esc(o.orderId)}</strong>
            <div style="font-size:12px;color:var(--muted);">${fmtDate(o.createdAt)}</div>
            ${o.tracking ? `<div class="pill ok">AWB: ${esc(o.tracking)}</div>` : ''}
          </div>
        </div>
        <div style="margin-bottom:14px;">
          <strong>Customer:</strong> ${esc(c.name || 'Guest')} · ${esc(c.phone || '')} · ${esc(c.email || '')}<br/>
          <strong>Address:</strong> ${esc(fullAddress || '—')}
        </div>
        <table>
          <thead><tr><th>Item</th><th>Qty</th><th>Price</th></tr></thead>
          <tbody>
            ${(o.items || []).map(it => `<tr><td>${esc(it.name)}</td><td>${it.qty}</td><td>${fmtMoney(it.price * it.qty)}</td></tr>`).join('')}
          </tbody>
        </table>
        <div style="margin-top:14px;border-top:1px solid var(--border);padding-top:10px;display:flex;flex-direction:column;gap:4px;align-items:flex-end;font-size:13.5px;">
          <div>Product Subtotal: <strong>${fmtMoney(o.subtotal ?? o.totalAmount)}</strong></div>
          ${o.discount ? `<div style="color:#1b6b3a;">Discount${o.discountLabel ? ` (${esc(o.discountLabel)})` : ''}: <strong>− ${fmtMoney(o.discount)}</strong></div>` : ''}
          ${o.wrap ? `<div>Gift Wrap: <strong>${fmtMoney(o.wrap)}</strong></div>` : ''}
          <div>Delivery Charge: <strong>${(o.shippingAmount ?? o.shipping ?? 0) > 0 ? fmtMoney(o.shippingAmount ?? o.shipping) : 'FREE'}</strong></div>
          <div style="font-size:16px;margin-top:4px;"><strong>Final Total: ${fmtMoney(o.totalAmount)}</strong></div>
        </div>
      </div>
      <div class="no-print" style="border:1px solid var(--border);padding:16px 20px;border-radius:8px;margin-top:14px;background:#faf7f2;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <strong>Package Details</strong>
          <span style="font-size:12px;color:var(--muted);">Required before Shiprocket shipment</span>
        </div>
        <form id="orderPackageForm" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;align-items:end;">
          <div class="field" style="margin:0;"><label style="font-size:12px;">Weight (kg)</label><input id="pkgWeight" type="number" step="any" min="0.01" placeholder="kg" value="${o.package?.weight != null ? esc(o.package.weight) : ''}" ${o.status === 'cancelled' ? 'disabled' : ''} /></div>
          <div class="field" style="margin:0;"><label style="font-size:12px;">Length (cm)</label><input id="pkgLength" type="number" step="any" min="0.01" placeholder="cm" value="${o.package?.length != null ? esc(o.package.length) : ''}" ${o.status === 'cancelled' ? 'disabled' : ''} /></div>
          <div class="field" style="margin:0;"><label style="font-size:12px;">Breadth (cm)</label><input id="pkgBreadth" type="number" step="any" min="0.01" placeholder="cm" value="${o.package?.breadth != null ? esc(o.package.breadth) : ''}" ${o.status === 'cancelled' ? 'disabled' : ''} /></div>
          <div class="field" style="margin:0;"><label style="font-size:12px;">Height (cm)</label><input id="pkgHeight" type="number" step="any" min="0.01" placeholder="cm" value="${o.package?.height != null ? esc(o.package.height) : ''}" ${o.status === 'cancelled' ? 'disabled' : ''} /></div>
          <div style="grid-column:1 / -1;display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:4px;">
            <button type="button" id="checkCourierBtn" class="btn btn-gold btn-sm" ${o.status === 'cancelled' ? 'disabled' : ''}>Check Courier Availability</button>
            <button type="submit" class="btn btn-primary btn-sm" ${o.status === 'cancelled' ? 'disabled' : ''}>Save Package Details</button>
          </div>
        </form>
        <div id="courierResults" style="margin-top:12px;"></div>
        <div id="shipmentReviewBox" style="margin-top:14px;"></div>
      </div>`;
    let pickupInfo = null;
    let selectedCourier = null;
    const reviewEl = document.getElementById('shipmentReviewBox');

    function renderShipmentReview() {
      if (!reviewEl) return;
      const pkg = o.package || {};
      const hasPkg = [pkg.weight, pkg.length, pkg.breadth, pkg.height].every(v => Number.isFinite(Number(v)) && Number(v) > 0);
      const phoneDigits = String(c.phone || '').replace(/\D/g, '');
      const hasDelivery = Boolean(
        String(c.name || '').trim() &&
        /^(\d{10}|91\d{10})$/.test(phoneDigits) &&
        String(c.address || '').trim() &&
        String(c.city || '').trim() &&
        String(c.state || '').trim() &&
        /^[1-9]\d{5}$/.test(String(c.pin || '').trim())
      );
      const hasItems = Array.isArray(o.items) && o.items.length > 0;
      const hasPickup = Boolean(pickupInfo && pickupInfo.location && /^[1-9]\d{5}$/.test(String(pickupInfo.pinCode || '').trim()));
      const hasCourier = Boolean(selectedCourier && Number.isInteger(Number(selectedCourier.courierId)) && Number(selectedCourier.courierId) > 0);
      const isEligibleStatus = ['confirmed', 'packed'].includes(o.status);
      const payMode = (o.payment || o.paymentMethod) === 'cod' ? 'COD' : 'Prepaid';
      const isEligiblePay = payMode === 'COD' || o.paymentStatus === 'paid';
      const alreadyDispatched = Boolean(String(o.tracking || '').trim());
      const hasPartialShipment = Boolean(!alreadyDispatched && o.shiprocketShipmentId);

      const missing = [];
      if (alreadyDispatched) missing.push(`Already dispatched (AWB: ${o.tracking})`);
      else if (o.status === 'cancelled') missing.push('Order is cancelled');
      else if (!isEligibleStatus) missing.push('Order must be confirmed or packed');
      if (!alreadyDispatched && !isEligiblePay) missing.push('Prepaid order must be paid');
      if (!alreadyDispatched && !hasPickup) missing.push('Pickup details (click Check Courier Availability)');
      if (!alreadyDispatched && !hasDelivery) missing.push('Delivery details');
      if (!alreadyDispatched && !hasItems) missing.push('Product items');
      if (!alreadyDispatched && !hasPkg) missing.push('Package measurements');
      if (!alreadyDispatched && !hasCourier) missing.push('Selected courier');

      const canBook = !alreadyDispatched && isEligibleStatus && isEligiblePay && hasPickup && hasDelivery && hasItems && hasPkg && hasCourier;
      const custDelivery = Number(o.shippingAmount ?? o.shipping ?? 0);
      const freeShippingGiven = custDelivery === 0;
      const pickupAddr = pickupInfo ? [pickupInfo.address, pickupInfo.city, pickupInfo.state].map(v => String(v || '').trim()).filter(Boolean).join(', ') : '';

      let costHtml = '<div style="color:var(--muted);">Select a courier above to view estimated Shiprocket freight and business shipping impact.</div>';
      if (selectedCourier) {
        const freight = Number(selectedCourier.freightCharge || 0);
        const diff = custDelivery - freight;
        let diffLabel = 'Break-even (₹0 difference)';
        let diffColor = '#1b6b3a';
        if (freeShippingGiven && freight > 0) {
          diffLabel = `Business bears ${fmtMoney(freight)} (customer received free delivery)`;
          diffColor = '#9a5b13';
        } else if (diff < 0) {
          diffLabel = `Business shipping shortfall: ${fmtMoney(Math.abs(diff))}`;
          diffColor = '#9a5b13';
        } else if (diff > 0) {
          diffLabel = `Shipping collection exceeds freight by ${fmtMoney(diff)}`;
          diffColor = '#1b6b3a';
        }
        costHtml = `
          <div>Customer delivery charge collected: <strong>${custDelivery > 0 ? fmtMoney(custDelivery) : 'FREE (₹0)'}</strong></div>
          <div>Actual Shiprocket freight estimate: <strong>${fmtMoney(freight)}</strong></div>
          ${payMode === 'COD' && selectedCourier.codCharges != null ? `<div>Shiprocket COD handling fee (estimate): <strong>${fmtMoney(selectedCourier.codCharges)}</strong></div>` : ''}
          <div style="color:${diffColor};font-weight:600;margin-top:2px;">${diffLabel}</div>
          <div style="font-size:11.5px;color:var(--muted);margin-top:2px;">Estimate only until shipment is booked and final freight is billed by Shiprocket. Shiprocket charges are paid separately by the business.</div>`;
      }

      reviewEl.innerHTML = `
        <div style="border:1px solid var(--border);border-radius:8px;padding:14px 16px;background:#fff;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;border-bottom:1px solid var(--border);padding-bottom:8px;">
            <strong>Shipment Review</strong>
            <span style="font-size:12px;font-weight:600;color:${alreadyDispatched || !missing.length ? '#1b6b3a' : '#9a5b13'};">
              ${alreadyDispatched ? 'Dispatched via Shiprocket' : (missing.length ? 'Incomplete' : 'Ready for shipment booking — Not booked yet.')}
            </span>
          </div>
          ${alreadyDispatched ? `
            <div style="margin-bottom:10px;padding:10px 12px;border-radius:6px;background:#eef8f1;border:1px solid #b7dfc4;font-size:12.5px;">
              <div><strong>Shipment Booked</strong> · Status: <strong>${esc((o.status || 'shipped').toUpperCase())}</strong></div>
              <div>AWB: <strong>${esc(o.tracking)}</strong> · Shipment ID: <strong>${esc(o.shiprocketShipmentId || '—')}</strong> · Courier: <strong>${esc(o.courierName || '—')}</strong></div>
            </div>
          ` : ''}
          ${hasPartialShipment ? `
            <div style="margin-bottom:10px;padding:10px 12px;border-radius:6px;background:#fff8eb;border:1px solid #f0d199;font-size:12.5px;color:#8a530f;">
              Shiprocket shipment <strong>${esc(o.shiprocketShipmentId)}</strong> was already created, but AWB assignment did not complete. Click <strong>Retry AWB &amp; Dispatch via Shiprocket</strong> to assign the AWB. The existing Shiprocket shipment will be reused.
            </div>
          ` : ''}
          <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 16px;font-size:12.5px;">
            <div>
              <div style="color:var(--muted);font-weight:600;margin-bottom:2px;">Pickup</div>
              ${pickupInfo
                ? `<div><strong>${esc(pickupInfo.location)}</strong></div>
                   <div>${esc(pickupAddr || '—')}</div>
                   <div>PIN: ${esc(pickupInfo.pinCode || '—')}</div>`
                : '<div style="color:var(--muted);">Run Check Courier Availability to load pickup details.</div>'}
            </div>
            <div>
              <div style="color:var(--muted);font-weight:600;margin-bottom:2px;">Delivery</div>
              <div><strong>${esc(c.name || '—')}</strong>${c.phone ? ` · ${esc(c.phone)}` : ''}</div>
              <div>${esc(fullAddress || '—')}</div>
              <div>PIN: ${esc(c.pin || '—')}</div>
            </div>
            <div>
              <div style="color:var(--muted);font-weight:600;margin-bottom:2px;">Products</div>
              <div>${hasItems ? o.items.map(it => `${esc(it.name)} × ${it.qty}`).join('<br/>') : '—'}</div>
            </div>
            <div>
              <div style="color:var(--muted);font-weight:600;margin-bottom:2px;">Package &amp; Payment</div>
              <div>${hasPkg ? `${esc(pkg.weight)} kg · ${esc(pkg.length)} × ${esc(pkg.breadth)} × ${esc(pkg.height)} cm` : 'Measurements not saved'}</div>
              <div>Payment: <strong>${payMode}</strong> (${esc((o.paymentStatus || 'pending').toUpperCase())})</div>
              ${payMode === 'COD' ? `<div>COD amount to collect: <strong>${fmtMoney(o.totalAmount)}</strong></div>` : ''}
              <div>Customer delivery fee: <strong>${custDelivery > 0 ? fmtMoney(custDelivery) : 'FREE (₹0)'}</strong></div>
            </div>
            <div style="grid-column:1 / -1;border-top:1px solid var(--border);padding-top:8px;">
              <div style="color:var(--muted);font-weight:600;margin-bottom:2px;">Selected Courier</div>
              ${selectedCourier
                ? `<div><strong>${esc(selectedCourier.courierName)}</strong> · Est. Freight: ${fmtMoney(selectedCourier.freightCharge)}${selectedCourier.etd ? ` · Est. Delivery: ${esc(selectedCourier.etd)}` : ''}</div>`
                : '<div style="color:var(--muted);">No courier selected yet.</div>'}
            </div>
            <div style="grid-column:1 / -1;border-top:1px solid var(--border);padding-top:8px;background:#faf7f2;padding:8px 10px;border-radius:6px;">
              <div style="color:var(--muted);font-weight:600;margin-bottom:4px;">Shipping Cost &amp; Business Impact (Estimate)</div>
              ${costHtml}
            </div>
          </div>
          ${missing.length ? `<div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border);font-size:12px;color:#9a5b13;">${alreadyDispatched ? esc(missing[0]) : `Missing / required: ${esc(missing.join(', '))}`}</div>` : ''}
          ${alreadyDispatched ? '' : `
            <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border);display:flex;justify-content:flex-end;">
              <button type="button" id="bookShiprocketBtn" class="btn btn-primary btn-sm" ${canBook ? '' : 'disabled'}>${hasPartialShipment ? 'Retry AWB &amp; Dispatch via Shiprocket' : 'Book &amp; Dispatch via Shiprocket'}</button>
            </div>
          `}
        </div>`;

      const bookBtn = document.getElementById('bookShiprocketBtn');
      if (bookBtn) {
        bookBtn.onclick = async () => {
          if (!canBook) return;
          const summaryLines = [
            `Order ID: ${o.orderId}`,
            `Customer: ${c.name || ''}`,
            `Delivery Address: ${fullAddress || '—'}`,
            `Package: ${pkg.weight} kg (${pkg.length} × ${pkg.breadth} × ${pkg.height} cm)`,
            `Selected Courier: ${selectedCourier.courierName}`,
            `Estimated Shiprocket Freight: ${fmtMoney(selectedCourier.freightCharge)}`,
            `Payment Mode: ${payMode}`,
            ...(payMode === 'COD' ? [`COD Amount to Collect: ${fmtMoney(o.totalAmount)}`] : [])
          ];
          if (!window.confirm(`Confirm Shiprocket booking & dispatch?\n\n${summaryLines.join('\n')}`)) return;

          bookBtn.disabled = true;
          bookBtn.textContent = 'Booking & assigning AWB…';
          try {
            const res = await api(`/shipping/dispatch/${encodeURIComponent(o.orderId)}`, {
              method: 'POST',
              body: { courierId: Number(selectedCourier.courierId) }
            });
            o.status = res.status || 'shipped';
            o.tracking = res.awbCode || '';
            o.shiprocketOrderId = res.shiprocketOrderId || o.shiprocketOrderId || '';
            o.shiprocketShipmentId = res.shiprocketShipmentId || o.shiprocketShipmentId || '';
            o.courierId = res.courierId ?? selectedCourier.courierId;
            o.courierName = res.courierName || selectedCourier.courierName;
            toast(`Dispatched via ${o.courierName || 'Shiprocket'}! AWB: ${o.tracking}`);
            await renderOrders();
            const refreshed = allOrders.find(x => x.orderId === o.orderId) || o;
            openInvoiceModal(refreshed);
          } catch (err) {
            try {
              const latest = await api(`/admin/orders/${encodeURIComponent(o.orderId)}`);
              if (latest?.order) {
                o.shiprocketOrderId = latest.order.shiprocketOrderId || o.shiprocketOrderId;
                o.shiprocketShipmentId = latest.order.shiprocketShipmentId || o.shiprocketShipmentId;
                o.status = latest.order.status || o.status;
                o.tracking = latest.order.tracking || o.tracking;
              }
            } catch {}
            renderShipmentReview();
            const msg = o.shiprocketShipmentId && !o.tracking
              ? `${err.message || 'AWB assignment failed.'} Shipment ID ${o.shiprocketShipmentId} was saved — select a courier and retry.`
              : (err.message || 'Could not dispatch order via Shiprocket');
            toast(msg);
          }
        };
      }
    }

    renderShipmentReview();

    const pkgForm = document.getElementById('orderPackageForm');
    if (pkgForm) {
      pkgForm.onsubmit = async e => {
        e.preventDefault();
        try {
          const payload = {
            weight: document.getElementById('pkgWeight').value,
            length: document.getElementById('pkgLength').value,
            breadth: document.getElementById('pkgBreadth').value,
            height: document.getElementById('pkgHeight').value,
          };
          const res = await api(`/admin/orders/${encodeURIComponent(o.orderId)}/package`, { method: 'PUT', body: payload });
          o.package = res.package;
          renderShipmentReview();
          toast('Package details saved');
        } catch (err) {
          toast(err.message || 'Could not save package details');
        }
      };
    }
    const checkBtn = document.getElementById('checkCourierBtn');
    const resultsEl = document.getElementById('courierResults');
    if (checkBtn && resultsEl) {
      checkBtn.onclick = async () => {
        const origText = checkBtn.textContent;
        selectedCourier = null;
        pickupInfo = null;
        renderShipmentReview();
        checkBtn.disabled = true;
        checkBtn.textContent = 'Checking couriers…';
        resultsEl.innerHTML = '<div style="font-size:12.5px;color:var(--muted);">Checking Shiprocket courier availability…</div>';
        try {
          const res = await api(`/shipping/serviceability/${encodeURIComponent(o.orderId)}`);
          pickupInfo = res.pickup || { location: res.pickupLocation, address: '', city: '', state: '', pinCode: res.pickupPostcode };
          const couriers = res.couriers || [];
          if (!couriers.length) {
            resultsEl.innerHTML = '<div style="font-size:13px;color:var(--muted);padding:8px 0;">No couriers available for this delivery PIN and package.</div>';
          } else {
            resultsEl.innerHTML = `
              <div style="font-size:12px;color:var(--muted);margin-bottom:6px;">Available couriers (${esc(res.pickupPostcode)} → ${esc(res.deliveryPostcode)} · ${res.cod ? 'COD' : 'Prepaid'}):</div>
              <div style="max-height:200px;overflow:auto;border:1px solid var(--border);border-radius:6px;background:#fff;">
                <table style="margin:0;">
                  <thead><tr><th style="width:60px;">Select</th><th>Courier</th><th>Charge</th><th>Est. Delivery</th></tr></thead>
                  <tbody>
                    ${couriers.map((cr, idx) => `<tr><td><input type="radio" name="selectedCourier" value="${idx}" aria-label="Select ${esc(cr.courierName)}" /></td><td><strong>${esc(cr.courierName)}</strong></td><td>${fmtMoney(cr.freightCharge)}</td><td>${esc(cr.etd || '—')}</td></tr>`).join('')}
                  </tbody>
                </table>
              </div>`;
            resultsEl.querySelectorAll('input[name="selectedCourier"]').forEach(radio => {
              radio.onchange = () => {
                selectedCourier = couriers[Number(radio.value)] || null;
                renderShipmentReview();
              };
            });
          }
          renderShipmentReview();
        } catch (err) {
          resultsEl.innerHTML = '';
          renderShipmentReview();
          toast(err.message || 'Could not check courier availability');
        } finally {
          checkBtn.disabled = o.status === 'cancelled';
          checkBtn.textContent = origText;
        }
      };
    }
    document.getElementById('adminOrderDetailsModal').classList.add('open');
  }

  /* ---------- View 4: Customers & Users ---------- */
  async function renderCustomers() {
    const vc = document.getElementById('viewContainer');
    vc.innerHTML = '<div class="panel">Loading customers…</div>';
    try {
      const res = await api('/admin/users');
      allUsers = res.users || [];
      vc.innerHTML = `
        <div class="panel">
          <div class="panel-head"><h2>Customers &amp; Users (${allUsers.length})</h2></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Contact</th><th>Role</th><th>Joined</th><th>Actions</th></tr></thead>
              <tbody>
                ${allUsers.map(u => `
                  <tr>
                    <td><strong>${esc(u.name || 'Customer')}</strong></td>
                    <td>${esc(u.email)}<div style="font-size:12px;color:var(--muted);">${esc(u.phone || '')}</div></td>
                    <td>
                      <select class="user-role" data-id="${u.id}">
                        <option value="customer" ${u.role !== 'admin' ? 'selected' : ''}>user</option>
                        <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>admin</option>
                      </select>
                    </td>
                    <td>${fmtDate(u.created_at)}</td>
                    <td><button class="btn btn-danger btn-sm" data-del-user="${u.id}">Delete</button></td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>`;
      vc.querySelectorAll('.user-role').forEach(sel => {
        sel.onchange = async () => {
          await api(`/admin/users/${sel.dataset.id}/role`, { method: 'PUT', body: { role: sel.value } });
          toast('User role updated');
        };
      });
      vc.querySelectorAll('[data-del-user]').forEach(b => {
        b.onclick = async () => {
          if (!confirm('Delete this user?')) return;
          try {
            await api(`/admin/users/${b.dataset.delUser}`, { method: 'DELETE' });
            toast('User deleted');
            renderCustomers();
          } catch (e) { toast(e.message); }
        };
      });
    } catch (e) {
      vc.innerHTML = `<div class="panel">Error: ${esc(e.message)}</div>`;
    }
  }

  /* ---------- View 5: Collections ---------- */
  async function renderCollections() {
    const vc = document.getElementById('viewContainer');
    vc.innerHTML = '<div class="panel">Loading collections…</div>';
    try {
      const [cRes, pRes] = await Promise.all([api('/collections?all=true'), api('/admin/products')]);
      allCollections = cRes.collections || [];
      allProducts = pRes.products || [];
      vc.innerHTML = `
        <div class="panel">
          <div class="panel-head">
            <h2>Curated Collections (${allCollections.length})</h2>
            <button class="btn btn-primary" id="addColBtn">+ New Collection</button>
          </div>
          <div class="col-grid" id="collectionsGrid">
            ${allCollections.length ? allCollections.map(c => `
              <div class="col-card">
                <div class="col-cover">
                  <img src="${esc(resolveImg(c.image || c.previewImages?.[0]))}" alt="" />
                </div>
                <div class="col-body">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <strong>${esc(c.name)}</strong>
                    <span class="pill gold">${c.productCount} Products</span>
                  </div>
                  <div style="font-size:12px;color:var(--muted);">collections.html?collection=${esc(c.slug)}</div>
                  <div class="col-previews">
                    ${(c.previewImages || []).slice(0, 4).map(img => `<img src="${esc(resolveImg(img))}" alt="" />`).join('')}
                  </div>
                  <div style="display:flex;gap:8px;margin-top:auto;padding-top:8px;">
                    <button class="btn btn-sm" style="flex:1;" data-edit-col="${esc(c.id)}">Edit</button>
                    <button class="btn btn-danger btn-sm" data-del-col="${esc(c.id)}">Delete</button>
                  </div>
                </div>
              </div>`).join('') : '<p>No collections yet. Click "+ New Collection" to create one.</p>'}
          </div>
        </div>`;

      document.getElementById('addColBtn').onclick = () => openCollectionModal(null);
      vc.querySelectorAll('[data-edit-col]').forEach(b => {
        b.onclick = () => openCollectionModal(allCollections.find(x => x.id === b.dataset.editCol));
      });
      vc.querySelectorAll('[data-del-col]').forEach(b => {
        b.onclick = async () => {
          if (!confirm('Delete this collection? Products will remain in catalog.')) return;
          await api(`/collections/${encodeURIComponent(b.dataset.delCol)}`, { method: 'DELETE' });
          toast('Collection deleted');
          renderCollections();
        };
      });
    } catch (e) {
      vc.innerHTML = `<div class="panel">Error: ${esc(e.message)}</div>`;
    }
  }

  function openCollectionModal(col) {
    document.getElementById('colModalTitle').textContent = col ? 'Edit Collection' : 'New Collection';
    document.getElementById('colModalId').value = col?.id || '';
    document.getElementById('colModalName').value = col?.name || '';
    document.getElementById('colModalSlug').value = col?.slug || '';
    const img = col?.image || '';
    document.getElementById('colModalImage').value = img;
    const prev = document.getElementById('colThumbPreview');
    prev.src = img;
    prev.style.display = img ? 'block' : 'none';

    const selected = new Set(col?.products || []);
    const renderList = () => {
      const q = (document.getElementById('colPickerSearch').value || '').toLowerCase();
      const box = document.getElementById('colProductChecklist');
      const filtered = allProducts.filter(p => !q || `${p.name} ${p.sku || ''} ${p.material || ''}`.toLowerCase().includes(q));
      box.innerHTML = filtered.map(p => `
        <label class="check-row">
          <input type="checkbox" value="${esc(p.id)}" ${selected.has(p.id) ? 'checked' : ''} />
          <img class="thumb" src="${esc(resolveImg(p.image || p.thumb || p.img))}" style="width:32px;height:38px;" />
          <span style="flex:1;"><strong>${esc(p.name)}</strong> <small style="color:var(--muted);">${esc(p.sku || '')}</small></span>
          <span>${fmtMoney(p.price)}</span>
        </label>`).join('');
      box.querySelectorAll('input[type="checkbox"]').forEach(cb => {
        cb.onchange = () => {
          if (cb.checked) selected.add(cb.value); else selected.delete(cb.value);
          document.getElementById('colSelectedCount').textContent = `${selected.size} Products Selected`;
        };
      });
      document.getElementById('colSelectedCount').textContent = `${selected.size} Products Selected`;
    };
    document.getElementById('colPickerSearch').oninput = renderList;
    document.getElementById('colSelectAllBtn').onclick = () => { allProducts.forEach(p => selected.add(p.id)); renderList(); };
    document.getElementById('colClearBtn').onclick = () => { selected.clear(); renderList(); };
    renderList();
    document.getElementById('collectionModal').classList.add('open');
  }

  /* ---------- View 5b: Dedicated Categories Manager (Photo, Name & Edit Modal) ---------- */
  let catItemsCache = [];
  let catEnabledCache = true;
  const defaultCatItems = () => (window.CATEGORIES || []).map(c => ({ id: c.id, name: c.name, line: c.line || '', img: c.img || '', link: c.link || `#/shop?cat=${c.id}` }));

  function openCategoryModal(idx) {
    const isNew = idx === null || idx === undefined || idx < 0;
    const item = isNew ? { id: '', name: '', line: '', img: '', link: '' } : (catItemsCache[idx] || {});
    document.getElementById('catModalTitle').textContent = isNew ? 'Add Category' : `Edit Category — ${item.name || item.id || ''}`;
    document.getElementById('catModalIdx').value = isNew ? '' : String(idx);
    document.getElementById('catModalName').value = item.name || '';
    document.getElementById('catModalId').value = item.id || '';
    document.getElementById('catModalLine').value = item.line || '';
    document.getElementById('catModalLink').value = item.link || (item.id ? `#/shop?cat=${item.id}` : '');
    const imgVal = item.img || '';
    document.getElementById('catModalImage').value = imgVal;
    const prev = document.getElementById('catThumbPreview');
    prev.src = imgVal ? resolveImg(imgVal) : '';
    prev.style.display = imgVal ? 'block' : 'none';
    document.getElementById('categoryModal').classList.add('open');
  }

  async function saveCatItems(items, msg = 'Categories saved') {
    await api('/sections/categories', { method: 'PUT', body: { enabled: catEnabledCache, items } });
    catItemsCache = items;
    toast(msg);
  }

  async function renderCategories() {
    const vc = document.getElementById('viewContainer');
    vc.innerHTML = '<div class="panel">Loading categories…</div>';
    try {
      const res = await api('/sections/categories');
      catEnabledCache = res.data?.enabled !== false;
      const saved = Array.isArray(res.data?.items) ? res.data.items : [];
      catItemsCache = saved.length ? structuredClone(saved) : defaultCatItems();
      const isCustom = saved.length > 0;
      vc.innerHTML = `
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>Categories (${catItemsCache.length}) ${isCustom ? '<span class="pill ok" style="margin-left:6px;vertical-align:middle;">Custom</span>' : '<span class="pill" style="margin-left:6px;vertical-align:middle;">Default</span>'}</h2>
              <span class="sec-hint">Edit any category's name, photo, caption, link, or order. Updates the homepage circles, shop filters, and menu.</span>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-danger btn-sm" id="resetCatsBtn">Reset to Default</button>
              <button type="button" class="btn btn-primary" id="addCatBtn">+ Add Category</button>
            </div>
          </div>
          <div class="col-grid" id="categoriesGrid">
            ${catItemsCache.length ? catItemsCache.map((c, i) => `
              <div class="col-card">
                <div class="col-cover" style="height:140px;display:grid;place-items:center;background:var(--cream-2);">
                  ${c.img ? `<img src="${esc(resolveImg(c.img))}" alt="${esc(c.name || '')}" style="width:104px;height:104px;border-radius:50%;object-fit:cover;border:3px solid var(--gold-soft);box-shadow:0 6px 16px rgba(0,0,0,.12);" />` : '<span class="sec-hint">No photo</span>'}
                </div>
                <div class="col-body">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                    <strong>${esc(c.name || c.id || 'Untitled')}</strong>
                    <span class="pill">${esc(c.id || '')}</span>
                  </div>
                  ${c.line ? `<div style="font-size:12.5px;color:var(--muted);">${esc(c.line)}</div>` : ''}
                  <div style="font-size:11.5px;color:var(--muted);word-break:break-all;">${esc(c.link || `#/shop?cat=${c.id}`)}</div>
                  <div style="display:flex;gap:6px;margin-top:auto;padding-top:8px;">
                    <button type="button" class="btn btn-sm" data-move-cat="${i}" data-dir="-1" ${i === 0 ? 'disabled' : ''} title="Move left / up">↑</button>
                    <button type="button" class="btn btn-sm" data-move-cat="${i}" data-dir="1" ${i === catItemsCache.length - 1 ? 'disabled' : ''} title="Move right / down">↓</button>
                    <button type="button" class="btn btn-primary btn-sm" style="flex:1;" data-edit-cat="${i}">Edit</button>
                    <button type="button" class="btn btn-danger btn-sm" data-del-cat="${i}">Delete</button>
                  </div>
                </div>
              </div>`).join('') : '<div class="sec-empty">No categories yet. Click "+ Add Category" or "Reset to Default".</div>'}
          </div>
        </div>`;

      document.getElementById('addCatBtn').onclick = () => openCategoryModal(null);
      document.getElementById('resetCatsBtn').onclick = async () => {
        if (!confirm('Reset all categories back to defaults?')) return;
        try {
          await api('/sections/categories', { method: 'DELETE' });
          toast('Categories reset to default');
          renderCategories();
        } catch (e) { toast(e.message); }
      };
      vc.querySelectorAll('[data-edit-cat]').forEach(b => {
        b.onclick = () => openCategoryModal(Number(b.dataset.editCat));
      });
      vc.querySelectorAll('[data-move-cat]').forEach(b => {
        b.onclick = async () => {
          const i = Number(b.dataset.moveCat);
          const target = i + Number(b.dataset.dir);
          if (target < 0 || target >= catItemsCache.length) return;
          const next = structuredClone(catItemsCache);
          [next[i], next[target]] = [next[target], next[i]];
          try { await saveCatItems(next, 'Category order updated'); renderCategories(); }
          catch (e) { toast(e.message); }
        };
      });
      vc.querySelectorAll('[data-del-cat]').forEach(b => {
        b.onclick = async () => {
          const i = Number(b.dataset.delCat);
          const name = catItemsCache[i]?.name || 'this category';
          if (!confirm(`Delete "${name}"?`)) return;
          const next = catItemsCache.filter((_, idx) => idx !== i);
          try { await saveCatItems(next, 'Category deleted'); renderCategories(); }
          catch (e) { toast(e.message); }
        };
      });
    } catch (e) {
      vc.innerHTML = `<div class="panel">Error: ${esc(e.message)}</div>`;
    }
  }

  /* ---------- View 6: Front Page Section Editing CMS ---------- */
  async function renderSections(keepDraft = false) {
    const vc = document.getElementById('viewContainer');
    vc.innerHTML = '<div class="panel">Loading homepage sections…</div>';
    try {
      const [secRes, prodRes] = await Promise.all([api('/sections'), allProducts.length && keepDraft ? Promise.resolve({ products: allProducts }) : api('/admin/products')]);
      allSections = secRes;
      if (prodRes.products) allProducts = prodRes.products;
      if (!keepDraft || !sectionDraft || sectionDraft._key !== activeSectionKey) {
        sectionDraft = structuredClone(allSections[activeSectionKey] || { enabled: true });
        sectionDraft._key = activeSectionKey;
        // Auto-load current categories & wedding cards so photos & names are immediately editable without extra clicks
        if (activeSectionKey === 'categories' && (!Array.isArray(sectionDraft.items) || !sectionDraft.items.length)) {
          sectionDraft.items = (window.CATEGORIES || []).map(c => ({ id: c.id, name: c.name, line: c.line || '', img: c.img || '', link: `#/shop?cat=${c.id}` }));
        }
        if (activeSectionKey === 'wedding' && (!Array.isArray(sectionDraft.items) || !sectionDraft.items.length)) {
          sectionDraft.items = (window.WEDDING || []).map(w => ({ id: w.id, name: w.name, line: w.line || '', cta: 'Shop now', img: w.img || '', link: `#/shop?for=${w.id}` }));
        }
      }
      vc.innerHTML = `
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2>Homepage Sections CMS</h2>
              <span class="sec-hint">Add, edit, reorder or delete items on the homepage and in Build Your Box. Changes appear after saving.</span>
            </div>
            <a class="btn btn-sm" href="/" target="_blank">View Live Storefront ↗</a>
          </div>
          <div class="sec-pills">
            ${SECTION_META.map(s => `<button class="sec-pill ${s.key === activeSectionKey ? 'active' : ''}" data-sec="${s.key}">${esc(s.label)}</button>`).join('')}
          </div>
          <div id="sectionEditorBody"></div>
        </div>`;
      vc.querySelectorAll('.sec-pill').forEach(b => {
        b.onclick = () => {
          activeSectionKey = b.dataset.sec;
          sectionDraft = null;
          renderSections(false);
        };
      });
      drawSectionEditor();
    } catch (e) {
      vc.innerHTML = `<div class="panel">Error: ${esc(e.message)}</div>`;
    }
  }

  function renderFieldControl(f, value, attrs) {
    const label = esc(f.label || FIELD_LABELS[f.k] || f.k);
    if (f.type === 'textarea') {
      return `<div class="field" style="grid-column:1 / -1;"><label>${label}</label><textarea rows="2" ${attrs}>${esc(value ?? '')}</textarea></div>`;
    }
    if (f.type === 'number') {
      return `<div class="field"><label>${label}</label><input type="number" min="0" ${attrs} value="${esc(value ?? 0)}" /></div>`;
    }
    if (f.type === 'select') {
      const val = String(value ?? '');
      return `<div class="field"><label>${label}</label><select ${attrs}>${(f.options || []).map(([ov, ol]) => `<option value="${esc(ov)}" ${val === String(ov) ? 'selected' : ''}>${esc(ol)}</option>`).join('')}</select></div>`;
    }
    if (f.type === 'color') {
      const hex = /^#[0-9a-f]{6}$/i.test(String(value || '')) ? value : '#b39760';
      return `<div class="field"><label>${label}</label><div class="sec-color-row"><input type="color" class="sec-color-picker" value="${esc(hex)}" /><input type="text" ${attrs} value="${esc(value ?? hex)}" placeholder="#b39760" /></div></div>`;
    }
    if (f.type === 'image') {
      const src = String(value ?? '');
      return `<div class="field" style="grid-column:1 / -1;">
        <label>${label}</label>
        <div class="sec-img-row">
          ${src ? `<img class="sec-img-prev" src="${esc(resolveImg(src))}" alt="" />` : ''}
          <input type="text" ${attrs} value="${esc(src)}" placeholder="/uploads/... or photo-... id" />
          <label class="btn btn-sm" style="margin:0;white-space:nowrap;">Upload<input type="file" class="sec-img-upload" accept="image/*" hidden /></label>
          ${src ? `<button type="button" class="btn btn-sm sec-img-clear" title="Clear image">✕</button>` : ''}
        </div>
      </div>`;
    }
    if (f.type === 'video') {
      const src = String(value ?? '');
      const fallback = typeof f.defaultSrc === 'function' ? f.defaultSrc() : (f.defaultSrc || '');
      const preview = src || fallback;
      return `<div class="field" style="grid-column:1 / -1;">
        <label>${label}${!src && fallback ? ' <span class="sec-hint" style="font-weight:400;">(Leave empty to keep default video)</span>' : ''}</label>
        <div class="sec-video-row" style="display:grid;gap:10px;">
          ${preview ? `<div style="background:#1c1d18;border-radius:8px;overflow:hidden;border:1px solid var(--border);max-width:360px;aspect-ratio:16/10;display:grid;place-items:center;"><video src="${esc(preview)}" muted loop playsinline controls preload="metadata" style="width:100%;height:100%;object-fit:cover;"></video></div>` : ''}
          <div class="sec-img-row">
            <input type="text" ${attrs} value="${esc(src)}" placeholder="/uploads/videos/... or https://...mp4" />
            <label class="btn btn-gold btn-sm" style="margin:0;white-space:nowrap;">Upload Video<input type="file" class="sec-video-upload" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.m4v" hidden /></label>
            ${src ? `<button type="button" class="btn btn-sm sec-video-clear" title="Reset to default video">✕</button>` : ''}
          </div>
        </div>
      </div>`;
    }
    return `<div class="field"><label>${label}</label><input type="text" ${attrs} value="${esc(value ?? '')}" /></div>`;
  }

  function syncDraftFromDom(body, meta) {
    if (!body || !sectionDraft) return;
    const en = body.querySelector('#secEnabled');
    if (en) sectionDraft.enabled = en.checked;
    body.querySelectorAll('.sec-scalar').forEach(inp => {
      const k = inp.dataset.key;
      sectionDraft[k] = inp.type === 'number' ? Math.max(0, Number(inp.value) || 0) : inp.value;
    });
    for (const def of (meta.lists || [])) {
      if (!Array.isArray(sectionDraft[def.key])) continue;
      body.querySelectorAll(`.sec-list-inp[data-list="${def.key}"]`).forEach(inp => {
        const idx = Number(inp.dataset.idx);
        const field = inp.dataset.field;
        if (!sectionDraft[def.key][idx]) return;
        sectionDraft[def.key][idx][field] = inp.type === 'number' ? Math.max(0, Number(inp.value) || 0) : inp.value;
      });
    }
  }

  function drawSectionEditor() {
    const meta = SECTION_META.find(s => s.key === activeSectionKey) || SECTION_META[0];
    if (!sectionDraft || sectionDraft._key !== activeSectionKey) {
      sectionDraft = structuredClone(allSections[activeSectionKey] || { enabled: true });
      sectionDraft._key = activeSectionKey;
    }
    const data = sectionDraft;
    const body = document.getElementById('sectionEditorBody');
    const selectedIds = Array.isArray(data.productIds) ? data.productIds : [];
    const selectedSet = new Set(selectedIds);
    const prodMap = new Map(allProducts.map(p => [p.id, p]));

    const scalarHtml = (meta.fields || []).length
      ? `<div class="grid-2" style="margin-bottom:14px;">
          ${meta.fields.map(f => renderFieldControl(f, data[f.k], `class="sec-scalar" data-key="${esc(f.k)}"`)).join('')}
        </div>`
      : '';

    const listsHtml = (meta.lists || []).map(def => {
      const list = Array.isArray(data[def.key]) ? data[def.key] : [];
      return `
        <hr class="sec-divider" />
        <div class="sec-subhead">
          <div>
            <strong>${esc(def.title)} (${list.length})</strong>
            ${def.hint ? `<div class="sec-hint">${esc(def.hint)}</div>` : ''}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${def.seedFn && !list.length ? `<button type="button" class="btn btn-sm" data-seed-list="${esc(def.key)}">Load Current Defaults</button>` : ''}
            <button type="button" class="btn btn-sm btn-gold" data-add-list="${esc(def.key)}">+ Add ${esc(def.itemLabel)}</button>
          </div>
        </div>
        <div class="sec-items-wrap">
          ${list.length ? list.map((item, idx) => `
            <div class="sec-card-item" data-list="${esc(def.key)}" data-idx="${idx}">
              <div class="sec-item-head">
                <strong>${esc(def.itemLabel)} #${idx + 1}${item?.name || item?.title || item?.q ? ` · ${esc(String(item.name || item.title || item.q).slice(0, 40))}` : ''}</strong>
                <div class="sec-item-actions">
                  <button type="button" class="btn btn-sm" data-move-list="${esc(def.key)}" data-idx="${idx}" data-dir="-1" ${idx === 0 ? 'disabled' : ''} title="Move up">↑</button>
                  <button type="button" class="btn btn-sm" data-move-list="${esc(def.key)}" data-idx="${idx}" data-dir="1" ${idx === list.length - 1 ? 'disabled' : ''} title="Move down">↓</button>
                  <button type="button" class="btn btn-danger btn-sm" data-del-list="${esc(def.key)}" data-idx="${idx}">Delete</button>
                </div>
              </div>
              <div class="grid-2">
                ${(def.schema || []).map(sf => renderFieldControl(sf, item?.[sf.k], `class="sec-list-inp" data-list="${esc(def.key)}" data-idx="${idx}" data-field="${esc(sf.k)}"`)).join('')}
              </div>
            </div>`).join('') : `<div class="sec-empty">No custom ${esc(def.itemLabel.toLowerCase())}s added yet.${def.seedFn ? ' Click <strong>Load Current Defaults</strong> to edit or delete existing items.' : ''}</div>`}
        </div>`;
    }).join('');

    const pickerHtml = meta.productPicker ? `
      <hr class="sec-divider" />
      <div class="sec-subhead">
        <div>
          <strong>${esc(meta.productPicker.label)} <span class="pill" id="secProdCount">${selectedIds.length} Selected</span></strong>
          <div class="sec-hint">${esc(meta.productPicker.hint)}</div>
        </div>
        ${selectedIds.length ? `<button type="button" class="btn btn-sm" id="secProdClearBtn">Clear All (Use Auto)</button>` : ''}
      </div>
      <div class="sec-selected-list" id="secSelectedList">
        ${selectedIds.map((pid, idx) => {
          const p = prodMap.get(pid);
          if (!p) return `<div class="sec-selected-row"><span style="flex:1;color:var(--muted);">Removed product (${esc(pid)})</span><button type="button" class="btn btn-danger btn-sm" data-rem-prod="${esc(pid)}">Remove</button></div>`;
          return `<div class="sec-selected-row">
            <img class="thumb" src="${esc(resolveImg(p.image || p.thumb || p.img))}" alt="" />
            <span style="flex:1;"><strong>${esc(p.name)}</strong> <small style="color:var(--muted);">${esc(fmtMoney(p.price))}${p.active ? '' : ' · Draft'}</small></span>
            <button type="button" class="btn btn-sm" data-move-prod="${idx}" data-dir="-1" ${idx === 0 ? 'disabled' : ''} title="Move up">↑</button>
            <button type="button" class="btn btn-sm" data-move-prod="${idx}" data-dir="1" ${idx === selectedIds.length - 1 ? 'disabled' : ''} title="Move down">↓</button>
            <button type="button" class="btn btn-sm" data-quick-edit-prod="${esc(p.id)}">Edit</button>
            <button type="button" class="btn btn-danger btn-sm" data-rem-prod="${esc(p.id)}">Remove</button>
          </div>`;
        }).join('')}
      </div>
      <input type="search" id="secProdSearch" placeholder="Search products by name, category or SKU to add…" style="width:100%;padding:9px 12px;border:1px solid var(--border);border-radius:6px;margin-bottom:8px;" />
      <div class="checklist" id="secProdChecklist"></div>
      <div class="pagination" id="secProdPagination">
        <span id="secProdPageInfo"></span>
        <div class="page-btns" id="secProdPageBtns"></div>
      </div>` : '';

    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;padding:12px 14px;background:var(--cream-2);border:1px solid var(--border);border-radius:8px;flex-wrap:wrap;gap:10px;">
        <strong>${esc(meta.label)}</strong>
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
          <input type="checkbox" id="secEnabled" ${data.enabled !== false ? 'checked' : ''} />
          <span id="secEnabledLabel">${data.enabled !== false ? 'Live on Homepage' : 'Hidden from Homepage'}</span>
        </label>
      </div>
      ${scalarHtml}
      ${listsHtml}
      ${pickerHtml}
      <div class="sec-footer-bar">
        <button type="button" class="btn btn-danger btn-sm" id="resetSectionBtn">Reset to Default</button>
        <div style="display:flex;gap:10px;">
          <button type="button" class="btn btn-primary" id="saveSectionBtn">Save Changes</button>
        </div>
      </div>`;

    const enCb = body.querySelector('#secEnabled');
    if (enCb) {
      enCb.onchange = () => {
        data.enabled = enCb.checked;
        body.querySelector('#secEnabledLabel').textContent = enCb.checked ? 'Live on Homepage' : 'Hidden from Homepage';
      };
    }

    // Wire color pickers ↔ hex text input
    body.querySelectorAll('.sec-color-row').forEach(row => {
      const picker = row.querySelector('.sec-color-picker');
      const txt = row.querySelector('input[type="text"]');
      if (picker && txt) {
        picker.oninput = () => { txt.value = picker.value; };
        txt.oninput = () => { if (/^#[0-9a-f]{6}$/i.test(txt.value)) picker.value = txt.value; };
      }
    });

    // Wire video upload & clear buttons
    body.querySelectorAll('.sec-video-row').forEach(row => {
      const inp = row.querySelector('input[type="text"]');
      const fileInp = row.querySelector('.sec-video-upload');
      const clearBtn = row.querySelector('.sec-video-clear');
      if (fileInp && inp) {
        fileInp.onchange = async e => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            const url = await uploadVideoFile(f);
            syncDraftFromDom(body, meta);
            inp.value = url;
            syncDraftFromDom(body, meta);
            drawSectionEditor();
          } catch (err) {
            toast(err.message || 'Video upload failed');
          }
        };
      }
      if (clearBtn && inp) {
        clearBtn.onclick = () => {
          syncDraftFromDom(body, meta);
          inp.value = '';
          syncDraftFromDom(body, meta);
          drawSectionEditor();
        };
      }
    });

    // Wire image upload & clear buttons
    body.querySelectorAll('.sec-img-row').forEach(row => {
      const inp = row.querySelector('input[type="text"]');
      const fileInp = row.querySelector('.sec-img-upload');
      const clearBtn = row.querySelector('.sec-img-clear');
      if (fileInp && inp) {
        fileInp.onchange = async e => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            const url = await uploadImageFile(f);
            syncDraftFromDom(body, meta);
            inp.value = url;
            syncDraftFromDom(body, meta);
            drawSectionEditor();
          } catch (err) {
            toast(err.message || 'Upload failed');
          }
        };
      }
      if (clearBtn && inp) {
        clearBtn.onclick = () => {
          syncDraftFromDom(body, meta);
          inp.value = '';
          syncDraftFromDom(body, meta);
          drawSectionEditor();
        };
      }
    });

    // Wire list Add / Seed / Move / Delete
    body.querySelectorAll('[data-add-list]').forEach(btn => {
      btn.onclick = () => {
        const listKey = btn.dataset.addList;
        const def = (meta.lists || []).find(l => l.key === listKey);
        if (!def) return;
        syncDraftFromDom(body, meta);
        if (!Array.isArray(data[listKey])) data[listKey] = [];
        data[listKey].push(def.template());
        drawSectionEditor();
      };
    });
    body.querySelectorAll('[data-seed-list]').forEach(btn => {
      btn.onclick = () => {
        const listKey = btn.dataset.seedList;
        const def = (meta.lists || []).find(l => l.key === listKey);
        if (!def?.seedFn) return;
        syncDraftFromDom(body, meta);
        data[listKey] = def.seedFn();
        drawSectionEditor();
        toast('Loaded current items — edit or delete, then save.');
      };
    });
    body.querySelectorAll('[data-move-list]').forEach(btn => {
      btn.onclick = () => {
        const listKey = btn.dataset.moveList;
        const idx = Number(btn.dataset.idx);
        const dir = Number(btn.dataset.dir);
        syncDraftFromDom(body, meta);
        const arr = data[listKey];
        const target = idx + dir;
        if (!Array.isArray(arr) || target < 0 || target >= arr.length) return;
        [arr[idx], arr[target]] = [arr[target], arr[idx]];
        drawSectionEditor();
      };
    });
    body.querySelectorAll('[data-del-list]').forEach(btn => {
      btn.onclick = () => {
        const listKey = btn.dataset.delList;
        const idx = Number(btn.dataset.idx);
        if (!confirm('Delete this item? Click "Save Changes" to apply it to the live site.')) return;
        syncDraftFromDom(body, meta);
        if (Array.isArray(data[listKey])) data[listKey].splice(idx, 1);
        drawSectionEditor();
        toast('Item removed — click Save Changes to publish.');
      };
    });

    // Wire product picker
    if (meta.productPicker) {
      let secProdPage = 1;
      const SEC_PROD_PER_PAGE = 10;
      const renderChecklist = () => {
        const q = (body.querySelector('#secProdSearch')?.value || '').toLowerCase().trim();
        const box = body.querySelector('#secProdChecklist');
        const activeProds = allProducts.filter(p => p.active && (!q || `${p.name} ${p.sku || ''} ${p.cat || ''}`.toLowerCase().includes(q)));
        const total = activeProds.length;
        const pages = Math.max(1, Math.ceil(total / SEC_PROD_PER_PAGE));
        if (secProdPage > pages) secProdPage = pages;
        const slice = activeProds.slice((secProdPage - 1) * SEC_PROD_PER_PAGE, secProdPage * SEC_PROD_PER_PAGE);
        box.innerHTML = slice.length ? slice.map(p => `
          <label class="check-row">
            <input type="checkbox" value="${esc(p.id)}" ${selectedSet.has(p.id) ? 'checked' : ''} />
            <img class="thumb" src="${esc(resolveImg(p.image || p.thumb || p.img))}" style="width:32px;height:38px;" />
            <span style="flex:1;"><strong>${esc(p.name)}</strong> <small style="color:var(--muted);">${esc(p.cat || '')}</small></span>
            <span>${fmtMoney(p.price)}</span>
          </label>`).join('') : '<div style="padding:14px;text-align:center;color:var(--muted);font-size:13px;">No matching products found.</div>';
        box.querySelectorAll('input[type="checkbox"]').forEach(cb => {
          cb.onchange = () => {
            syncDraftFromDom(body, meta);
            const arr = Array.isArray(data.productIds) ? [...data.productIds] : [];
            if (cb.checked) {
              if (!arr.includes(cb.value)) arr.push(cb.value);
            } else {
              const i = arr.indexOf(cb.value);
              if (i >= 0) arr.splice(i, 1);
            }
            data.productIds = arr;
            drawSectionEditor();
          };
        });
        const pageInfo = body.querySelector('#secProdPageInfo');
        const pBtns = body.querySelector('#secProdPageBtns');
        if (pageInfo) pageInfo.textContent = `Showing ${slice.length} of ${total} products (Page ${secProdPage} of ${pages})`;
        if (pBtns) {
          pBtns.innerHTML = `
            <button type="button" class="btn btn-sm" ${secProdPage <= 1 ? 'disabled' : ''} id="prevSecProdPage">Prev</button>
            <button type="button" class="btn btn-sm" ${secProdPage >= pages ? 'disabled' : ''} id="nextSecProdPage">Next</button>`;
          if (secProdPage > 1) pBtns.querySelector('#prevSecProdPage').onclick = () => { secProdPage--; renderChecklist(); };
          if (secProdPage < pages) pBtns.querySelector('#nextSecProdPage').onclick = () => { secProdPage++; renderChecklist(); };
        }
      };
      body.querySelector('#secProdSearch').oninput = () => { secProdPage = 1; renderChecklist(); };
      const clearBtn = body.querySelector('#secProdClearBtn');
      if (clearBtn) clearBtn.onclick = () => { syncDraftFromDom(body, meta); data.productIds = []; drawSectionEditor(); };
      body.querySelectorAll('[data-rem-prod]').forEach(btn => {
        btn.onclick = () => {
          syncDraftFromDom(body, meta);
          data.productIds = (data.productIds || []).filter(id => id !== btn.dataset.remProd);
          drawSectionEditor();
        };
      });
      body.querySelectorAll('[data-move-prod]').forEach(btn => {
        btn.onclick = () => {
          syncDraftFromDom(body, meta);
          const idx = Number(btn.dataset.moveProd);
          const target = idx + Number(btn.dataset.dir);
          const arr = data.productIds || [];
          if (target < 0 || target >= arr.length) return;
          [arr[idx], arr[target]] = [arr[target], arr[idx]];
          drawSectionEditor();
        };
      });
      body.querySelectorAll('[data-quick-edit-prod]').forEach(btn => {
        btn.onclick = () => {
          syncDraftFromDom(body, meta);
          const prod = prodMap.get(btn.dataset.quickEditProd);
          if (prod) openProductModal(prod);
        };
      });
      renderChecklist();
    }

    // Save & Reset
    body.querySelector('#saveSectionBtn').onclick = async () => {
      try {
        syncDraftFromDom(body, meta);
        const payload = structuredClone(data);
        delete payload._key;
        await api(`/sections/${encodeURIComponent(activeSectionKey)}`, { method: 'PUT', body: payload });
        // Keep store-wide WhatsApp, Instagram, UPI ID & QR Code in sync automatically
        if (activeSectionKey === 'bio_links') {
          const patch = {};
          if (payload.whatsapp !== undefined) patch.whatsapp = payload.whatsapp;
          if (payload.instagram !== undefined) patch.instagram = payload.instagram;
          if (payload.upiId !== undefined) patch.upiId = payload.upiId;
          if (payload.qrImage !== undefined) patch.upiQr = payload.qrImage;
          if (Object.keys(patch).length) await api('/admin/settings', { method: 'PATCH', body: patch }).catch(() => {});
        } else if (activeSectionKey === 'header_footer') {
          const patch = {};
          if (payload.whatsapp !== undefined) patch.whatsapp = payload.whatsapp;
          if (payload.instagram !== undefined) patch.instagram = payload.instagram;
          if (payload.supportEmail !== undefined) patch.email = payload.supportEmail;
          if (Object.keys(patch).length) await api('/admin/settings', { method: 'PATCH', body: patch }).catch(() => {});
        }
        allSections[activeSectionKey] = structuredClone(payload);
        sectionDraft = structuredClone(payload);
        sectionDraft._key = activeSectionKey;
        toast(`${meta.label} saved to live site`);
      } catch (err) {
        toast(`Could not save: ${err.message}`);
      }
    };
    body.querySelector('#resetSectionBtn').onclick = async () => {
      if (!confirm(`Reset "${meta.label}" back to default settings?`)) return;
      try {
        const res = await api(`/sections/${encodeURIComponent(activeSectionKey)}`, { method: 'DELETE' });
        allSections[activeSectionKey] = res.data || { enabled: true };
        sectionDraft = structuredClone(allSections[activeSectionKey]);
        sectionDraft._key = activeSectionKey;
        if (activeSectionKey === 'categories' && (!Array.isArray(sectionDraft.items) || !sectionDraft.items.length)) {
          sectionDraft.items = (window.CATEGORIES || []).map(c => ({ id: c.id, name: c.name, line: c.line || '', img: c.img || '', link: `#/shop?cat=${c.id}` }));
        }
        if (activeSectionKey === 'wedding' && (!Array.isArray(sectionDraft.items) || !sectionDraft.items.length)) {
          sectionDraft.items = (window.WEDDING || []).map(w => ({ id: w.id, name: w.name, line: w.line || '', cta: 'Shop now', img: w.img || '', link: `#/shop?for=${w.id}` }));
        }
        drawSectionEditor();
        toast(`${meta.label} reset to default`);
      } catch (err) {
        toast(`Could not reset: ${err.message}`);
      }
    };
  }

  /* ---------- View: Discounts, Coupons & Bundle Offers ---------- */
  async function renderDiscounts() {
    const vc = document.getElementById('viewContainer');
    vc.innerHTML = '<div class="panel">Loading discounts &amp; coupons…</div>';
    try {
      const [cRes, sRes, pRes] = await Promise.all([api('/admin/coupons'), api('/admin/settings'), api('/admin/products')]);
      const coupons = cRes.coupons || [];
      const settings = sRes.settings || {};
      const tiers = Array.isArray(settings.tiers) ? structuredClone(settings.tiers) : [];
      allProducts = pRes.products || [];
      let editCode = null;

      const draw = () => {
        vc.innerHTML = `
          <div class="panel">
            <div class="panel-head">
              <div>
                <h2>Coupon Codes (${coupons.length})</h2>
                <span class="sec-hint">Create, edit, pause or delete promo codes used at checkout.</span>
              </div>
              <button type="button" class="btn btn-primary btn-sm" id="newCouponBtn">+ New Coupon</button>
            </div>
            <form id="couponForm" style="display:grid;gap:12px;padding:14px;background:var(--cream-2);border:1px solid var(--border);border-radius:8px;margin-bottom:16px;">
              <div class="sec-subhead" style="margin-bottom:0;">
                <strong id="couponFormTitle">${editCode ? `Edit Coupon: ${esc(editCode)}` : 'Add / Edit Coupon'}</strong>
                ${editCode ? `<button type="button" class="btn btn-sm" id="cancelCouponEdit">Cancel Edit</button>` : ''}
              </div>
              <div class="grid-3">
                <div class="field"><label>Code *</label><input id="cpCode" required placeholder="DIWALI15" ${editCode ? 'readonly' : ''} /></div>
                <div class="field"><label>Type</label><select id="cpType"><option value="pct">% Off</option><option value="flat">Flat ₹ Off</option></select></div>
                <div class="field"><label>Discount Value *</label><input id="cpValue" type="number" min="1" required placeholder="15" /></div>
              </div>
              <div class="grid-3">
                <div class="field"><label>Minimum Order (₹)</label><input id="cpMin" type="number" min="0" value="0" /></div>
                <div class="field"><label>Max Uses (blank = unlimited)</label><input id="cpMaxUses" type="number" min="1" placeholder="Unlimited" /></div>
                <div class="field"><label>Expiry Date (optional)</label><input id="cpExpires" type="date" /></div>
              </div>
              <div class="grid-2">
                <div class="field"><label>Note / Description</label><input id="cpNote" placeholder="15% off orders above ₹1,499" /></div>
                <div class="field"><label>Status</label><select id="cpActive"><option value="true">Active</option><option value="false">Paused</option></select></div>
              </div>
              <div style="display:flex;justify-content:flex-end;">
                <button type="submit" class="btn btn-primary">${editCode ? 'Update Coupon' : 'Save Coupon'}</button>
              </div>
            </form>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Code</th><th>Discount</th><th>Min Order</th><th>Used</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  ${coupons.length ? coupons.map(c => `
                    <tr>
                      <td><code class="sku-code">${esc(c.code)}</code>${c.note ? `<div style="font-size:11.5px;color:var(--muted);">${esc(c.note)}</div>` : ''}</td>
                      <td><strong>${c.type === 'pct' ? `${c.value}% OFF` : `${fmtMoney(c.value)} OFF`}</strong></td>
                      <td>${c.min ? fmtMoney(c.min) : 'No min'}</td>
                      <td>${c.used}${c.maxUses ? ` / ${c.maxUses}` : ''}</td>
                      <td><span class="pill ${c.active ? 'ok' : 'warn'}">${c.active ? 'Active' : 'Paused'}</span></td>
                      <td style="display:flex;gap:6px;flex-wrap:wrap;">
                        <button type="button" class="btn btn-sm" data-edit-cp="${esc(c.code)}">Edit</button>
                        <button type="button" class="btn btn-danger btn-sm" data-del-cp="${esc(c.code)}">Delete</button>
                      </td>
                    </tr>`).join('') : '<tr><td colspan="6">No coupons yet.</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>

          <div class="panel">
            <div class="panel-head">
              <div>
                <h2>Bundle / Tier Discounts &amp; Offer Thresholds</h2>
                <span class="sec-hint">Automatically applied in the cart and synced with homepage offer cards.</span>
              </div>
              <button type="button" class="btn btn-gold btn-sm" id="addTierBtn">+ Add Tier</button>
            </div>
            <div id="tiersList" style="display:grid;gap:10px;margin-bottom:16px;">
              ${tiers.length ? tiers.map((t, i) => `
                <div class="sec-card-item" style="margin-bottom:0;">
                  <div class="grid-3">
                    <div class="field"><label>Buy Quantity</label><input type="number" min="1" class="tier-qty" data-idx="${i}" value="${esc(t.qty)}" /></div>
                    <div class="field"><label>Discount (%)</label><input type="number" min="1" max="90" class="tier-off" data-idx="${i}" value="${esc(t.off)}" /></div>
                    <div class="field"><label>Label</label><div style="display:flex;gap:8px;"><input type="text" class="tier-label" data-idx="${i}" value="${esc(t.label || '')}" style="flex:1;" /><button type="button" class="btn btn-danger btn-sm" data-rem-tier="${i}">Delete</button></div></div>
                  </div>
                </div>`).join('') : '<div class="sec-empty">No bundle tiers configured.</div>'}
            </div>
            <div class="grid-2" style="margin-bottom:14px;">
              <div class="field"><label>Free Shipping Above (₹)</label><input id="setFreeShip" type="number" min="0" value="${esc(settings.freeShippingAt ?? 799)}" /></div>
              <div class="field"><label>Shipping Fee (₹)</label><input id="setShipFee" type="number" min="0" value="${esc(settings.shippingFee ?? 79)}" /></div>
              <div class="field"><label>Free Gift Above (₹)</label><input id="setFreeGift" type="number" min="0" value="${esc(settings.freeGiftAt ?? 1499)}" /></div>
              <div class="field"><label>Gift Wrap Fee (₹)</label><input id="setWrapFee" type="number" min="0" value="${esc(settings.giftWrapFee ?? 49)}" /></div>
            </div>
            <div style="display:flex;justify-content:flex-end;">
              <button type="button" class="btn btn-primary" id="saveTiersBtn">Save Discounts &amp; Fees</button>
            </div>
          </div>

          <div class="panel">
            <div class="panel-head">
              <div>
                <h2>Bulk Category Discount</h2>
                <span class="sec-hint">Apply or clear a percentage discount across every product in a category at once.</span>
              </div>
            </div>
            <div class="grid-3">
              <div class="field"><label>Category</label><select id="bulkDiscCat"><option value="all">All Active Products</option>${STANDARD_CATS.map(c => `<option value="${c.slug}">${esc(c.label)}</option>`).join('')}</select></div>
              <div class="field"><label>Discount (% off MRP)</label><input id="bulkDiscPct" type="number" min="0" max="90" value="10" /></div>
              <div class="field" style="display:flex;align-items:flex-end;gap:8px;">
                <button type="button" class="btn btn-primary" id="applyBulkDiscBtn" style="flex:1;">Apply Discount</button>
                <button type="button" class="btn btn-sm" id="clearBulkDiscBtn">Reset to MRP</button>
              </div>
            </div>
          </div>`;

        const fillForm = c => {
          document.getElementById('cpCode').value = c?.code || '';
          document.getElementById('cpType').value = c?.type || 'pct';
          document.getElementById('cpValue').value = c?.value ?? '';
          document.getElementById('cpMin').value = c?.min ?? 0;
          document.getElementById('cpMaxUses').value = c?.maxUses ?? '';
          document.getElementById('cpExpires').value = c?.expiresAt ? new Date(c.expiresAt).toISOString().slice(0, 10) : '';
          document.getElementById('cpNote').value = c?.note || '';
          document.getElementById('cpActive').value = (c ? c.active : true) ? 'true' : 'false';
        };
        if (editCode) fillForm(coupons.find(x => x.code === editCode));

        document.getElementById('newCouponBtn').onclick = () => { editCode = null; draw(); document.getElementById('cpCode').focus(); };
        const cancelBtn = document.getElementById('cancelCouponEdit');
        if (cancelBtn) cancelBtn.onclick = () => { editCode = null; draw(); };

        document.getElementById('couponForm').onsubmit = async e => {
          e.preventDefault();
          try {
            const payload = {
              code: document.getElementById('cpCode').value.trim().toUpperCase(),
              type: document.getElementById('cpType').value,
              value: Number(document.getElementById('cpValue').value),
              min: Number(document.getElementById('cpMin').value || 0),
              maxUses: document.getElementById('cpMaxUses').value === '' ? null : Number(document.getElementById('cpMaxUses').value),
              expiresAt: document.getElementById('cpExpires').value || null,
              note: document.getElementById('cpNote').value.trim(),
              active: document.getElementById('cpActive').value === 'true',
            };
            if (editCode) await api(`/admin/coupons/${encodeURIComponent(editCode)}`, { method: 'PATCH', body: payload });
            else await api('/admin/coupons', { method: 'POST', body: payload });
            toast(editCode ? `Coupon ${editCode} updated` : `Coupon ${payload.code} created`);
            renderDiscounts();
          } catch (err) { toast(err.message); }
        };
        vc.querySelectorAll('[data-edit-cp]').forEach(btn => {
          btn.onclick = () => { editCode = btn.dataset.editCp; draw(); document.getElementById('cpValue').focus(); };
        });
        vc.querySelectorAll('[data-del-cp]').forEach(btn => {
          btn.onclick = async () => {
            if (!confirm(`Delete coupon ${btn.dataset.delCp}?`)) return;
            try {
              const res = await api(`/admin/coupons/${encodeURIComponent(btn.dataset.delCp)}`, { method: 'DELETE' });
              toast(res.hidden ? 'Coupon paused (already used in orders)' : 'Coupon deleted');
              renderDiscounts();
            } catch (err) { toast(err.message); }
          };
        });

        const syncTiers = () => {
          vc.querySelectorAll('.tier-qty').forEach(el => { tiers[el.dataset.idx].qty = Math.max(1, Number(el.value) || 1); });
          vc.querySelectorAll('.tier-off').forEach(el => { tiers[el.dataset.idx].off = Math.max(0, Math.min(90, Number(el.value) || 0)); });
          vc.querySelectorAll('.tier-label').forEach(el => { tiers[el.dataset.idx].label = el.value.trim(); });
        };
        document.getElementById('addTierBtn').onclick = () => {
          syncTiers();
          tiers.push({ qty: 4, off: 15, label: 'Buy 4, get 15% off' });
          draw();
        };
        vc.querySelectorAll('[data-rem-tier]').forEach(btn => {
          btn.onclick = () => { syncTiers(); tiers.splice(Number(btn.dataset.remTier), 1); draw(); };
        });
        document.getElementById('saveTiersBtn').onclick = async () => {
          try {
            syncTiers();
            await api('/admin/settings', {
              method: 'PATCH',
              body: {
                tiers: tiers.filter(t => t.qty > 0 && t.off > 0),
                freeShippingAt: Number(document.getElementById('setFreeShip').value || 0),
                shippingFee: Number(document.getElementById('setShipFee').value || 0),
                freeGiftAt: Number(document.getElementById('setFreeGift').value || 0),
                giftWrapFee: Number(document.getElementById('setWrapFee').value || 0),
              },
            });
            toast('Bundle discounts & fees saved');
          } catch (err) { toast(err.message); }
        };

        const runBulk = async pct => {
          const cat = document.getElementById('bulkDiscCat').value;
          const targets = allProducts.filter(p => p.active && (cat === 'all' || p.cat === cat || p.type === cat) && Math.max(p.mrp || 0, p.price || 0) > 0);
          if (!targets.length) return toast('No matching products found.');
          const msg = pct > 0
            ? `Apply ${pct}% OFF MRP to ${targets.length} product(s)?`
            : `Reset Sale Price = MRP (0% off) for ${targets.length} product(s)?`;
          if (!confirm(msg)) return;
          let count = 0;
          for (const p of targets) {
            const baseMrp = Math.max(p.mrp || 0, p.price || 0);
            const nextPrice = pct > 0 ? Math.round(baseMrp * (1 - pct / 100)) : baseMrp;
            await api(`/admin/products/${encodeURIComponent(p.id)}`, { method: 'PATCH', body: { mrp: baseMrp, price: nextPrice } });
            count++;
          }
          toast(pct > 0 ? `Applied ${pct}% off to ${count} product(s)` : `Reset discount on ${count} product(s)`);
          renderDiscounts();
        };
        document.getElementById('applyBulkDiscBtn').onclick = () => runBulk(Math.max(0, Math.min(90, Number(document.getElementById('bulkDiscPct').value) || 0)));
        document.getElementById('clearBulkDiscBtn').onclick = () => runBulk(0);
      };
      draw();
    } catch (e) {
      vc.innerHTML = `<div class="panel">Error: ${esc(e.message)}</div>`;
    }
  }

  async function uploadVideoFile(file) {
    const fd = new FormData();
    fd.append('video', file);
    const res = await api('/upload/video', { method: 'POST', body: fd });
    toast('Video uploaded successfully');
    return res.url;
  }

  /* ---------- View: Videos & Instagram Reels ---------- */
  async function renderVideos() {
    const vc = document.getElementById('viewContainer');
    vc.innerHTML = '<div class="panel">Loading videos &amp; reels…</div>';
    try {
      const [secRes, reelsRes, prodRes] = await Promise.all([
        api('/sections/videos'),
        api('/admin/reels'),
        allProducts.length ? Promise.resolve({ products: allProducts }) : api('/admin/products'),
      ]);
      if (prodRes.products) allProducts = prodRes.products;
      const savedItems = structuredClone(secRes.data?.items || {});
      const reels = reelsRes.reels || [];
      const baseVideos = window.VIDEOS || {};
      const VIDEO_SLOTS = [
        { key: 'couple', label: 'Wedding Banner Video', where: 'Homepage → Wedding Collection' },
        { key: 'ring', label: 'Brand Story Video', where: 'Homepage → Our Story' },
        { key: 'ribbons', label: 'Closing Banner Video', where: 'Homepage → Closing Banner' },
        { key: 'unbox', label: 'Unboxing Loop', where: 'Library / Promo Slot' },
        { key: 'giving', label: 'Gifting Moment', where: 'Library / Promo Slot' },
        { key: 'bracelet', label: 'Jewellery Sparkle', where: 'Library / Promo Slot' },
        { key: 'perfume', label: 'Perfume Loop', where: 'Library / Promo Slot' },
        { key: 'bride', label: 'Bridal Loop', where: 'Library / Promo Slot' },
        { key: 'diamond', label: 'Diamond Loop', where: 'Library / Promo Slot' },
      ];
      let editingReelId = null;

      const draw = () => {
        vc.innerHTML = `
          <div class="panel">
            <div class="panel-head">
              <div>
                <h2>Homepage Looping Videos</h2>
                <span class="sec-hint">Upload an MP4/WebM/MOV file (up to 50 MB) or paste any direct video URL.</span>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="btn btn-danger btn-sm" id="resetAllVideosBtn">Reset All</button>
                <button type="button" class="btn btn-primary btn-sm" id="saveAllVideosBtn">Save Homepage Videos</button>
              </div>
            </div>
            <div id="videoSlotsWrap">
              ${VIDEO_SLOTS.map(slot => {
                const def = baseVideos[slot.key] || { src: '', title: '', link: '#/shop' };
                const cur = savedItems[slot.key] || {};
                const src = cur.src !== undefined ? cur.src : def.src;
                const title = cur.title !== undefined ? cur.title : (def.title || '');
                const link = cur.link !== undefined ? cur.link : (def.link || '#/shop');
                const isCustom = !!savedItems[slot.key];
                return `
                  <div class="sec-card-item" data-vslot="${esc(slot.key)}">
                    <div class="sec-item-head">
                      <div>
                        <strong>${esc(slot.label)}</strong>
                        ${isCustom ? ' <span class="pill ok">Custom</span>' : ' <span class="pill">Default</span>'}
                        <div class="sec-hint">${esc(slot.where)} · slot: <code>${esc(slot.key)}</code></div>
                      </div>
                      <button type="button" class="btn btn-sm" data-reset-vslot="${esc(slot.key)}" ${isCustom ? '' : 'disabled'}>Reset to Default</button>
                    </div>
                    <div class="video-slot-grid">
                      <div style="background:#1c1d18;border-radius:8px;overflow:hidden;border:1px solid var(--border);aspect-ratio:16/10;display:grid;place-items:center;">
                        ${src ? `<video src="${esc(src)}" muted loop playsinline controls preload="metadata" style="width:100%;height:100%;object-fit:cover;"></video>` : '<span style="color:#aaa;font-size:12px;">No video</span>'}
                      </div>
                      <div style="display:grid;gap:10px;">
                        <div class="field">
                          <label>Video URL (MP4 / WebM / MOV)</label>
                          <div class="sec-img-row">
                            <input type="text" class="v-src" data-slot="${esc(slot.key)}" value="${esc(src)}" placeholder="/uploads/videos/... or https://...mp4" />
                            <label class="btn btn-gold btn-sm" style="margin:0;white-space:nowrap;">Upload Video<input type="file" class="v-upload" data-slot="${esc(slot.key)}" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.m4v" hidden /></label>
                          </div>
                        </div>
                        <div class="grid-2">
                          <div class="field"><label>Title / Caption</label><input type="text" class="v-title" data-slot="${esc(slot.key)}" value="${esc(title)}" /></div>
                          <div class="field"><label>Click Link (optional)</label><input type="text" class="v-link" data-slot="${esc(slot.key)}" value="${esc(link)}" /></div>
                        </div>
                      </div>
                    </div>
                  </div>`;
              }).join('')}
            </div>
          </div>

          <div class="panel">
            <div class="panel-head">
              <div>
                <h2>Instagram Reels (${reels.length})</h2>
                <span class="sec-hint">Paste one or more Instagram reel/post links (one per line) to feature on the homepage.</span>
              </div>
            </div>
            <form id="reelAddForm" style="display:grid;gap:12px;padding:14px;background:var(--cream-2);border:1px solid var(--border);border-radius:8px;margin-bottom:16px;">
              <div class="field"><label>Instagram Reel / Post URL(s) *</label><textarea id="reelUrls" rows="2" required placeholder="https://www.instagram.com/reel/ABC123/"></textarea></div>
              <div class="grid-2">
                <div class="field"><label>Caption (optional)</label><input id="reelCaption" placeholder="Unboxing our pearl hamper ♡" /></div>
                <div class="field">
                  <label>“Shop this” Product (optional)</label>
                  <select id="reelProduct"><option value="">No linked product</option>${allProducts.filter(p => p.active).map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select>
                </div>
              </div>
              <div style="display:flex;justify-content:flex-end;">
                <button type="submit" class="btn btn-primary">+ Add Reel(s)</button>
              </div>
            </form>
            <div style="display:grid;gap:10px;">
              ${reels.length ? reels.map((r, i) => {
                const isEditing = editingReelId === r.id;
                if (isEditing) {
                  return `
                    <div class="sec-card-item" style="margin-bottom:0;">
                      <div class="sec-item-head"><strong>Edit Reel #${i + 1}</strong><button type="button" class="btn btn-sm" id="cancelReelEdit">Cancel</button></div>
                      <div class="grid-2">
                        <div class="field"><label>Instagram URL</label><input id="editReelUrl" value="${esc(r.url)}" /></div>
                        <div class="field"><label>Caption</label><input id="editReelCaption" value="${esc(r.caption || '')}" /></div>
                        <div class="field"><label>“Shop this” Product</label><select id="editReelProd"><option value="">None</option>${allProducts.filter(p => p.active).map(p => `<option value="${esc(p.id)}" ${p.id === r.productId ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div>
                        <div class="field"><label>Visibility</label><select id="editReelActive"><option value="true" ${r.active ? 'selected' : ''}>Live on Homepage</option><option value="false" ${!r.active ? 'selected' : ''}>Hidden</option></select></div>
                      </div>
                      <div style="display:flex;justify-content:flex-end;"><button type="button" class="btn btn-primary btn-sm" id="saveReelEdit" data-id="${r.id}">Save Reel</button></div>
                    </div>`;
                }
                const prodName = r.productId ? (allProducts.find(p => p.id === r.productId)?.name || r.productId) : '';
                return `
                  <div class="sec-selected-row" style="flex-wrap:wrap;">
                    <div style="flex:1;min-width:220px;">
                      <strong>${esc(r.caption || `Instagram ${r.kind}`)}</strong>
                      <span class="pill ${r.active ? 'ok' : 'warn'}" style="margin-left:6px;">${r.active ? 'Live' : 'Hidden'}</span>
                      <div style="font-size:12px;color:var(--muted);word-break:break-all;"><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.url)}</a>${prodName ? ` · Shop: ${esc(prodName)}` : ''}</div>
                    </div>
                    <button type="button" class="btn btn-sm" data-move-reel="${i}" data-dir="-1" ${i === 0 ? 'disabled' : ''}>↑</button>
                    <button type="button" class="btn btn-sm" data-move-reel="${i}" data-dir="1" ${i === reels.length - 1 ? 'disabled' : ''}>↓</button>
                    <button type="button" class="btn btn-sm" data-edit-reel="${r.id}">Edit</button>
                    <button type="button" class="btn btn-danger btn-sm" data-del-reel="${r.id}">Delete</button>
                  </div>`;
              }).join('') : '<div class="sec-empty">No Instagram reels added yet.</div>'}
            </div>
          </div>`;

        const syncSlotInputs = slotKey => {
          const src = vc.querySelector(`.v-src[data-slot="${slotKey}"]`)?.value.trim() || '';
          const title = vc.querySelector(`.v-title[data-slot="${slotKey}"]`)?.value.trim() || '';
          const link = vc.querySelector(`.v-link[data-slot="${slotKey}"]`)?.value.trim() || '';
          savedItems[slotKey] = { src, title, link };
        };

        vc.querySelectorAll('.v-upload').forEach(inp => {
          inp.onchange = async e => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              const slotKey = inp.dataset.slot;
              syncSlotInputs(slotKey);
              const url = await uploadVideoFile(f);
              savedItems[slotKey].src = url;
              draw();
              toast('Video uploaded — click "Save Homepage Videos" to publish.');
            } catch (err) { toast(err.message || 'Video upload failed'); }
          };
        });
        vc.querySelectorAll('.v-src, .v-title, .v-link').forEach(inp => {
          inp.onchange = () => syncSlotInputs(inp.dataset.slot);
        });
        vc.querySelectorAll('[data-reset-vslot]').forEach(btn => {
          btn.onclick = () => { delete savedItems[btn.dataset.resetVslot]; draw(); toast('Slot reset — click Save Homepage Videos.'); };
        });
        document.getElementById('saveAllVideosBtn').onclick = async () => {
          try {
            // Sync any edited slot whose input differs from default
            for (const slot of VIDEO_SLOTS) {
              const src = vc.querySelector(`.v-src[data-slot="${slot.key}"]`)?.value.trim() || '';
              const title = vc.querySelector(`.v-title[data-slot="${slot.key}"]`)?.value.trim() || '';
              const link = vc.querySelector(`.v-link[data-slot="${slot.key}"]`)?.value.trim() || '';
              const def = baseVideos[slot.key] || { src: '', title: '', link: '#/shop' };
              if (savedItems[slot.key] || src !== (def.src || '') || title !== (def.title || '') || link !== (def.link || '')) {
                savedItems[slot.key] = { src, title, link };
              }
            }
            await api('/sections/videos', { method: 'PUT', body: { enabled: true, items: savedItems } });
            toast('Homepage videos saved to live site');
            draw();
          } catch (err) { toast(`Could not save: ${err.message}`); }
        };
        document.getElementById('resetAllVideosBtn').onclick = async () => {
          if (!confirm('Reset all homepage videos back to defaults?')) return;
          try {
            await api('/sections/videos', { method: 'DELETE' });
            renderVideos();
            toast('All videos reset to defaults');
          } catch (err) { toast(err.message); }
        };

        document.getElementById('reelAddForm').onsubmit = async e => {
          e.preventDefault();
          try {
            const res = await api('/admin/reels', {
              method: 'POST',
              body: {
                url: document.getElementById('reelUrls').value.trim(),
                caption: document.getElementById('reelCaption').value.trim(),
                productId: document.getElementById('reelProduct').value || null,
              },
            });
            toast(`Added ${res.reels?.length || 0} reel(s)${res.skipped?.length ? ` (${res.skipped.length} skipped)` : ''}`);
            renderVideos();
          } catch (err) { toast(err.message); }
        };
        vc.querySelectorAll('[data-edit-reel]').forEach(btn => {
          btn.onclick = () => { editingReelId = Number(btn.dataset.editReel); draw(); };
        });
        const cancelReel = document.getElementById('cancelReelEdit');
        if (cancelReel) cancelReel.onclick = () => { editingReelId = null; draw(); };
        const saveReel = document.getElementById('saveReelEdit');
        if (saveReel) saveReel.onclick = async () => {
          try {
            await api(`/admin/reels/${saveReel.dataset.id}`, {
              method: 'PATCH',
              body: {
                url: document.getElementById('editReelUrl').value.trim(),
                caption: document.getElementById('editReelCaption').value.trim(),
                productId: document.getElementById('editReelProd').value || null,
                active: document.getElementById('editReelActive').value === 'true',
              },
            });
            toast('Reel updated');
            renderVideos();
          } catch (err) { toast(err.message); }
        };
        vc.querySelectorAll('[data-del-reel]').forEach(btn => {
          btn.onclick = async () => {
            if (!confirm('Delete this Instagram reel?')) return;
            try {
              await api(`/admin/reels/${btn.dataset.delReel}`, { method: 'DELETE' });
              toast('Reel deleted');
              renderVideos();
            } catch (err) { toast(err.message); }
          };
        });
        vc.querySelectorAll('[data-move-reel]').forEach(btn => {
          btn.onclick = async () => {
            const idx = Number(btn.dataset.moveReel);
            const target = idx + Number(btn.dataset.dir);
            if (target < 0 || target >= reels.length) return;
            [reels[idx], reels[target]] = [reels[target], reels[idx]];
            try {
              await api('/admin/reels/order', { method: 'PUT', body: { ids: reels.map(r => r.id) } });
              toast('Reel order updated');
              draw();
            } catch (err) { toast(err.message); }
          };
        });
      };
      draw();
    } catch (e) {
      vc.innerHTML = `<div class="panel">Error: ${esc(e.message)}</div>`;
    }
  }

  /* ---------- View 7: Media Uploads ---------- */
  function renderUploads() {
    const vc = document.getElementById('viewContainer');
    vc.innerHTML = `
      <div class="panel">
        <div class="panel-head"><h2>Media Uploads</h2></div>
        <p style="color:var(--muted);margin-bottom:14px;">Upload product or banner photos directly to the server.</p>
        <input type="file" id="mediaFileInput" accept="image/*" />
        <div id="uploadResult" style="margin-top:16px;display:none;">
          <img id="uploadedPreview" style="max-height:180px;border-radius:8px;border:1px solid var(--border);margin-bottom:10px;" />
          <div style="display:flex;gap:8px;align-items:center;">
            <input id="uploadedUrlBox" readonly style="flex:1;padding:8px 12px;border:1px solid var(--border);border-radius:6px;" />
            <button class="btn btn-primary btn-sm" id="copyUrlBtn">Copy URL</button>
          </div>
        </div>
      </div>`;
    document.getElementById('mediaFileInput').onchange = async e => {
      const file = e.target.files?.[0];
      if (!file) return;
      const url = await uploadImageFile(file);
      document.getElementById('uploadResult').style.display = 'block';
      document.getElementById('uploadedPreview').src = url;
      document.getElementById('uploadedUrlBox').value = url;
    };
    document.getElementById('copyUrlBtn').onclick = () => {
      navigator.clipboard?.writeText(document.getElementById('uploadedUrlBox').value);
      toast('URL copied to clipboard');
    };
  }

  /* ---------- Modals Wiring ---------- */
  function wireModals() {
    const priceEl = document.getElementById('modalProdPrice');
    const mrpEl = document.getElementById('modalProdMrp');
    const discEl = document.getElementById('modalProdDiscountPct');
    const syncDiscFromPrices = () => {
      const pr = Number(priceEl.value) || 0, mr = Number(mrpEl.value) || 0;
      discEl.value = mr > pr && mr > 0 ? Math.round((1 - pr / mr) * 100) : 0;
    };
    const syncPriceFromDisc = () => {
      const pct = Math.max(0, Math.min(95, Number(discEl.value) || 0));
      const mr = Number(mrpEl.value) || Number(priceEl.value) || 0;
      if (mr > 0) {
        if (!Number(mrpEl.value)) mrpEl.value = mr;
        priceEl.value = Math.round(mr * (1 - pct / 100));
      }
    };
    priceEl.oninput = syncDiscFromPrices;
    mrpEl.oninput = syncDiscFromPrices;
    discEl.oninput = syncPriceFromDisc;

    document.getElementById('modalProdSub').onchange = e => {
      const customInp = document.getElementById('modalProdSubCustom');
      if (e.target.value === '__custom__') {
        customInp.style.display = 'block';
        customInp.focus();
      } else {
        customInp.style.display = 'none';
        customInp.value = '';
      }
    };
    document.getElementById('regenSkuBtn').onclick = () => {
      document.getElementById('modalProdSku').value = generateUniqueSku(document.getElementById('modalProdType').value);
      toast('Generated unique SKU');
    };
    document.getElementById('modalProdImage').oninput = e => {
      const val = e.target.value.trim();
      const prev = document.getElementById('modalProdPreview');
      prev.src = val ? resolveImg(val) : '';
      prev.style.display = val ? 'block' : 'none';
    };
    document.getElementById('modalProdFile').onchange = async e => {
      const f = e.target.files?.[0];
      if (!f) return;
      const url = await uploadImageFile(f);
      document.getElementById('modalProdImage').value = url;
      const prev = document.getElementById('modalProdPreview');
      prev.src = url;
      prev.style.display = 'block';
    };
    document.getElementById('modalProdMultiFile').onchange = async e => {
      const files = [...(e.target.files || [])];
      if (!files.length) return;
      const fd = new FormData();
      files.forEach(f => fd.append('images', f));
      const res = await api('/upload/multiple', { method: 'POST', body: fd });
      modalGallery.push(...(res.urls || []));
      renderGalleryEditor();
      renderVariantsEditor();
      toast(`Uploaded ${res.urls?.length || 0} gallery photos`);
    };
    document.getElementById('addVariantBtn').onclick = () => {
      modalVariants.push({ name: '', color: '#b39760', inStock: true, image: '' });
      renderVariantsEditor();
    };
    document.getElementById('productForm').onsubmit = async e => {
      e.preventDefault();
      const id = document.getElementById('modalProdId').value;
      const subSel = document.getElementById('modalProdSub');
      const subCustom = document.getElementById('modalProdSubCustom');
      const chosenSub = (subSel.style.display === 'none' || subSel.value === '__custom__')
        ? subCustom.value.trim()
        : subSel.value.trim();
      const payload = {
        name: document.getElementById('modalProdName').value.trim(),
        price: Number(document.getElementById('modalProdPrice').value),
        mrp: Number(document.getElementById('modalProdMrp').value || document.getElementById('modalProdPrice').value),
        type: document.getElementById('modalProdType').value,
        sub: chosenSub,
        sku: document.getElementById('modalProdSku').value.trim(),
        badge: document.getElementById('modalProdBadge').value.trim(),
        inStock: document.getElementById('modalProdStock').value === 'true',
        active: document.getElementById('modalProdActive').value === 'true',
        image: document.getElementById('modalProdImage').value.trim(),
        gallery: modalGallery,
        variants: modalVariants.filter(v => v.name.trim()),
        description: document.getElementById('modalProdDesc').value.trim(),
        material: document.getElementById('modalProdMaterial').value.trim(),
        care: document.getElementById('modalProdCare').value.trim(),
        authenticity: document.getElementById('modalProdAuth').value.trim(),
      };
      if (id) await api(`/admin/products/${encodeURIComponent(id)}`, { method: 'PUT', body: payload });
      else await api('/admin/products', { method: 'POST', body: payload });
      document.getElementById('productModal').classList.remove('open');
      toast(id ? 'Product updated' : 'Product created');
      if (currentView === 'view-sections') {
        const pRes = await api('/admin/products');
        allProducts = pRes.products || [];
        drawSectionEditor();
      } else {
        renderProducts();
      }
    };

    document.getElementById('colModalImage').oninput = e => {
      const val = e.target.value.trim();
      const prev = document.getElementById('colThumbPreview');
      prev.src = val ? resolveImg(val) : '';
      prev.style.display = val ? 'block' : 'none';
    };
    document.getElementById('colModalFile').onchange = async e => {
      const f = e.target.files?.[0];
      if (!f) return;
      const url = await uploadImageFile(f);
      document.getElementById('colModalImage').value = url;
      const prev = document.getElementById('colThumbPreview');
      prev.src = url;
      prev.style.display = 'block';
    };
    document.getElementById('collectionForm').onsubmit = async e => {
      e.preventDefault();
      const id = document.getElementById('colModalId').value;
      const products = [...document.querySelectorAll('#colProductChecklist input:checked')].map(c => c.value);
      const payload = {
        name: document.getElementById('colModalName').value.trim(),
        slug: document.getElementById('colModalSlug').value.trim(),
        image: document.getElementById('colModalImage').value.trim(),
        products,
      };
      if (id) await api(`/collections/${encodeURIComponent(id)}`, { method: 'PUT', body: payload });
      else await api('/collections', { method: 'POST', body: payload });
      document.getElementById('collectionModal').classList.remove('open');
      toast(id ? 'Collection updated' : 'Collection created');
      renderCollections();
    };

    document.getElementById('catModalName').oninput = e => {
      const idx = document.getElementById('catModalIdx').value;
      if (idx === '') {
        const slug = e.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        document.getElementById('catModalId').value = slug;
        document.getElementById('catModalLink').value = slug ? `#/shop?cat=${slug}` : '';
      }
    };
    document.getElementById('catModalImage').oninput = e => {
      const val = e.target.value.trim();
      const prev = document.getElementById('catThumbPreview');
      prev.src = val ? resolveImg(val) : '';
      prev.style.display = val ? 'block' : 'none';
    };
    document.getElementById('catModalFile').onchange = async e => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        const url = await uploadImageFile(f);
        document.getElementById('catModalImage').value = url;
        const prev = document.getElementById('catThumbPreview');
        prev.src = url;
        prev.style.display = 'block';
      } catch (err) { toast(err.message || 'Upload failed'); }
    };
    document.getElementById('catModalClearImg').onclick = () => {
      document.getElementById('catModalImage').value = '';
      const prev = document.getElementById('catThumbPreview');
      prev.src = '';
      prev.style.display = 'none';
    };
    document.getElementById('categoryForm').onsubmit = async e => {
      e.preventDefault();
      try {
        const idxRaw = document.getElementById('catModalIdx').value;
        const id = document.getElementById('catModalId').value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        const name = document.getElementById('catModalName').value.trim();
        if (!name || !id) { toast('Category name and ID are required.'); return; }
        const entry = {
          id,
          name,
          line: document.getElementById('catModalLine').value.trim(),
          link: document.getElementById('catModalLink').value.trim() || `#/shop?cat=${id}`,
          img: document.getElementById('catModalImage').value.trim(),
        };
        const next = structuredClone(catItemsCache);
        if (idxRaw === '') next.push(entry);
        else next[Number(idxRaw)] = entry;
        await saveCatItems(next, idxRaw === '' ? 'Category added' : 'Category updated');
        document.getElementById('categoryModal').classList.remove('open');
        renderCategories();
      } catch (err) { toast(`Could not save: ${err.message}`); }
    };
  }

  /* ---------- Boot ---------- */
  api('/auth/me').then(r => {
    if (r.user && r.user.role === 'admin') {
      me = r.user;
      bootShell();
    } else {
      renderLogin();
    }
  }).catch(() => renderLogin());
})();
