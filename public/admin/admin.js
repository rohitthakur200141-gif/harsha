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
    { slug: 'hampers', label: 'Gift Hampers', prefix: 'HM' },
    { slug: 'candles', label: 'Scented Candles', prefix: 'CN' },
    { slug: 'keepsakes', label: 'Keepsakes & Notes', prefix: 'KS' },
    { slug: 'corporate', label: 'Corporate Gifting', prefix: 'CP' },
    { slug: 'mehendi', label: 'Mehendi & Wedding Favours', prefix: 'MH' },
  ];

  const SECTION_META = [
    { key: 'announcement_bar', label: '📢 Announcement Bar' },
    { key: 'hero', label: '✨ Hero 3D Carousel' },
    { key: 'journey', label: '🚚 Gift Journey Bar' },
    { key: 'categories', label: '🎁 Category Medals' },
    { key: 'gift_builder', label: '🎀 Build Your Gift Box' },
    { key: 'private_edit', label: '💎 The Private Edit' },
    { key: 'curated_hampers', label: '🧺 Curated Hampers' },
    { key: 'reviews_reels', label: '♡ Reviews & Reels' },
    { key: 'header_footer', label: '🧭 Header & Footer' },
  ];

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
            <div class="grid-2">
              <div class="field"><label>Sale Price (₹) *</label><input id="modalProdPrice" type="number" min="0" required /></div>
              <div class="field"><label>MRP (₹)</label><input id="modalProdMrp" type="number" min="0" /></div>
            </div>
            <div class="grid-2">
              <div class="field">
                <label>Loom Category / Collection *</label>
                <select id="modalProdType" required></select>
              </div>
              <div class="field">
                <label style="display:flex;justify-content:space-between;align-items:center;">
                  <span>SKU Code</span>
                  <button type="button" class="btn btn-sm" id="regenSkuBtn" style="padding:2px 8px;font-size:11px;">⚡ Auto-Generate</button>
                </label>
                <input id="modalProdSku" />
              </div>
            </div>
            <div class="grid-2">
              <div class="field"><label>Special Offer Badge</label><input id="modalProdBadge" placeholder="e.g. New Arrival, Festive" /></div>
              <div class="field">
                <label>Stock &amp; Visibility</label>
                <div style="display:flex;gap:8px;">
                  <select id="modalProdStock" style="flex:1;"><option value="true">In Stock</option><option value="false">Out of Stock</option></select>
                  <select id="modalProdActive" style="flex:1;"><option value="true">Live</option><option value="false">Draft</option></select>
                </div>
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
      'view-sections': 'Front Page Section Editing CMS',
      'view-uploads': 'Media Uploads',
    };
    document.getElementById('topbarTitle').textContent = titles[viewId] || 'Dashboard';

    if (viewId === 'view-dashboard') renderDashboard();
    else if (viewId === 'view-products') renderProducts();
    else if (viewId === 'view-orders') renderOrders();
    else if (viewId === 'view-customers') renderCustomers();
    else if (viewId === 'view-collections') renderCollections();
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
        <td><strong>${fmtMoney(p.price)}</strong> ${p.mrp > p.price ? `<s style="color:var(--muted);font-size:12px;">${fmtMoney(p.mrp)}</s>` : ''}</td>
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

  function openProductModal(prod) {
    populateCategoryDropdowns();
    const isEdit = !!prod;
    document.getElementById('prodModalTitle').textContent = isEdit ? 'Edit Product' : 'Add New Product';
    document.getElementById('modalProdId').value = prod?.id || '';
    document.getElementById('modalProdName').value = prod?.name || '';
    document.getElementById('modalProdPrice').value = prod?.price ?? '';
    document.getElementById('modalProdMrp').value = prod?.mrp ?? '';
    const typeVal = prod?.type || prod?.cat || STANDARD_CATS[0].slug;
    document.getElementById('modalProdType').value = typeVal;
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

    document.getElementById('modalProdType').onchange = () => {
      if (!isEdit) document.getElementById('modalProdSku').value = generateUniqueSku(document.getElementById('modalProdType').value);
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

  /* ---------- View 6: Front Page Section Editing CMS ---------- */
  async function renderSections() {
    const vc = document.getElementById('viewContainer');
    vc.innerHTML = '<div class="panel">Loading homepage sections…</div>';
    try {
      const [secRes, prodRes] = await Promise.all([api('/sections'), allProducts.length ? Promise.resolve({ products: allProducts }) : api('/admin/products')]);
      allSections = secRes;
      if (prodRes.products) allProducts = prodRes.products;
      vc.innerHTML = `
        <div class="panel">
          <div class="panel-head">
            <h2>Homepage Sections CMS</h2>
            <a class="btn btn-sm" href="/" target="_blank">View Live Storefront ↗</a>
          </div>
          <div class="sec-pills">
            ${SECTION_META.map(s => `<button class="sec-pill ${s.key === activeSectionKey ? 'active' : ''}" data-sec="${s.key}">${s.label}</button>`).join('')}
          </div>
          <div id="sectionEditorBody"></div>
        </div>`;
      vc.querySelectorAll('.sec-pill').forEach(b => {
        b.onclick = () => { activeSectionKey = b.dataset.sec; renderSections(); };
      });
      drawSectionEditor();
    } catch (e) {
      vc.innerHTML = `<div class="panel">Error: ${esc(e.message)}</div>`;
    }
  }

  function drawSectionEditor() {
    const meta = SECTION_META.find(s => s.key === activeSectionKey);
    const data = structuredClone(allSections[activeSectionKey] || { enabled: true });
    const body = document.getElementById('sectionEditorBody');

    const scalarFields = Object.keys(data).filter(k => k !== 'enabled' && !Array.isArray(data[k]));
    const listKey = meta.listKey;
    const list = listKey ? (Array.isArray(data[listKey]) ? data[listKey] : []) : [];
    const hasProductPicker = activeSectionKey === 'hero' || Array.isArray(data.productIds);
    const selectedProds = new Set(Array.isArray(data.productIds) ? data.productIds : []);

    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;padding:12px;background:var(--cream);border-radius:6px;">
        <strong>${meta.label}</strong>
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
          <input type="checkbox" id="secEnabled" ${data.enabled !== false ? 'checked' : ''} />
          <span>${data.enabled !== false ? 'Live on Homepage' : 'Hidden from Homepage'}</span>
        </label>
      </div>
      <div class="grid-2" style="margin-bottom:14px;">
        ${scalarFields.map(k => `
          <div class="field">
            <label>${esc(k)}</label>
            <input class="sec-scalar" data-key="${esc(k)}" value="${esc(data[k] ?? '')}" />
          </div>`).join('')}
      </div>
      ${listKey ? `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <strong>${meta.itemLabel}s (${list.length})</strong>
          <button type="button" class="btn btn-sm" id="addSecItemBtn">+ Add ${meta.itemLabel}</button>
        </div>
        <div id="secItemsList">
          ${list.map((item, idx) => `
            <div class="sec-card-item">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong>${meta.itemLabel} #${idx + 1}</strong>
                <button type="button" class="btn btn-danger btn-sm" data-rem-sec="${idx}">🗑️ Remove</button>
              </div>
              <div class="grid-2">
                ${typeof item === 'string'
                  ? `<div class="field"><label>Image URL</label><input class="sec-list-str" data-idx="${idx}" value="${esc(item)}" /></div>`
                  : Object.keys(item).map(ik => `<div class="field"><label>${esc(ik)}</label><input class="sec-list-obj" data-idx="${idx}" data-field="${esc(ik)}" value="${esc(item[ik] ?? '')}" /></div>`).join('')}
              </div>
            </div>`).join('')}
        </div>` : ''}
      ${hasProductPicker ? `
        <div class="field" style="margin-top:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <label style="margin:0;">Select Products to Show in Carousel <span class="pill" id="secProdCount">${selectedProds.size} Selected</span></label>
            <button type="button" class="btn btn-sm" id="secProdClearBtn">Clear (Use Auto)</button>
          </div>
          <input type="search" id="secProdSearch" placeholder="Search products by name or SKU..." style="margin-bottom:8px;" />
          <div class="checklist" id="secProdChecklist"></div>
          <div class="pagination" id="secProdPagination">
            <span id="secProdPageInfo"></span>
            <div class="page-btns" id="secProdPageBtns"></div>
          </div>
        </div>` : ''}
      <div style="display:flex;justify-content:flex-end;margin-top:16px;">
        <button class="btn btn-primary" id="saveSectionBtn">Save Section</button>
      </div>`;

    if (hasProductPicker) {
      let secProdPage = 1;
      const SEC_PROD_PER_PAGE = 10;
      const renderSecProds = () => {
        const q = (document.getElementById('secProdSearch')?.value || '').toLowerCase();
        const box = document.getElementById('secProdChecklist');
        const activeProds = allProducts.filter(p => p.active && p.price > 0 && (!q || `${p.name} ${p.sku || ''}`.toLowerCase().includes(q)));
        const total = activeProds.length;
        const pages = Math.max(1, Math.ceil(total / SEC_PROD_PER_PAGE));
        if (secProdPage > pages) secProdPage = pages;
        const slice = activeProds.slice((secProdPage - 1) * SEC_PROD_PER_PAGE, secProdPage * SEC_PROD_PER_PAGE);
        box.innerHTML = slice.length
          ? slice.map(p => `
          <label class="check-row">
            <input type="checkbox" value="${esc(p.id)}" ${selectedProds.has(p.id) ? 'checked' : ''} />
            <img class="thumb" src="${esc(resolveImg(p.image || p.thumb || p.img))}" style="width:32px;height:38px;" />
            <span style="flex:1;"><strong>${esc(p.name)}</strong> <small style="color:var(--muted);">${esc(p.sku || '')}</small></span>
            <span>${fmtMoney(p.price)}</span>
          </label>`).join('')
          : `<div style="padding:14px;text-align:center;color:var(--muted);font-size:13px;">No matching products found.</div>`;
        box.querySelectorAll('input[type="checkbox"]').forEach(cb => {
          cb.onchange = () => {
            if (cb.checked) selectedProds.add(cb.value); else selectedProds.delete(cb.value);
            document.getElementById('secProdCount').textContent = `${selectedProds.size} Selected`;
          };
        });
        document.getElementById('secProdCount').textContent = `${selectedProds.size} Selected`;
        document.getElementById('secProdPageInfo').textContent = `Showing ${slice.length} of ${total} products (Page ${secProdPage} of ${pages})`;
        const pBtns = document.getElementById('secProdPageBtns');
        pBtns.innerHTML = `
          <button type="button" class="btn btn-sm" ${secProdPage <= 1 ? 'disabled' : ''} id="prevSecProdPage">Prev</button>
          <button type="button" class="btn btn-sm" ${secProdPage >= pages ? 'disabled' : ''} id="nextSecProdPage">Next</button>`;
        if (secProdPage > 1) document.getElementById('prevSecProdPage').onclick = () => { secProdPage--; renderSecProds(); };
        if (secProdPage < pages) document.getElementById('nextSecProdPage').onclick = () => { secProdPage++; renderSecProds(); };
      };
      document.getElementById('secProdSearch').oninput = () => { secProdPage = 1; renderSecProds(); };
      document.getElementById('secProdClearBtn').onclick = () => { selectedProds.clear(); renderSecProds(); };
      renderSecProds();
    }

    if (listKey) {
      document.getElementById('addSecItemBtn').onclick = () => {
        const template = listKey === 'photos' ? '' : { title: '', image: '', link: '#/shop' };
        allSections[activeSectionKey][listKey] = [...list, template];
        drawSectionEditor();
      };
      body.querySelectorAll('[data-rem-sec]').forEach(b => {
        b.onclick = () => {
          list.splice(Number(b.dataset.remSec), 1);
          allSections[activeSectionKey][listKey] = list;
          drawSectionEditor();
        };
      });
    }

    document.getElementById('saveSectionBtn').onclick = async () => {
      data.enabled = document.getElementById('secEnabled').checked;
      body.querySelectorAll('.sec-scalar').forEach(inp => { data[inp.dataset.key] = inp.value; });
      if (hasProductPicker) data.productIds = [...selectedProds];
      if (listKey) {
        body.querySelectorAll('.sec-list-str').forEach(inp => { list[Number(inp.dataset.idx)] = inp.value; });
        body.querySelectorAll('.sec-list-obj').forEach(inp => { list[Number(inp.dataset.idx)][inp.dataset.field] = inp.value; });
        data[listKey] = list;
      }
      await api(`/sections/${encodeURIComponent(activeSectionKey)}`, { method: 'PUT', body: data });
      allSections[activeSectionKey] = data;
      toast('Section saved');
    };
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
      const payload = {
        name: document.getElementById('modalProdName').value.trim(),
        price: Number(document.getElementById('modalProdPrice').value),
        mrp: Number(document.getElementById('modalProdMrp').value || document.getElementById('modalProdPrice').value),
        type: document.getElementById('modalProdType').value,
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
      renderProducts();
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
