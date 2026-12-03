import crypto from 'crypto';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { stripDangerousKeys } from '../utils/sanitize.js';

export const helmetMiddleware = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: env.isProd ? ["'self'", 'data:', 'https:'] : ["'self'", 'data:', 'https:', 'http:'],
      // Google Analytics (loaded only after cookie consent) and Cloudflare Turnstile (optional bot check)
      scriptSrc: ["'self'", 'https://www.googletagmanager.com', 'https://challenges.cloudflare.com'],
      frameSrc: ['https://challenges.cloudflare.com'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      connectSrc: [
        "'self'",
        ...env.allowedOrigins,
        'https://*.google-analytics.com',
        'https://*.analytics.google.com',
        'https://www.googletagmanager.com',
        'https://challenges.cloudflare.com',
      ],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      frameAncestors: ["'none'"],
    },
  },
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
});

export const corsMiddleware = cors({
  origin(origin, callback) {
    if (!origin) {
      // Allow same-origin requests, health probes, and CLI/server-to-server calls
      return callback(null, true);
    }
    if (env.allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    const err = new Error('Not allowed by strict CORS policy');
    err.status = 403;
    return callback(err);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
  credentials: true,
  maxAge: 600,
});

export const globalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1500,
  standardHeaders: true,
  legacyHeaders: false,
  // Never throttle local development; protects only deployed environments
  skip: () => !env.isProd,
  message: { error: 'Too many requests. Please try again shortly.' },
});

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { error: 'Too many login attempts. Please wait 15 minutes and try again.' },
});

export const submissionRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many form submissions. Please try again in a few minutes.' },
});

// Per-email credential brute-force lockout (5 consecutive failures -> 15 min lock)
const failedLoginTracker = new Map();
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_WINDOW_MS = 15 * 60 * 1000;

export function isAccountLocked(email) {
  const key = String(email || '').toLowerCase();
  const entry = failedLoginTracker.get(key);
  if (!entry) return false;
  if (entry.lockUntil && Date.now() < entry.lockUntil) {
    return true;
  }
  if (entry.lockUntil && Date.now() >= entry.lockUntil) {
    failedLoginTracker.delete(key);
  }
  return false;
}

export function recordLoginFailure(email) {
  const key = String(email || '').toLowerCase();
  const entry = failedLoginTracker.get(key) || { count: 0, lockUntil: 0 };
  entry.count += 1;
  if (entry.count >= MAX_FAILED_ATTEMPTS) {
    entry.lockUntil = Date.now() + LOCK_WINDOW_MS;
  }
  failedLoginTracker.set(key, entry);
  return entry;
}

export function clearLoginFailures(email) {
  failedLoginTracker.delete(String(email || '').toLowerCase());
}

// Double-Submit Cookie CSRF Protection
function parseRawCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    if (key) out[key] = val;
  }
  return out;
}

export function issueCsrfCookie(req, res) {
  const existing = parseRawCookies(req).nz_csrf_token;
  const token = existing && existing.length >= 32 ? existing : crypto.randomBytes(24).toString('hex');
  res.cookie('nz_csrf_token', token, {
    httpOnly: false, // Intentionally readable by same-origin frontend to mirror in X-CSRF-Token
    secure: env.isProd,
    sameSite: 'strict',
    path: '/',
    maxAge: 24 * 60 * 60 * 1000,
  });
  return token;
}

export function csrfProtection(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }
  const authHeader = req.headers.authorization || '';
  // API callers authenticating strictly via explicit Authorization: Bearer do not rely on ambient cookies
  if (authHeader.startsWith('Bearer ')) {
    return next();
  }
  const cookies = parseRawCookies(req);
  const usesSessionCookie = Boolean(cookies.nz_admin_token || cookies.nz_buyer_token);
  if (!usesSessionCookie) {
    return next();
  }
  const cookieToken = cookies.nz_csrf_token || '';
  const headerToken = String(req.headers['x-csrf-token'] || '');
  if (
    !cookieToken ||
    !headerToken ||
    cookieToken.length !== headerToken.length ||
    !crypto.timingSafeEqual(Buffer.from(cookieToken), Buffer.from(headerToken))
  ) {
    return res.status(403).json({ error: 'Invalid or missing CSRF security token' });
  }
  return next();
}

export function sanitizeRequestMiddleware(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = stripDangerousKeys(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    const cleaned = stripDangerousKeys(req.query);
    for (const k of Object.keys(req.query)) {
      delete req.query[k];
    }
    Object.assign(req.query, cleaned);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = stripDangerousKeys(req.params);
  }
  next();
}

export async function verifyTurnstileIfEnabled(req, res, next) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    return next();
  }
  const token = req.body?.turnstileToken || req.body?.['cf-turnstile-response'];
  if (!token) {
    return res.status(400).json({ error: 'Bot verification challenge token missing.' });
  }
  try {
    const formData = new URLSearchParams();
    formData.append('secret', secret);
    formData.append('response', String(token));
    if (req.ip) formData.append('remoteip', req.ip);

    const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData,
    });
    const outcome = await verifyRes.json();
    if (!outcome.success) {
      return res.status(403).json({ error: 'Bot verification failed. Please retry.' });
    }
    return next();
  } catch {
    return res.status(503).json({ error: 'Verification service temporarily unavailable.' });
  }
}
