# Handpicked by Harsha — Next.js

The full gift shop on Next.js 16: storefront, customer accounts, bag, wishlist, orders on WhatsApp,
reviews, Instagram reels, policy pages, password reset, and the owner's dashboard at `/admin`.
Data is kept in one SQLite file (built into Node — no database server to install).

## Run it

Needs **Node 22.13 or newer** (Node 24 recommended).

```bash
npm install
npm run dev          # http://localhost:5173  ·  dashboard: http://localhost:5173/admin
```

For the real site:

```bash
npm run build
npm start
```

On the very first start an empty database is created and filled from `public/js/data.js`, and an owner
login is printed once in the terminal. To choose your own, copy `.env.example` to `.env.local` and set
`ADMIN_EMAIL` and `ADMIN_PASSWORD`.

Tests (20 end-to-end checks of the whole backend, on a throwaway database):

```bash
npm run build && npm test
```

## Where things are

| Path | What it is |
|---|---|
| `app/page.js` | The shop page (`/`). Pages inside the shop use `#/…` links: `#/shop`, `#/product/…`, `#/build`, `#/checkout`, `#/account`, `#/privacy` … |
| `app/admin/page.js` | The owner's dashboard (`/admin`). |
| `app/api/[...path]/route.js` | Every `/api/*` request: safety checks (same-site only, JSON only, rate limits), then hands over to `lib/server/api.js`. |
| `lib/server/api.js` | All API routes: catalogue, accounts, bag, wishlist, orders, coupons, reviews, reels, newsletter, enquiries, dashboard. |
| `lib/server/auth.js` | Passwords (scrypt), sign-in sessions (HttpOnly cookie), Google sign-in, password reset links. |
| `lib/server/pricing.js` | Prices, discounts, coupons and shipping — always worked out on the server. |
| `lib/server/db.js` | The SQLite tables and first-run fill. |
| `lib/shell/*.html` | The page markup (header, footer, menus) that the scripts below bring to life. |
| `public/js/data.js` | Starting products, categories, policies, FAQs and text. After the first start, products, coupons, reels, reviews and settings are edited in the dashboard. |
| `public/js/app.js` | The storefront in the browser (pages, bag, gift builder, checkout …). |
| `public/css/style.css` | All storefront styles. |
| `public/admin/` | Dashboard script and styles. |
| `data/harsha.db` | The database (created automatically; not part of the source — back it up). |

## Hosting

The site needs a host that runs a normal, always-on Node server **with a disk that is kept between
restarts** (for `data/harsha.db`), for example a VPS, Railway, Render (with a disk) or Fly.io (with a volume).

- Set `SECURE_COOKIES=true` once the site runs on https.
- Back up `data/harsha.db` regularly — it holds all orders, customers and settings.
- **Vercel / Netlify:** these run the API as short-lived functions with no lasting disk, so SQLite data
  would be lost. To host there, the database in `lib/server/db.js` must first be moved to a hosted
  database (e.g. Turso, Neon Postgres or Supabase).
