import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { authRateLimit, clearLoginFailures, isAccountLocked, recordLoginFailure, tooManyRequests } from '@/lib/middleware/security';
import { clearAuthCookie, normalizeRole, requireAdmin, requireRole, resolveAdminFromRequest, setAuthCookie, signAdminMfaChallenge, signAdminToken, verifyAdminMfaChallenge } from '@/lib/middleware/auth';
import { buildOtpAuthUri, generateBase32Secret, verifyTotpCode } from '@/lib/utils/totp';
import { recordAudit } from '@/lib/middleware/audit';
import { adminEventBus } from '@/lib/services/eventBus';
import { blogCategorySchema, blogSchema, changePasswordSchema, contactSettingsSchema, createTeamUserSchema, loginSchema, productSchema, seoSettingsSchema } from '@/lib/validators/schemas';
import { cleanRichContent, computeReadingTime, escapeCsvCell, slugify } from '@/lib/utils/sanitize';
import { env } from '@/lib/config/env';

const jsonError = (message, status = 400) => NextResponse.json({ error: message }, { status });
const readBody = async (request) => request.json().catch(() => null);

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
  const body = ['POST', 'PUT', 'PATCH'].includes(method) ? await readBody(request) : null;
  if (['POST', 'PUT', 'PATCH'].includes(method) && body === null) return jsonError('Invalid JSON body');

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
    const bucket = (rows) => days.map((day) => rows.filter((row) => String(row.createdAt || '').slice(0, 10) === day).length);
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
  if (path === 'crm/messages' && method === 'GET') {
    const denied = roleDenied('export_sales'); if (denied) return denied;
    const messages = await db.messages.find({ readByTeam: false });
    return NextResponse.json({ unread: messages.length });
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
