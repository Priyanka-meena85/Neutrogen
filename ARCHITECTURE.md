# Architecture Overview — NutroGen Agro / Neutrazine Agrotec Platform

## Monorepo Layout
- `package.json`: Root npm workspace orchestrating `backend` and `frontend` packages so cloud hosts (Vercel) hoist dependencies cleanly in one `npm install`.
- `api/index.js`: Vercel Serverless adapter that initializes database connection + initial seed once per cold start and delegates HTTP traffic to the Express application.
- `vercel.json`: Production routing sending `/api/*`, `/sitemap.xml`, `/robots.txt`, `/llms.txt`, and `/uploads/*` to `api/index.js`, and SPA client routes to `frontend/dist/index.html`.
- `backend/`:
  - `src/config/`: Environment validation (`env.js`) and serverless-aware path resolution (`paths.js` using `/tmp` automatically on serverless runtimes).
  - `src/db/`: Unified repository (`repository.js`) supporting MongoDB Atlas (`MONGO_URI`) and automatic local/tmp JSON fallback (`localStore.js`).
  - `src/middleware/`: Helmet CSP, strict CORS, rate limiting, account lockout, CSRF double-submit verification (`security.js`), JWT + HttpOnly cookie auth (`auth.js`), and audit trail (`audit.js`).
  - `src/routes/`: Public export APIs (`public.js`), RBAC Admin CMS & TOTP MFA (`admin.js`), B2B Buyer Portal (`buyer.js`), XML Sitemap / robots / llms (`seo.js`), and dynamic OG meta pre-renderer (`ssrMeta.js`).
  - `src/services/` & `src/utils/`: PDF dossier & Proforma generation, live FX rates, event bus, redacted production logger, SSRF validator, and RFC 6238 TOTP MFA.
  - `supabase/rls_policies.sql`: Ready-to-apply PostgreSQL/Supabase Row-Level Security policies.
- `frontend/`:
  - `public/images/`: Optimized WebP visual assets (`< 80 KB` each).
  - `src/pages/`: Multi-page routes (`/`, `/products`, `/products/:slug`, `/process`, `/bulk-quote`, `/quality`, `/contact`, `/buyer`, `/blog`, `/blog/:slug`, `/admin`).
  - `src/components/`: Conversion calculators, OEM studio, comparison drawers, `56px` mobile quick contact bar, and `30s`/exit-intent prompt.

## Required Production Environment Variables (Vercel / VPS)
- `MONGO_URI`: MongoDB Atlas connection string (recommended for durable persistence on Vercel Serverless).
- `DB_MODE`: `mongodb` (when `MONGO_URI` is set) or `local`.
- `JWT_SECRET`: 32+ character cryptographically random signing key.
- `ADMIN_PASSWORD`: Strong production password overriding default seed credentials.
- `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` *(optional)*: Live $99 R&D Sample Kit Stripe checkout & HMAC webhook verification.
