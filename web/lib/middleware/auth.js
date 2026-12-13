import jwt from 'jsonwebtoken';
import { NextResponse } from 'next/server';
import { env } from '../config/env.js';
import { db } from '../db/repository.js';

export function normalizeRole(role) {
  if (!role || role === 'admin') return 'super_admin';
  return role;
}

export function setAuthCookie(response, name, token, maxAgeMs = 8 * 60 * 60 * 1000) {
  response.cookies.set(name, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'strict',
    path: '/',
    maxAge: Math.floor(maxAgeMs / 1000),
  });
  return response;
}

export function clearAuthCookie(response, name) {
  response.cookies.set(name, '', {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'strict',
    path: '/',
    maxAge: 0,
  });
  return response;
}

export function signAdminToken(admin) {
  return jwt.sign(
    { sub: String(admin._id), email: admin.email, role: normalizeRole(admin.role), tv: admin.tokenVersion || 0 },
    env.jwtSecret,
    { algorithm: 'HS256', expiresIn: env.jwtExpiresIn, issuer: 'neutrazine-agrotec-api' }
  );
}

export function signAdminMfaChallenge(admin) {
  return jwt.sign(
    { sub: String(admin._id), purpose: 'mfa_challenge', tv: admin.tokenVersion || 0 },
    env.jwtSecret,
    { algorithm: 'HS256', expiresIn: '5m', issuer: 'neutrazine-mfa-challenge' }
  );
}

export function verifyAdminMfaChallenge(token) {
  return jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'], issuer: 'neutrazine-mfa-challenge' });
}

export function signBuyerToken(buyer) {
  return jwt.sign(
    { sub: String(buyer._id), email: buyer.email, role: 'buyer', tv: buyer.tokenVersion || 0 },
    env.jwtSecret,
    { algorithm: 'HS256', expiresIn: '24h', issuer: 'neutrazine-buyer-portal' }
  );
}

/** Reads the bearer token or session cookie off a Next.js Request/NextRequest. */
function extractToken(request, cookieName) {
  const authHeader = request.headers.get('authorization') || '';
  if (authHeader.startsWith('Bearer ')) return authHeader.slice(7).trim();
  const fromCookie = request.cookies?.get(cookieName)?.value;
  if (fromCookie) return fromCookie;
  try {
    const url = new URL(request.url);
    const fromQuery = url.searchParams.get('token');
    if (fromQuery) return fromQuery.trim();
  } catch {
    /* ignore */
  }
  return '';
}

export async function resolveAdminFromRequest(request) {
  const token = extractToken(request, 'nz_admin_token');
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'], issuer: 'neutrazine-agrotec-api' });
    const admin = await db.adminUsers.findById(decoded.sub);
    if (!admin || (admin.tokenVersion || 0) !== (decoded.tv || 0)) return null;
    return {
      id: String(admin._id),
      name: admin.name,
      email: admin.email,
      role: normalizeRole(admin.role),
      mfaEnabled: Boolean(admin.mfaEnabled),
    };
  } catch {
    return null;
  }
}

export async function resolveBuyerFromRequest(request) {
  const token = extractToken(request, 'nz_buyer_token');
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'], issuer: 'neutrazine-buyer-portal' });
    const buyer = await db.buyerUsers.findById(decoded.sub);
    if (!buyer || (buyer.tokenVersion || 0) !== (decoded.tv || 0)) return null;
    return {
      id: String(buyer._id),
      name: buyer.name,
      companyName: buyer.companyName,
      email: buyer.email,
      phone: buyer.phone,
      country: buyer.country,
      contractDiscountPct: buyer.contractDiscountPct || 0,
    };
  } catch {
    return null;
  }
}

/** Call at the top of an admin Route Handler. Returns { ok:true, admin } or { ok:false, response }. */
export async function requireAdmin(request) {
  const admin = await resolveAdminFromRequest(request);
  if (!admin) {
    return { ok: false, response: NextResponse.json({ error: 'Authentication required' }, { status: 401 }) };
  }
  return { ok: true, admin };
}

/** Call at the top of a buyer Route Handler. Returns { ok:true, buyer } or { ok:false, response }. */
export async function requireBuyer(request) {
  const buyer = await resolveBuyerFromRequest(request);
  if (!buyer) {
    return { ok: false, response: NextResponse.json({ error: 'Buyer authentication required' }, { status: 401 }) };
  }
  return { ok: true, buyer };
}

/** Call after requireAdmin. Returns a 403 NextResponse if the admin's role isn't allowed, else null. */
export function requireRole(admin, ...allowedRoles) {
  const role = normalizeRole(admin?.role);
  if (role === 'super_admin' || allowedRoles.includes(role)) return null;
  return NextResponse.json(
    { error: `Insufficient permissions. Required role: ${allowedRoles.join(' or ')}` },
    { status: 403 }
  );
}
