# NutraGen Agro Tech — Full-Stack B2B Platform

> **Tagline:** *Preserving Nature. Delivering Quality.*
> Full-stack B2B export platform, interactive pricing & bulk-quote suite, batch traceability portal, SEO-engineered blog, retail checkout, and JWT-protected Admin + CRM + SEO CMS for **NutraGen Agro Tech**.

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack), React 18, plain JS/JSX (no TypeScript) |
| Styling | Tailwind CSS, custom brand tokens (forest/leaf/harvest/cream/charcoal) |
| Database | MongoDB Atlas via Mongoose, with an automatic local-JSON fallback for dev/degraded connections |
| Auth | JWT (HS256) in an HttpOnly cookie, bcrypt password hashing, CSRF double-submit tokens |
| Payments | PayU (retail checkout, India), Stripe (sample-kit checkout + webhook) |
| Validation | Zod schemas on every write endpoint, `sanitize-html` for user-supplied rich text |
| Media | Cloudinary (falls back to local disk storage when unset) |
| Email/notifications | Resend API, optional outbound webhook |
| Deployment | Vercel (Root Directory: `web/`) |

## Features

- Public export site: product catalogue, categories, bulk-quote calculator, custom OEM blend builder, plant-tour booking, sample-kit ordering, SEO-engineered blog, batch traceability lookup.
- Retail storefront: cart, checkout, PayU payment, order confirmation/status, PDF proforma invoices.
- B2B buyer portal: authenticated order/quote history, messages, wishlist.
- Admin CMS + CRM: role-based access, content/SEO editing, customer pipeline, reports/CSV export, live admin event stream.

---

## Project Structure

The entire application lives in `web/`, a single Next.js (App Router) project — public site, retail checkout, admin CMS/CRM, and all API routes in one deployment.

```text
.
├── .env.example                 # Root environment template
├── .gitignore
├── README.md
├── ARCHITECTURE.md
├── vercel.json                  # Vercel deployment config (framework: nextjs)
├── package.json                 # Root scripts delegate to web/
└── web/
    ├── package.json
    ├── app/
    │   ├── (site pages)/         # /, /products, /products/[slug], /about, /process,
    │   │                         # /bulk-quote, /quality, /contact, /blog, /blog/[slug],
    │   │                         # /categories, /category/[slug], /checkout, /order/success,
    │   │                         # /order/failed, /buyer, /admin, /admin/content, /admin/crm
    │   ├── api/
    │   │   ├── admin/[...segments]/   # RBAC admin CMS + CRM endpoints
    │   │   ├── buyer/                 # B2B buyer portal auth & data
    │   │   ├── payments/payu/         # Retail checkout payment (initiate/success/failure)
    │   │   ├── payments/webhook/      # Stripe webhook (sample-kit checkout)
    │   │   ├── orders/, quote/, enquiry/, custom-blend/, plant-tour/, sample-kit/
    │   │   └── products/, blogs/, categories/, seo/, csrf-token/, health/, ...
    │   ├── sitemap.js, robots.txt/, llms.txt/   # Native Next.js SEO routes
    │   └── layout.js
    ├── components/               # Navbar, Footer, page components, admin/CRM UI, CartDrawer, etc.
    ├── context/                  # CartContext, QuoteContext
    ├── lib/
    │   ├── config/               # env.js (validation), paths.js (serverless-aware)
    │   ├── data/                 # categories.js — single source of truth for the catalogue
    │   ├── db/                   # repository.js (Mongoose + local-store fallback), localStore.js
    │   ├── models/schemas.js     # Mongoose schemas
    │   ├── middleware/           # auth, rate limiting, CSRF, security headers
    │   ├── services/             # notifyService, pdfService, fxService, cloudinary, eventBus
    │   ├── seed/                 # Idempotent startup seeder (products, blogs, admin account)
    │   ├── utils/                # codes.js (unique reference codes), payuHash.js, retailPricing.js
    │   └── client/                # Client-side mirrors/helpers for 'use client' components
    ├── data/                     # Local JSON fallback store (DB_MODE=local); gitignored
    └── tests/                    # node --test unit tests
```

---

## Security Features Implemented

- **HTTP hardening & CSP, strict CORS, rate limiting** on every public write endpoint.
- **Validation & sanitization:** `zod` schemas on every write endpoint + `sanitize-html` XSS stripping.
- **Authentication:** `bcryptjs` password hashing (cost 12) + JWT (HS256) with `tokenVersion` invalidation on password rotation. Production requires an explicit `ADMIN_PASSWORD`/`ADMIN_PASSWORD_HASH` — the built-in default credential is rejected at boot.
- **Payments:** PayU (retail orders) and Stripe (sample kits) require real gateway configuration in production — checkout is refused rather than silently "approved" when unconfigured. Every payment callback is hash/signature-verified before an order's status changes.
- **Reference codes:** order/quote/enquiry/etc. codes are generated with DB-enforced uniqueness and retried on collision.
- **Audit logging:** every admin login, content edit, deletion, CSV export, and SEO/password change is recorded.

---

## Environment Variables

Copy `.env.example` to `web/.env.local` and fill in what you need — the file is the authoritative, up-to-date list of every variable the app reads, grouped by concern with inline notes on what's required in production vs. optional. Quick reference:

| Variable | Required in prod? | Purpose |
|---|---|---|
| `JWT_SECRET` | **Yes** | Session signing. Startup fails without a strong 32+ char value. |
| `ADMIN_PASSWORD` or `ADMIN_PASSWORD_HASH` | **Yes** | Super-admin credential. Startup fails if neither is set — the built-in default is not safe to use live. |
| `MONGO_URI` (+ `DB_MODE=mongodb`) | Recommended | Durable storage. Without it, data lives in an ephemeral local/temp store. |
| `SITE_URL` / `NEXT_PUBLIC_SITE_URL` | Recommended | Canonical URL used in emails, sitemap, payment callbacks. |
| `PAYU_MERCHANT_KEY` / `PAYU_SALT` | For retail checkout | Checkout returns a 503 instead of accepting payment until both are set. |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | For sample-kit checkout | Same rule — no silent "approve with no payment" fallback in production. |
| `CLOUDINARY_URL`, `RESEND_API_KEY`, `NOTIFY_TO`, `*_TURNSTILE_*` | Optional | Media hosting, email notifications, bot protection — each degrades gracefully when unset. |

## Running Locally

```bash
npm install
npm run dev
```

The app starts at `http://localhost:6473`. By default, `DB_MODE=local` uses a persistent JSON store at `web/data/nutragen_db.json` and seeds the product catalogue, sample blog posts, and a default admin account on first run.

To use MongoDB Atlas, set `DB_MODE=mongodb` and `MONGO_URI=...` in `web/.env.local`.

### Admin Login

Navigate to `http://localhost:6473/admin` and sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `web/.env.local`.

---

## Scripts

Run from the repo root (each delegates into `web/`) or directly inside `web/`:

| Script | What it does |
|---|---|
| `npm run dev` | Start the Next.js dev server on port 6473 |
| `npm run build` | Production build (also Vercel's `vercel-build`) |
| `npm start` | Serve a production build |
| `npm test` | Run the `node --test` unit test suite in `web/tests/` |

---

## Deployment (Vercel)

1. Import the repository in Vercel with **Root Directory** set to `web`.
2. Set environment variables in Vercel (Production):
   - `NODE_ENV=production`
   - `DB_MODE=mongodb`, `MONGO_URI=<your MongoDB Atlas URI>`
   - `JWT_SECRET=<64-char random secret>`
   - `ADMIN_EMAIL=<your admin email>`, `ADMIN_PASSWORD=<strong production password>`
   - `SITE_URL=https://your-domain.com`
   - `PAYU_MERCHANT_KEY` / `PAYU_SALT` (retail checkout) and/or `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` (sample-kit checkout) — required before checkout will accept real payments.
3. Deploy — Vercel auto-detects Next.js and builds with `npm run build` inside `web/`.
