import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { env } from '../config/env.js';
import { stripDangerousKeys } from '../utils/sanitize.js';

export function clientIp(request) {
  const fwd = request.headers.get('x-forwarded-for') || '';
  return fwd.split(',')[0].trim() || request.headers.get('x-real-ip') || 'unknown';
}

/* ---------------------------------------------------------- rate limiting (in-memory, per instance) */

const buckets = new Map();

/** Returns true if the request is allowed, false if it should be rejected with 429. */
function checkRateLimit(key, windowMs, max) {
  if (!env.isProd) return true; // never throttle local dev, matches the previous Express config
  const now = Date.now();
  const entry = buckets.get(key);
  if (!entry || now > entry.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  entry.count += 1;
  return entry.count <= max;
}

export function globalRateLimit(request) {
  return checkRateLimit(`global:${clientIp(request)}`, 15 * 60 * 1000, 1500);
}

export function authRateLimit(request) {
  return checkRateLimit(`auth:${clientIp(request)}`, 15 * 60 * 1000, 30);
}

export function submissionRateLimit(request) {
  return checkRateLimit(`submit:${clientIp(request)}`, 15 * 60 * 1000, 30);
}

export function tooManyRequests(message) {
  return NextResponse.json({ error: message }, { status: 429 });
}

/* ---------------------------------------------------------- per-email login lockout */

const failedLoginTracker = new Map();
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_WINDOW_MS = 15 * 60 * 1000;

export function isAccountLocked(email) {
  const key = String(email || '').toLowerCase();
  const entry = failedLoginTracker.get(key);
  if (!entry) return false;
  if (entry.lockUntil && Date.now() < entry.lockUntil) return true;
  if (entry.lockUntil && Date.now() >= entry.lockUntil) failedLoginTracker.delete(key);
  return false;
}

export function recordLoginFailure(email) {
  const key = String(email || '').toLowerCase();
  const entry = failedLoginTracker.get(key) || { count: 0, lockUntil: 0 };
  entry.count += 1;
  if (entry.count >= MAX_FAILED_ATTEMPTS) entry.lockUntil = Date.now() + LOCK_WINDOW_MS;
  failedLoginTracker.set(key, entry);
  return entry;
}

export function clearLoginFailures(email) {
  failedLoginTracker.delete(String(email || '').toLowerCase());
}

/* ---------------------------------------------------------- double-submit-cookie CSRF */

export function issueCsrfCookie(request, response) {
  const existing = request.cookies?.get('nz_csrf_token')?.value;
  const token = existing && existing.length >= 32 ? existing : crypto.randomBytes(24).toString('hex');
  response.cookies.set('nz_csrf_token', token, {
    httpOnly: false, // intentionally readable by same-origin JS to mirror into X-CSRF-Token
    secure: env.isProd,
    sameSite: 'strict',
    path: '/',
    maxAge: 24 * 60 * 60,
  });
  return token;
}

/** Returns null if the request passes CSRF checks, else a 403 NextResponse. */
export function csrfProtection(request) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return null;
  const authHeader = request.headers.get('authorization') || '';
  if (authHeader.startsWith('Bearer ')) return null;
  const cookieToken = request.cookies?.get('nz_csrf_token')?.value || '';
  const usesSessionCookie = Boolean(
    request.cookies?.get('nz_admin_token')?.value || request.cookies?.get('nz_buyer_token')?.value
  );
  if (!usesSessionCookie) return null;
  const headerToken = request.headers.get('x-csrf-token') || '';
  if (
    !cookieToken ||
    !headerToken ||
    cookieToken.length !== headerToken.length ||
    !crypto.timingSafeEqual(Buffer.from(cookieToken), Buffer.from(headerToken))
  ) {
    return NextResponse.json({ error: 'Invalid or missing CSRF security token' }, { status: 403 });
  }
  return null;
}

/* ---------------------------------------------------------- body sanitization + bot check */

export function sanitizeBody(body) {
  return body && typeof body === 'object' ? stripDangerousKeys(body) : body;
}

/** Parses a request's JSON body and strips Mongo operator keys ($ne, $where, ...) and
 * prototype-pollution keys (__proto__, constructor, prototype) before anything else sees
 * it — every route that builds a db.*.find()/findOne() filter from request input should
 * read its body through this instead of a bare request.json(). */
export async function readJsonBody(request) {
  const body = await request.json().catch(() => ({}));
  return sanitizeBody(body);
}

/** Returns null if verification passes (or Turnstile isn't configured), else an error NextResponse. */
export async function verifyTurnstileIfEnabled(token, ip) {
  const secret = env.turnstileSecretKey;
  if (!secret) return null;
  if (!token) {
    return NextResponse.json({ error: 'Bot verification challenge token missing.' }, { status: 400 });
  }
  try {
    const formData = new URLSearchParams();
    formData.append('secret', secret);
    formData.append('response', String(token));
    if (ip) formData.append('remoteip', ip);
    const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData,
    });
    const outcome = await verifyRes.json();
    if (!outcome.success) {
      return NextResponse.json({ error: 'Bot verification failed. Please retry.' }, { status: 403 });
    }
    return null;
  } catch {
    return NextResponse.json({ error: 'Verification service temporarily unavailable.' }, { status: 503 });
  }
}
