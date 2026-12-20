# Architecture Overview — NutraGen Agro Tech Platform

## Layout

A single Next.js (App Router) application in `web/` — no separate backend process; API routes, server-side rendering, and the public site all live in one deployment.

- `package.json` (root): thin wrapper whose scripts delegate to `web/` (`npm run dev` / `build` / `start` / `test`).
- `vercel.json`: `{ "framework": "nextjs" }` — Vercel's Root Directory is set to `web/` in the project's dashboard settings; the framework preset handles build/output/routing automatically.
- `web/lib/config/`: `env.js` (startup validation — FATAL on a weak/missing `JWT_SECRET` or admin credential in production) and `paths.js` (serverless-aware: uses `/tmp` on Vercel, a local `data/`/`uploads/` folder otherwise).
- `web/lib/db/`: `repository.js` — a single `db.*` API backed by Mongoose (`MONGO_URI`/`DB_MODE=mongodb`) with an automatic local-JSON fallback (`localStore.js`) for local dev or a degraded MongoDB connection.
- `web/lib/data/categories.js`: the product-category catalogue — single source of truth for the API, sitemap, SEO metadata, and the client-side category UI.
- `web/lib/middleware/`: rate limiting, CSRF double-submit verification, and JWT/HttpOnly-cookie auth helpers, called explicitly at the top of each Route Handler (there's no Express-style middleware chain).
- `web/app/api/**/route.js`: public export APIs (enquiry/quote/custom-blend/plant-tour/sample-kit/orders), `payments/payu/*` and `payments/webhook` (Stripe), RBAC admin CMS + CRM (`admin/[...segments]`), the B2B buyer portal (`buyer/*`), and `health`.
- `web/app/sitemap.js`, `web/app/robots.txt/route.js`, `web/app/llms.txt/route.js`: native Next.js SEO routes (no manual XML string-building).
- `web/lib/services/` & `web/lib/utils/`: PDF dossier & proforma generation (`pdfService.js`), email/webhook notifications (`notifyService.js`), live FX rates (`fxService.js`), Cloudinary uploads, an in-process admin event bus, DB-collision-safe reference-code generation (`codes.js`), and PayU hash sign/verify (`payuHash.js`).
- `web/lib/seed/seedData.js`: idempotent startup seeder — inserts the product catalogue, sample blog posts, and a default admin account only if the database is empty.

## Required Production Environment Variables (Vercel)

- `MONGO_URI` / `DB_MODE=mongodb`: durable persistence (falls back to an ephemeral local store if unset or unreachable).
- `JWT_SECRET`: 32+ character cryptographically random signing key — required in production.
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` (or `ADMIN_PASSWORD_HASH`): required in production — there is no usable built-in default credential live.
- `SITE_URL`: the canonical production URL (also used to build email links, sitemap entries, and payment callback URLs).
- `PAYU_MERCHANT_KEY` / `PAYU_SALT`: required before retail checkout will accept a real payment; without them, checkout is refused rather than silently approved.
- `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` *(optional)*: $99 R&D sample-kit checkout and webhook signature verification — same "refuse rather than silently approve" rule applies when unset.
- `CLOUDINARY_URL` *(optional)*: admin image uploads; falls back to local disk storage under `web/uploads/` when unset.
