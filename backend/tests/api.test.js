import './setup-env.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import { createApp } from '../src/app.js';
import { connectDatabase } from '../src/db/repository.js';
import { seedDatabase } from '../src/seed/seedData.js';
import { env } from '../src/config/env.js';

let server;
let baseUrl;
let adminToken;
let firstProductId;
let firstProductSlug;
let createdQuoteCode;

test.before(async () => {
  await connectDatabase();
  await seedDatabase();
  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /api/products returns 12 organic products & TDS PDF streams properly', async () => {
  const res = await fetch(`${baseUrl}/api/products`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.products.length >= 12, true);
  firstProductId = data.products[0]._id;
  firstProductSlug = data.products[0].slug;

  const pdfRes = await fetch(`${baseUrl}/api/products/${firstProductSlug}/tds.pdf`);
  assert.equal(pdfRes.status, 200);
  assert.match(pdfRes.headers.get('content-type') || '', /application\/pdf/);
  const buf = await pdfRes.arrayBuffer();
  assert.equal(buf.byteLength > 500, true);
});

test('GET /api/fx-rates and compliance PDF dossiers work properly', async () => {
  const fxRes = await fetch(`${baseUrl}/api/fx-rates`);
  assert.equal(fxRes.status, 200);
  const fx = await fxRes.json();
  assert.equal(typeof fx.rates.USD, 'number');

  const compRes = await fetch(`${baseUrl}/api/compliance/eu-uk-traces/sample.pdf`);
  assert.equal(compRes.status, 200);
  assert.match(compRes.headers.get('content-type') || '', /application\/pdf/);
});

test('GET /api/blogs returns 6 seeded SEO blogs and /api/blogs/:slug increments views', async () => {
  const res = await fetch(`${baseUrl}/api/blogs`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.blogs.length >= 6, true);

  const slug = data.blogs[0].slug;
  const initialViews = data.blogs[0].views;
  const detailRes = await fetch(`${baseUrl}/api/blogs/${slug}`);
  assert.equal(detailRes.status, 200);
  const detail = await detailRes.json();
  assert.equal(detail.blog.views, initialViews + 1);
  assert.equal(Array.isArray(detail.related), true);
});

test('GET /api/traceability/NZ-2026-1124 returns PASSED batch record', async () => {
  const res = await fetch(`${baseUrl}/api/traceability/NZ-2026-1124`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.batch.qcStatus, 'PASSED');
});

test('GET /sitemap.xml and /robots.txt return valid hreflang SEO outputs', async () => {
  const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`);
  assert.equal(sitemapRes.status, 200);
  const xml = await sitemapRes.text();
  assert.match(xml, /<urlset/);
  assert.match(xml, /hreflang="de"/);
  assert.match(xml, /\/products<\/loc>/);
  assert.match(xml, /\/bulk-quote<\/loc>/);
  assert.match(xml, /organic-moringa-powder-export-guide/);

  const robotsRes = await fetch(`${baseUrl}/robots.txt`);
  assert.equal(robotsRes.status, 200);
  const txt = await robotsRes.text();
  assert.match(txt, /Disallow: \/admin/);
});

test('POST /api/enquiry & /api/sample-kit validate input and strip XSS', async () => {
  const badRes = await fetch(`${baseUrl}/api/enquiry`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'A' }),
  });
  assert.equal(badRes.status, 400);

  const res = await fetch(`${baseUrl}/api/enquiry`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: '<script>alert(1)</script>Rohan Mehta',
      companyName: 'BioNutra GmbH',
      phone: '+49 170 1234567',
      email: 'rohan@bionutra.example',
      productInterest: 'Organic Moringa Leaf Powder',
      quantity: '500 kg',
      message: 'Need EU TRACES TC and COA',
    }),
  });
  assert.equal(res.status, 201);
  const data = await res.json();
  assert.match(data.enquiryCode, /^NZ-\d+/);
  assert.equal(data.enquiry.name, 'Rohan Mehta');

  const sampleRes = await fetch(`${baseUrl}/api/sample-kit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      companyName: 'TerraPulse Greens',
      contactName: 'Marcus Vance',
      email: 'marcus@terrapulse.example',
      phone: '+1 512 555 0142',
      country: 'United States',
      shippingAddress: '400 Congress Ave, Austin TX 78701',
      selectedProducts: ['Organic Moringa Leaf Powder', 'Organic Ashwagandha Root Powder'],
    }),
  });
  assert.equal(sampleRes.status, 201);
  const sampleData = await sampleRes.json();
  assert.match(sampleData.sampleCode, /^NZS-\d+/);
});

test('POST /api/quote locks FX currency & streams Proforma PDF with email check', async () => {
  const res = await fetch(`${baseUrl}/api/quote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      companyName: 'Global Supplement Corp',
      contactName: 'Anita Nair',
      email: 'anita@globalsupp.example',
      phone: '+1 212 555 0199',
      destination: 'Export',
      incoterm: 'FOB Nhava Sheva',
      packaging: '25kg Bulk',
      currency: 'USD',
      items: [{ productId: firstProductId, quantityKg: 100 }],
    }),
  });
  assert.equal(res.status, 201);
  const data = await res.json();
  assert.match(data.quoteCode, /^NZQ-\d+/);
  createdQuoteCode = data.quoteCode;
  assert.equal(data.quote.currency, 'USD');

  const badPdf = await fetch(`${baseUrl}/api/quotes/${createdQuoteCode}/proforma.pdf?email=wrong@example.com`);
  assert.equal(badPdf.status, 404);

  const okPdf = await fetch(
    `${baseUrl}/api/quotes/${createdQuoteCode}/proforma.pdf?email=anita@globalsupp.example`
  );
  assert.equal(okPdf.status, 200);
  assert.match(okPdf.headers.get('content-type') || '', /application\/pdf/);
});

test('Admin routes block unauthenticated requests and enforce RBAC', async () => {
  const unauth = await fetch(`${baseUrl}/api/admin/enquiries`);
  assert.equal(unauth.status, 401);

  const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: env.adminEmail,
      password: env.adminPassword,
    }),
  });
  assert.equal(loginRes.status, 200);
  const loginData = await loginRes.json();
  adminToken = loginData.token;
  assert.equal(Boolean(adminToken), true);

  const sampleList = await fetch(`${baseUrl}/api/admin/sample-kits`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(sampleList.status, 200);

  // Create an seo_editor user and verify role isolation
  const editorEmail = `seo-${crypto.randomBytes(3).toString('hex')}@neutrazineagrotec.com`;
  const createUserRes = await fetch(`${baseUrl}/api/admin/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      name: 'SEO Editor',
      email: editorEmail,
      password: 'EditorStrongPassword123',
      role: 'seo_editor',
    }),
  });
  assert.equal(createUserRes.status, 201);

  const editorLogin = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: editorEmail, password: 'EditorStrongPassword123' }),
  });
  const editorData = await editorLogin.json();
  assert.equal(editorLogin.status, 200);

  // seo_editor cannot view enquiries (403) but can view blogs (200)
  const forbiddenEnq = await fetch(`${baseUrl}/api/admin/enquiries`, {
    headers: { Authorization: `Bearer ${editorData.token}` },
  });
  assert.equal(forbiddenEnq.status, 403);

  const allowedBlogs = await fetch(`${baseUrl}/api/admin/blogs`, {
    headers: { Authorization: `Bearer ${editorData.token}` },
  });
  assert.equal(allowedBlogs.status, 200);
});

test('Duty rates, Custom Blend OEM API, Buyer Portal & Magic-Byte upload check work', async () => {
  const dutyRes = await fetch(`${baseUrl}/api/duty-rates`);
  assert.equal(dutyRes.status, 200);
  const dutyData = await dutyRes.json();
  assert.equal(dutyData.profiles.USA.botanicalDutyPct, 0);

  // Reject blend not summing to 100%
  const badBlend = await fetch(`${baseUrl}/api/custom-blend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      companyName: 'BlendTest Corp',
      contactName: 'Buyer One',
      email: 'buyer@blendtest.example',
      phone: '+1 415 555 0100',
      components: [
        { productName: 'Organic Moringa Leaf Powder', percentage: 40 },
        { productName: 'Organic Ashwagandha Root Powder', percentage: 40 },
      ],
      format: 'Fine Powder Blend (100 Mesh)',
      packaging: '500g OEM Pouch',
      quantityKg: 100,
    }),
  });
  assert.equal(badBlend.status, 400);

  const buyerEmail = `buyer-${crypto.randomBytes(3).toString('hex')}@importer.example`;
  const okBlend = await fetch(`${baseUrl}/api/custom-blend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      companyName: 'BlendTest Corp',
      contactName: 'Buyer One',
      email: buyerEmail,
      phone: '+1 415 555 0100',
      components: [
        { productName: 'Organic Moringa Leaf Powder', percentage: 60 },
        { productName: 'Organic Ashwagandha Root Powder', percentage: 40 },
      ],
      format: 'Fine Powder Blend (100 Mesh)',
      packaging: '500g OEM Pouch',
      quantityKg: 100,
    }),
  });
  assert.equal(okBlend.status, 201);
  const okBlendData = await okBlend.json();
  assert.match(okBlendData.blendCode, /^NZB-\d+/);

  // Buyer Portal register + orders sync
  const regRes = await fetch(`${baseUrl}/api/buyer/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Buyer One',
      companyName: 'BlendTest Corp',
      email: buyerEmail,
      phone: '+1 415 555 0100',
      country: 'United States',
      password: 'BuyerPassword123',
    }),
  });
  assert.equal(regRes.status, 201);
  const regData = await regRes.json();

  const ordersRes = await fetch(`${baseUrl}/api/buyer/orders`, {
    headers: { Authorization: `Bearer ${regData.token}` },
  });
  assert.equal(ordersRes.status, 200);
  const ordersData = await ordersRes.json();
  assert.equal(ordersData.customBlends.length, 1);

  // Admin custom-blends list & spoofed image upload rejection
  const adminBlends = await fetch(`${baseUrl}/api/admin/custom-blends`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(adminBlends.status, 200);

  const fd = new FormData();
  fd.append('image', new Blob(['not-a-real-jpeg'], { type: 'image/jpeg' }), 'fake.jpg');
  const uploadRes = await fetch(`${baseUrl}/api/admin/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: fd,
  });
  assert.equal(uploadRes.status, 400);

  // Localized German TDS PDF & Negotiated Buyer Contract Discount
  const dePdf = await fetch(`${baseUrl}/api/products/${firstProductSlug}/tds.pdf?lang=de`);
  assert.equal(dePdf.status, 200);
  assert.match(dePdf.headers.get('content-type') || '', /application\/pdf/);

  const buyersListRes = await fetch(`${baseUrl}/api/admin/buyers`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(buyersListRes.status, 200);
  const buyersListData = await buyersListRes.json();
  const targetBuyer = buyersListData.buyers.find((b) => b.email === buyerEmail);
  assert.ok(targetBuyer);

  const discountRes = await fetch(`${baseUrl}/api/admin/buyers/${targetBuyer._id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ contractDiscountPct: 10 }),
  });
  assert.equal(discountRes.status, 200);

  const contractQuoteRes = await fetch(`${baseUrl}/api/quote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      companyName: 'BlendTest Corp',
      contactName: 'Buyer One',
      email: buyerEmail,
      phone: '+1 415 555 0100',
      destination: 'Export',
      incoterm: 'FOB Nhava Sheva',
      packaging: '25kg Bulk',
      currency: 'USD',
      items: [{ productId: firstProductId, quantityKg: 100 }],
    }),
  });
  assert.equal(contractQuoteRes.status, 201);
  const contractQuote = await contractQuoteRes.json();
  assert.equal(contractQuote.quote.contractDiscountPct, 10);

  // Sample Kit Checkout & Plant Tour Booking + Cookie Auth Verification
  const sampleRes2 = await fetch(`${baseUrl}/api/sample-kit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      companyName: 'EuroBio GmbH',
      contactName: 'Klaus Weber',
      email: 'klaus@eurobio.example',
      phone: '+49 170 9876543',
      country: 'Germany',
      shippingAddress: 'Friedrichstrasse 10, Berlin',
      selectedProducts: ['Organic Moringa Leaf Powder', 'Organic Safed Musli Powder'],
    }),
  });
  assert.equal(sampleRes2.status, 201);
  const sample2 = await sampleRes2.json();

  const checkoutRes = await fetch(`${baseUrl}/api/sample-kit/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sampleCode: sample2.sampleCode }),
  });
  assert.equal(checkoutRes.status, 200);
  const checkoutData = await checkoutRes.json();
  assert.equal(checkoutData.paymentStatus, 'Paid');
  assert.match(checkoutData.trackingNumber, /^DHL-NZ-\d+/);

  const tourRes = await fetch(`${baseUrl}/api/plant-tour`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      companyName: 'EuroBio GmbH',
      contactName: 'Klaus Weber',
      email: 'klaus@eurobio.example',
      phone: '+49 170 9876543',
      preferredDate: '2026-12-15',
      preferredSlot: '02:30 PM – 04:00 PM IST',
    }),
  });
  assert.equal(tourRes.status, 201);
  const tourData = await tourRes.json();
  assert.match(tourData.tourCode, /^NZT-\d+/);

  const toursAdmin = await fetch(`${baseUrl}/api/admin/plant-tours`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(toursAdmin.status, 200);
  const toursList = await toursAdmin.json();
  assert.equal(toursList.plantTours.length >= 1, true);
});

test('LLMS.txt, Bing Verification, SSRF Protection, CSRF, BOLA/IDOR & TOTP MFA work', async () => {
  // 1. /llms.txt check
  const llmsRes = await fetch(`${baseUrl}/llms.txt`);
  assert.equal(llmsRes.status, 200);
  const llmsText = await llmsRes.text();
  assert.match(llmsText, /Neutrazine Agrotec Private Limited/);
  assert.match(llmsText, /\/products\//);

  // 2. SSRF block check on Admin SEO & Blog URLs
  const ssrfRes = await fetch(`${baseUrl}/api/admin/seo`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      siteTitle: 'Neutrazine Agrotec Pvt Ltd',
      siteDescription: 'Organic Botanicals Exporter from India',
      defaultOgImage: 'http://169.254.169.254/latest/meta-data/',
      robotsTxt: 'User-agent: *\nAllow: /',
    }),
  });
  assert.equal(ssrfRes.status, 400);

  // 3. Double-Submit CSRF protection for Cookie sessions
  const buyer1Email = `bola1-${crypto.randomBytes(3).toString('hex')}@importer.example`;
  const buyer2Email = `bola2-${crypto.randomBytes(3).toString('hex')}@competitor.example`;
  const r1 = await fetch(`${baseUrl}/api/buyer/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Buyer One',
      companyName: 'Importer A',
      email: buyer1Email,
      phone: '+1 415 555 0101',
      country: 'USA',
      password: 'Buyer1StrongPass123',
    }),
  });
  const b1 = await r1.json();
  const r2 = await fetch(`${baseUrl}/api/buyer/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Buyer Two',
      companyName: 'Competitor B',
      email: buyer2Email,
      phone: '+44 20 7946 0102',
      country: 'UK',
      password: 'Buyer2StrongPass123',
    }),
  });
  const b2 = await r2.json();

  const qRes = await fetch(`${baseUrl}/api/quote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      companyName: 'Importer A',
      contactName: 'Buyer One',
      email: buyer1Email,
      phone: '+1 415 555 0101',
      destination: 'Export',
      incoterm: 'FOB Nhava Sheva',
      packaging: '25kg Bulk',
      currency: 'USD',
      items: [{ productId: firstProductId, quantityKg: 100 }],
    }),
  });
  const qData = await qRes.json();

  // 4. BOLA / IDOR Check: Buyer Two must get 403 accessing Buyer One's quote ID
  const idorAttempt = await fetch(`${baseUrl}/api/buyer/quotes/${qData.quote._id}`, {
    headers: { Authorization: `Bearer ${b2.token}` },
  });
  assert.equal(idorAttempt.status, 403);

  const ownerAllowed = await fetch(`${baseUrl}/api/buyer/quotes/${qData.quote._id}`, {
    headers: { Authorization: `Bearer ${b1.token}` },
  });
  assert.equal(ownerAllowed.status, 200);

  // Cookie CSRF test: cookie-only mutation without X-CSRF-Token returns 403
  const csrfFetch = await fetch(`${baseUrl}/api/csrf-token`);
  assert.equal(csrfFetch.status, 200);
  const csrfData = await csrfFetch.json();
  const cookieOnlyFail = await fetch(`${baseUrl}/api/buyer/logout`, {
    method: 'POST',
    headers: {
      Cookie: `nz_buyer_token=${b1.token}; nz_csrf_token=${csrfData.csrfToken}`,
    },
  });
  assert.equal(cookieOnlyFail.status, 403);

  const cookieWithCsrfOk = await fetch(`${baseUrl}/api/buyer/logout`, {
    method: 'POST',
    headers: {
      Cookie: `nz_buyer_token=${b1.token}; nz_csrf_token=${csrfData.csrfToken}`,
      'X-CSRF-Token': csrfData.csrfToken,
    },
  });
  assert.equal(cookieWithCsrfOk.status, 200);

  // 5. Admin TOTP MFA Setup + Login Challenge Flow
  const { generateTotpToken } = await import('../src/utils/totp.js');
  const setupMfa = await fetch(`${baseUrl}/api/admin/mfa/setup`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(setupMfa.status, 200);
  const mfaSetupData = await setupMfa.json();
  assert.ok(mfaSetupData.secret);

  const totpCode = generateTotpToken(mfaSetupData.secret);
  const enableMfa = await fetch(`${baseUrl}/api/admin/mfa/verify-enable`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ code: totpCode }),
  });
  assert.equal(enableMfa.status, 200);

  const loginStep1 = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: process.env.ADMIN_EMAIL || 'admin@neutrazineagrotec.com',
      password: process.env.ADMIN_PASSWORD,
    }),
  });
  const step1Data = await loginStep1.json();
  assert.equal(loginStep1.status, 200);
  assert.equal(step1Data.mfaRequired, true);

  const loginStep2 = await fetch(`${baseUrl}/api/admin/login/mfa`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mfaChallengeToken: step1Data.mfaChallengeToken,
      code: generateTotpToken(mfaSetupData.secret),
    }),
  });
  assert.equal(loginStep2.status, 200);
  const step2Data = await loginStep2.json();
  assert.ok(step2Data.token);

  // Restore MFA off on seeded test admin so test DB remains usable cleanly
  await fetch(`${baseUrl}/api/admin/mfa/disable`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${step2Data.token}` },
    body: JSON.stringify({
      currentPassword: process.env.ADMIN_PASSWORD,
    }),
  });
});

test('GET /api/health reports storage and launch-readiness flags without leaking secrets', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.ok, true);
  assert.equal(typeof data.persistent, 'boolean');
  assert.equal(typeof data.checks.email, 'boolean');
  assert.equal(JSON.stringify(data).includes('mongodb'), false);
});

test('GET /api/categories lists all 8 categories with product counts', async () => {
  const res = await fetch(`${baseUrl}/api/categories`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.categories.length, 8);
  assert.equal(data.categories.every((c) => typeof c.productCount === 'number'), true);
});

test('Sitemap includes category and legal pages', async () => {
  const res = await fetch(`${baseUrl}/sitemap.xml`);
  const xml = await res.text();
  assert.equal(xml.includes('/category/'), true);
  assert.equal(xml.includes('/privacy'), true);
});

test('Catalogue download is gated: needs a lead request and a valid token', async () => {
  const blocked = await fetch(`${baseUrl}/api/resources/catalogue.pdf`);
  assert.equal(blocked.status, 403);

  const bad = await fetch(`${baseUrl}/api/resources/request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'A', email: 'nope' }),
  });
  assert.equal(bad.status, 400);

  const ok = await fetch(`${baseUrl}/api/resources/request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Test Buyer', companyName: 'Test Foods GmbH', email: 'buyer@example.com' }),
  });
  assert.equal(ok.status, 201);
  const { downloadUrl } = await ok.json();
  const pdf = await fetch(`${baseUrl}${downloadUrl}`);
  assert.equal(pdf.status, 200);
  assert.equal(pdf.headers.get('content-type'), 'application/pdf');
  const buf = Buffer.from(await pdf.arrayBuffer());
  assert.equal(buf.subarray(0, 4).toString(), '%PDF');
});

test('CRM follow-up fields, order tracking and backup work for admins', async () => {
  const login = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: env.adminEmail, password: env.adminPassword }),
  });
  assert.equal(login.status, 200);
  const { token } = await login.json();
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  const lead = await (await fetch(`${baseUrl}/api/enquiry`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'CRM Tester', companyName: 'CRM Foods', phone: '+49 123 4567', email: 'crm@example.com', productInterest: 'Moringa', quantity: '100 kg', message: 'test' }),
  })).json();
  const enquiryId = lead.enquiry._id;
  const patched = await fetch(`${baseUrl}/api/admin/enquiries/${enquiryId}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ assignedTo: 'Priya', followUpAt: '2027-01-15', adminNote: 'Call after lab report' }),
  });
  assert.equal(patched.status, 200);
  assert.equal((await patched.json()).enquiry.assignedTo, 'Priya');

  const backup = await fetch(`${baseUrl}/api/admin/backup`, { headers });
  assert.equal(backup.status, 200);
  const dump = await backup.json();
  assert.equal(Array.isArray(dump.products), true);
  assert.equal(JSON.stringify(dump).includes('passwordHash'), false);

  const badStage = await fetch(`${baseUrl}/api/admin/quotes/none/fulfilment`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({ stage: 'Teleported' }),
  });
  assert.equal(badStage.status, 400);
});
