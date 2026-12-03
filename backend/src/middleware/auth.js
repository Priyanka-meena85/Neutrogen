import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { db } from '../db/repository.js';

export function normalizeRole(role) {
  if (!role || role === 'admin') return 'super_admin';
  return role;
}

export function parseCookies(req) {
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

export function setAuthCookie(res, name, token, maxAgeMs = 8 * 60 * 60 * 1000) {
  res.cookie(name, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'strict',
    path: '/',
    maxAge: maxAgeMs,
  });
}

export function clearAuthCookie(res, name) {
  res.clearCookie(name, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'strict',
    path: '/',
  });
}

export function signAdminToken(admin) {
  return jwt.sign(
    {
      sub: String(admin._id),
      email: admin.email,
      role: normalizeRole(admin.role),
      tv: admin.tokenVersion || 0,
    },
    env.jwtSecret,
    {
      algorithm: 'HS256',
      expiresIn: env.jwtExpiresIn,
      issuer: 'neutrazine-agrotec-api',
    }
  );
}

export function signAdminMfaChallenge(admin) {
  return jwt.sign(
    {
      sub: String(admin._id),
      purpose: 'mfa_challenge',
      tv: admin.tokenVersion || 0,
    },
    env.jwtSecret,
    {
      algorithm: 'HS256',
      expiresIn: '5m',
      issuer: 'neutrazine-mfa-challenge',
    }
  );
}

export function verifyAdminMfaChallenge(token) {
  return jwt.verify(token, env.jwtSecret, {
    algorithms: ['HS256'],
    issuer: 'neutrazine-mfa-challenge',
  });
}

export function signBuyerToken(buyer) {
  return jwt.sign(
    {
      sub: String(buyer._id),
      email: buyer.email,
      role: 'buyer',
      tv: buyer.tokenVersion || 0,
    },
    env.jwtSecret,
    {
      algorithm: 'HS256',
      expiresIn: '24h',
      issuer: 'neutrazine-buyer-portal',
    }
  );
}

export async function resolveAdminFromRequest(req) {
  const authHeader = req.headers.authorization || '';
  const cookies = parseCookies(req);
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : cookies.nz_admin_token || (typeof req.query.token === 'string' ? req.query.token.trim() : '');

  if (!token) return null;

  const decoded = jwt.verify(token, env.jwtSecret, {
    algorithms: ['HS256'],
    issuer: 'neutrazine-agrotec-api',
  });
  const admin = await db.adminUsers.findById(decoded.sub);
  if (!admin || (admin.tokenVersion || 0) !== (decoded.tv || 0)) {
    return null;
  }
  return {
    id: String(admin._id),
    name: admin.name,
    email: admin.email,
    role: normalizeRole(admin.role),
    mfaEnabled: Boolean(admin.mfaEnabled),
  };
}

export async function resolveBuyerFromRequest(req) {
  const authHeader = req.headers.authorization || '';
  const cookies = parseCookies(req);
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : cookies.nz_buyer_token || '';

  if (!token) return null;

  const decoded = jwt.verify(token, env.jwtSecret, {
    algorithms: ['HS256'],
    issuer: 'neutrazine-buyer-portal',
  });
  const buyer = await db.buyerUsers.findById(decoded.sub);
  if (!buyer || (buyer.tokenVersion || 0) !== (decoded.tv || 0)) {
    return null;
  }
  return {
    id: String(buyer._id),
    name: buyer.name,
    companyName: buyer.companyName,
    email: buyer.email,
    phone: buyer.phone,
    country: buyer.country,
    contractDiscountPct: buyer.contractDiscountPct || 0,
  };
}

export async function requireAdmin(req, res, next) {
  try {
    const admin = await resolveAdminFromRequest(req);
    if (!admin) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    req.admin = admin;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}

export async function requireBuyer(req, res, next) {
  try {
    const buyer = await resolveBuyerFromRequest(req);
    if (!buyer) {
      return res.status(401).json({ error: 'Buyer authentication required' });
    }
    req.buyer = buyer;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired buyer token' });
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    const role = normalizeRole(req.admin?.role);
    if (role === 'super_admin' || allowedRoles.includes(role)) {
      return next();
    }
    return res.status(403).json({
      error: `Insufficient permissions. Required role: ${allowedRoles.join(' or ')}`,
    });
  };
}
