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
import { cleanPlainText } from '../utils/sanitize.js';
import { emitAdminEvent } from '../services/eventBus.js';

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

// --- Saved products (wishlist) ---
router.get('/wishlist', requireBuyer, async (req, res, next) => {
  try {
    const buyer = await db.buyerUsers.findById(req.buyer._id || req.buyer.id);
    res.json({ wishlist: buyer?.wishlist || [] });
  } catch (err) {
    next(err);
  }
});

router.put('/wishlist', requireBuyer, async (req, res, next) => {
  try {
    const wanted = Array.isArray(req.body?.wishlist) ? req.body.wishlist.map((s) => String(s)).slice(0, 100) : null;
    if (!wanted) return res.status(400).json({ error: 'wishlist must be a list of product slugs' });
    // Keep only slugs that exist in the catalogue
    const products = await db.products.find({});
    const valid = new Set(products.map((p) => p.slug));
    const wishlist = [...new Set(wanted.filter((s) => valid.has(s)))];
    await db.buyerUsers.updateById(req.buyer._id || req.buyer.id, { wishlist });
    res.json({ wishlist });
  } catch (err) {
    next(err);
  }
});

// --- Messages with the NutraGen export desk ---
router.get('/messages', requireBuyer, async (req, res, next) => {
  try {
    const email = req.buyer.email.toLowerCase();
    const messages = await db.messages.find({ buyerEmail: email }, { sort: { createdAt: 1 } });
    for (const m of messages) {
      if (m.from === 'team' && !m.readByBuyer) await db.messages.updateById(m._id, { readByBuyer: true });
    }
    res.json({ messages });
  } catch (err) {
    next(err);
  }
});

router.get('/messages/unread', requireBuyer, async (req, res, next) => {
  try {
    const msgs = await db.messages.find({ buyerEmail: req.buyer.email.toLowerCase(), from: 'team' });
    res.json({ unread: msgs.filter((m) => !m.readByBuyer).length });
  } catch (err) {
    next(err);
  }
});

router.post('/messages', requireBuyer, async (req, res, next) => {
  try {
    const email = req.buyer.email.toLowerCase();
    const text = cleanPlainText(String(req.body?.text || '')).slice(0, 2000);
    if (!text) return res.status(400).json({ error: 'Message cannot be empty' });
    // Only attach a reference that belongs to this buyer
    let reference = String(req.body?.reference || '').trim();
    if (reference) {
      const mine = await db.quotes.findOwnedByEmail(email);
      if (!mine.some((q) => q.quoteCode === reference)) reference = '';
    }
    const message = await db.messages.create({
      buyerEmail: email,
      buyerName: req.buyer.name || '',
      companyName: req.buyer.companyName || '',
      reference,
      from: 'buyer',
      senderName: req.buyer.name || req.buyer.companyName || email,
      text,
      readByTeam: false,
      readByBuyer: true,
    });
    emitAdminEvent('buyer-message', `New message from ${message.companyName || email}`);
    res.status(201).json({ message });
  } catch (err) {
    next(err);
  }
});

export default router;
