import { Router } from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { db } from '../db/repository.js';
import { env } from '../config/env.js';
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
import {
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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOAD_DIR = path.resolve(__dirname, '../../uploads');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const ALLOWED_MIME = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
]);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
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
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const match = await bcrypt.compare(password, admin.passwordHash);
    if (!match) {
      recordLoginFailure(`admin:${email}`);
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
    return res.json({ authenticated: true, admin });
  } catch {
    return res.json({ authenticated: false, admin: null });
  }
});

// All routes below require valid Admin JWT (Bearer or HttpOnly cookie)
router.use(requireAdmin);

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
    const status = String(req.body?.status || '');
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const updated = await db.enquiries.updateById(req.params.id, { status });
    if (!updated) return res.status(404).json({ error: 'Enquiry not found' });

    await recordAudit(req, {
      action: 'UPDATE_ENQUIRY_STATUS',
      resource: 'Enquiry',
      resourceId: req.params.id,
      details: `Marked enquiry ${updated.enquiryCode} as ${status}`,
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
      metaTitle: data.metaTitle || `${data.name} Bulk Supplier | Neutrazine Agrotec`,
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
  const url = `${env.apiPublicUrl}/uploads/${req.file.filename}`;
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
