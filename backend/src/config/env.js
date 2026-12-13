import crypto from 'crypto';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { IS_SERVERLESS } from './paths.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load backend/.env first, then fallback to root .env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProd = NODE_ENV === 'production';
const strictSecurity = process.env.STRICT_SECURITY === 'true' || (isProd && !IS_SERVERLESS);

const WEAK_SECRETS = new Set([
  'secret',
  'changeme',
  '12345',
  '123456',
  'dev-only-neutrazine-ephemeral-secret-do-not-use-in-prod',
]);

if (
  strictSecurity &&
  (!process.env.JWT_SECRET ||
    process.env.JWT_SECRET.length < 32 ||
    WEAK_SECRETS.has(process.env.JWT_SECRET.toLowerCase()))
) {
  throw new Error('FATAL: JWT_SECRET must be set to a strong >=32 char secret in production.');
}

const WEAK_ADMIN_PASSWORDS = new Set(['admin', '12345', '123456', 'password', 'changeme!neutrazine2026']);
// Brand-derived passwords (e.g. "neutragen@2026") are guessable regardless of
// punctuation/suffix, so they're rejected by substring match, not exact match.
const BRAND_TOKENS = ['neutragen', 'nutragen', 'neutrazine', 'agrotec'];

function isWeakAdminPassword(pw) {
  const normalized = pw.toLowerCase().replace(/[^a-z0-9]/g, '');
  return pw.length < 12 || WEAK_ADMIN_PASSWORDS.has(pw.toLowerCase()) || BRAND_TOKENS.some((token) => normalized.includes(token));
}

if (strictSecurity && process.env.ADMIN_PASSWORD && isWeakAdminPassword(process.env.ADMIN_PASSWORD)) {
  throw new Error(
    'FATAL: ADMIN_PASSWORD is weak, too short, or guessable (brand-derived); choose a strong 12+ char secret or remove it to use the built-in credential.'
  );
}

if (isProd && !IS_SERVERLESS && process.env.DB_MODE === 'mongodb' && !process.env.MONGO_URI) {
  throw new Error('FATAL: MONGO_URI must be configured when DB_MODE=mongodb.');
}

if (isProd && IS_SERVERLESS && process.env.DB_MODE === 'mongodb' && !process.env.MONGO_URI) {
  // Never hard-crash the serverless function for this — connectDatabase() already
  // falls back to the local ephemeral store when MONGO_URI is missing/unreachable.
  console.warn('[SecurityWarning] DB_MODE=mongodb but MONGO_URI is not set; falling back to the local store.');
}

const vercelOrigins = [
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
  process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : '',
  process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '',
].filter(Boolean);

const allowedOrigins = Array.from(
  new Set([
    ...(process.env.FRONTEND_ORIGIN || 'http://localhost:6472')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean),
    ...vercelOrigins,
  ])
);

const resolvedSiteUrl = (
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : IS_SERVERLESS
        ? 'https://project-neutro.vercel.app'
        : 'http://localhost:6472')
).replace(/\/$/, '');

const fallbackSecret = IS_SERVERLESS
  ? crypto
      .createHmac('sha256', process.env.VERCEL_PROJECT_ID || process.pid.toString())
      .update(process.env.VERCEL_DEPLOYMENT_ID || 'nutragen-ephemeral-vercel')
      .digest('hex')
  : 'dev-only-neutrazine-ephemeral-secret-do-not-use-in-prod';

if (isProd && !process.env.JWT_SECRET) {
  console.warn('[SecurityWarning] JWT_SECRET env var not set; set a >=32 char secret in Vercel dashboard.');
}

if (isProd && IS_SERVERLESS && process.env.ADMIN_PASSWORD && isWeakAdminPassword(process.env.ADMIN_PASSWORD)) {
  console.warn('[SecurityWarning] ADMIN_PASSWORD is weak, too short, or guessable; set a strong 12+ char secret in Vercel dashboard.');
}

// Built-in dedicated super-admin credential. Only a bcrypt hash is stored here (never the password),
// so it works after deployment without any setup. Override with ADMIN_PASSWORD or ADMIN_PASSWORD_HASH.
const BUILTIN_ADMIN_PASSWORD_HASH =
  '$2a$12$zw4sJALMBjVxrZfszgb/j.JrZjxIXz/TEbz0ShzBQuyJkXZZScdB2';

export const env = {
  nodeEnv: NODE_ENV,
  isProd,
  isServerless: IS_SERVERLESS,
  port: Number(process.env.PORT || 6471),
  dbMode: (process.env.DB_MODE || (process.env.MONGO_URI ? 'mongodb' : 'local')).toLowerCase(),
  mongoUri: process.env.MONGO_URI || '',
  jwtSecret: process.env.JWT_SECRET || fallbackSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  allowedOrigins,
  siteUrl: resolvedSiteUrl,
  apiPublicUrl: (process.env.API_PUBLIC_URL || (IS_SERVERLESS ? resolvedSiteUrl : 'http://localhost:6471')).replace(
    /\/$/,
    ''
  ),
  adminName: process.env.ADMIN_NAME || 'NutraGen Super Admin',
  adminEmail: (process.env.ADMIN_EMAIL || 'admin@nutragenagrotech.com').toLowerCase(),
  // Plaintext only when explicitly provided via env; otherwise the built-in bcrypt hash is used.
  adminPassword: process.env.ADMIN_PASSWORD || '',
  adminPasswordHash: process.env.ADMIN_PASSWORD_HASH || BUILTIN_ADMIN_PASSWORD_HASH,
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
  // Retail Cart/Checkout payment gateway (UPI/cards via PayU). Empty key/salt falls back to an
  // instant-verified sandbox checkout (same pattern as the Stripe-less sample-kit flow) so the
  // full cart -> order -> "paid" flow still works end-to-end before real gateway keys exist.
  payuMerchantKey: process.env.PAYU_MERCHANT_KEY || '',
  payuSalt: process.env.PAYU_SALT || '',
  payuMode: (process.env.PAYU_MODE || 'test').toLowerCase(),
};
