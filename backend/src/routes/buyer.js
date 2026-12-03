import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db/repository.js';
import {
  authRateLimiter,
  clearLoginFailures,
  isAccountLocked,
  recordLoginFailure,
} from '../middleware/security.js';
import {
  clearAuthCookie,
  requireBuyer,
  resolveBuyerFromRequest,
  setAuthCookie,
  signBuyerToken,
} from '../middleware/auth.js';
import { buyerRegisterSchema, loginSchema } from '../validators/schemas.js';

const router = Router();

router.post('/register', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = buyerRegisterSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data' });
    }
    const existing = await db.buyerUsers.findOne({ email: parsed.data.email });
    if (existing) {
      return res.status(409).json({ error: 'A buyer account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const created = await db.buyerUsers.create({
      name: parsed.data.name,
      companyName: parsed.data.companyName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      country: parsed.data.country,
      contractDiscountPct: 0,
      passwordHash,
      tokenVersion: 0,
    });

    const token = signBuyerToken(created);
    setAuthCookie(res, 'nz_buyer_token', token, 24 * 60 * 60 * 1000);
    res.status(201).json({
      token,
      buyer: {
        id: created._id,
        name: created.name,
        companyName: created.companyName,
        email: created.email,
        phone: created.phone,
        country: created.country,
        contractDiscountPct: created.contractDiscountPct || 0,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials' });
    }

    if (isAccountLocked(`buyer:${parsed.data.email}`)) {
      return res.status(429).json({
        error: 'Account temporarily locked after repeated failed attempts. Try again in 15 minutes.',
      });
    }

    const buyer = await db.buyerUsers.findOne({ email: parsed.data.email });
    if (!buyer) {
      recordLoginFailure(`buyer:${parsed.data.email}`);
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const ok = await bcrypt.compare(parsed.data.password, buyer.passwordHash);
    if (!ok) {
      recordLoginFailure(`buyer:${parsed.data.email}`);
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    clearLoginFailures(`buyer:${parsed.data.email}`);
    const token = signBuyerToken(buyer);
    setAuthCookie(res, 'nz_buyer_token', token, 24 * 60 * 60 * 1000);
    res.json({
      token,
      buyer: {
        id: buyer._id,
        name: buyer.name,
        companyName: buyer.companyName,
        email: buyer.email,
        phone: buyer.phone,
        country: buyer.country,
        contractDiscountPct: buyer.contractDiscountPct || 0,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res, 'nz_buyer_token');
  res.json({ ok: true });
});

router.get('/session', async (req, res) => {
  try {
    const buyer = await resolveBuyerFromRequest(req);
    if (!buyer) return res.json({ authenticated: false, buyer: null });
    return res.json({ authenticated: true, buyer });
  } catch {
    return res.json({ authenticated: false, buyer: null });
  }
});

router.get('/me', requireBuyer, (req, res) => {
  res.json({ buyer: req.buyer });
});

router.get('/orders', requireBuyer, async (req, res, next) => {
  try {
    const email = req.buyer.email.toLowerCase();
    const [quotes, sampleOrders, customBlends, enquiries] = await Promise.all([
      db.quotes.findOwnedByEmail(email),
      db.sampleOrders.findOwnedByEmail(email),
      db.customBlends.findOwnedByEmail(email),
      db.enquiries.findOwnedByEmail(email),
    ]);

    res.json({
      quotes,
      sampleOrders,
      customBlends,
      enquiries,
    });
  } catch (err) {
    next(err);
  }
});

// Explicit BOLA / IDOR owner-checked endpoint for single quote inspection
router.get('/quotes/:id', requireBuyer, async (req, res, next) => {
  try {
    const { record, forbidden } = await db.quotes.findOwnedById(req.params.id, req.buyer.email);
    if (forbidden) {
      return res.status(403).json({ error: 'Access denied: you may only view your own quotes' });
    }
    if (!record) {
      return res.status(404).json({ error: 'Quote not found' });
    }
    res.json({ quote: record });
  } catch (err) {
    next(err);
  }
});

export default router;
