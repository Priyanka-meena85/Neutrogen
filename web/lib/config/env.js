// Next.js loads web/.env.local (and .env) automatically — no dotenv.config() call needed here.
import { IS_SERVERLESS } from './paths.js';

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProd = NODE_ENV === 'production';

const WEAK_SECRETS = new Set([
  'secret',
  'changeme',
  '12345',
  '123456',
  'dev-only-nutragen-ephemeral-secret-do-not-use-in-prod',
]);

if (
  isProd &&
  (!process.env.JWT_SECRET ||
    process.env.JWT_SECRET.length < 32 ||
    WEAK_SECRETS.has(process.env.JWT_SECRET.toLowerCase()))
) {
  throw new Error('FATAL: JWT_SECRET must be set to a strong >=32 char secret in production.');
}

const WEAK_ADMIN_PASSWORDS = new Set(['admin', '12345', '123456', 'password', 'changeme!nutragen2026']);
// Brand-derived passwords (e.g. "neutragen@2026") are guessable regardless of
// punctuation/suffix, so they're rejected by substring match, not exact match.
const BRAND_TOKENS = ['neutragen', 'nutragen', 'neutrazine', 'agrotec'];

export function isWeakAdminPassword(pw) {
  const normalized = pw.toLowerCase().replace(/[^a-z0-9]/g, '');
  return pw.length < 12 || WEAK_ADMIN_PASSWORDS.has(pw.toLowerCase()) || BRAND_TOKENS.some((token) => normalized.includes(token));
}

if (isProd && process.env.ADMIN_PASSWORD && isWeakAdminPassword(process.env.ADMIN_PASSWORD)) {
  throw new Error(
    'FATAL: ADMIN_PASSWORD is weak, too short, or guessable (brand-derived); choose a strong 12+ char secret.'
  );
}

// The built-in BUILTIN_ADMIN_PASSWORD_HASH below is baked into the source code, so it's the
// same on every deployment of this codebase — a fresh production database must never be
// allowed to silently seed it as the super-admin credential.
if (isProd && !process.env.ADMIN_PASSWORD && !process.env.ADMIN_PASSWORD_HASH) {
  throw new Error(
    'FATAL: set ADMIN_PASSWORD (or ADMIN_PASSWORD_HASH) in production — the built-in default admin credential is not safe to use live.'
  );
}

if (isProd && process.env.DB_MODE === 'mongodb' && !process.env.MONGO_URI) {
  console.warn('[SecurityWarning] DB_MODE=mongodb but MONGO_URI is not set; falling back to the local store.');
}

const resolvedSiteUrl = (
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '') ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '') ||
  'http://localhost:6473'
).replace(/\/$/, '');

const fallbackSecret = 'dev-only-nutragen-ephemeral-secret-do-not-use-in-prod';

// Built-in dedicated super-admin credential. Only a bcrypt hash is stored here (never the password),
// so it works after deployment without any setup. Override with ADMIN_PASSWORD or ADMIN_PASSWORD_HASH.
const BUILTIN_ADMIN_PASSWORD_HASH = '$2a$12$zw4sJALMBjVxrZfszgb/j.JrZjxIXz/TEbz0ShzBQuyJkXZZScdB2';

export const env = {
  nodeEnv: NODE_ENV,
  isProd,
  port: Number(process.env.PORT || 6473),
  dbMode: (process.env.DB_MODE || (process.env.MONGO_URI ? 'mongodb' : 'local')).toLowerCase(),
  mongoUri: process.env.MONGO_URI || '',
  jwtSecret: process.env.JWT_SECRET || fallbackSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  siteUrl: resolvedSiteUrl,
  // Same-origin app now — the public site and the API live under one Next.js deployment,
  // so there is no separate "API" origin the way the old Express backend had.
  apiPublicUrl: resolvedSiteUrl,
  isServerless: IS_SERVERLESS,
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
  adminName: process.env.ADMIN_NAME || 'NutraGen Super Admin',
  adminEmail: (process.env.ADMIN_EMAIL || 'admin@nutragenagrotech.com').toLowerCase(),
  // Plaintext only when explicitly provided via env; otherwise the built-in bcrypt hash is used.
  adminPassword: process.env.ADMIN_PASSWORD || '',
  adminPasswordHash: process.env.ADMIN_PASSWORD_HASH || BUILTIN_ADMIN_PASSWORD_HASH,
  cloudinaryUrl: process.env.CLOUDINARY_URL || '',
  resendApiKey: process.env.RESEND_API_KEY || '',
  resendFrom: process.env.RESEND_FROM || 'NutraGen Export Desk <exports@nutragenagrotech.com>',
  notifyTo: process.env.NOTIFY_TO || '',
  exportWebhookUrl: process.env.EXPORT_WEBHOOK_URL || '',
  // Retail Cart/Checkout payment gateway (UPI/cards via PayU). Empty key/salt falls back to an
  // instant-verified sandbox checkout so the full cart -> order -> "paid" flow still works
  // end-to-end before real gateway keys exist.
  payuMerchantKey: process.env.PAYU_MERCHANT_KEY || '',
  payuSalt: process.env.PAYU_SALT || '',
  payuMode: (process.env.PAYU_MODE || 'test').toLowerCase(),
  turnstileSecretKey: process.env.TURNSTILE_SECRET_KEY || '',
};
