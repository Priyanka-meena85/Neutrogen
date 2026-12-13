import { CATEGORIES } from '../data/categories.js';
import { Router } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { db, getActiveDbMode, getDbDegradedReason } from '../db/repository.js';
import { env } from '../config/env.js';
import { submissionRateLimiter, verifyTurnstileIfEnabled } from '../middleware/security.js';
import {
  enquirySchema,
  quoteSchema,
  sampleKitSchema,
  customBlendSchema,
  plantTourSchema,
  orderSchema,
} from '../validators/schemas.js';
import { packGrams, retailPriceInr } from '../utils/retailPricing.js';
import { getFxRates } from '../services/fxService.js';
import {
  generateProformaPdfBuffer,
  streamCatalogPdf,
  streamCompliancePdf,
  streamProformaPdf,
  streamTdsPdf,
} from '../services/pdfService.js';
import { dispatchExportNotification } from '../services/notifyService.js';
import { emitAdminEvent } from '../services/eventBus.js';

const router = Router();

function isBlogLive(blog) {
  if (blog.status !== 'Published') return false;
  if (blog.scheduleDate) {
    return new Date(blog.scheduleDate) <= new Date();
  }
  return true;
}

function generateCode(prefix) {
  const num = crypto.randomInt(1000, 9999);
  return `${prefix}-${num}`;
}

const PACKAGING_MULTIPLIER = {
  '200g': 1.18,
  '500g': 1.12,
  '1kg': 1.06,
  '5kg': 1.02,
  '25kg Bulk': 1.0,
};

const COMPLIANCE_DOCS = [
  {
    id: 'usda-fda-fsvp',
    region: 'USA (USDA NOP & FDA)',
    title: 'USDA Organic & FDA FSVP Export Dossier',
    standard: 'USDA NOP 7 CFR Part 205 • FDA 21 CFR Part 1',
    summary:
      'Complete documentation kit supporting US dietary supplement, functional beverage, and organic food importers under FDA Foreign Supplier Verification Program (FSVP) rules.',
    checklist: [
      'USDA NOP Organic Transaction Certificate & Scope Summary',
      'FDA Food Facility Registration & Prior Notice Readiness',
      'ICP-MS Heavy Metals COA (USP <232>/<233> & Prop 65 Benchmarked)',
      'Botanical Identity (HPLC / HPTLC) & Leaf-Free Ashwagandha Root Assay',
      'Allergen-Free, Non-GMO & Non-Irradiated Declarations',
    ],
  },
  {
    id: 'eu-uk-traces',
    region: 'EU & UK (TRACES / EFSA)',
    title: 'EU Organic TRACES TC & EtO-Free Compliance Pack',
    standard: 'Regulation (EU) 2018/848 • EFSA MRL & EtO Standards',
    summary:
      'Designed for European Union and UK nutraceutical & organic spice importers requiring strict Ethylene Oxide (EtO) zero-tolerance and multi-residue pesticide screening.',
    checklist: [
      'EU TRACES Electronic Transaction Certificate (TC) per Export Lot',
      'Validated Superheated Steam Sterilization (100% EtO-Free Lab Verified)',
      '500+ Pesticide Multi-Residue Screening (LC-MS/MS & GC-MS/MS)',
      'Aflatoxins (B1, B2, G1, G2) & Ochratoxin A Absence Report',
      'European Pharmacopoeia (Ph.Eur.) Microbiological Compliance',
    ],
  },
  {
    id: 'gcc-halal',
    region: 'GCC / Middle East',
    title: 'GCC Halal & Bilingual Export Compliance Kit',
    standard: 'GSO 2055-1 Halal • ESMA / SFDA Import Readiness',
    summary:
      'Audit-ready export pack for UAE, Saudi Arabia, Qatar, and Oman wellness brands, tea blenders, and foodservice distributors.',
    checklist: [
      'Recognized Halal Certification for Botanical & Dehydrated Processing',
      '18–24 Month Ambient Shelf-Life Stability & Nitrogen Barrier Packing',
      'Bilingual English / Arabic Outer Carton Label Template Support',
      'Chamber of Commerce Legalized Certificate of Origin (COO)',
    ],
  },
  {
    id: 'india-apeda-fssai',
    region: 'India Origin (APEDA / FSSAI)',
    title: 'Indian Regulatory & Phytosanitary Clearance Pack',
    standard: 'FSSAI Central Export • NPOP • APEDA & Spices Board',
    summary:
      'Mandatory Indian statutory origin documentation enabling seamless Nhava Sheva sea port and Mumbai air cargo export clearance.',
    checklist: [
      'FSSAI Central Manufacturing & Export License',
      'NPOP India Organic Scope Certificate (APEDA Accredited CB)',
      'Plant Quarantine Phytosanitary Certificate per Consignment',
      'ISPM-15 Heat-Treated Export Palletization Compliance',
    ],
  },
];

router.get('/health', (_req, res) => {
  const storage = getActiveDbMode();
  const degradedReason = getDbDegradedReason();
  const persistent = storage === 'mongodb' || !env.isServerless;
  // Booleans only: a safe launch-readiness probe that never leaks secrets.
  res.json({
    ok: true,
    service: 'neutrazine-agrotec-api',
    timestamp: new Date().toISOString(),
    storage,
    persistent,
    degraded: Boolean(degradedReason),
    ...(degradedReason ? { degradedReason } : {}),
    checks: {
      database: persistent,
      jwtSecret: Boolean(process.env.JWT_SECRET),
      email: Boolean(process.env.RESEND_API_KEY),
      customAdminPassword: Boolean(process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD_HASH),
      siteUrl: Boolean(process.env.SITE_URL),
    },
  });
});

const DUTY_PROFILES = {
  USA: {
    country: 'United States (Newark / LA)',
    port: 'Port Newark / JFK Air',
    seaTransitDays: '22–28 Days',
    airTransitDays: '3–5 Days',
    botanicalDutyPct: 0,
    vegetableDutyPct: 8.5,
    spiceDutyPct: 0,
    note: 'Most dried medicinal botanicals (HS 1211.90) & organic spices qualify for 0% MFN duty into USA; dehydrated vegetables average ~8.5%.',
  },
  EU: {
    country: 'European Union (Rotterdam / Hamburg)',
    port: 'Rotterdam / Frankfurt Air',
    seaTransitDays: '18–24 Days',
    airTransitDays: '2–4 Days',
    botanicalDutyPct: 0,
    vegetableDutyPct: 12.8,
    spiceDutyPct: 0,
    note: 'Requires EU TRACES Transaction Certificate (TC) & EtO-Free declaration. HS 1211.90 botanicals enter at 0% duty.',
  },
  UK: {
    country: 'United Kingdom (Felixstowe / Heathrow)',
    port: 'Felixstowe / LHR Air',
    seaTransitDays: '20–25 Days',
    airTransitDays: '2–4 Days',
    botanicalDutyPct: 0,
    vegetableDutyPct: 8.0,
    spiceDutyPct: 0,
    note: 'Developing Countries Trading Scheme (DCTS) offers preferential reduced/0% tariffs on eligible Indian botanicals.',
  },
  UAE: {
    country: 'UAE / GCC (Jebel Ali)',
    port: 'Jebel Ali / DXB Air',
    seaTransitDays: '4–7 Days',
    airTransitDays: '1–2 Days',
    botanicalDutyPct: 0,
    vegetableDutyPct: 0,
    spiceDutyPct: 0,
    note: 'Under India-UAE CEPA, eligible certified agro & botanical exports enjoy 0%–5% preferential duty access with fast 5-day sea transit.',
  },
  India: {
    country: 'India Domestic (Pan-India)',
    port: 'Ex-Nashik Plant',
    seaTransitDays: '3–5 Days Road',
    airTransitDays: '1–2 Days Air',
    botanicalDutyPct: 0,
    vegetableDutyPct: 0,
    spiceDutyPct: 0,
    note: 'Standard 5% domestic GST applies; zero import customs duty.',
  },
};

router.get('/duty-rates', (_req, res) => {
  res.json({ profiles: DUTY_PROFILES });
});

router.get('/fx-rates', async (_req, res, next) => {
  try {
    const fx = await getFxRates();
    res.json({
      base: 'INR',
      rates: fx.rates,
      updatedAt: fx.updatedAt,
      source: fx.source,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/compliance-docs', (_req, res) => {
  res.json({ docs: COMPLIANCE_DOCS });
});

router.get('/compliance/:docId/sample.pdf', (req, res) => {
  const docInfo = COMPLIANCE_DOCS.find((d) => d.id === req.params.docId);
  if (!docInfo) {
    return res.status(404).json({ error: 'Compliance dossier not found' });
  }
  streamCompliancePdf(res, docInfo);
});

router.get('/seo/public', async (_req, res, next) => {
  try {
    const settings = await db.seoSettings.findOne({ key: 'global' });
    res.json({
      siteTitle: settings?.siteTitle || 'NutraGen Agro Tech Private Limited | Organic Botanicals',
      siteDescription: settings?.siteDescription || '',
      defaultOgImage: settings?.defaultOgImage || '/images/nutragen-flyer.webp',
      googleAnalyticsId: settings?.googleAnalyticsId || '',
      gscVerificationCode: settings?.gscVerificationCode || '',
      bingVerificationCode: settings?.bingVerificationCode || '',
      contactPhone: settings?.contactPhone || '+91 79845 07975',
      contactEmail: settings?.contactEmail || 'exports@nutragenagrotech.com',
      whatsappNumber: settings?.whatsappNumber || '917984507975',
      manufacturingAddress:
        settings?.manufacturingAddress || '96, Main Choraha, Raipuria, Pali, Rajasthan, India',
      corporateAddress:
        settings?.corporateAddress ||
        '8/B Jay Santoshi Appt., Opp. Jivan Park, N/H 8, Isanpur (Near Narol Circle), Ahmedabad, Gujarat, India',
      officeAddress:
        settings?.officeAddress ||
        '8/B Jay Santoshi Appt., Opp. Jivan Park, N/H 8, Isanpur (Near Narol Circle), Ahmedabad, Gujarat, India',
      gstPlaceholder: settings?.gstPlaceholder || '27AABCN0000A1Z5 (Placeholder)',
      cinPlaceholder: settings?.cinPlaceholder || 'U15100MH2026PTC000000 (Placeholder)',
    });
  } catch (err) {
    next(err);
  }
});

router.get('/categories', async (_req, res, next) => {
  try {
    const products = await db.products.find({});
    const categories = CATEGORIES.map((c) => {
      const items = products.filter((p) => p.category === c.name);
      return {
        ...c,
        productCount: items.length,
        sampleProducts: items.slice(0, 3).map((p) => ({ name: p.name, slug: p.slug, image: p.image })),
        image: items[0]?.image || '/images/nutragen-flyer.webp',
        minMoqKg: items.length ? Math.min(...items.map((p) => Number(p.moqKg || 0)).filter(Boolean)) : null,
      };
    });
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

router.get('/products', async (req, res, next) => {
  try {
    const { category, form, application, search } = req.query;
    let products = await db.products.find({}, { sort: { featured: -1, name: 1 } });

    if (category && category !== 'All') {
      products = products.filter((p) => p.category === category);
    }
    if (form && form !== 'All') {
      products = products.filter((p) => p.form === form);
    }
    if (application && application !== 'All') {
      products = products.filter((p) => (p.applications || []).includes(application));
    }
    if (search && typeof search === 'string') {
      const q = search.trim().toLowerCase();
      products = products.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.botanicalName || '').toLowerCase().includes(q) ||
          (p.activeCompounds || '').toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q)
      );
    }

    res.json({ products });
  } catch (err) {
    next(err);
  }
});

router.get('/products/:slug', async (req, res, next) => {
  try {
    const product = await db.products.findOne({ slug: String(req.params.slug).toLowerCase() });
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ product });
  } catch (err) {
    next(err);
  }
});

router.get('/products/:slug/tds.pdf', async (req, res, next) => {
  try {
    const product = await db.products.findOne({ slug: String(req.params.slug).toLowerCase() });
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    streamTdsPdf(res, product, String(req.query.lang || 'en'));
  } catch (err) {
    next(err);
  }
});

router.get('/blog-categories', async (_req, res, next) => {
  try {
    const categories = await db.blogCategories.find({}, { sort: { name: 1 } });
    res.json({ categories: categories.map((c) => c.name) });
  } catch (err) {
    next(err);
  }
});

router.get('/blogs', async (req, res, next) => {
  try {
    const { category, type, search, sort = 'newest', page = '1', limit = '9' } = req.query;
    const allBlogs = await db.blogs.find({}, { sort: { publishDate: -1 } });
    let blogs = allBlogs.filter(isBlogLive);

    if (category && category !== 'All') {
      blogs = blogs.filter((b) => b.category === category);
    }
    if (type && type !== 'All' && ['Blog', 'Article'].includes(type)) {
      blogs = blogs.filter((b) => (b.type || 'Blog') === type);
    }
    if (search && typeof search === 'string') {
      const q = search.trim().toLowerCase();
      blogs = blogs.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.excerpt.toLowerCase().includes(q) ||
          (b.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    }

    if (sort === 'most_read') {
      blogs.sort((a, b) => (b.views || 0) - (a.views || 0));
    } else {
      blogs.sort((a, b) => new Date(b.publishDate || b.createdAt) - new Date(a.publishDate || a.createdAt));
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 9));
    const total = blogs.length;
    const totalPages = Math.max(1, Math.ceil(total / limitNum));
    const paginated = blogs.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    res.json({
      blogs: paginated,
      pagination: { page: pageNum, limit: limitNum, total, totalPages },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/blogs/:slug', async (req, res, next) => {
  try {
    const slug = String(req.params.slug).toLowerCase();
    const blog = await db.blogs.findOne({ slug });
    if (!blog || !isBlogLive(blog)) {
      return res.status(404).json({ error: 'Article not found' });
    }

    const updated = await db.blogs.incrementField(blog._id, 'views', 1);
    const allLive = (await db.blogs.find({}, { sort: { publishDate: -1 } })).filter(
      (b) => isBlogLive(b) && b.slug !== slug
    );

    const sameCategory = allLive.filter((b) => b.category === blog.category);
    const otherBlogs = allLive.filter((b) => b.category !== blog.category);
    const related = [...sameCategory, ...otherBlogs].slice(0, 3);

    res.json({ blog: updated || blog, related });
  } catch (err) {
    next(err);
  }
});

router.get('/traceability/:batchCode', async (req, res, next) => {
  try {
    const code = String(req.params.batchCode || '').trim().toUpperCase();
    if (!/^NZ-\d{4}-\d{3,6}$/.test(code)) {
      return res.status(400).json({
        error: 'Invalid batch code format. Expected format like NZ-2026-1124.',
      });
    }

    const record = await db.batchRecords.findOne({ batchCode: code });
    if (!record) {
      return res.status(404).json({
        error: `No batch record found for ${code}. Try sample code NZ-2026-1124.`,
      });
    }

    res.json({ batch: record });
  } catch (err) {
    next(err);
  }
});

// Lightweight browser error reporting (visible in Admin > Audit logs as CLIENT_ERROR).
router.post('/client-error', submissionRateLimiter, async (req, res) => {
  try {
    const clip = (v, n) => String(v ?? '').replace(/\s+/g, ' ').slice(0, n);
    await db.auditLogs.create({
      adminId: 'client',
      adminEmail: 'browser',
      action: 'CLIENT_ERROR',
      resource: 'Frontend',
      resourceId: clip(req.body?.url, 120),
      details: clip(req.body?.message, 300),
      ip: req.ip || '',
      userAgent: clip(req.get('user-agent'), 160),
    });
  } catch {
    /* never fail the page because error reporting failed */
  }
  res.status(204).end();
});

// ---- Gated downloads (lead magnet): catalogue PDF released after a lead form ----
const RESOURCES = {
  catalogue: { label: 'Export product catalogue (PDF)', path: '/api/resources/catalogue.pdf' },
};

function signResourceToken(resource) {
  const exp = Date.now() + 24 * 60 * 60 * 1000;
  const sig = crypto.createHmac('sha256', env.jwtSecret).update(`${resource}.${exp}`).digest('hex');
  return `${exp}.${sig}`;
}

function verifyResourceToken(resource, token) {
  const [exp, sig] = String(token || '').split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const expected = crypto.createHmac('sha256', env.jwtSecret).update(`${resource}.${exp}`).digest('hex');
  return sig.length === expected.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}

const resourceRequestSchema = z.object({
  name: z.string().trim().min(2).max(100),
  companyName: z.string().trim().min(2).max(140),
  email: z.string().trim().toLowerCase().email().max(150),
  resource: z.enum(Object.keys(RESOURCES)).default('catalogue'),
});

router.post('/resources/request', submissionRateLimiter, verifyTurnstileIfEnabled, async (req, res, next) => {
  try {
    const parsed = resourceRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Please complete all fields.' });
    }
    const { name, companyName, email, resource } = parsed.data;
    const info = RESOURCES[resource];
    const downloadUrl = `${env.siteUrl}${info.path}?token=${encodeURIComponent(signResourceToken(resource))}`;

    // Record the lead so the sales team can follow up.
    const lead = await db.enquiries.create({
      enquiryCode: `DL-${crypto.randomInt(10000, 99999)}`,
      name,
      companyName,
      phone: 'Not provided',
      email,
      productInterest: `Resource download: ${info.label}`,
      quantity: 'n/a',
      message: 'Requested a gated download from the website.',
      status: 'New',
    });
    dispatchExportNotification('NEW_RESOURCE_REQUEST', { ...lead, resource: info.label, downloadUrl });
    emitAdminEvent('NEW_ENQUIRY', `Catalogue download by ${companyName}`, lead);

    res.status(201).json({ downloadUrl: `${info.path}?token=${encodeURIComponent(signResourceToken(resource))}` });
  } catch (err) {
    next(err);
  }
});

router.get('/resources/catalogue.pdf', async (req, res, next) => {
  try {
    if (!verifyResourceToken('catalogue', req.query.token)) {
      return res.status(403).json({ error: 'This download link has expired. Please request the catalogue again.' });
    }
    const products = (await db.products.find({})).filter((p) => p.inStock !== false);
    streamCatalogPdf(res, products);
  } catch (err) {
    next(err);
  }
});

router.post('/enquiry', submissionRateLimiter, verifyTurnstileIfEnabled, async (req, res, next) => {
  try {
    const parsed = enquirySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid enquiry data',
        issues: parsed.error.issues,
      });
    }

    let enquiryCode = generateCode('NZ');
    const existing = await db.enquiries.findOne({ enquiryCode });
    if (existing) {
      enquiryCode = `NZ-${crypto.randomInt(10000, 99999)}`;
    }

    const created = await db.enquiries.create({
      enquiryCode,
      ...parsed.data,
      status: 'New',
    });

    dispatchExportNotification('NEW_ENQUIRY', created);
    emitAdminEvent('NEW_ENQUIRY', `New Enquiry ${created.enquiryCode} from ${created.companyName}`, created);

    res.status(201).json({
      message: 'Enquiry received successfully. Our B2B export desk will contact you within 4 business hours.',
      enquiryCode: created.enquiryCode,
      enquiry: created,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/quote', submissionRateLimiter, verifyTurnstileIfEnabled, async (req, res, next) => {
  try {
    const parsed = quoteSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid quote request',
        issues: parsed.error.issues,
      });
    }

    const { companyName, contactName, email, phone, destination, incoterm, packaging, currency, items, notes } =
      parsed.data;

    const [allProducts, fx, buyerAccount] = await Promise.all([
      db.products.find({}),
      getFxRates(),
      db.buyerUsers.findOne({ email: email.toLowerCase() }),
    ]);
    const contractDiscountPct = Math.min(35, Math.max(0, Number(buyerAccount?.contractDiscountPct || 0)));
    const contractMult = 1 - contractDiscountPct / 100;
    const productMap = new Map(allProducts.map((p) => [String(p._id), p]));

    // Placeholder-priced products are priced manually; flag the quote so sales confirms before it is relied on.
    const hasUnpricedItems = items.some((i) => productMap.get(String(i.productId))?.needsReview);

    const resolvedItems = [];
    let subtotalInr = 0;
    let totalKg = 0;
    let estimatedFreshCostInr = 0;

    const packMult = PACKAGING_MULTIPLIER[packaging] ?? 1.0;

    for (const item of items) {
      const product = productMap.get(String(item.productId));
      if (!product) {
        return res.status(400).json({ error: `Unknown product ID: ${item.productId}` });
      }
      const matchedGrade = (product.gradeOptions || []).find((g) => g.name === item.grade);
      const gradeMult = matchedGrade?.multiplier || 1.0;
      const tierDiscount =
        item.quantityKg >= 1000 ? 0.88 : item.quantityKg >= 500 ? 0.92 : item.quantityKg >= 100 ? 0.96 : 1.0;

      const unitPriceInr = Math.round(product.pricePerKg * gradeMult * packMult * tierDiscount * contractMult);
      const lineTotalInr = Math.round(unitPriceInr * item.quantityKg);
      subtotalInr += lineTotalInr;
      totalKg += item.quantityKg;
      const freshKgEquivalent = item.quantityKg * (product.freshEquivalentFactor || 8);
      estimatedFreshCostInr += Math.round(freshKgEquivalent * 42);

      resolvedItems.push({
        productId: String(product._id),
        productName: product.name,
        form: product.form,
        grade: matchedGrade?.name || item.grade || 'Raw Organic Powder',
        quantityKg: item.quantityKg,
        unitPriceInr,
        lineTotalInr,
      });
    }

    const gstRate = destination === 'Export' ? 0 : 0.05;
    const gstInr = Math.round(subtotalInr * gstRate);
    const shippingInr =
      destination === 'Export'
        ? Math.max(12500, Math.round(totalKg * 55))
        : Math.max(1200, Math.round(totalKg * 14));
    const totalEstimatedInr = subtotalInr + gstInr + shippingInr;
    const savingsVsFreshInr = Math.max(0, estimatedFreshCostInr - subtotalInr);
    const deliveryTimeline =
      destination === 'Export'
        ? `10–14 Business Days (${incoterm})`
        : '3–5 Business Days Pan-India Dispatch';

    const fxRate = fx.rates[currency] || 1;
    const quoteCode = generateCode('NZQ');
    const created = await db.quotes.create({
      quoteCode,
      companyName,
      contactName,
      email,
      phone,
      destination,
      incoterm,
      packaging,
      currency,
      fxRate,
      contractDiscountPct,
      items: resolvedItems,
      subtotalInr,
      gstInr,
      shippingInr,
      totalEstimatedInr,
      savingsVsFreshInr,
      deliveryTimeline,
      notes: hasUnpricedItems
        ? `${notes ? `${notes}\n` : ''}[Indicative only: one or more items are priced on request - export desk will confirm final pricing.]`
        : notes,
      status: 'Pending',
    });

    const proformaBuffer = await generateProformaPdfBuffer(created).catch(() => null);
    dispatchExportNotification(
      'NEW_QUOTE',
      created,
      proformaBuffer
        ? [{ filename: `NutraGen-Proforma-${created.quoteCode}.pdf`, content: proformaBuffer }]
        : []
    );
    emitAdminEvent('NEW_QUOTE', `New Quote ${created.quoteCode} (${created.companyName})`, created);

    res.status(201).json({
      message: 'Bulk quote request submitted successfully.',
      quoteCode: created.quoteCode,
      quote: created,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/quotes/:quoteCode/proforma.pdf', async (req, res, next) => {
  try {
    const quoteCode = String(req.params.quoteCode || '').trim().toUpperCase();
    const email = String(req.query.email || '').trim().toLowerCase();
    const quote = await db.quotes.findOne({ quoteCode });
    if (!quote || !email || quote.email.toLowerCase() !== email) {
      return res.status(404).json({ error: 'Proforma quote not found or email mismatch' });
    }
    streamProformaPdf(res, quote, String(req.query.lang || 'en'));
  } catch (err) {
    next(err);
  }
});

router.post('/sample-kit', submissionRateLimiter, verifyTurnstileIfEnabled, async (req, res, next) => {
  try {
    const parsed = sampleKitSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid sample kit order',
        issues: parsed.error.issues,
      });
    }

    const sampleCode = generateCode('NZS');
    const created = await db.sampleOrders.create({
      sampleCode,
      ...parsed.data,
      feeUsd: 99,
      paymentStatus: 'Pending',
      trackingNumber: '',
      status: 'Requested',
    });

    dispatchExportNotification('NEW_SAMPLE_KIT', created);
    emitAdminEvent('NEW_SAMPLE_KIT', `New $99 Sample Kit ${created.sampleCode} (${created.country})`, created);

    res.status(201).json({
      message:
        'R&D Sample Kit order logged! Complete payment below or await our DHL Express link within 4 business hours.',
      sampleCode: created.sampleCode,
      sampleOrder: created,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/sample-kit/checkout', submissionRateLimiter, async (req, res, next) => {
  try {
    const sampleCode = String(req.body?.sampleCode || '').trim().toUpperCase();
    const order = await db.sampleOrders.findOne({ sampleCode });
    if (!order) {
      return res.status(404).json({ error: 'Sample kit order not found' });
    }

    const stripeKey = process.env.STRIPE_SECRET_KEY;
    if (stripeKey) {
      const formBody = new URLSearchParams({
        mode: 'payment',
        'line_items[0][price_data][currency]': 'usd',
        'line_items[0][price_data][product_data][name]': `NutraGen Agro 5-SKU R&D Sample Box (${sampleCode})`,
        'line_items[0][price_data][unit_amount]': '9900',
        'line_items[0][quantity]': '1',
        success_url: `${process.env.SITE_URL || 'http://localhost:6472'}/contact?paid=${sampleCode}`,
        cancel_url: `${process.env.SITE_URL || 'http://localhost:6472'}/contact`,
        client_reference_id: sampleCode,
      });
      const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formBody,
      });
      const session = await stripeRes.json();
      if (stripeRes.ok && session?.url) {
        return res.json({ mode: 'stripe', sessionId: session.id, checkoutUrl: session.url });
      }
    }

    // Local / Sandbox Instant Test-Mode Checkout Completion
    const trackingNumber = `DHL-NZ-${crypto.randomInt(100000, 999999)}`;
    const updated = await db.sampleOrders.updateById(order._id, {
      paymentStatus: 'Paid',
      status: 'Dispatched',
      trackingNumber,
    });
    emitAdminEvent('SAMPLE_PAID', `Sample Kit ${sampleCode} Paid ($99) • Tracking ${trackingNumber}`, updated);

    return res.json({
      mode: 'instant-verified',
      paymentStatus: 'Paid',
      trackingNumber,
      sampleOrder: updated,
    });
  } catch (err) {
    next(err);
  }
});

function verifyStripeWebhookSignature(req, secret) {
  const sigHeader = String(req.headers['stripe-signature'] || '');
  if (!sigHeader || !req.rawBody) return false;
  const parts = {};
  for (const seg of sigHeader.split(',')) {
    const [k, v] = seg.split('=');
    if (k && v) parts[k.trim()] = v.trim();
  }
  const timestamp = Number(parts.t);
  const v1 = parts.v1;
  if (!timestamp || !v1 || Math.abs(Math.floor(Date.now() / 1000) - timestamp) > 300) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${req.rawBody}`)
    .digest('hex');
  if (expected.length !== v1.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(v1, 'utf8'));
}

router.post('/payments/webhook', async (req, res, next) => {
  try {
    const webhookSecret = env.stripeWebhookSecret;
    if (webhookSecret || env.isProd) {
      if (!webhookSecret || !verifyStripeWebhookSignature(req, webhookSecret)) {
        return res.status(401).json({ error: 'Invalid or missing webhook signature' });
      }
    }

    const sampleCode = String(
      req.body?.data?.object?.client_reference_id || req.body?.sampleCode || ''
    )
      .trim()
      .toUpperCase();
    if (!sampleCode) {
      return res.status(400).json({ error: 'Missing sampleCode reference' });
    }
    const order = await db.sampleOrders.findOne({ sampleCode });
    if (!order) {
      return res.status(404).json({ error: 'Sample order not found' });
    }
    const trackingNumber = order.trackingNumber || `DHL-NZ-${crypto.randomInt(100000, 999999)}`;
    const updated = await db.sampleOrders.updateById(order._id, {
      paymentStatus: 'Paid',
      status: 'Dispatched',
      trackingNumber,
    });
    emitAdminEvent('SAMPLE_PAID', `Webhook Confirmed Payment for ${sampleCode}`, updated);
    res.json({ ok: true, sampleOrder: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/plant-tour', submissionRateLimiter, verifyTurnstileIfEnabled, async (req, res, next) => {
  try {
    const parsed = plantTourSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid plant tour booking',
      });
    }
    const tourCode = generateCode('NZT');
    const created = await db.plantTours.create({
      tourCode,
      ...parsed.data,
      status: 'Requested',
    });
    emitAdminEvent('NEW_PLANT_TOUR', `Video Plant Tour ${tourCode} (${created.companyName})`, created);
    res.status(201).json({
      message: 'Video plant audit tour scheduled! We will confirm your WhatsApp/Zoom link shortly.',
      tourCode: created.tourCode,
      plantTour: created,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/custom-blend', submissionRateLimiter, verifyTurnstileIfEnabled, async (req, res, next) => {
  try {
    const parsed = customBlendSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid custom formulation request',
        issues: parsed.error.issues,
      });
    }

    const blendCode = generateCode('NZB');
    const created = await db.customBlends.create({
      blendCode,
      ...parsed.data,
      status: 'Pending',
    });

    dispatchExportNotification('NEW_CUSTOM_BLEND', created);
    emitAdminEvent('NEW_CUSTOM_BLEND', `Custom OEM Blend ${created.blendCode} (${created.quantityKg} kg)`, created);

    res.status(201).json({
      message: 'Custom OEM formulation request logged! Our R&D lab will share pilot pricing & sample timeline within 1 business day.',
      blendCode: created.blendCode,
      customBlend: created,
    });
  } catch (err) {
    next(err);
  }
});

// --- Retail Cart / Checkout (direct consumer orders, separate from the B2B bulk quote flow above) ---

router.post('/orders', submissionRateLimiter, async (req, res, next) => {
  try {
    const parsed = orderSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid order',
        issues: parsed.error.issues,
      });
    }
    const { items, ...buyer } = parsed.data;

    const lineItems = [];
    for (const it of items) {
      const product = await db.products.findById(it.productId);
      if (!product) {
        return res.status(400).json({ error: 'One of the items in your cart is no longer available.' });
      }
      if (product.needsReview) {
        return res
          .status(400)
          .json({ error: `${product.name} is not yet available for direct purchase — please request a quote instead.` });
      }
      if (product.inStock === false) {
        return res.status(400).json({ error: `${product.name} is currently out of stock.` });
      }
      const grams = packGrams(it.packLabel);
      if (!grams || !(product.packagingOptions || []).includes(it.packLabel)) {
        return res.status(400).json({ error: `${product.name}: invalid pack size selected.` });
      }
      // Prices are always recomputed server-side from live product data — the client-sent cart
      // only carries product + pack selections, never prices, so a tampered request can't under-pay.
      const unitPriceInr = retailPriceInr(product.pricePerKg, grams);
      const qty = it.qty;
      lineItems.push({
        productId: String(product._id),
        slug: product.slug,
        name: product.name,
        image: product.image,
        packLabel: it.packLabel,
        grams,
        qty,
        unitPriceInr,
        lineTotalInr: unitPriceInr * qty,
      });
    }

    const subtotalInr = lineItems.reduce((sum, i) => sum + i.lineTotalInr, 0);
    const shippingInr = subtotalInr >= 999 ? 0 : 79;
    const totalInr = subtotalInr + shippingInr;

    const orderCode = generateCode('NZO');
    const created = await db.orders.create({
      orderCode,
      ...buyer,
      items: lineItems,
      subtotalInr,
      shippingInr,
      totalInr,
      paymentStatus: 'Pending',
      status: 'Placed',
    });

    dispatchExportNotification('NEW_ORDER', created);
    emitAdminEvent('NEW_ORDER', `New retail order ${orderCode} (₹${totalInr})`, created);

    res.status(201).json({ message: 'Order created', orderCode: created.orderCode, order: created });
  } catch (err) {
    next(err);
  }
});

router.get('/orders/:orderCode', async (req, res, next) => {
  try {
    const orderCode = String(req.params.orderCode || '').trim().toUpperCase();
    const email = String(req.query.email || '').trim().toLowerCase();
    const order = await db.orders.findOne({ orderCode });
    if (!order || !email || String(order.email || '').toLowerCase() !== email) {
      return res.status(404).json({ error: 'Order not found or email mismatch' });
    }
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

router.post('/payments/payu/initiate', submissionRateLimiter, async (req, res, next) => {
  try {
    const orderCode = String(req.body?.orderCode || '').trim().toUpperCase();
    const order = await db.orders.findOne({ orderCode });
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    if (order.paymentStatus === 'Paid') {
      return res.status(409).json({ error: 'This order has already been paid.' });
    }

    const { payuMerchantKey: key, payuSalt: salt } = env;

    if (!key || !salt) {
      // Sandbox fallback (same graceful pattern as the Stripe-less sample-kit checkout below):
      // no gateway keys configured yet, so complete the order instantly for local/demo use.
      const updated = await db.orders.updateById(order._id, { paymentStatus: 'Paid', status: 'Processing' });
      emitAdminEvent('ORDER_PAID', `Order ${orderCode} paid (sandbox instant-verify, ₹${order.totalInr})`, updated);
      dispatchExportNotification('ORDER_PAID', updated);
      return res.json({
        mode: 'instant-verified',
        redirectUrl: `${env.siteUrl}/order/success?code=${orderCode}&email=${encodeURIComponent(order.email)}`,
      });
    }

    const txnid = order.orderCode;
    const amount = order.totalInr.toFixed(2);
    const productinfo = 'NutraGen Agro Retail Order';
    const firstname = String(order.buyerName || 'Buyer').trim().split(/\s+/)[0].slice(0, 60);
    const { email } = order;
    const { phone } = order;
    const surl = `${env.apiPublicUrl}/api/payments/payu/success`;
    const furl = `${env.apiPublicUrl}/api/payments/payu/failure`;
    const emptyUdfs = new Array(10).fill('');

    const hash = crypto
      .createHash('sha512')
      .update([key, txnid, amount, productinfo, firstname, email, ...emptyUdfs, salt].join('|'))
      .digest('hex');

    const action = env.payuMode === 'live' ? 'https://secure.payu.in/_payment' : 'https://test.payu.in/_payment';

    res.json({
      mode: 'payu',
      action,
      params: { key, txnid, amount, productinfo, firstname, email, phone, surl, furl, api_version: '7', hash },
    });
  } catch (err) {
    next(err);
  }
});

function verifyPayuReverseHash(body, salt, key) {
  const emptyUdfs = new Array(10).fill('');
  const expected = crypto
    .createHash('sha512')
    .update(
      [
        salt,
        body.status,
        ...emptyUdfs,
        body.email,
        body.firstname,
        body.productinfo,
        body.amount,
        body.txnid,
        key,
      ].join('|')
    )
    .digest('hex');
  const received = String(body.hash || '');
  return (
    received.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(received, 'utf8'))
  );
}

router.post('/payments/payu/success', async (req, res, next) => {
  try {
    const body = req.body || {};
    const orderCode = String(body.txnid || '').trim().toUpperCase();
    const order = await db.orders.findOne({ orderCode });
    if (!order) {
      return res.redirect(`${env.siteUrl}/order/failed?code=${orderCode}`);
    }

    const { payuMerchantKey: key, payuSalt: salt } = env;
    if (key && salt) {
      const validHash = verifyPayuReverseHash(body, salt, key);
      if (!validHash || body.status !== 'success') {
        await db.orders.updateById(order._id, { paymentStatus: 'Failed' });
        return res.redirect(
          `${env.siteUrl}/order/failed?code=${orderCode}&email=${encodeURIComponent(order.email)}`
        );
      }
    }

    const updated = await db.orders.updateById(order._id, {
      paymentStatus: 'Paid',
      status: 'Processing',
      payuTxnId: String(body.txnid || ''),
      payuPaymentId: String(body.mihpayid || ''),
    });
    emitAdminEvent('ORDER_PAID', `Order ${orderCode} paid via PayU (₹${order.totalInr})`, updated);
    dispatchExportNotification('ORDER_PAID', updated);
    res.redirect(`${env.siteUrl}/order/success?code=${orderCode}&email=${encodeURIComponent(order.email)}`);
  } catch (err) {
    next(err);
  }
});

router.post('/payments/payu/failure', async (req, res, next) => {
  try {
    const body = req.body || {};
    const orderCode = String(body.txnid || '').trim().toUpperCase();
    const order = await db.orders.findOne({ orderCode });
    if (order) {
      await db.orders.updateById(order._id, { paymentStatus: 'Failed' });
    }
    const emailParam = order ? `&email=${encodeURIComponent(order.email)}` : '';
    res.redirect(`${env.siteUrl}/order/failed?code=${orderCode}${emailParam}`);
  } catch (err) {
    next(err);
  }
});

export default router;
