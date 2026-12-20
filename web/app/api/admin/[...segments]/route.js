import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { authRateLimit, clearLoginFailures, isAccountLocked, recordLoginFailure, tooManyRequests, sanitizeBody } from '@/lib/middleware/security';
import { clearAuthCookie, normalizeRole, requireAdmin, requireRole, resolveAdminFromRequest, setAuthCookie, signAdminMfaChallenge, signAdminToken, verifyAdminMfaChallenge } from '@/lib/middleware/auth';
import { buildOtpAuthUri, generateBase32Secret, verifyTotpCode } from '@/lib/utils/totp';
import { recordAudit } from '@/lib/middleware/audit';
import { adminEventBus } from '@/lib/services/eventBus';
import { blogCategorySchema, blogSchema, changePasswordSchema, contactSettingsSchema, createTeamUserSchema, loginSchema, productSchema, seoSettingsSchema } from '@/lib/validators/schemas';
import { cleanPlainText, cleanRichContent, computeReadingTime, escapeCsvCell, slugify } from '@/lib/utils/sanitize';
import { env } from '@/lib/config/env';
import { UPLOAD_DIR, ensureDirSafe } from '@/lib/config/paths';
import { uploadBufferToCloudinary } from '@/lib/services/cloudinary';
import { CATEGORY_NAMES } from '@/lib/data/categories';
import fs from 'fs';
import path from 'path';

const ALLOWED_UPLOAD_MIME = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
]);

function isValidSafeUploadedImageBuffer(data) {
  if (data.length < 12) return false;
  const isJpeg = data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
  const isPng = data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4e && data[3] === 0x47;
  const isWebp = data.subarray(0, 4).toString('ascii') === 'RIFF' && data.subarray(8, 12).toString('ascii') === 'WEBP';
  if (!isJpeg && !isPng && !isWebp) return false;
  const asciiSample = data.subarray(0, Math.min(data.length, 65536)).toString('latin1').toLowerCase();
  if (asciiSample.includes('<script') || asciiSample.includes('<?php') || asciiSample.includes('<svg') || asciiSample.includes('javascript:')) {
    return false;
  }
  return true;
}

const FULFILMENT_STAGES = ['Confirmed', 'In production', 'Quality check', 'Dispatched', 'In transit', 'Delivered'];
const safeHttpUrl = (v) => {
  try {
    const u = new URL(String(v));
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
};

const jsonError = (message, status = 400) => NextResponse.json({ error: message }, { status });
const readBody = async (request) => {
  const body = await request.json().catch(() => null);
  return body && typeof body === 'object' ? sanitizeBody(body) : body;
};

/* ------------------------------------------------------------------ CRM helpers (crm/*) */

const CRM_FORMS = ['Flakes', 'Powder', 'Capsules', 'Extract', 'Whole / Cut'];
const CRM_CSV_COLUMNS = [
  'name', 'slug', 'category', 'form', 'botanicalName', 'hsCode', 'pricePerKg', 'moqKg', 'shelfLife',
  'inStock', 'featured', 'needsReview', 'shortDescription', 'description', 'image', 'imageAlt',
  'moisturePercent', 'meshOrSize', 'rehydrationRatio', 'origin', 'activeCompounds',
  'uses', 'packagingOptions', 'certifications', 'applications',
];
const crmNorm = (v) => String(v || '').trim().toLowerCase();

// MongoDB (via mongoose .lean()) returns date fields as real Date objects, while the local
// JSON store keeps them as ISO strings — this normalizes either into a proper ISO string so
// string slicing/comparison (month keys, date-range filters) works the same for both.
function toIsoDate(value) {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toISOString() : '';
}

function crmCsvCell(v) {
  let s = Array.isArray(v) ? v.join('|') : String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function crmRowToProduct(row) {
  const bool = (v, d) => (v === undefined || v === '' ? d : ['true', '1', 'yes', 'y'].includes(crmNorm(v)));
  const list = (v) => String(v || '').split('|').map((x) => x.trim()).filter(Boolean);
  const name = String(row.name || '').trim();
  const out = {
    name,
    slug: slugify(row.slug || name),
    category: String(row.category || '').trim(),
    form: String(row.form || 'Powder').trim(),
    botanicalName: String(row.botanicalName || '').trim(),
    hsCode: String(row.hsCode || '1211.90').trim(),
    shortDescription: String(row.shortDescription || '').trim(),
    description: String(row.description || row.shortDescription || '').trim(),
    image: String(row.image || '').trim(),
    imageAlt: String(row.imageAlt || (name ? `NutraGen ${name}` : '')).trim(),
    shelfLife: String(row.shelfLife || '12 Months').trim(),
    moqKg: Number(row.moqKg || 25),
    pricePerKg: Number(row.pricePerKg),
    moisturePercent: String(row.moisturePercent || '< 5%').trim(),
    meshOrSize: String(row.meshOrSize || '80 Mesh').trim(),
    rehydrationRatio: String(row.rehydrationRatio || 'n/a (ingredient grade)').trim(),
    origin: String(row.origin || 'Contracted Farms, India').trim(),
    activeCompounds: String(row.activeCompounds || '100% Pure Ingredient').trim(),
    inStock: bool(row.inStock, true),
    featured: bool(row.featured, false),
    needsReview: bool(row.needsReview, false),
    uses: list(row.uses),
    packagingOptions: list(row.packagingOptions),
    certifications: list(row.certifications),
    applications: list(row.applications),
  };
  if (!out.uses.length) out.uses = ['Food & beverage ingredient'];
  if (!out.packagingOptions.length) out.packagingOptions = ['1kg', '5kg', '25kg Bulk'];
  if (!out.certifications.length) delete out.certifications;
  if (!out.applications.length) delete out.applications;
  return out;
}

async function crmLoadSources() {
  const [buyers, enquiries, quotes, samples, blends, tours, items, messages, orders] = await Promise.all([
    db.buyerUsers.find({}), db.enquiries.find({}), db.quotes.find({}), db.sampleOrders.find({}),
    db.customBlends.find({}), db.plantTours.find({}), db.crmItems.find({}), db.messages.find({}), db.orders.find({}),
  ]);
  return { buyers, enquiries, quotes, samples, blends, tours, items, messages, orders };
}

function crmBuildCustomers(src) {
  const map = new Map();
  const touch = (email, patch, when) => {
    const key = crmNorm(email);
    if (!key) return null;
    const c = map.get(key) || {
      email: key, name: '', companyName: '', phone: '', country: '',
      enquiries: 0, quotes: 0, samples: 0, blends: 0, tours: 0,
      approvedValueInr: 0, quotedValueInr: 0, lastActivity: '', hasPortal: false,
      openTasks: 0, overdueTasks: 0, tags: [], unreadMessages: 0,
    };
    for (const [k, v] of Object.entries(patch || {})) if (v && !c[k]) c[k] = v;
    if (when && toIsoDate(when) > c.lastActivity) c.lastActivity = toIsoDate(when);
    map.set(key, c);
    return c;
  };

  src.buyers.forEach((b) => {
    const c = touch(b.email, { name: b.name, companyName: b.companyName, phone: b.phone, country: b.country }, b.createdAt);
    if (c) c.hasPortal = true;
  });
  src.enquiries.forEach((e) => {
    const c = touch(e.email, { name: e.name, companyName: e.companyName, phone: e.phone }, e.createdAt);
    if (c) c.enquiries += 1;
  });
  src.quotes.forEach((q) => {
    const c = touch(q.email, { name: q.contactName, companyName: q.companyName, phone: q.phone }, q.createdAt);
    if (!c) return;
    c.quotes += 1;
    c.quotedValueInr += Number(q.totalEstimatedInr) || 0;
    if (q.status === 'Approved') c.approvedValueInr += Number(q.totalEstimatedInr) || 0;
  });
  src.samples.forEach((s) => {
    const c = touch(s.email, { name: s.contactName, companyName: s.companyName, phone: s.phone, country: s.country }, s.createdAt);
    if (c) c.samples += 1;
  });
  src.blends.forEach((b) => {
    const c = touch(b.email, { name: b.contactName, companyName: b.companyName, phone: b.phone }, b.createdAt);
    if (c) c.blends += 1;
  });
  src.tours.forEach((t) => {
    const c = touch(t.email, { name: t.contactName, companyName: t.companyName, phone: t.phone }, t.createdAt);
    if (c) c.tours += 1;
  });

  const today = new Date(new Date().toDateString());
  src.items.forEach((i) => {
    const c = touch(i.customerEmail, {}, i.type === 'note' ? i.createdAt : '');
    if (!c) return;
    if (i.type === 'tag') c.tags.push(i.text);
    if (i.type === 'task' && !i.done) {
      c.openTasks += 1;
      if (i.dueAt && new Date(i.dueAt) < today) c.overdueTasks += 1;
    }
  });
  src.messages.forEach((m) => {
    const c = touch(m.buyerEmail, { name: m.buyerName, companyName: m.companyName }, m.createdAt);
    if (c && m.from === 'buyer' && !m.readByTeam) c.unreadMessages += 1;
  });

  return [...map.values()].sort((a, b) => b.lastActivity.localeCompare(a.lastActivity));
}

async function login(request, body) {
  if (!authRateLimit(request)) return tooManyRequests('Too many requests, please try again later.');
  const parsed = loginSchema.safeParse(body || {});
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || 'Invalid credentials');
  const { email, password } = parsed.data;
  const key = `admin:${email}`;
  if (isAccountLocked(key)) return jsonError('Admin account temporarily locked due to failed logins. Retry in 15 minutes.', 429);
  const admin = await db.adminUsers.findOne({ email });
  if (!admin || !(await bcrypt.compare(password, admin.passwordHash))) {
    recordLoginFailure(key);
    await recordAudit(request, null, { action: 'ADMIN_LOGIN_FAILED', resource: 'AdminUser', details: `Failed login attempt: ${email}` });
    return jsonError('Invalid email or password', 401);
  }
  clearLoginFailures(key);
  if (admin.mfaEnabled && admin.mfaSecret) {
    return NextResponse.json({ mfaRequired: true, mfaChallengeToken: signAdminMfaChallenge(admin), email: admin.email });
  }
  await db.adminUsers.updateById(admin._id, { lastLoginAt: new Date().toISOString() });
  const token = signAdminToken(admin);
  const role = normalizeRole(admin.role);
  const response = NextResponse.json({ token, admin: { id: String(admin._id), name: admin.name, email: admin.email, role, mfaEnabled: Boolean(admin.mfaEnabled) } });
  setAuthCookie(response, 'nz_admin_token', token);
  await recordAudit(request, { id: String(admin._id), email: admin.email, role }, { action: 'ADMIN_LOGIN', resource: 'AdminUser', resourceId: admin._id, details: `Successful login (${role})` });
  return response;
}

async function dispatch(request, segments) {
  const method = request.method.toUpperCase();
  const path = segments.join('/');
  const isMultipart = path === 'upload' && method === 'POST';
  const body = ['POST', 'PUT', 'PATCH'].includes(method) && !isMultipart ? await readBody(request) : null;
  if (['POST', 'PUT', 'PATCH'].includes(method) && !isMultipart && body === null) return jsonError('Invalid JSON body');

  if (path === 'login' && method === 'POST') return login(request, body);
  if (path === 'login/mfa' && method === 'POST') {
    if (!authRateLimit(request)) return tooManyRequests('Too many requests, please try again later.');
    const challenge = String(body?.mfaChallengeToken || '');
    let decoded;
    try { decoded = verifyAdminMfaChallenge(challenge); } catch { return jsonError('MFA session expired. Please sign in again.', 401); }
    const admin = await db.adminUsers.findById(decoded.sub);
    if (!admin || !admin.mfaEnabled || !admin.mfaSecret) return jsonError('MFA verification failed', 401);
    if (!verifyTotpCode(admin.mfaSecret, body?.code)) return jsonError('Invalid 6-digit authenticator code', 401);
    await db.adminUsers.updateById(admin._id, { lastLoginAt: new Date().toISOString() });
    const token = signAdminToken(admin);
    const role = normalizeRole(admin.role);
    const response = NextResponse.json({ token, admin: { id: String(admin._id), name: admin.name, email: admin.email, role, mfaEnabled: true } });
    setAuthCookie(response, 'nz_admin_token', token);
    await recordAudit(request, { id: String(admin._id), email: admin.email, role }, { action: 'ADMIN_LOGIN_MFA', resource: 'AdminUser', resourceId: admin._id, details: `MFA login verified (${role})` });
    return response;
  }
  if (path === 'session' && method === 'GET') {
    const admin = await resolveAdminFromRequest(request).catch(() => null);
    return NextResponse.json({ authenticated: Boolean(admin), admin: admin || null, paymentSandboxActive: !env.payuMerchantKey || !env.payuSalt });
  }
  if (path === 'logout' && method === 'POST') return clearAuthCookie(NextResponse.json({ ok: true }), 'nz_admin_token');

  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;
  const { admin } = auth;
  const roleDenied = (...roles) => requireRole(admin, ...roles);
  if (path === 'me' && method === 'GET') return NextResponse.json({ admin });
  if (path === 'stream' && method === 'GET') {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        const send = (event) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
        send({ type: 'CONNECTED', summary: 'Live Admin Feed Connected' });
        const onEvent = (event) => send(event);
        adminEventBus.on('admin-event', onEvent);
        const heartbeat = setInterval(() => controller.enqueue(encoder.encode(': keep-alive\n\n')), 25000);
        request.signal.addEventListener('abort', () => { clearInterval(heartbeat); adminEventBus.off('admin-event', onEvent); controller.close(); }, { once: true });
      },
    });
    return new Response(stream, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' } });
  }
  if (path === 'users' && method === 'GET') {
    const denied = roleDenied('super_admin'); if (denied) return denied;
    const users = await db.adminUsers.find({}, { sort: { createdAt: -1 } });
    return NextResponse.json({ users: users.map((u) => ({ _id: u._id, name: u.name, email: u.email, role: normalizeRole(u.role), lastLoginAt: u.lastLoginAt })) });
  }
  if (path === 'users' && method === 'POST') {
    const denied = roleDenied('super_admin'); if (denied) return denied;
    const parsed = createTeamUserSchema.safeParse(body || {});
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || 'Invalid user data');
    if (await db.adminUsers.findOne({ email: parsed.data.email })) return jsonError('User with this email already exists', 409);
    const created = await db.adminUsers.create({ name: parsed.data.name, email: parsed.data.email, passwordHash: await bcrypt.hash(parsed.data.password, 12), role: parsed.data.role, tokenVersion: 0 });
    await recordAudit(request, admin, { action: 'CREATE_TEAM_USER', resource: 'AdminUser', resourceId: created._id, details: `Added ${created.email} with role ${created.role}` });
    return NextResponse.json({ user: { _id: created._id, name: created.name, email: created.email, role: created.role } }, { status: 201 });
  }
  const userId = path.match(/^users\/([^/]+)$/)?.[1];
  if (userId && method === 'PATCH') {
    const denied = roleDenied('super_admin'); if (denied) return denied;
    const nextRole = String(body?.role || '');
    if (!['super_admin', 'export_sales', 'seo_editor'].includes(nextRole)) return jsonError('Choose a valid team role');
    if (userId === admin.id && nextRole !== 'super_admin') return jsonError('You cannot remove your own super-admin access', 400);
    const updated = await db.adminUsers.updateById(userId, { role: nextRole });
    if (!updated) return jsonError('User not found', 404);
    await recordAudit(request, admin, { action: 'CHANGE_TEAM_ROLE', resource: 'AdminUser', resourceId: userId, details: `Changed ${updated.email} role to ${nextRole}` });
    return NextResponse.json({ user: { _id: updated._id, name: updated.name, email: updated.email, role: normalizeRole(updated.role) } });
  }
  if (userId && method === 'DELETE') {
    const denied = roleDenied('super_admin'); if (denied) return denied;
    if (userId === admin.id) return jsonError('You cannot delete your own active account');
    const deleted = await db.adminUsers.deleteById(userId);
    if (!deleted) return jsonError('User not found', 404);
    await recordAudit(request, admin, { action: 'DELETE_TEAM_USER', resource: 'AdminUser', resourceId: userId, details: `Removed team member ${deleted.email}` });
    return NextResponse.json({ ok: true });
  }
  if (path === 'buyers' && method === 'GET') {
    const denied = roleDenied('super_admin'); if (denied) return denied;
    const buyers = await db.buyerUsers.find({}, { sort: { createdAt: -1 } });
    return NextResponse.json({ buyers: buyers.map((b) => ({ _id: b._id, name: b.name, companyName: b.companyName, email: b.email, country: b.country, contractDiscountPct: b.contractDiscountPct || 0 })) });
  }
  const buyerId = path.match(/^buyers\/([^/]+)$/)?.[1];
  if (buyerId && method === 'PATCH') {
    const denied = roleDenied('super_admin'); if (denied) return denied;
    const pct = Number(body?.contractDiscountPct);
    if (!Number.isFinite(pct) || pct < 0 || pct > 35) return jsonError('Contract discount must be between 0% and 35%');
    const buyer = await db.buyerUsers.updateById(buyerId, { contractDiscountPct: pct });
    if (!buyer) return jsonError('Buyer account not found', 404);
    await recordAudit(request, admin, { action: 'UPDATE_BUYER_CONTRACT_RATE', resource: 'BuyerUser', resourceId: buyerId, details: `Set contract discount to ${pct}%` });
    return NextResponse.json({ buyer: { _id: buyer._id, name: buyer.name, companyName: buyer.companyName, email: buyer.email, country: buyer.country, contractDiscountPct: buyer.contractDiscountPct } });
  }
  if (path === 'audit-logs' && method === 'GET') {
    const denied = roleDenied('super_admin'); if (denied) return denied;
    const logs = await db.auditLogs.find({}, { sort: { createdAt: -1 } });
    return NextResponse.json({ logs: logs.slice(0, 100) });
  }
  if (path === 'stats' && method === 'GET') {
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
    const publishedBlogs = blogs.filter((blog) => blog.status === 'Published').length;
    return NextResponse.json({
      stats: {
        totalEnquiries: enquiries.length,
        newEnquiries: enquiries.filter((entry) => entry.status === 'New').length,
        totalQuotes: quotes.length,
        totalSampleOrders: sampleOrders.length,
        totalCustomBlends: customBlends.length,
        totalPlantTours: plantTours.length,
        totalBlogs: blogs.length,
        publishedBlogs,
        draftBlogs: blogs.length - publishedBlogs,
        totalProducts: products.length,
        totalViews: blogs.reduce((total, blog) => total + Number(blog.views || 0), 0),
      },
      recentAuditLogs: auditLogs.slice(0, 15),
    });
  }
  if (path === 'analytics' && method === 'GET') {
    const [enquiries, quotes, sampleOrders, customBlends, plantTours, products, blogs, auditLogs, admins] = await Promise.all([
      db.enquiries.find({}),
      db.quotes.find({}),
      db.sampleOrders.find({}),
      db.customBlends.find({}),
      db.plantTours.find({}),
      db.products.find({}),
      db.blogs.find({}),
      db.auditLogs.find({}, { sort: { createdAt: -1 } }),
      db.adminUsers.find({}),
    ]);
    const now = Date.now();
    const days = Array.from({ length: 30 }, (_, index) => new Date(now - (29 - index) * 86400000).toISOString().slice(0, 10));
    const bucket = (rows) => days.map((day) => rows.filter((row) => toIsoDate(row.createdAt).slice(0, 10) === day).length);
    const countBy = (rows, getter) => {
      const counts = new Map();
      rows.forEach((row) => {
        const key = String(getter(row) || 'Unknown');
        counts.set(key, (counts.get(key) || 0) + 1);
      });
      return [...counts.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
    };
    const openQuotes = quotes.filter((quote) => quote.status !== 'Approved');
    const wonQuotes = quotes.filter((quote) => quote.status === 'Approved');
    const pipelineUsd = openQuotes.reduce((total, quote) => total + Number(quote.totalEstimatedInr || quote.totalInr || 0) * 0.0119, 0);
    const wonUsd = wonQuotes.reduce((total, quote) => total + Number(quote.totalEstimatedInr || quote.totalInr || 0) * 0.0119, 0);
    const topProducts = (() => {
      const map = new Map();
      quotes.forEach((quote) => (quote.items || []).forEach((item) => {
        const key = item.productName || 'Unknown';
        const current = map.get(key) || { label: key, kg: 0, valueUsd: 0 };
        current.kg += Number(item.quantityKg || 0);
        current.valueUsd += Number(item.lineTotalInr || 0) * 0.0119;
        map.set(key, current);
      }));
      return [...map.values()].sort((a, b) => b.valueUsd - a.valueUsd).slice(0, 6).map((item) => ({ ...item, valueUsd: Math.round(item.valueUsd) }));
    })();
    const hotLeads = enquiries
      .filter((entry) => entry.status === 'New' || entry.status === 'Contacted')
      .slice(0, 6)
      .map((entry) => ({
        id: entry._id,
        code: entry.enquiryCode,
        company: entry.companyName,
        name: entry.name,
        product: entry.productInterest,
        quantity: entry.quantity,
        status: entry.status,
        score: entry.status === 'New' ? 70 : 60,
        createdAt: entry.createdAt,
      }));
    const me = await db.adminUsers.findById(admin.id);
    const failed7d = auditLogs.filter((entry) => entry.action === 'ADMIN_LOGIN_FAILED' && now - new Date(entry.createdAt).getTime() < 7 * 86400000);
    return NextResponse.json({
      generatedAt: new Date().toISOString(),
      rangeDays: 30,
      kpis: {
        pipelineUsd: Math.round(pipelineUsd),
        wonUsd: Math.round(wonUsd),
        avgDealUsd: quotes.length ? Math.round(wonUsd / quotes.length) : 0,
        winRatePct: quotes.length ? Math.round((wonQuotes.length / quotes.length) * 100) : 0,
        enquiryToQuotePct: enquiries.length ? Math.min(100, Math.round((quotes.length / enquiries.length) * 100)) : 0,
        newEnquiries: enquiries.filter((entry) => entry.status === 'New').length,
        totalEnquiries: enquiries.length,
        totalQuotes: quotes.length,
        openLeads: enquiries.filter((entry) => !['Converted', 'Closed'].includes(entry.status)).length,
        openQuotes: openQuotes.length,
        approvedQuotes: wonQuotes.length,
        totalSamples: sampleOrders.length,
        totalBlends: customBlends.length,
        totalTours: plantTours.length,
        blogViews: blogs.reduce((total, blog) => total + Number(blog.views || 0), 0),
        publishedBlogs: blogs.filter((blog) => blog.status === 'Published').length,
        deltas: { enquiries: 0, quotes: 0, samples: 0, pipeline: 0 },
        last30: { enquiries: enquiries.length, quotes: quotes.length, samples: sampleOrders.length },
      },
      series: {
        days,
        enquiries: bucket(enquiries),
        quotes: bucket(quotes),
        samples: bucket(sampleOrders),
        quoteValueUsd: bucket(quotes),
      },
      funnel: [
        { label: 'Enquiries', value: enquiries.length },
        { label: 'Qualified / Closed', value: enquiries.filter((entry) => ['Qualified', 'Closed'].includes(entry.status)).length },
        { label: 'Quotes sent', value: quotes.length },
        { label: 'Approved', value: wonQuotes.length },
      ],
      enquiryStatus: countBy(enquiries, (entry) => entry.status),
      quoteStatus: countBy(quotes, (entry) => entry.status),
      sampleStatus: countBy(sampleOrders, (entry) => entry.status),
      topProducts,
      demandByInterest: countBy(enquiries, (entry) => entry.productInterest).slice(0, 6),
      countries: countBy(sampleOrders, (entry) => entry.country).slice(0, 6),
      destinations: countBy(quotes, (entry) => entry.destination),
      topBlogs: [...blogs].sort((a, b) => Number(b.views || 0) - Number(a.views || 0)).slice(0, 5).map((blog) => ({ label: blog.title, value: Number(blog.views || 0) })),
      hotLeads,
      activity: [
        ...enquiries.slice(0, 8).map((entry) => ({ type: 'enquiry', title: `New enquiry from ${entry.companyName}`, detail: `${entry.productInterest} • ${entry.quantity}`, at: entry.createdAt })),
        ...quotes.slice(0, 8).map((quote) => ({ type: 'quote', title: `Quote ${quote.quoteCode} (${quote.status})`, detail: `${quote.companyName}`, at: quote.createdAt })),
      ].sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 12),
      security: {
        mfaEnabled: Boolean(me?.mfaEnabled),
        lastLoginAt: me?.lastLoginAt || null,
        totalAdmins: admins.length,
        adminsWithoutMfa: admins.filter((entry) => !entry.mfaEnabled).length,
        failedLogins7d: failed7d.length,
        recentFailures: failed7d.slice(0, 5).map((entry) => ({ at: entry.createdAt, ip: entry.ip, details: entry.details })),
      },
    });
  }
  const enquiryDeleteId = path.match(/^enquiries\/([^/]+)$/)?.[1];
  if (enquiryDeleteId && method === 'DELETE') {
    const denied = roleDenied('export_sales'); if (denied) return denied;
    const deleted = await db.enquiries.deleteById(enquiryDeleteId);
    if (!deleted) return jsonError('Enquiry not found', 404);
    await recordAudit(request, admin, { action: 'DELETE_ENQUIRY', resource: 'Enquiry', resourceId: enquiryDeleteId, details: `Deleted enquiry ${deleted.enquiryCode}` });
    return NextResponse.json({ ok: true });
  }
  if (path === 'enquiries/export' && method === 'GET') {
    const denied = roleDenied('export_sales'); if (denied) return denied;
    const enquiries = await db.enquiries.find({}, { sort: { createdAt: -1 } });
    const headers = ['Enquiry ID', 'Name', 'Company Name', 'Phone', 'Email', 'Product Interest', 'Quantity', 'Status', 'Message', 'Created At'];
    const rows = enquiries.map((e) => [e.enquiryCode, e.name, e.companyName, e.phone, e.email, e.productInterest, e.quantity, e.status, e.message, e.createdAt].map(escapeCsvCell).join(','));
    const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
    await recordAudit(request, admin, { action: 'EXPORT_ENQUIRIES_CSV', resource: 'Enquiry', details: `Exported ${enquiries.length} enquiries` });
    return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="nutragen-enquiries.csv"' } });
  }
  if (path.match(/^quotes\/([^/]+)\/fulfilment$/) && method === 'PUT') {
    const denied = roleDenied('export_sales'); if (denied) return denied;
    const fulfilmentQuoteId = path.match(/^quotes\/([^/]+)\/fulfilment$/)[1];
    const stage = String(body?.stage || '');
    if (!FULFILMENT_STAGES.includes(stage)) return jsonError(`Stage must be one of: ${FULFILMENT_STAGES.join(', ')}`);
    const trackingUrl = String(body?.trackingUrl || '').trim();
    if (trackingUrl && !safeHttpUrl(trackingUrl)) return jsonError('Tracking link must be a valid http(s) URL');
    const documents = (Array.isArray(body?.documents) ? body.documents : [])
      .slice(0, 12)
      .map((d) => ({ name: String(d?.name || '').trim().slice(0, 80), url: String(d?.url || '').trim() }))
      .filter((d) => d.name && safeHttpUrl(d.url));
    const fulfilment = {
      stage,
      courier: String(body?.courier || '').trim().slice(0, 60),
      trackingNumber: String(body?.trackingNumber || '').trim().slice(0, 60),
      trackingUrl,
      eta: String(body?.eta || '').trim().slice(0, 40),
      documents,
      updatedAt: new Date().toISOString(),
    };
    const updated = await db.quotes.updateById(fulfilmentQuoteId, { fulfilment });
    if (!updated) return jsonError('Quote not found', 404);
    await recordAudit(request, admin, { action: 'UPDATE_FULFILMENT', resource: 'Quote', resourceId: fulfilmentQuoteId, details: `Order ${updated.quoteCode} -> ${stage}` });
    return NextResponse.json({ quote: updated });
  }
  if (path === 'backup' && method === 'GET') {
    const denied = roleDenied('super_admin'); if (denied) return denied;
    const [products, blogs, enquiries, quotes, sampleOrders, customBlends, plantTours, batchRecords] = await Promise.all([
      db.products.find({}), db.blogs.find({}), db.enquiries.find({}), db.quotes.find({}),
      db.sampleOrders.find({}), db.customBlends.find({}), db.plantTours.find({}), db.batchRecords.find({}),
    ]);
    await recordAudit(request, admin, { action: 'EXPORT_BACKUP', resource: 'Backup', details: 'Downloaded full data backup' });
    const json = JSON.stringify({ exportedAt: new Date().toISOString(), products, blogs, enquiries, quotes, sampleOrders, customBlends, plantTours, batchRecords }, null, 2);
    return new Response(json, { headers: { 'Content-Type': 'application/json', 'Content-Disposition': `attachment; filename="nutragen-backup-${new Date().toISOString().slice(0, 10)}.json"` } });
  }
  /* ---- CRM extensions (adminCrm.js), all require at least export_sales ---- */
  if (path.startsWith('crm/')) {
    const crmPath = path.slice(4);
    const crmDenied = roleDenied('export_sales'); if (crmDenied) return crmDenied;

    if (crmPath === 'products/export.csv' && method === 'GET') {
      const products = await db.products.find({}, { sort: { name: 1 } });
      const lines = [CRM_CSV_COLUMNS.join(',')];
      for (const p of products) lines.push(CRM_CSV_COLUMNS.map((c) => crmCsvCell(p[c])).join(','));
      await recordAudit(request, admin, { action: 'EXPORT_PRODUCTS', resource: 'Product', details: `Exported ${products.length} products` });
      return new Response(`﻿${lines.join('\r\n')}`, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="nutragen-products.csv"' } });
    }

    if (crmPath === 'products/import' && method === 'POST') {
      const rows = Array.isArray(body?.rows) ? body.rows : null;
      if (!rows || !rows.length) return jsonError('No rows to import');
      if (rows.length > 500) return jsonError('Import is limited to 500 rows at a time');
      let created = 0;
      let updatedCount = 0;
      const errors = [];
      for (let i = 0; i < rows.length; i += 1) {
        const line = i + 2;
        const candidate = crmRowToProduct(rows[i] || {});
        if (!CATEGORY_NAMES.includes(candidate.category)) {
          errors.push({ line, error: `Category must be one of: ${CATEGORY_NAMES.join(', ')}` });
          continue;
        }
        if (!CRM_FORMS.includes(candidate.form)) {
          errors.push({ line, error: `Form must be one of: ${CRM_FORMS.join(', ')}` });
          continue;
        }
        const parsed = productSchema.safeParse(candidate);
        if (!parsed.success) {
          errors.push({ line, error: parsed.error.issues[0]?.message || 'Invalid row' });
          continue;
        }
        const data = { ...parsed.data, slug: candidate.slug };
        const existing = await db.products.findOne({ slug: data.slug });
        if (existing) {
          await db.products.updateById(existing._id, data);
          updatedCount += 1;
        } else {
          await db.products.create({ ...data, metaTitle: data.metaTitle || `${data.name} Bulk Supplier | NutraGen Agro Tech`, metaDescription: data.metaDescription || data.shortDescription });
          created += 1;
        }
      }
      await recordAudit(request, admin, { action: 'IMPORT_PRODUCTS', resource: 'Product', details: `CSV import: ${created} created, ${updatedCount} updated, ${errors.length} rejected` });
      return NextResponse.json({ created, updated: updatedCount, errors: errors.slice(0, 50), rejected: errors.length });
    }

    const duplicateProductId = crmPath.match(/^products\/([^/]+)\/duplicate$/)?.[1];
    if (duplicateProductId && method === 'POST') {
      const src = await db.products.findById(duplicateProductId);
      if (!src) return jsonError('Product not found', 404);
      const { _id, createdAt, updatedAt, __v, ...rest } = src;
      let slug = `${src.slug}-copy`;
      for (let n = 2; await db.products.findOne({ slug }); n += 1) slug = `${src.slug}-copy-${n}`;
      const copy = await db.products.create({ ...rest, name: `${src.name} (Copy)`, slug, featured: false, inStock: false, needsReview: true });
      await recordAudit(request, admin, { action: 'DUPLICATE_PRODUCT', resource: 'Product', resourceId: copy._id, details: `Duplicated ${src.name}` });
      return NextResponse.json({ product: copy }, { status: 201 });
    }

    if (crmPath === 'products/bulk-price' && method === 'POST') {
      const { ids, category } = body || {};
      const mode = body?.mode;
      const value = Number(body?.value);
      if (!['percent', 'set'].includes(mode) || !Number.isFinite(value)) return jsonError('Choose a mode (percent or set) and a numeric value');
      if (mode === 'percent' && (value < -50 || value > 100)) return jsonError('Percent change must be between -50 and 100');
      if (mode === 'set' && (value < 10 || value > 50000)) return jsonError('Price must be between 10 and 50000 INR/kg');
      let targets = await db.products.find({});
      if (Array.isArray(ids) && ids.length) {
        const set = new Set(ids.map(String));
        targets = targets.filter((p) => set.has(String(p._id)));
      } else if (category) {
        targets = targets.filter((p) => p.category === category);
      } else {
        return jsonError('Select products or a category first');
      }
      if (!targets.length) return jsonError('No matching products', 404);
      for (const p of targets) {
        const nextPrice = mode === 'percent' ? Math.round(p.pricePerKg * (1 + value / 100)) : Math.round(value);
        await db.products.updateById(p._id, { pricePerKg: Math.min(50000, Math.max(10, nextPrice)) });
      }
      await recordAudit(request, admin, { action: 'BULK_PRICE_UPDATE', resource: 'Product', details: `${mode === 'percent' ? `${value}%` : `Set INR ${value}/kg`} on ${targets.length} products` });
      return NextResponse.json({ updated: targets.length });
    }

    if (crmPath === 'customers' && method === 'GET') {
      return NextResponse.json({ customers: crmBuildCustomers(await crmLoadSources()) });
    }

    const customerEmailMatch = crmPath.match(/^customers\/([^/]+)$/)?.[1];
    if (customerEmailMatch && method === 'GET') {
      const email = crmNorm(decodeURIComponent(customerEmailMatch));
      const src = await crmLoadSources();
      const profile = crmBuildCustomers(src).find((c) => c.email === email);
      if (!profile) return jsonError('Customer not found', 404);
      const mine = (rows, key = 'email') => rows.filter((r) => crmNorm(r[key]) === email);
      return NextResponse.json({
        customer: profile,
        enquiries: mine(src.enquiries),
        quotes: mine(src.quotes),
        samples: mine(src.samples),
        blends: mine(src.blends),
        items: mine(src.items, 'customerEmail').sort((a, b) => toIsoDate(b.createdAt).localeCompare(toIsoDate(a.createdAt))),
        messages: mine(src.messages, 'buyerEmail').sort((a, b) => toIsoDate(a.createdAt).localeCompare(toIsoDate(b.createdAt))),
      });
    }
    if (customerEmailMatch && method === 'DELETE') {
      const superDenied = requireRole(admin, 'super_admin'); if (superDenied) return superDenied;
      const email = crmNorm(decodeURIComponent(customerEmailMatch));
      if (!email) return jsonError('Invalid email');
      const targets = [
        ['buyerUsers', 'email'], ['enquiries', 'email'], ['quotes', 'email'], ['sampleOrders', 'email'],
        ['customBlends', 'email'], ['plantTours', 'email'], ['messages', 'buyerEmail'], ['crmItems', 'customerEmail'],
      ];
      let deletedCount = 0;
      for (const [collection, field] of targets) {
        const rows = await db[collection].find({});
        const matches = rows.filter((r) => crmNorm(r[field]) === email);
        for (const row of matches) {
          await db[collection].deleteById(row._id);
          deletedCount += 1;
        }
      }
      if (deletedCount === 0) return jsonError('Customer not found', 404);
      await recordAudit(request, admin, { action: 'DELETE_CRM_CUSTOMER', resource: 'Customer', resourceId: email, details: `Removed ${deletedCount} record(s) across all CRM sources for ${email}` });
      return NextResponse.json({ ok: true, deleted: deletedCount });
    }

    if (crmPath === 'items' && method === 'POST') {
      const type = String(body?.type || '');
      const email = crmNorm(body?.customerEmail);
      const text = cleanPlainText(String(body?.text || '')).slice(0, type === 'tag' ? 30 : 1000);
      if (!['note', 'task', 'tag'].includes(type)) return jsonError('Type must be note, task or tag');
      if (!email || !text) return jsonError('Customer and text are required');
      let dueAt = null;
      if (type === 'task' && body?.dueAt) {
        const d = new Date(body.dueAt);
        if (Number.isNaN(d.getTime())) return jsonError('Invalid due date');
        dueAt = d.toISOString();
      }
      if (type === 'tag') {
        const dup = (await db.crmItems.find({ customerEmail: email, type: 'tag' })).find((t) => crmNorm(t.text) === crmNorm(text));
        if (dup) return NextResponse.json({ item: dup });
      }
      const item = await db.crmItems.create({ customerEmail: email, type, text, dueAt, done: false, createdBy: admin.email || '' });
      return NextResponse.json({ item }, { status: 201 });
    }
    const crmItemId = crmPath.match(/^items\/([^/]+)$/)?.[1];
    if (crmItemId && method === 'PATCH') {
      const updates = {};
      if (typeof body?.done === 'boolean') updates.done = body.done;
      if (typeof body?.text === 'string') updates.text = cleanPlainText(body.text).slice(0, 1000);
      if (!Object.keys(updates).length) return jsonError('Nothing to update');
      const item = await db.crmItems.updateById(crmItemId, updates);
      if (!item) return jsonError('Item not found', 404);
      return NextResponse.json({ item });
    }
    if (crmItemId && method === 'DELETE') {
      const gone = await db.crmItems.deleteById(crmItemId);
      if (!gone) return jsonError('Item not found', 404);
      return NextResponse.json({ ok: true });
    }

    if (crmPath === 'tasks' && method === 'GET') {
      const [items, src] = await Promise.all([db.crmItems.find({ type: 'task' }), crmLoadSources()]);
      const customers = new Map(crmBuildCustomers(src).map((c) => [c.email, c]));
      const today = new Date(new Date().toDateString());
      const tasks = items
        .filter((t) => !t.done)
        .map((t) => ({ ...t, companyName: customers.get(crmNorm(t.customerEmail))?.companyName || '', overdue: Boolean(t.dueAt) && new Date(t.dueAt) < today }))
        .sort((a, b) => (a.dueAt ? new Date(a.dueAt).getTime() : Infinity) - (b.dueAt ? new Date(b.dueAt).getTime() : Infinity));
      return NextResponse.json({ tasks });
    }

    if (crmPath === 'reports' && method === 'GET') {
      const { searchParams } = new URL(request.url);
      const days = Math.min(365, Math.max(7, Number(searchParams.get('days')) || 90));
      const since = new Date(Date.now() - days * 86400000).toISOString();
      const src = await crmLoadSources();
      const inRange = (r) => toIsoDate(r.createdAt) >= since;
      const enquiries = src.enquiries.filter(inRange);
      const quotes = src.quotes.filter(inRange);
      const orders = (src.orders || []).filter(inRange);
      const paidOrders = orders.filter((o) => o.paymentStatus === 'Paid');
      const retailRevenueInr = paidOrders.reduce((s, o) => s + (Number(o.totalInr) || 0), 0);
      const avgOrderValueInr = paidOrders.length ? Math.round(retailRevenueInr / paidOrders.length) : 0;
      const countBy = (rows, fn) => {
        const m = new Map();
        rows.forEach((r) => { const k = fn(r) || 'Unknown'; m.set(k, (m.get(k) || 0) + 1); });
        return [...m.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
      };
      const countryByEmail = new Map();
      src.buyers.forEach((b) => countryByEmail.set(crmNorm(b.email), b.country));
      src.samples.forEach((s) => !countryByEmail.has(crmNorm(s.email)) && countryByEmail.set(crmNorm(s.email), s.country));
      const productAgg = new Map();
      quotes.forEach((q) => (q.items || []).forEach((it) => {
        const a = productAgg.get(it.productName) || { label: it.productName, quotes: 0, kg: 0, valueInr: 0 };
        a.quotes += 1; a.kg += Number(it.quantityKg) || 0; a.valueInr += Number(it.lineTotalInr) || 0;
        productAgg.set(it.productName, a);
      }));
      const approved = quotes.filter((q) => q.status === 'Approved');
      const monthly = new Map();
      const bump = (rows, field, valueFn) => rows.forEach((r) => {
        const k = toIsoDate(r.createdAt).slice(0, 7);
        const m = monthly.get(k) || { month: k, enquiries: 0, quotes: 0, approvedValueInr: 0, orders: 0 };
        m[field] += valueFn ? valueFn(r) : 1;
        monthly.set(k, m);
      });
      bump(enquiries, 'enquiries');
      bump(quotes, 'quotes');
      bump(approved, 'approvedValueInr', (q) => Number(q.totalEstimatedInr) || 0);
      bump(orders, 'orders');
      return NextResponse.json({
        days,
        totals: {
          enquiries: enquiries.length,
          quotes: quotes.length,
          approvedQuotes: approved.length,
          conversionPct: quotes.length ? Math.round((approved.length / quotes.length) * 1000) / 10 : 0,
          enquiryToQuotePct: enquiries.length ? Math.round((quotes.length / enquiries.length) * 1000) / 10 : 0,
          approvedValueInr: approved.reduce((s, q) => s + (Number(q.totalEstimatedInr) || 0), 0),
          pipelineValueInr: quotes.filter((q) => q.status !== 'Approved').reduce((s, q) => s + (Number(q.totalEstimatedInr) || 0), 0),
          customers: crmBuildCustomers(src).length,
          orders: orders.length,
          retailRevenueInr,
          avgOrderValueInr,
        },
        leadsByProduct: countBy(enquiries, (e) => e.productInterest).slice(0, 10),
        leadsByStatus: countBy(enquiries, (e) => e.status),
        quotesByStatus: countBy(quotes, (q) => q.status),
        leadsByCountry: countBy([...enquiries, ...quotes], (r) => countryByEmail.get(crmNorm(r.email))).slice(0, 10),
        topProducts: [...productAgg.values()].sort((a, b) => b.valueInr - a.valueInr).slice(0, 10),
        monthly: [...monthly.values()].sort((a, b) => a.month.localeCompare(b.month)),
      });
    }

    if (crmPath === 'reports/export.csv' && method === 'GET') {
      const { searchParams } = new URL(request.url);
      const days = Math.min(365, Math.max(7, Number(searchParams.get('days')) || 90));
      const since = new Date(Date.now() - days * 86400000).toISOString();
      const src = await crmLoadSources();
      const inRange = (r) => toIsoDate(r.createdAt) >= since;
      const enquiries = src.enquiries.filter(inRange);
      const quotes = src.quotes.filter(inRange);
      const orders = (src.orders || []).filter(inRange);
      const monthly = new Map();
      const bump = (rows, field, valueFn) => rows.forEach((r) => {
        const k = toIsoDate(r.createdAt).slice(0, 7);
        const m = monthly.get(k) || { month: k, enquiries: 0, quotes: 0, approvedValueInr: 0, orders: 0, retailRevenueInr: 0 };
        m[field] += valueFn ? valueFn(r) : 1;
        monthly.set(k, m);
      });
      bump(enquiries, 'enquiries');
      bump(quotes, 'quotes');
      bump(quotes.filter((q) => q.status === 'Approved'), 'approvedValueInr', (q) => Number(q.totalEstimatedInr) || 0);
      bump(orders, 'orders');
      bump(orders.filter((o) => o.paymentStatus === 'Paid'), 'retailRevenueInr', (o) => Number(o.totalInr) || 0);
      const rows = [...monthly.values()].sort((a, b) => a.month.localeCompare(b.month));
      const columns = ['month', 'enquiries', 'quotes', 'approvedValueInr', 'orders', 'retailRevenueInr'];
      const lines = [columns.join(','), ...rows.map((r) => columns.map((c) => escapeCsvCell(r[c])).join(','))];
      await recordAudit(request, admin, { action: 'EXPORT_CRM_REPORT', resource: 'Report', details: `Exported ${days}-day sales report` });
      return new Response(`﻿${lines.join('\r\n')}`, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="nutragen-report-${days}d.csv"` } });
    }

    if (crmPath === 'messages' && method === 'GET') {
      const all = await db.messages.find({}, { sort: { createdAt: 1 } });
      const threads = new Map();
      all.forEach((m) => {
        const t = threads.get(m.buyerEmail) || { buyerEmail: m.buyerEmail, buyerName: m.buyerName, companyName: m.companyName, last: null, unread: 0, count: 0 };
        t.last = m; t.count += 1;
        if (m.from === 'buyer' && !m.readByTeam) t.unread += 1;
        if (m.buyerName) t.buyerName = m.buyerName;
        if (m.companyName) t.companyName = m.companyName;
        threads.set(m.buyerEmail, t);
      });
      const list = [...threads.values()].sort((a, b) => toIsoDate(b.last.createdAt).localeCompare(toIsoDate(a.last.createdAt)));
      return NextResponse.json({ threads: list, unread: list.reduce((s, t) => s + t.unread, 0) });
    }
    const crmMessageEmail = crmPath.match(/^messages\/([^/]+)$/)?.[1];
    if (crmMessageEmail && method === 'GET') {
      const email = crmNorm(decodeURIComponent(crmMessageEmail));
      const msgs = await db.messages.find({ buyerEmail: email }, { sort: { createdAt: 1 } });
      for (const m of msgs) {
        if (m.from === 'buyer' && !m.readByTeam) await db.messages.updateById(m._id, { readByTeam: true });
      }
      return NextResponse.json({ messages: msgs.map((m) => ({ ...m, readByTeam: true })) });
    }
    if (crmMessageEmail && method === 'POST') {
      const email = crmNorm(decodeURIComponent(crmMessageEmail));
      const text = cleanPlainText(String(body?.text || '')).slice(0, 2000);
      if (!text) return jsonError('Message cannot be empty');
      const buyer = await db.buyerUsers.findOne({ email });
      if (!buyer) return jsonError('This customer has no buyer-portal account yet', 404);
      const message = await db.messages.create({
        buyerEmail: email, buyerName: buyer.name, companyName: buyer.companyName,
        reference: cleanPlainText(String(body?.reference || '')).slice(0, 40),
        from: 'team', senderName: 'NutraGen Export Desk', text, readByTeam: true, readByBuyer: false,
      });
      return NextResponse.json({ message }, { status: 201 });
    }

    return jsonError('CRM endpoint not found', 404);
  }
  if (path === 'enquiries' && method === 'GET') {
    const denied = roleDenied('export_sales'); if (denied) return denied;
    return NextResponse.json({ enquiries: await db.enquiries.find({}, { sort: { createdAt: -1 } }) });
  }
  if (path === 'quotes' && method === 'GET') {
    const denied = roleDenied('export_sales'); if (denied) return denied;
    return NextResponse.json({ quotes: await db.quotes.find({}, { sort: { createdAt: -1 } }) });
  }
  if (path === 'sample-kits' && method === 'GET') {
    const denied = roleDenied('export_sales'); if (denied) return denied;
    return NextResponse.json({ sampleOrders: await db.sampleOrders.find({}, { sort: { createdAt: -1 } }) });
  }
  if (path === 'custom-blends' && method === 'GET') {
    const denied = roleDenied('export_sales'); if (denied) return denied;
    return NextResponse.json({ customBlends: await db.customBlends.find({}, { sort: { createdAt: -1 } }) });
  }
  if (path === 'plant-tours' && method === 'GET') {
    const denied = roleDenied('export_sales'); if (denied) return denied;
    return NextResponse.json({ plantTours: await db.plantTours.find({}, { sort: { createdAt: -1 } }) });
  }
  if (path === 'products' && method === 'GET') {
    const denied = roleDenied('export_sales'); if (denied) return denied;
    return NextResponse.json({ products: await db.products.find({}, { sort: { name: 1 } }) });
  }
  if (path === 'blogs' && method === 'GET') {
    const denied = roleDenied('seo_editor'); if (denied) return denied;
    return NextResponse.json({ blogs: await db.blogs.find({}, { sort: { createdAt: -1 } }) });
  }
  if (path === 'blog-categories' && method === 'GET') {
    const denied = roleDenied('seo_editor'); if (denied) return denied;
    return NextResponse.json({ categories: await db.blogCategories.find({}, { sort: { name: 1 } }) });
  }
  const enquiryId = path.match(/^enquiries\/([^/]+)$/)?.[1];
  if (enquiryId && method === 'PATCH') {
    const denied = roleDenied('export_sales'); if (denied) return denied;
    const updated = await db.enquiries.updateById(enquiryId, { status: body?.status });
    if (!updated) return jsonError('Enquiry not found', 404);
    return NextResponse.json({ enquiry: updated });
  }
  const quoteId = path.match(/^quotes\/([^/]+)$/)?.[1];
  if (quoteId && method === 'PATCH') {
    const denied = roleDenied('export_sales'); if (denied) return denied;
    const updated = await db.quotes.updateById(quoteId, { status: body?.status });
    if (!updated) return jsonError('Quote not found', 404);
    return NextResponse.json({ quote: updated });
  }
  const sampleId = path.match(/^sample-kits\/([^/]+)$/)?.[1];
  if (sampleId && method === 'PATCH') {
    const denied = roleDenied('export_sales'); if (denied) return denied;
    const updated = await db.sampleOrders.updateById(sampleId, { status: body?.status });
    if (!updated) return jsonError('Sample order not found', 404);
    return NextResponse.json({ sampleOrder: updated });
  }
  const blendId = path.match(/^custom-blends\/([^/]+)$/)?.[1];
  if (blendId && method === 'PATCH') {
    const denied = roleDenied('export_sales'); if (denied) return denied;
    const updated = await db.customBlends.updateById(blendId, { status: body?.status });
    if (!updated) return jsonError('Custom blend not found', 404);
    return NextResponse.json({ customBlend: updated });
  }
  const tourId = path.match(/^plant-tours\/([^/]+)$/)?.[1];
  if (tourId && method === 'PATCH') {
    const denied = roleDenied('export_sales'); if (denied) return denied;
    const updated = await db.plantTours.updateById(tourId, { status: body?.status });
    if (!updated) return jsonError('Plant tour not found', 404);
    return NextResponse.json({ plantTour: updated });
  }
  if (path === 'products' && method === 'POST') {
    const denied = roleDenied('export_sales'); if (denied) return denied;
    const parsed = productSchema.safeParse(body || {});
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || 'Invalid product data');
    const product = await db.products.create({ ...parsed.data, slug: parsed.data.slug || slugify(parsed.data.name) });
    return NextResponse.json({ product }, { status: 201 });
  }
  const productId = path.match(/^products\/([^/]+)$/)?.[1];
  if (productId && method === 'PUT') {
    const denied = roleDenied('export_sales'); if (denied) return denied;
    const parsed = productSchema.safeParse(body || {});
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || 'Invalid product data');
    const product = await db.products.updateById(productId, parsed.data);
    if (!product) return jsonError('Product not found', 404);
    return NextResponse.json({ product });
  }
  if (productId && method === 'DELETE') {
    const denied = roleDenied('export_sales'); if (denied) return denied;
    const deleted = await db.products.deleteById(productId);
    if (!deleted) return jsonError('Product not found', 404);
    return NextResponse.json({ ok: true });
  }
  if (path === 'blogs' && method === 'POST') {
    const denied = roleDenied('seo_editor'); if (denied) return denied;
    const parsed = blogSchema.safeParse(body || {});
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || 'Invalid blog payload');
    const data = parsed.data;
    const blog = await db.blogs.create({
      ...data,
      slug: data.slug || slugify(data.title),
      content: cleanRichContent(data.content),
      readingTime: computeReadingTime(data.content),
      views: 0,
    });
    return NextResponse.json({ blog }, { status: 201 });
  }
  const blogId = path.match(/^blogs\/([^/]+)$/)?.[1];
  if (blogId && method === 'PUT') {
    const denied = roleDenied('seo_editor'); if (denied) return denied;
    const parsed = blogSchema.safeParse(body || {});
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || 'Invalid blog payload');
    const data = parsed.data;
    const blog = await db.blogs.updateById(blogId, {
      ...data,
      slug: data.slug || slugify(data.title),
      content: cleanRichContent(data.content),
      readingTime: computeReadingTime(data.content),
    });
    if (!blog) return jsonError('Article not found', 404);
    return NextResponse.json({ blog });
  }
  if (blogId && method === 'DELETE') {
    const denied = roleDenied('seo_editor'); if (denied) return denied;
    const deleted = await db.blogs.deleteById(blogId);
    if (!deleted) return jsonError('Article not found', 404);
    return NextResponse.json({ ok: true });
  }
  if (path === 'blogs/export.csv' && method === 'GET') {
    const denied = roleDenied('seo_editor'); if (denied) return denied;
    const blogs = await db.blogs.find({}, { sort: { createdAt: -1 } });
    const columns = ['title', 'slug', 'type', 'category', 'status', 'author', 'readingTime', 'metaDescription', 'tags', 'publishDate', 'updatedAt'];
    const lines = [columns.join(',')];
    for (const b of blogs) {
      lines.push(columns.map((c) => escapeCsvCell(c === 'tags' ? (b.tags || []).join('|') : b[c])).join(','));
    }
    await recordAudit(request, admin, { action: 'EXPORT_BLOGS', resource: 'Blog', details: `Exported ${blogs.length} posts` });
    return new Response(`﻿${lines.join('\r\n')}`, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="nutragen-posts.csv"' } });
  }
  if (path === 'blog-categories' && method === 'POST') {
    const denied = roleDenied('seo_editor'); if (denied) return denied;
    const parsed = blogCategorySchema.safeParse(body || {});
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || 'Invalid category name');
    const name = parsed.data.name;
    const slug = slugify(name);
    const dup = await db.blogCategories.findOne({ name });
    if (dup) return jsonError('A category with this name already exists', 409);
    const created = await db.blogCategories.create({ name, slug });
    await recordAudit(request, admin, { action: 'CREATE_BLOG_CATEGORY', resource: 'BlogCategory', resourceId: created._id, details: `Created category "${name}"` });
    return NextResponse.json({ category: created }, { status: 201 });
  }
  const blogCategoryId = path.match(/^blog-categories\/([^/]+)$/)?.[1];
  if (blogCategoryId && method === 'DELETE') {
    const denied = roleDenied('seo_editor'); if (denied) return denied;
    const category = await db.blogCategories.findById(blogCategoryId);
    if (!category) return jsonError('Category not found', 404);
    const inUse = await db.blogs.findOne({ category: category.name });
    if (inUse) return jsonError('Move or delete posts in this category first', 409);
    await db.blogCategories.deleteById(blogCategoryId);
    await recordAudit(request, admin, { action: 'DELETE_BLOG_CATEGORY', resource: 'BlogCategory', resourceId: blogCategoryId, details: `Deleted category "${category.name}"` });
    return NextResponse.json({ ok: true });
  }
  if (path === 'upload' && method === 'POST') {
    const denied = roleDenied('seo_editor', 'export_sales'); if (denied) return denied;
    const formData = await request.formData().catch(() => null);
    const file = formData?.get('image');
    if (!file || typeof file.arrayBuffer !== 'function') return jsonError('No image file provided');
    if (!ALLOWED_UPLOAD_MIME.has(file.type)) return jsonError('Only JPG, PNG, and WEBP images up to 3MB are allowed.');
    if (file.size > 3 * 1024 * 1024) return jsonError('Only JPG, PNG, and WEBP images up to 3MB are allowed.');
    const buffer = Buffer.from(await file.arrayBuffer());
    if (!isValidSafeUploadedImageBuffer(buffer)) return jsonError('Rejected: file failed magic-byte or embedded payload security scan.');

    const ext = ALLOWED_UPLOAD_MIME.get(file.type) || '.jpg';
    const filename = `nz-${crypto.randomBytes(12).toString('hex')}${ext}`;
    let url = `${env.apiPublicUrl}/uploads/${filename}`;
    if (process.env.CLOUDINARY_URL) {
      try {
        url = await uploadBufferToCloudinary(buffer, filename);
      } catch (err) {
        console.error('[Upload] Cloudinary failed:', err.message);
        return jsonError('Image storage is temporarily unavailable. Please try again.', 502);
      }
    } else {
      ensureDirSafe(UPLOAD_DIR);
      fs.writeFileSync(path.join(UPLOAD_DIR, filename), buffer);
    }
    await recordAudit(request, admin, { action: 'UPLOAD_IMAGE', resource: 'Media', details: `Uploaded ${filename}` });
    return NextResponse.json({ url, filename }, { status: 201 });
  }
  if (path === 'orders' && method === 'GET') {
    const denied = roleDenied('export_sales'); if (denied) return denied;
    return NextResponse.json({ orders: await db.orders.find({}, { sort: { createdAt: -1 } }) });
  }
  const orderDeleteId = path.match(/^orders\/([^/]+)$/)?.[1];
  if (orderDeleteId && method === 'DELETE') {
    const denied = roleDenied('super_admin'); if (denied) return denied;
    const deleted = await db.orders.deleteById(orderDeleteId);
    if (!deleted) return jsonError('Order not found', 404);
    await recordAudit(request, admin, { action: 'DELETE_ORDER', resource: 'Order', resourceId: orderDeleteId, details: `Deleted order ${deleted.orderCode}` });
    return NextResponse.json({ ok: true });
  }
  if (orderDeleteId && method === 'PATCH') {
    const denied = roleDenied('export_sales'); if (denied) return denied;
    const allowedOrderStatus = ['Placed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
    const updates = {};
    if (body?.status !== undefined) {
      const status = String(body.status);
      if (!allowedOrderStatus.includes(status)) return jsonError(`Status must be one of: ${allowedOrderStatus.join(', ')}`);
      updates.status = status;
    }
    if (body?.trackingNumber !== undefined) updates.trackingNumber = String(body.trackingNumber).trim().slice(0, 60);
    if (!Object.keys(updates).length) return jsonError('Nothing to update');
    const updated = await db.orders.updateById(orderDeleteId, updates);
    if (!updated) return jsonError('Order not found', 404);
    await recordAudit(request, admin, { action: 'UPDATE_ORDER_STATUS', resource: 'Order', resourceId: orderDeleteId, details: `Order ${updated.orderCode} -> ${Object.entries(updates).map(([k, v]) => `${k}=${v}`).join(', ')}` });
    return NextResponse.json({ order: updated });
  }
  if (path === 'settings/password' && method === 'PUT') {
    const parsed = changePasswordSchema.safeParse(body || {});
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || 'Invalid password payload');
    const record = await db.adminUsers.findById(admin.id);
    if (!record) return jsonError('Admin user not found', 404);
    if (!(await bcrypt.compare(parsed.data.currentPassword, record.passwordHash))) return jsonError('Current password is incorrect', 401);
    const updated = await db.adminUsers.updateById(record._id, { passwordHash: await bcrypt.hash(parsed.data.newPassword, 12), tokenVersion: (record.tokenVersion || 0) + 1 });
    const token = signAdminToken(updated);
    const response = NextResponse.json({ message: 'Password updated successfully.', token });
    setAuthCookie(response, 'nz_admin_token', token);
    await recordAudit(request, admin, { action: 'CHANGE_ADMIN_PASSWORD', resource: 'AdminUser', resourceId: record._id, details: 'Password rotated and prior sessions invalidated' });
    return response;
  }
  if (path === 'mfa/setup' && method === 'POST') {
    const record = await db.adminUsers.findById(admin.id); if (!record) return jsonError('Admin user not found', 404);
    const secret = generateBase32Secret(20);
    await db.adminUsers.updateById(record._id, { mfaSecret: secret, mfaEnabled: false });
    return NextResponse.json({ secret, otpauthUrl: buildOtpAuthUri({ accountEmail: record.email, secret }) });
  }
  if (path === 'mfa/verify-enable' && method === 'POST') {
    const record = await db.adminUsers.findById(admin.id);
    if (!record?.mfaSecret) return jsonError('Generate MFA setup secret first');
    if (!verifyTotpCode(record.mfaSecret, body?.code)) return jsonError('Invalid 6-digit verification code');
    await db.adminUsers.updateById(record._id, { mfaEnabled: true });
    await recordAudit(request, admin, { action: 'ENABLE_ADMIN_MFA', resource: 'AdminUser', resourceId: record._id, details: 'Enabled RFC 6238 TOTP MFA' });
    return NextResponse.json({ ok: true, mfaEnabled: true });
  }
  if (path === 'mfa/disable' && method === 'POST') {
    const record = await db.adminUsers.findById(admin.id); if (!record) return jsonError('Admin user not found', 404);
    if (!(await bcrypt.compare(String(body?.currentPassword || ''), record.passwordHash))) return jsonError('Current password verification required to disable MFA', 401);
    await db.adminUsers.updateById(record._id, { mfaEnabled: false, mfaSecret: '' });
    await recordAudit(request, admin, { action: 'DISABLE_ADMIN_MFA', resource: 'AdminUser', resourceId: record._id, details: 'Disabled MFA after password confirmation' });
    return NextResponse.json({ ok: true, mfaEnabled: false });
  }
  if (path === 'seo' && method === 'GET') {
    const denied = roleDenied('seo_editor'); if (denied) return denied;
    return NextResponse.json({ seo: await db.seoSettings.findOne({ key: 'global' }) });
  }
  if (path === 'seo' && method === 'PUT') {
    const denied = roleDenied('seo_editor'); if (denied) return denied;
    const parsed = seoSettingsSchema.safeParse(body || {});
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || 'Invalid SEO settings');
    const existing = await db.seoSettings.findOne({ key: 'global' });
    if (!existing) return jsonError('Settings not initialized', 404);
    const seo = await db.seoSettings.updateById(existing._id, parsed.data);
    await recordAudit(request, admin, { action: 'UPDATE_SEO_SETTINGS', resource: 'SeoSettings', resourceId: existing._id, details: 'Updated global SEO settings' });
    return NextResponse.json({ seo });
  }
  if (path === 'settings/contact' && method === 'PUT') {
    const denied = roleDenied('super_admin'); if (denied) return denied;
    const parsed = contactSettingsSchema.safeParse(body || {});
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || 'Invalid contact settings');
    const existing = await db.seoSettings.findOne({ key: 'global' });
    if (!existing) return jsonError('Settings not initialized', 404);
    const seo = await db.seoSettings.updateById(existing._id, parsed.data);
    await recordAudit(request, admin, { action: 'UPDATE_CONTACT_INFO', resource: 'SeoSettings', resourceId: existing._id, details: 'Updated company contact information' });
    return NextResponse.json({ seo });
  }
  return jsonError('Admin endpoint not found', 404);
}

export async function GET(request, { params }) { return dispatch(request, (await params).segments || []); }
export async function POST(request, { params }) { return dispatch(request, (await params).segments || []); }
export async function PUT(request, { params }) { return dispatch(request, (await params).segments || []); }
export async function PATCH(request, { params }) { return dispatch(request, (await params).segments || []); }
export async function DELETE(request, { params }) { return dispatch(request, (await params).segments || []); }
