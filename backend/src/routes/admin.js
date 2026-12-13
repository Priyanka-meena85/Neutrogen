import { Router } from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import crypto from 'crypto';
import fs from 'fs';
import { db } from '../db/repository.js';
import { env } from '../config/env.js';
import { UPLOAD_DIR, ensureDirSafe } from '../config/paths.js';
import {
  authRateLimiter,
  clearLoginFailures,
  isAccountLocked,
  recordLoginFailure,
} from '../middleware/security.js';
import {
  clearAuthCookie,
  normalizeRole,
  requireAdmin,
  requireRole,
  resolveAdminFromRequest,
  setAuthCookie,
  signAdminMfaChallenge,
  signAdminToken,
  verifyAdminMfaChallenge,
} from '../middleware/auth.js';
import { buildOtpAuthUri, generateBase32Secret, verifyTotpCode } from '../utils/totp.js';
import { recordAudit } from '../middleware/audit.js';
import { adminEventBus } from '../services/eventBus.js';
import crmRoutes from './adminCrm.js';
import {
  blogCategorySchema,
  blogSchema,
  changePasswordSchema,
  contactSettingsSchema,
  createTeamUserSchema,
  loginSchema,
  productSchema,
  seoSettingsSchema,
} from '../validators/schemas.js';
import {
  cleanRichContent,
  computeReadingTime,
  escapeCsvCell,
  slugify,
} from '../utils/sanitize.js';

const ALLOWED_MIME = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
]);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      ensureDirSafe(UPLOAD_DIR);
      cb(null, UPLOAD_DIR);
    },
    filename: (_req, file, cb) => {
      const ext = ALLOWED_MIME.get(file.mimetype) || '.jpg';
      cb(null, `nz-${crypto.randomBytes(12).toString('hex')}${ext}`);
    },
  }),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, and WEBP images up to 3MB are allowed.'));
    }
    cb(null, true);
  },
});

async function uploadToCloudinary(filePath) {
  // CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>
  const m = /^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/.exec(process.env.CLOUDINARY_URL || '');
  if (!m) throw new Error('CLOUDINARY_URL is malformed');
  const [, apiKey, apiSecret, cloudName] = m;
  const timestamp = String(Math.floor(Date.now() / 1000));
  const folder = 'neutrazine';
  const signature = crypto.createHash('sha1').update(`folder=${folder}&timestamp=${timestamp}${apiSecret}`).digest('hex');
  const form = new FormData();
  form.append('file', new Blob([fs.readFileSync(filePath)]));
  form.append('api_key', apiKey);
  form.append('timestamp', timestamp);
  form.append('folder', folder);
  form.append('signature', signature);
  const r = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body: form });
  if (!r.ok) throw new Error(`Cloudinary responded ${r.status}`);
  const data = await r.json();
  if (!data.secure_url) throw new Error('Cloudinary returned no URL');
  return data.secure_url;
}

const router = Router();

router.post('/login', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials' });
    }

    const { email, password } = parsed.data;
    if (isAccountLocked(`admin:${email}`)) {
      return res.status(429).json({
        error: 'Admin account temporarily locked due to failed logins. Retry in 15 minutes.',
      });
    }

    const admin = await db.adminUsers.findOne({ email });
    if (!admin) {
      recordLoginFailure(`admin:${email}`);
      await recordAudit(req, { action: 'ADMIN_LOGIN_FAILED', resource: 'AdminUser', details: `Unknown account attempt: ${email}` });
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const match = await bcrypt.compare(password, admin.passwordHash);
    if (!match) {
      recordLoginFailure(`admin:${email}`);
      await recordAudit(req, { action: 'ADMIN_LOGIN_FAILED', resource: 'AdminUser', resourceId: admin._id, details: `Wrong password for ${email}` });
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    clearLoginFailures(`admin:${email}`);

    // If MFA (2FA Authenticator) is enabled, issue a short-lived challenge token before granting session cookie
    if (admin.mfaEnabled && admin.mfaSecret) {
      const mfaChallengeToken = signAdminMfaChallenge(admin);
      return res.json({
        mfaRequired: true,
        mfaChallengeToken,
        email: admin.email,
      });
    }

    await db.adminUsers.updateById(admin._id, { lastLoginAt: new Date().toISOString() });
    const token = signAdminToken(admin);
    const role = normalizeRole(admin.role);
    setAuthCookie(res, 'nz_admin_token', token, 8 * 60 * 60 * 1000);

    req.admin = { id: String(admin._id), email: admin.email, role };
    await recordAudit(req, {
      action: 'ADMIN_LOGIN',
      resource: 'AdminUser',
      resourceId: admin._id,
      details: `Successful login (${role})`,
    });

    res.json({
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role,
        mfaEnabled: Boolean(admin.mfaEnabled),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login/mfa', authRateLimiter, async (req, res, next) => {
  try {
    const challengeToken = String(req.body?.mfaChallengeToken || '');
    const code = String(req.body?.code || '');
    if (!challengeToken || !code) {
      return res.status(400).json({ error: 'MFA challenge token and 6-digit code required' });
    }
    let decoded;
    try {
      decoded = verifyAdminMfaChallenge(challengeToken);
    } catch {
      return res.status(401).json({ error: 'MFA session expired. Please sign in again.' });
    }

    const admin = await db.adminUsers.findById(decoded.sub);
    if (!admin || !admin.mfaEnabled || !admin.mfaSecret) {
      return res.status(401).json({ error: 'MFA verification failed' });
    }
    if (!verifyTotpCode(admin.mfaSecret, code)) {
      return res.status(401).json({ error: 'Invalid 6-digit authenticator code' });
    }

    await db.adminUsers.updateById(admin._id, { lastLoginAt: new Date().toISOString() });
    const token = signAdminToken(admin);
    const role = normalizeRole(admin.role);
    setAuthCookie(res, 'nz_admin_token', token, 8 * 60 * 60 * 1000);

    req.admin = { id: String(admin._id), email: admin.email, role };
    await recordAudit(req, {
      action: 'ADMIN_LOGIN_MFA',
      resource: 'AdminUser',
      resourceId: admin._id,
      details: `MFA TOTP login verified (${role})`,
    });

    res.json({
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role,
        mfaEnabled: true,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res, 'nz_admin_token');
  res.json({ ok: true });
});

router.get('/session', async (req, res) => {
  try {
    const admin = await resolveAdminFromRequest(req);
    if (!admin) return res.json({ authenticated: false, admin: null });
    return res.json({
      authenticated: true,
      admin,
      paymentSandboxActive: !env.payuMerchantKey || !env.payuSalt,
    });
  } catch {
    return res.json({ authenticated: false, admin: null });
  }
});

// All routes below require valid Admin JWT (Bearer or HttpOnly cookie)
router.use(requireAdmin);
router.use('/crm', crmRoutes);

// Admin Multi-Factor Authentication (TOTP Setup / Enable / Disable)
router.post('/mfa/setup', async (req, res, next) => {
  try {
    const admin = await db.adminUsers.findById(req.admin.id);
    if (!admin) return res.status(404).json({ error: 'Admin user not found' });
    const secret = generateBase32Secret(20);
    await db.adminUsers.updateById(admin._id, { mfaSecret: secret, mfaEnabled: false });
    const otpauthUrl = buildOtpAuthUri({ accountEmail: admin.email, secret });
    res.json({ secret, otpauthUrl });
  } catch (err) {
    next(err);
  }
});

router.post('/mfa/verify-enable', async (req, res, next) => {
  try {
    const code = String(req.body?.code || '');
    const admin = await db.adminUsers.findById(req.admin.id);
    if (!admin || !admin.mfaSecret) {
      return res.status(400).json({ error: 'Generate MFA setup secret first' });
    }
    if (!verifyTotpCode(admin.mfaSecret, code)) {
      return res.status(400).json({ error: 'Invalid 6-digit verification code' });
    }
    await db.adminUsers.updateById(admin._id, { mfaEnabled: true });
    await recordAudit(req, {
      action: 'ENABLE_ADMIN_MFA',
      resource: 'AdminUser',
      resourceId: admin._id,
      details: 'Enabled RFC 6238 TOTP Multi-Factor Authentication',
    });
    res.json({ ok: true, mfaEnabled: true });
  } catch (err) {
    next(err);
  }
});

router.post('/mfa/disable', async (req, res, next) => {
  try {
    const currentPassword = String(req.body?.currentPassword || '');
    const admin = await db.adminUsers.findById(req.admin.id);
    if (!admin) return res.status(404).json({ error: 'Admin user not found' });
    const ok = await bcrypt.compare(currentPassword, admin.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Current password verification required to disable MFA' });
    }
    await db.adminUsers.updateById(admin._id, { mfaEnabled: false, mfaSecret: '' });
    await recordAudit(req, {
      action: 'DISABLE_ADMIN_MFA',
      resource: 'AdminUser',
      resourceId: admin._id,
      details: 'Disabled MFA after password confirmation',
    });
    res.json({ ok: true, mfaEnabled: false });
  } catch (err) {
    next(err);
  }
});

router.get('/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  res.write(`data: ${JSON.stringify({ type: 'CONNECTED', summary: 'Live Admin Feed Connected' })}\n\n`);

  const onEvent = (evt) => {
    res.write(`data: ${JSON.stringify(evt)}\n\n`);
  };
  adminEventBus.on('admin-event', onEvent);

  const heartbeat = setInterval(() => {
    res.write(': keep-alive\n\n');
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    adminEventBus.off('admin-event', onEvent);
  });
});

router.get('/me', (req, res) => {
  res.json({ admin: req.admin });
});

router.get('/stats', async (_req, res, next) => {
  try {
    const [enquiries, quotes, sampleOrders, customBlends, plantTours, blogs, products, auditLogs] = await Promise.all([
      db.enquiries.find({}, { sort: { createdAt: -1 } }),
      db.quotes.find({}, { sort: { createdAt: -1 } }),
      db.sampleOrders.find({}, { sort: { createdAt: -1 } }),
      db.customBlends.find({}, { sort: { createdAt: -1 } }),
      db.plantTours.find({}, { sort: { createdAt: -1 } }),
      db.blogs.find({}, { sort: { createdAt: -1 } }),
      db.products.find({}),
      db.auditLogs.find({}, { sort: { createdAt: -1 } }),
    ]);

    const totalViews = blogs.reduce((acc, b) => acc + Number(b.views || 0), 0);
    const publishedBlogs = blogs.filter((b) => b.status === 'Published').length;
    const draftBlogs = blogs.length - publishedBlogs;

    res.json({
      stats: {
        totalEnquiries: enquiries.length,
        newEnquiries: enquiries.filter((e) => e.status === 'New').length,
        totalQuotes: quotes.length,
        totalSampleOrders: sampleOrders.length,
        totalCustomBlends: customBlends.length,
        totalPlantTours: plantTours.length,
        totalBlogs: blogs.length,
        publishedBlogs,
        draftBlogs,
        totalProducts: products.length,
        totalViews,
      },
      recentAuditLogs: auditLogs.slice(0, 15),
    });
  } catch (err) {
    next(err);
  }
});

// --- CRM Analytics (KPIs, trends, funnel, security posture) ---
const INR_TO_USD = 0.0119;
const DAY_MS = 86400000;

function dayKey(d) {
  return new Date(d).toISOString().slice(0, 10);
}

function countBy(rows, fn) {
  const m = new Map();
  rows.forEach((r) => {
    const k = fn(r);
    if (k) m.set(k, (m.get(k) || 0) + 1);
  });
  return [...m.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

function pctDelta(cur, prev) {
  if (!prev) return cur ? 100 : 0;
  return Math.round(((cur - prev) / prev) * 100);
}

router.get('/analytics', async (req, res, next) => {
  try {
    const role = normalizeRole(req.admin?.role);
    const canSales = role === 'super_admin' || role === 'export_sales';
    const now = Date.now();
    const DAYS = 30;

    const [enquiries, quotes, samples, blends, tours, blogs, auditLogs, admins] = await Promise.all([
      canSales ? db.enquiries.find({}, { sort: { createdAt: -1 } }) : [],
      canSales ? db.quotes.find({}, { sort: { createdAt: -1 } }) : [],
      canSales ? db.sampleOrders.find({}, { sort: { createdAt: -1 } }) : [],
      canSales ? db.customBlends.find({}, { sort: { createdAt: -1 } }) : [],
      canSales ? db.plantTours.find({}, { sort: { createdAt: -1 } }) : [],
      db.blogs.find({}, { sort: { createdAt: -1 } }),
      role === 'super_admin' ? db.auditLogs.find({}, { sort: { createdAt: -1 } }) : [],
      role === 'super_admin' ? db.adminUsers.find({}) : [],
    ]);

    const inWindow = (rows, from, to) =>
      rows.filter((r) => {
        const t = new Date(r.createdAt).getTime();
        return t >= from && t < to;
      });
    const w0 = now - DAYS * DAY_MS;
    const w1 = now - 2 * DAYS * DAY_MS;

    const quoteValue = (q) => Number(q.totalEstimatedInr || 0) * INR_TO_USD;
    const sumUsd = (rows) => rows.reduce((a, q) => a + quoteValue(q), 0);

    const open = quotes.filter((q) => q.status !== 'Approved');
    const won = quotes.filter((q) => q.status === 'Approved');
    const pipelineUsd = sumUsd(open);
    const wonUsd = sumUsd(won);

    const curEnq = inWindow(enquiries, w0, now + DAY_MS);
    const prevEnq = inWindow(enquiries, w1, w0);
    const curQuotes = inWindow(quotes, w0, now + DAY_MS);
    const prevQuotes = inWindow(quotes, w1, w0);
    const curSamples = inWindow(samples, w0, now + DAY_MS);
    const prevSamples = inWindow(samples, w1, w0);

    const days = [];
    for (let i = DAYS - 1; i >= 0; i -= 1) days.push(dayKey(now - i * DAY_MS));
    const bucket = (rows, valueFn = () => 1) => {
      const m = Object.fromEntries(days.map((d) => [d, 0]));
      rows.forEach((r) => {
        const k = dayKey(r.createdAt);
        if (k in m) m[k] += valueFn(r);
      });
      return days.map((d) => Math.round(m[d] * 100) / 100);
    };

    const prod = new Map();
    quotes.forEach((q) =>
      (q.items || []).forEach((it) => {
        const k = it.productName || 'Unknown';
        const cur = prod.get(k) || { label: k, kg: 0, valueUsd: 0 };
        cur.kg += Number(it.quantityKg || 0);
        cur.valueUsd += Number(it.lineTotalInr || 0) * INR_TO_USD;
        prod.set(k, cur);
      })
    );
    const topProducts = [...prod.values()]
      .sort((a, b) => b.valueUsd - a.valueUsd)
      .slice(0, 6)
      .map((p) => ({ ...p, valueUsd: Math.round(p.valueUsd) }));

    // Lead scoring: bigger quantities, detailed message and freshness => hotter lead
    const kgFrom = (txt) => {
      const m = String(txt || '').replace(/,/g, '').match(/([\d.]+)\s*(kg|mt|ton|tonne|tons)?/i);
      if (!m) return 0;
      const n = parseFloat(m[1]) || 0;
      return /mt|ton/i.test(m[2] || '') ? n * 1000 : n;
    };
    const hotLeads = enquiries
      .filter((e) => e.status === 'New' || e.status === 'Contacted')
      .map((e) => {
        const kg = kgFrom(e.quantity);
        const ageDays = (now - new Date(e.createdAt).getTime()) / DAY_MS;
        const score = Math.max(
          5,
          Math.min(99, Math.round(35 + Math.min(40, Math.log10(kg + 1) * 12) + (e.message ? 8 : 0) + Math.max(0, 15 - ageDays * 2)))
        );
        return {
          id: e._id,
          code: e.enquiryCode,
          company: e.companyName,
          name: e.name,
          product: e.productInterest,
          quantity: e.quantity,
          status: e.status,
          score,
          createdAt: e.createdAt,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);

    const feed = [
      ...enquiries.slice(0, 8).map((e) => ({ type: 'enquiry', title: `New enquiry from ${e.companyName}`, detail: `${e.productInterest} • ${e.quantity}`, at: e.createdAt })),
      ...quotes.slice(0, 8).map((q) => ({ type: 'quote', title: `Quote ${q.quoteCode} (${q.status})`, detail: `${q.companyName} • $${Math.round(quoteValue(q)).toLocaleString('en-US')}`, at: q.createdAt })),
      ...samples.slice(0, 8).map((s) => ({ type: 'sample', title: `Sample kit ${s.sampleCode} (${s.status})`, detail: `${s.companyName} • ${s.country}`, at: s.createdAt })),
      ...blends.slice(0, 4).map((b) => ({ type: 'blend', title: 'OEM blend request', detail: b.companyName || b.email || '', at: b.createdAt })),
    ]
      .sort((a, b) => new Date(b.at) - new Date(a.at))
      .slice(0, 12);

    const me = req.admin?.id ? await db.adminUsers.findById(req.admin.id) : null;
    const failed7d = auditLogs.filter((l) => l.action === 'ADMIN_LOGIN_FAILED' && now - new Date(l.createdAt).getTime() < 7 * DAY_MS);
    const security =
      role === 'super_admin'
        ? {
            mfaEnabled: Boolean(me?.mfaEnabled),
            lastLoginAt: me?.lastLoginAt || null,
            totalAdmins: admins.length,
            adminsWithoutMfa: admins.filter((a) => !a.mfaEnabled).length,
            failedLogins7d: failed7d.length,
            recentFailures: failed7d.slice(0, 5).map((l) => ({ at: l.createdAt, ip: l.ip, details: l.details })),
          }
        : { mfaEnabled: Boolean(me?.mfaEnabled), lastLoginAt: me?.lastLoginAt || null };

    res.json({
      generatedAt: new Date().toISOString(),
      rangeDays: DAYS,
      kpis: {
        pipelineUsd: Math.round(pipelineUsd),
        wonUsd: Math.round(wonUsd),
        avgDealUsd: quotes.length ? Math.round(sumUsd(quotes) / quotes.length) : 0,
        winRatePct: quotes.length ? Math.round((won.length / quotes.length) * 100) : 0,
        enquiryToQuotePct: enquiries.length ? Math.min(100, Math.round((quotes.length / enquiries.length) * 100)) : 0,
        newEnquiries: enquiries.filter((e) => e.status === 'New').length,
        totalEnquiries: enquiries.length,
        totalQuotes: quotes.length,
        openQuotes: open.length,
        approvedQuotes: won.length,
        totalSamples: samples.length,
        totalBlends: blends.length,
        totalTours: tours.length,
        blogViews: blogs.reduce((a, b) => a + Number(b.views || 0), 0),
        publishedBlogs: blogs.filter((b) => b.status === 'Published').length,
        deltas: {
          enquiries: pctDelta(curEnq.length, prevEnq.length),
          quotes: pctDelta(curQuotes.length, prevQuotes.length),
          samples: pctDelta(curSamples.length, prevSamples.length),
          pipeline: pctDelta(Math.round(sumUsd(curQuotes)), Math.round(sumUsd(prevQuotes))),
        },
        last30: { enquiries: curEnq.length, quotes: curQuotes.length, samples: curSamples.length },
      },
      series: {
        days,
        enquiries: bucket(enquiries),
        quotes: bucket(quotes),
        samples: bucket(samples),
        quoteValueUsd: bucket(quotes, quoteValue),
      },
      funnel: [
        { label: 'Enquiries', value: enquiries.length },
        { label: 'Qualified / Closed', value: enquiries.filter((e) => ['Qualified', 'Closed'].includes(e.status)).length },
        { label: 'Quotes sent', value: quotes.length },
        { label: 'Approved', value: won.length },
      ],
      enquiryStatus: countBy(enquiries, (e) => e.status),
      quoteStatus: countBy(quotes, (q) => q.status),
      sampleStatus: countBy(samples, (s) => s.status),
      topProducts,
      demandByInterest: countBy(enquiries, (e) => e.productInterest).slice(0, 6),
      countries: countBy(samples, (s) => s.country).slice(0, 6),
      destinations: countBy(quotes, (q) => q.destination),
      topBlogs: [...blogs].sort((a, b) => Number(b.views || 0) - Number(a.views || 0)).slice(0, 5).map((b) => ({ label: b.title, value: Number(b.views || 0) })),
      hotLeads: canSales ? hotLeads : [],
      activity: canSales ? feed : [],
      security,
    });
  } catch (err) {
    next(err);
  }
});

// --- Enquiries (super_admin + export_sales) ---
router.get('/enquiries', requireRole('export_sales'), async (_req, res, next) => {
  try {
    const enquiries = await db.enquiries.find({}, { sort: { createdAt: -1 } });
    res.json({ enquiries });
  } catch (err) {
    next(err);
  }
});

router.patch('/enquiries/:id', requireRole('export_sales'), async (req, res, next) => {
  try {
    const allowed = ['New', 'Contacted', 'Qualified', 'Closed'];
    const updates = {};
    if (req.body?.status !== undefined) {
      const status = String(req.body.status);
      if (!allowed.includes(status)) return res.status(400).json({ error: 'Invalid status' });
      updates.status = status;
    }
    if (req.body?.assignedTo !== undefined) updates.assignedTo = String(req.body.assignedTo).trim().slice(0, 100);
    if (req.body?.adminNote !== undefined) updates.adminNote = String(req.body.adminNote).trim().slice(0, 2000);
    if (req.body?.followUpAt !== undefined) {
      if (req.body.followUpAt === null || req.body.followUpAt === '') {
        updates.followUpAt = null;
      } else {
        const d = new Date(req.body.followUpAt);
        if (Number.isNaN(d.getTime())) return res.status(400).json({ error: 'Invalid follow-up date' });
        updates.followUpAt = d.toISOString();
      }
    }
    if (!Object.keys(updates).length) return res.status(400).json({ error: 'Nothing to update' });

    const updated = await db.enquiries.updateById(req.params.id, updates);
    if (!updated) return res.status(404).json({ error: 'Enquiry not found' });

    await recordAudit(req, {
      action: 'UPDATE_ENQUIRY',
      resource: 'Enquiry',
      resourceId: req.params.id,
      details: `Updated enquiry ${updated.enquiryCode}: ${Object.keys(updates).join(', ')}`,
    });

    res.json({ enquiry: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/enquiries/:id', requireRole('export_sales'), async (req, res, next) => {
  try {
    const deleted = await db.enquiries.deleteById(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Enquiry not found' });

    await recordAudit(req, {
      action: 'DELETE_ENQUIRY',
      resource: 'Enquiry',
      resourceId: req.params.id,
      details: `Deleted enquiry ${deleted.enquiryCode}`,
    });

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.get('/enquiries/export', requireRole('export_sales'), async (req, res, next) => {
  try {
    const enquiries = await db.enquiries.find({}, { sort: { createdAt: -1 } });
    const headers = [
      'Enquiry ID',
      'Name',
      'Company Name',
      'Phone',
      'Email',
      'Product Interest',
      'Quantity',
      'Status',
      'Message',
      'Created At',
    ];
    const rows = enquiries.map((e) =>
      [
        e.enquiryCode,
        e.name,
        e.companyName,
        e.phone,
        e.email,
        e.productInterest,
        e.quantity,
        e.status,
        e.message,
        e.createdAt,
      ]
        .map(escapeCsvCell)
        .join(',')
    );

    const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');

    await recordAudit(req, {
      action: 'EXPORT_ENQUIRIES_CSV',
      resource: 'Enquiry',
      details: `Exported ${enquiries.length} enquiries`,
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="neutrazine-enquiries.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

// --- Quotes & Sample Kits (super_admin + export_sales) ---
router.get('/quotes', requireRole('export_sales'), async (_req, res, next) => {
  try {
    const quotes = await db.quotes.find({}, { sort: { createdAt: -1 } });
    res.json({ quotes });
  } catch (err) {
    next(err);
  }
});

router.patch('/quotes/:id', requireRole('export_sales'), async (req, res, next) => {
  try {
    const allowed = ['Pending', 'Quoted', 'Approved'];
    const status = String(req.body?.status || '');
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const updated = await db.quotes.updateById(req.params.id, { status });
    if (!updated) return res.status(404).json({ error: 'Quote not found' });

    await recordAudit(req, {
      action: 'UPDATE_QUOTE_STATUS',
      resource: 'Quote',
      resourceId: req.params.id,
      details: `Marked quote ${updated.quoteCode} as ${status}`,
    });

    res.json({ quote: updated });
  } catch (err) {
    next(err);
  }
});

const FULFILMENT_STAGES = ['Confirmed', 'In production', 'Quality check', 'Dispatched', 'In transit', 'Delivered'];
const safeHttpUrl = (v) => {
  try {
    const u = new URL(String(v));
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
};

// Shipment progress + downloadable documents, shown to the buyer in their portal.
router.put('/quotes/:id/fulfilment', requireRole('export_sales'), async (req, res, next) => {
  try {
    const stage = String(req.body?.stage || '');
    if (!FULFILMENT_STAGES.includes(stage)) {
      return res.status(400).json({ error: `Stage must be one of: ${FULFILMENT_STAGES.join(', ')}` });
    }
    const trackingUrl = String(req.body?.trackingUrl || '').trim();
    if (trackingUrl && !safeHttpUrl(trackingUrl)) {
      return res.status(400).json({ error: 'Tracking link must be a valid http(s) URL' });
    }
    const documents = (Array.isArray(req.body?.documents) ? req.body.documents : [])
      .slice(0, 12)
      .map((d) => ({ name: String(d?.name || '').trim().slice(0, 80), url: String(d?.url || '').trim() }))
      .filter((d) => d.name && safeHttpUrl(d.url));
    const fulfilment = {
      stage,
      courier: String(req.body?.courier || '').trim().slice(0, 60),
      trackingNumber: String(req.body?.trackingNumber || '').trim().slice(0, 60),
      trackingUrl,
      eta: String(req.body?.eta || '').trim().slice(0, 40),
      documents,
      updatedAt: new Date().toISOString(),
    };
    const updated = await db.quotes.updateById(req.params.id, { fulfilment });
    if (!updated) return res.status(404).json({ error: 'Quote not found' });
    await recordAudit(req, {
      action: 'UPDATE_FULFILMENT',
      resource: 'Quote',
      resourceId: req.params.id,
      details: `Order ${updated.quoteCode} -> ${stage}`,
    });
    res.json({ quote: updated });
  } catch (err) {
    next(err);
  }
});

// Business-data backup (no credentials or secrets). Download regularly if you are not on managed MongoDB backups.
router.get('/backup', requireRole('super_admin'), async (req, res, next) => {
  try {
    const [products, blogs, enquiries, quotes, sampleOrders, customBlends, plantTours, batchRecords] = await Promise.all([
      db.products.find({}),
      db.blogs.find({}),
      db.enquiries.find({}),
      db.quotes.find({}),
      db.sampleOrders.find({}),
      db.customBlends.find({}),
      db.plantTours.find({}),
      db.batchRecords.find({}),
    ]);
    await recordAudit(req, { action: 'EXPORT_BACKUP', resource: 'Backup', details: 'Downloaded full data backup' });
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="neutrazine-backup-${new Date().toISOString().slice(0, 10)}.json"`);
    res.send(
      JSON.stringify(
        { exportedAt: new Date().toISOString(), products, blogs, enquiries, quotes, sampleOrders, customBlends, plantTours, batchRecords },
        null,
        2
      )
    );
  } catch (err) {
    next(err);
  }
});

router.get('/sample-kits', requireRole('export_sales'), async (_req, res, next) => {
  try {
    const sampleOrders = await db.sampleOrders.find({}, { sort: { createdAt: -1 } });
    res.json({ sampleOrders });
  } catch (err) {
    next(err);
  }
});

router.patch('/sample-kits/:id', requireRole('export_sales'), async (req, res, next) => {
  try {
    const allowed = ['Requested', 'Dispatched', 'Delivered'];
    const status = String(req.body?.status || '');
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const updated = await db.sampleOrders.updateById(req.params.id, { status });
    if (!updated) return res.status(404).json({ error: 'Sample order not found' });

    await recordAudit(req, {
      action: 'UPDATE_SAMPLE_ORDER',
      resource: 'SampleOrder',
      resourceId: req.params.id,
      details: `Marked sample kit ${updated.sampleCode} as ${status}`,
    });

    res.json({ sampleOrder: updated });
  } catch (err) {
    next(err);
  }
});

router.get('/custom-blends', requireRole('export_sales'), async (_req, res, next) => {
  try {
    const customBlends = await db.customBlends.find({}, { sort: { createdAt: -1 } });
    res.json({ customBlends });
  } catch (err) {
    next(err);
  }
});

router.patch('/custom-blends/:id', requireRole('export_sales'), async (req, res, next) => {
  try {
    const allowed = ['Pending', 'Formulating', 'Quoted'];
    const status = String(req.body?.status || '');
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const updated = await db.customBlends.updateById(req.params.id, { status });
    if (!updated) return res.status(404).json({ error: 'Custom blend not found' });

    await recordAudit(req, {
      action: 'UPDATE_CUSTOM_BLEND',
      resource: 'CustomBlend',
      resourceId: req.params.id,
      details: `Marked blend ${updated.blendCode} as ${status}`,
    });
    res.json({ customBlend: updated });
  } catch (err) {
    next(err);
  }
});

router.get('/plant-tours', requireRole('export_sales'), async (_req, res, next) => {
  try {
    const plantTours = await db.plantTours.find({}, { sort: { createdAt: -1 } });
    res.json({ plantTours });
  } catch (err) {
    next(err);
  }
});

router.patch('/plant-tours/:id', requireRole('export_sales'), async (req, res, next) => {
  try {
    const allowed = ['Requested', 'Confirmed', 'Completed'];
    const status = String(req.body?.status || '');
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const updated = await db.plantTours.updateById(req.params.id, { status });
    if (!updated) return res.status(404).json({ error: 'Plant tour not found' });

    await recordAudit(req, {
      action: 'UPDATE_PLANT_TOUR',
      resource: 'PlantTour',
      resourceId: req.params.id,
      details: `Marked tour ${updated.tourCode} as ${status}`,
    });
    res.json({ plantTour: updated });
  } catch (err) {
    next(err);
  }
});

// --- Products Admin (super_admin + export_sales) ---
router.get('/products', requireRole('export_sales'), async (_req, res, next) => {
  try {
    const products = await db.products.find({}, { sort: { name: 1 } });
    res.json({ products });
  } catch (err) {
    next(err);
  }
});

router.post('/products', requireRole('export_sales'), async (req, res, next) => {
  try {
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product data' });
    }
    const data = parsed.data;
    const slug = slugify(data.slug || data.name);
    const existing = await db.products.findOne({ slug });
    if (existing) {
      return res.status(409).json({ error: 'A product with this slug already exists' });
    }

    const created = await db.products.create({
      ...data,
      slug,
      metaTitle: data.metaTitle || `${data.name} Bulk Supplier | NutraGen Agro Tech`,
      metaDescription: data.metaDescription || data.shortDescription,
    });

    await recordAudit(req, {
      action: 'CREATE_PRODUCT',
      resource: 'Product',
      resourceId: created._id,
      details: `Created product ${created.name}`,
    });

    res.status(201).json({ product: created });
  } catch (err) {
    next(err);
  }
});

router.put('/products/:id', requireRole('export_sales'), async (req, res, next) => {
  try {
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product data' });
    }
    const data = parsed.data;
    const slug = slugify(data.slug || data.name);
    const updated = await db.products.updateById(req.params.id, { ...data, slug });
    if (!updated) return res.status(404).json({ error: 'Product not found' });

    await recordAudit(req, {
      action: 'UPDATE_PRODUCT',
      resource: 'Product',
      resourceId: req.params.id,
      details: `Updated product ${updated.name} (Price ₹${updated.pricePerKg}/kg, MOQ ${updated.moqKg}kg)`,
    });

    res.json({ product: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/products/:id', requireRole('export_sales'), async (req, res, next) => {
  try {
    const deleted = await db.products.deleteById(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Product not found' });

    await recordAudit(req, {
      action: 'DELETE_PRODUCT',
      resource: 'Product',
      resourceId: req.params.id,
      details: `Deleted product ${deleted.name}`,
    });

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// --- Blogs / SEO CMS Admin (super_admin + seo_editor) ---
router.get('/blogs', requireRole('seo_editor'), async (_req, res, next) => {
  try {
    const blogs = await db.blogs.find({}, { sort: { createdAt: -1 } });
    res.json({ blogs });
  } catch (err) {
    next(err);
  }
});

router.post('/blogs', requireRole('seo_editor'), async (req, res, next) => {
  try {
    const parsed = blogSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid blog payload' });
    }
    const data = parsed.data;
    const slug = slugify(data.slug || data.title);
    const existing = await db.blogs.findOne({ slug });
    if (existing) {
      return res.status(409).json({ error: 'An article with this slug already exists' });
    }
    const knownCategory = await db.blogCategories.findOne({ name: data.category });
    if (!knownCategory) {
      return res.status(400).json({ error: `Unknown category "${data.category}" — add it first in Categories` });
    }

    const cleanedContent = cleanRichContent(data.content);
    const readingTime = data.readingTime || computeReadingTime(cleanedContent);
    const publishDate = data.publishDate ? new Date(data.publishDate).toISOString() : new Date().toISOString();

    const created = await db.blogs.create({
      ...data,
      slug,
      content: cleanedContent,
      readingTime,
      publishDate,
      scheduleDate: data.scheduleDate ? new Date(data.scheduleDate).toISOString() : null,
      views: 0,
      metaTitle: data.metaTitle || data.title.slice(0, 60),
      metaDescription: data.metaDescription || data.excerpt.slice(0, 160),
      canonicalUrl: data.canonicalUrl || `${env.siteUrl}/blog/${slug}`,
      ogImage: data.ogImage || data.coverImage,
    });

    await recordAudit(req, {
      action: 'CREATE_BLOG',
      resource: 'Blog',
      resourceId: created._id,
      details: `Created blog "${created.title}" (${created.status})`,
    });

    res.status(201).json({ blog: created });
  } catch (err) {
    next(err);
  }
});

router.put('/blogs/:id', requireRole('seo_editor'), async (req, res, next) => {
  try {
    const parsed = blogSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid blog payload' });
    }
    const data = parsed.data;
    const slug = slugify(data.slug || data.title);
    const knownCategory = await db.blogCategories.findOne({ name: data.category });
    if (!knownCategory) {
      return res.status(400).json({ error: `Unknown category "${data.category}" — add it first in Categories` });
    }
    const cleanedContent = cleanRichContent(data.content);
    const readingTime = data.readingTime || computeReadingTime(cleanedContent);

    const updated = await db.blogs.updateById(req.params.id, {
      ...data,
      slug,
      content: cleanedContent,
      readingTime,
      publishDate: data.publishDate ? new Date(data.publishDate).toISOString() : new Date().toISOString(),
      scheduleDate: data.scheduleDate ? new Date(data.scheduleDate).toISOString() : null,
      metaTitle: data.metaTitle || data.title.slice(0, 60),
      metaDescription: data.metaDescription || data.excerpt.slice(0, 160),
      canonicalUrl: data.canonicalUrl || `${env.siteUrl}/blog/${slug}`,
      ogImage: data.ogImage || data.coverImage,
    });
    if (!updated) return res.status(404).json({ error: 'Article not found' });

    await recordAudit(req, {
      action: 'UPDATE_BLOG',
      resource: 'Blog',
      resourceId: req.params.id,
      details: `Updated blog "${updated.title}" (${updated.status})`,
    });

    res.json({ blog: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/blogs/:id', requireRole('seo_editor'), async (req, res, next) => {
  try {
    const deleted = await db.blogs.deleteById(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Article not found' });

    await recordAudit(req, {
      action: 'DELETE_BLOG',
      resource: 'Blog',
      resourceId: req.params.id,
      details: `Deleted blog "${deleted.title}"`,
    });

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.get('/blogs/export.csv', requireRole('seo_editor'), async (_req, res, next) => {
  try {
    const blogs = await db.blogs.find({}, { sort: { createdAt: -1 } });
    const columns = ['title', 'slug', 'type', 'category', 'status', 'author', 'readingTime', 'metaDescription', 'tags', 'publishDate', 'updatedAt'];
    const lines = [columns.join(',')];
    for (const b of blogs) {
      lines.push(
        columns
          .map((c) => escapeCsvCell(c === 'tags' ? (b.tags || []).join('|') : b[c]))
          .join(',')
      );
    }
    await recordAudit(_req, { action: 'EXPORT_BLOGS', resource: 'Blog', details: `Exported ${blogs.length} posts` });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="nutragen-posts.csv"');
    res.send(`﻿${lines.join('\r\n')}`);
  } catch (err) {
    next(err);
  }
});

// --- Blog categories (Content Studio: Add Category / Category List) ---
router.get('/blog-categories', requireRole('seo_editor'), async (_req, res, next) => {
  try {
    const categories = await db.blogCategories.find({}, { sort: { name: 1 } });
    const blogs = await db.blogs.find({});
    const counts = new Map();
    blogs.forEach((b) => counts.set(b.category, (counts.get(b.category) || 0) + 1));
    res.json({ categories: categories.map((c) => ({ ...c, postCount: counts.get(c.name) || 0 })) });
  } catch (err) {
    next(err);
  }
});

router.post('/blog-categories', requireRole('seo_editor'), async (req, res, next) => {
  try {
    const parsed = blogCategorySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid category name' });
    }
    const name = parsed.data.name;
    const slug = slugify(name);
    const dup = await db.blogCategories.findOne({ name });
    if (dup) return res.status(409).json({ error: 'A category with this name already exists' });
    const created = await db.blogCategories.create({ name, slug });
    await recordAudit(req, { action: 'CREATE_BLOG_CATEGORY', resource: 'BlogCategory', resourceId: created._id, details: `Created category "${name}"` });
    res.status(201).json({ category: created });
  } catch (err) {
    next(err);
  }
});

router.delete('/blog-categories/:id', requireRole('seo_editor'), async (req, res, next) => {
  try {
    const category = await db.blogCategories.findById(req.params.id);
    if (!category) return res.status(404).json({ error: 'Category not found' });
    const inUse = await db.blogs.findOne({ category: category.name });
    if (inUse) return res.status(409).json({ error: 'Move or delete posts in this category first' });
    await db.blogCategories.deleteById(req.params.id);
    await recordAudit(req, { action: 'DELETE_BLOG_CATEGORY', resource: 'BlogCategory', resourceId: req.params.id, details: `Deleted category "${category.name}"` });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

function isValidSafeUploadedImage(filePath) {
  try {
    const data = fs.readFileSync(filePath);
    if (data.length < 12) return false;

    const isJpeg = data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
    const isPng = data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4e && data[3] === 0x47;
    const isWebp =
      data.subarray(0, 4).toString('ascii') === 'RIFF' &&
      data.subarray(8, 12).toString('ascii') === 'WEBP';

    if (!isJpeg && !isPng && !isWebp) return false;

    // Polyglot / embedded active script scan (reject SVG, PHP, JS, or HTML tags hidden inside images)
    const asciiSample = data.subarray(0, Math.min(data.length, 65536)).toString('latin1').toLowerCase();
    if (
      asciiSample.includes('<script') ||
      asciiSample.includes('<?php') ||
      asciiSample.includes('<svg') ||
      asciiSample.includes('javascript:')
    ) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

router.post('/upload', requireRole('seo_editor', 'export_sales'), upload.single('image'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No image file provided' });
  }
  if (!isValidSafeUploadedImage(req.file.path)) {
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: 'Rejected: file failed magic-byte or embedded payload security scan.' });
  }
  let url = `${env.apiPublicUrl}/uploads/${req.file.filename}`;
  // Persistent media: when CLOUDINARY_URL is set, store images there (serverless disk is ephemeral).
  if (process.env.CLOUDINARY_URL) {
    try {
      url = await uploadToCloudinary(req.file.path);
      fs.unlink(req.file.path, () => {});
    } catch (err) {
      console.error('[Upload] Cloudinary failed:', err.message);
      return res.status(502).json({ error: 'Image storage is temporarily unavailable. Please try again.' });
    }
  }
  await recordAudit(req, {
    action: 'UPLOAD_IMAGE',
    resource: 'Media',
    details: `Uploaded ${req.file.filename}`,
  });
  res.status(201).json({ url, filename: req.file.filename });
});

// --- Global SEO (super_admin + seo_editor) ---
router.get('/seo', requireRole('seo_editor'), async (_req, res, next) => {
  try {
    const seo = await db.seoSettings.findOne({ key: 'global' });
    res.json({ seo });
  } catch (err) {
    next(err);
  }
});

router.put('/seo', requireRole('seo_editor'), async (req, res, next) => {
  try {
    const parsed = seoSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid SEO settings' });
    }
    const existing = await db.seoSettings.findOne({ key: 'global' });
    let updated;
    if (existing) {
      updated = await db.seoSettings.updateById(existing._id, parsed.data);
    } else {
      updated = await db.seoSettings.create({ key: 'global', ...parsed.data });
    }

    await recordAudit(req, {
      action: 'UPDATE_GLOBAL_SEO',
      resource: 'SeoSettings',
      details: 'Updated global SEO settings and robots.txt',
    });

    res.json({ seo: updated });
  } catch (err) {
    next(err);
  }
});

// --- Super Admin Only: Team RBAC & Contact Settings ---
router.get('/users', requireRole('super_admin'), async (_req, res, next) => {
  try {
    const users = await db.adminUsers.find({}, { sort: { createdAt: -1 } });
    res.json({
      users: users.map((u) => ({
        _id: u._id,
        name: u.name,
        email: u.email,
        role: normalizeRole(u.role),
        lastLoginAt: u.lastLoginAt,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/users', requireRole('super_admin'), async (req, res, next) => {
  try {
    const parsed = createTeamUserSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid user data' });
    }
    const existing = await db.adminUsers.findOne({ email: parsed.data.email });
    if (existing) {
      return res.status(409).json({ error: 'User with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const created = await db.adminUsers.create({
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
      role: parsed.data.role,
      tokenVersion: 0,
    });

    await recordAudit(req, {
      action: 'CREATE_TEAM_USER',
      resource: 'AdminUser',
      resourceId: created._id,
      details: `Added ${created.email} with role ${created.role}`,
    });

    res.status(201).json({
      user: { _id: created._id, name: created.name, email: created.email, role: created.role },
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/users/:id', requireRole('super_admin'), async (req, res, next) => {
  try {
    if (req.params.id === req.admin.id) {
      return res.status(400).json({ error: 'You cannot delete your own active account' });
    }
    const deleted = await db.adminUsers.deleteById(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'User not found' });

    await recordAudit(req, {
      action: 'DELETE_TEAM_USER',
      resource: 'AdminUser',
      resourceId: req.params.id,
      details: `Removed team member ${deleted.email}`,
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// --- Retail Orders (read + delete for test-data cleanup; full order management is tracked separately) ---
router.get('/orders', requireRole('super_admin', 'export_sales'), async (_req, res, next) => {
  try {
    const orders = await db.orders.find({}, { sort: { createdAt: -1 } });
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

router.delete('/orders/:id', requireRole('super_admin'), async (req, res, next) => {
  try {
    const deleted = await db.orders.deleteById(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Order not found' });
    await recordAudit(req, {
      action: 'DELETE_ORDER',
      resource: 'Order',
      resourceId: req.params.id,
      details: `Removed order ${deleted.orderCode}`,
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// --- B2B Buyer Contract Discounts (super_admin) ---
router.get('/buyers', requireRole('super_admin'), async (_req, res, next) => {
  try {
    const buyers = await db.buyerUsers.find({}, { sort: { createdAt: -1 } });
    res.json({
      buyers: buyers.map((b) => ({
        _id: b._id,
        name: b.name,
        companyName: b.companyName,
        email: b.email,
        country: b.country,
        contractDiscountPct: b.contractDiscountPct || 0,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/buyers/:id', requireRole('super_admin'), async (req, res, next) => {
  try {
    const pct = Number(req.body?.contractDiscountPct);
    if (Number.isNaN(pct) || pct < 0 || pct > 35) {
      return res.status(400).json({ error: 'Contract discount must be between 0% and 35%' });
    }
    const updated = await db.buyerUsers.updateById(req.params.id, { contractDiscountPct: pct });
    if (!updated) return res.status(404).json({ error: 'Buyer account not found' });

    await recordAudit(req, {
      action: 'UPDATE_BUYER_CONTRACT_RATE',
      resource: 'BuyerUser',
      resourceId: req.params.id,
      details: `Set ${updated.companyName} (${updated.email}) contract discount to ${pct}%`,
    });

    res.json({
      buyer: {
        _id: updated._id,
        name: updated.name,
        companyName: updated.companyName,
        email: updated.email,
        country: updated.country,
        contractDiscountPct: updated.contractDiscountPct,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.put('/settings/contact', requireRole('super_admin'), async (req, res, next) => {
  try {
    const parsed = contactSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid contact settings' });
    }
    const existing = await db.seoSettings.findOne({ key: 'global' });
    if (!existing) return res.status(404).json({ error: 'Settings not initialized' });

    const updated = await db.seoSettings.updateById(existing._id, parsed.data);

    await recordAudit(req, {
      action: 'UPDATE_CONTACT_INFO',
      resource: 'SeoSettings',
      details: 'Updated company contact details / placeholders',
    });

    res.json({ seo: updated });
  } catch (err) {
    next(err);
  }
});

router.put('/settings/password', async (req, res, next) => {
  try {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password payload' });
    }

    const admin = await db.adminUsers.findById(req.admin.id);
    if (!admin) return res.status(404).json({ error: 'Admin user not found' });

    const matches = await bcrypt.compare(parsed.data.currentPassword, admin.passwordHash);
    if (!matches) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    const newHash = await bcrypt.hash(parsed.data.newPassword, 12);
    const updated = await db.adminUsers.updateById(admin._id, {
      passwordHash: newHash,
      tokenVersion: (admin.tokenVersion || 0) + 1,
    });

    const freshToken = signAdminToken(updated);
    setAuthCookie(res, 'nz_admin_token', freshToken, 8 * 60 * 60 * 1000);

    await recordAudit(req, {
      action: 'CHANGE_ADMIN_PASSWORD',
      resource: 'AdminUser',
      resourceId: admin._id,
      details: 'Admin password rotated and prior sessions invalidated',
    });

    res.json({ message: 'Password updated successfully.', token: freshToken });
  } catch (err) {
    next(err);
  }
});

router.get('/audit-logs', requireRole('super_admin'), async (_req, res, next) => {
  try {
    const logs = await db.auditLogs.find({}, { sort: { createdAt: -1 } });
    res.json({ logs: logs.slice(0, 100) });
  } catch (err) {
    next(err);
  }
});

export default router;
