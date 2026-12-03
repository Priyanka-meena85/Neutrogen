import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load backend/.env first, then fallback to root .env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProd = NODE_ENV === 'production';

const WEAK_SECRETS = new Set([
  'secret',
  'changeme',
  '12345',
  '123456',
  'dev-only-neutrazine-ephemeral-secret-do-not-use-in-prod',
]);

if (
  isProd &&
  (!process.env.JWT_SECRET ||
    process.env.JWT_SECRET.length < 32 ||
    WEAK_SECRETS.has(process.env.JWT_SECRET.toLowerCase()))
) {
  throw new Error('FATAL: JWT_SECRET must be set to a strong >=32 char secret in production.');
}

const WEAK_ADMIN_PASSWORDS = new Set(['admin', '12345', '123456', 'password', 'ChangeMe!Neutrazine2026']);

if (
  isProd &&
  (!process.env.ADMIN_PASSWORD || WEAK_ADMIN_PASSWORDS.has(process.env.ADMIN_PASSWORD))
) {
  throw new Error('FATAL: ADMIN_PASSWORD must be changed from default placeholders in production.');
}

if (isProd && process.env.DB_MODE === 'mongodb' && !process.env.MONGO_URI) {
  throw new Error('FATAL: MONGO_URI must be configured when DB_MODE=mongodb.');
}

const allowedOrigins = (process.env.FRONTEND_ORIGIN || 'http://localhost:6472')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

export const env = {
  nodeEnv: NODE_ENV,
  isProd,
  port: Number(process.env.PORT || 6471),
  dbMode: (process.env.DB_MODE || (process.env.MONGO_URI ? 'mongodb' : 'local')).toLowerCase(),
  mongoUri: process.env.MONGO_URI || '',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-neutrazine-ephemeral-secret-do-not-use-in-prod',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  allowedOrigins,
  siteUrl: (process.env.SITE_URL || 'http://localhost:6472').replace(/\/$/, ''),
  apiPublicUrl: (process.env.API_PUBLIC_URL || 'http://localhost:6471').replace(/\/$/, ''),
  adminName: process.env.ADMIN_NAME || 'Neutrazine Super Admin',
  adminEmail: (process.env.ADMIN_EMAIL || 'admin@neutrazineagrotec.com').toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || 'ChangeMe!Neutrazine2026',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
};
