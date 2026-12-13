/* Admin CRM extensions — mounted at /api/admin/crm (after requireAdmin).
   Bulk product tools, customer records (notes / tasks / tags), sales reports and the buyer message inbox. */
import { Router } from 'express';
import { db } from '../db/repository.js';
import { requireRole } from '../middleware/auth.js';
import { recordAudit } from '../middleware/audit.js';
import { productSchema } from '../validators/schemas.js';
import { CATEGORY_NAMES } from '../data/categories.js';
import { cleanPlainText, slugify } from '../utils/sanitize.js';

const router = Router();
router.use(requireRole('export_sales'));

const FORMS = ['Flakes', 'Powder', 'Capsules', 'Extract', 'Whole / Cut'];
const LIST_FIELDS = ['uses', 'packagingOptions', 'certifications', 'applications'];
const CSV_COLUMNS = [
  'name', 'slug', 'category', 'form', 'botanicalName', 'hsCode', 'pricePerKg', 'moqKg', 'shelfLife',
  'inStock', 'featured', 'needsReview', 'shortDescription', 'description', 'image', 'imageAlt',
  'moisturePercent', 'meshOrSize', 'rehydrationRatio', 'origin', 'activeCompounds',
  'uses', 'packagingOptions', 'certifications', 'applications',
];

const norm = (v) => String(v || '').trim().toLowerCase();

/** Neutralise spreadsheet formula injection and quote CSV cells. */
function csvCell(v) {
  let s = Array.isArray(v) ? v.join('|') : String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/* ------------------------------------------------------------------ bulk product tools */

router.get('/products/export.csv', async (req, res, next) => {
  try {
    const products = await db.products.find({}, { sort: { name: 1 } });
    const lines = [CSV_COLUMNS.join(',')];
    for (const p of products) lines.push(CSV_COLUMNS.map((c) => csvCell(p[c])).join(','));
    await recordAudit(req, { action: 'EXPORT_PRODUCTS', resource: 'Product', details: `Exported ${products.length} products` });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="nutragen-products.csv"');
    res.send(`﻿${lines.join('\r\n')}`);
  } catch (err) {
    next(err);
  }
});

function rowToProduct(row) {
  const bool = (v, d) => (v === undefined || v === '' ? d : ['true', '1', 'yes', 'y'].includes(norm(v)));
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

// Create-or-update products from parsed CSV rows. Existing products are matched by slug.
router.post('/products/import', async (req, res, next) => {
  try {
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : null;
    if (!rows || !rows.length) return res.status(400).json({ error: 'No rows to import' });
    if (rows.length > 500) return res.status(400).json({ error: 'Import is limited to 500 rows at a time' });

    let created = 0;
    let updated = 0;
    const errors = [];
    for (let i = 0; i < rows.length; i += 1) {
      const line = i + 2; // header is line 1
      const candidate = rowToProduct(rows[i] || {});
      if (!CATEGORY_NAMES.includes(candidate.category)) {
        errors.push({ line, error: `Category must be one of: ${CATEGORY_NAMES.join(', ')}` });
        continue;
      }
      if (!FORMS.includes(candidate.form)) {
        errors.push({ line, error: `Form must be one of: ${FORMS.join(', ')}` });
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
        updated += 1;
      } else {
        await db.products.create({
          ...data,
          metaTitle: data.metaTitle || `${data.name} Bulk Supplier | NutraGen Agro Tech`,
          metaDescription: data.metaDescription || data.shortDescription,
        });
        created += 1;
      }
    }
    await recordAudit(req, {
      action: 'IMPORT_PRODUCTS',
      resource: 'Product',
      details: `CSV import: ${created} created, ${updated} updated, ${errors.length} rejected`,
    });
    res.json({ created, updated, errors: errors.slice(0, 50), rejected: errors.length });
  } catch (err) {
    next(err);
  }
});

router.post('/products/:id/duplicate', async (req, res, next) => {
  try {
    const src = await db.products.findById(req.params.id);
    if (!src) return res.status(404).json({ error: 'Product not found' });
    const { _id, createdAt, updatedAt, __v, ...rest } = src;
    let slug = `${src.slug}-copy`;
    for (let n = 2; await db.products.findOne({ slug }); n += 1) slug = `${src.slug}-copy-${n}`;
    const copy = await db.products.create({
      ...rest,
      name: `${src.name} (Copy)`,
      slug,
      featured: false,
      inStock: false, // stays hidden from buyers until you review it and switch it on
      needsReview: true,
    });
    await recordAudit(req, { action: 'DUPLICATE_PRODUCT', resource: 'Product', resourceId: copy._id, details: `Duplicated ${src.name}` });
    res.status(201).json({ product: copy });
  } catch (err) {
    next(err);
  }
});

// Change prices for many products at once: { ids?: [], category?: '', mode: 'percent' | 'set', value }
router.post('/products/bulk-price', async (req, res, next) => {
  try {
    const { ids, category, mode } = req.body || {};
    const value = Number(req.body?.value);
    if (!['percent', 'set'].includes(mode) || !Number.isFinite(value)) {
      return res.status(400).json({ error: 'Choose a mode (percent or set) and a numeric value' });
    }
    if (mode === 'percent' && (value < -50 || value > 100)) {
      return res.status(400).json({ error: 'Percent change must be between -50 and 100' });
    }
    if (mode === 'set' && (value < 10 || value > 50000)) {
      return res.status(400).json({ error: 'Price must be between 10 and 50000 INR/kg' });
    }
    let targets = await db.products.find({});
    if (Array.isArray(ids) && ids.length) {
      const set = new Set(ids.map(String));
      targets = targets.filter((p) => set.has(String(p._id)));
    } else if (category) {
      targets = targets.filter((p) => p.category === category);
    } else {
      return res.status(400).json({ error: 'Select products or a category first' });
    }
    if (!targets.length) return res.status(404).json({ error: 'No matching products' });

    for (const p of targets) {
      const next = mode === 'percent' ? Math.round(p.pricePerKg * (1 + value / 100)) : Math.round(value);
      await db.products.updateById(p._id, { pricePerKg: Math.min(50000, Math.max(10, next)) });
    }
    await recordAudit(req, {
      action: 'BULK_PRICE_UPDATE',
      resource: 'Product',
      details: `${mode === 'percent' ? `${value}%` : `Set INR ${value}/kg`} on ${targets.length} products`,
    });
    res.json({ updated: targets.length });
  } catch (err) {
    next(err);
  }
});

/* ------------------------------------------------------------------ customer records */

async function loadSources() {
  const [buyers, enquiries, quotes, samples, blends, tours, items, messages] = await Promise.all([
    db.buyerUsers.find({}),
    db.enquiries.find({}),
    db.quotes.find({}),
    db.sampleOrders.find({}),
    db.customBlends.find({}),
    db.plantTours.find({}),
    db.crmItems.find({}),
    db.messages.find({}),
  ]);
  return { buyers, enquiries, quotes, samples, blends, tours, items, messages };
}

function buildCustomers(src) {
  const map = new Map();
  const touch = (email, patch, when) => {
    const key = norm(email);
    if (!key) return null;
    const c = map.get(key) || {
      email: key, name: '', companyName: '', phone: '', country: '',
      enquiries: 0, quotes: 0, samples: 0, blends: 0, tours: 0,
      approvedValueInr: 0, quotedValueInr: 0, lastActivity: '', hasPortal: false,
      openTasks: 0, overdueTasks: 0, tags: [], unreadMessages: 0,
    };
    for (const [k, v] of Object.entries(patch || {})) if (v && !c[k]) c[k] = v;
    if (when && String(when) > c.lastActivity) c.lastActivity = String(when);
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

router.get('/customers', async (_req, res, next) => {
  try {
    res.json({ customers: buildCustomers(await loadSources()) });
  } catch (err) {
    next(err);
  }
});

router.get('/customers/:email', async (req, res, next) => {
  try {
    const email = norm(decodeURIComponent(req.params.email));
    const src = await loadSources();
    const profile = buildCustomers(src).find((c) => c.email === email);
    if (!profile) return res.status(404).json({ error: 'Customer not found' });
    const mine = (rows, key = 'email') => rows.filter((r) => norm(r[key]) === email);
    res.json({
      customer: profile,
      enquiries: mine(src.enquiries),
      quotes: mine(src.quotes),
      samples: mine(src.samples),
      blends: mine(src.blends),
      items: mine(src.items, 'customerEmail').sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
      messages: mine(src.messages, 'buyerEmail').sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt))),
    });
  } catch (err) {
    next(err);
  }
});

// Deletes a customer and every record tied to their email across all CRM source collections
// (enquiries, quotes, sample kits, custom blends, plant tours, buyer-portal account, notes/tasks, messages).
// Restricted to super_admin given the blast radius of removing a full customer history at once.
router.delete('/customers/:email', requireRole('super_admin'), async (req, res, next) => {
  try {
    const email = norm(decodeURIComponent(req.params.email));
    if (!email) return res.status(400).json({ error: 'Invalid email' });

    const targets = [
      ['buyerUsers', 'email'],
      ['enquiries', 'email'],
      ['quotes', 'email'],
      ['sampleOrders', 'email'],
      ['customBlends', 'email'],
      ['plantTours', 'email'],
      ['messages', 'buyerEmail'],
      ['crmItems', 'customerEmail'],
    ];
    let deletedCount = 0;
    for (const [collection, field] of targets) {
      const rows = await db[collection].find({});
      const matches = rows.filter((r) => norm(r[field]) === email);
      for (const row of matches) {
        await db[collection].deleteById(row._id);
        deletedCount += 1;
      }
    }
    if (deletedCount === 0) return res.status(404).json({ error: 'Customer not found' });

    await recordAudit(req, {
      action: 'DELETE_CRM_CUSTOMER',
      resource: 'Customer',
      resourceId: email,
      details: `Removed ${deletedCount} record(s) across all CRM sources for ${email}`,
    });
    res.json({ ok: true, deleted: deletedCount });
  } catch (err) {
    next(err);
  }
});

router.post('/items', async (req, res, next) => {
  try {
    const type = String(req.body?.type || '');
    const email = norm(req.body?.customerEmail);
    const text = cleanPlainText(String(req.body?.text || '')).slice(0, type === 'tag' ? 30 : 1000);
    if (!['note', 'task', 'tag'].includes(type)) return res.status(400).json({ error: 'Type must be note, task or tag' });
    if (!email || !text) return res.status(400).json({ error: 'Customer and text are required' });
    let dueAt = null;
    if (type === 'task' && req.body?.dueAt) {
      const d = new Date(req.body.dueAt);
      if (Number.isNaN(d.getTime())) return res.status(400).json({ error: 'Invalid due date' });
      dueAt = d.toISOString();
    }
    if (type === 'tag') {
      const dup = (await db.crmItems.find({ customerEmail: email, type: 'tag' })).find((t) => norm(t.text) === norm(text));
      if (dup) return res.json({ item: dup });
    }
    const item = await db.crmItems.create({ customerEmail: email, type, text, dueAt, done: false, createdBy: req.admin?.email || '' });
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

router.patch('/items/:id', async (req, res, next) => {
  try {
    const updates = {};
    if (typeof req.body?.done === 'boolean') updates.done = req.body.done;
    if (typeof req.body?.text === 'string') updates.text = cleanPlainText(req.body.text).slice(0, 1000);
    if (!Object.keys(updates).length) return res.status(400).json({ error: 'Nothing to update' });
    const item = await db.crmItems.updateById(req.params.id, updates);
    if (!item) return res.status(404).json({ error: 'Item not found' });
    res.json({ item });
  } catch (err) {
    next(err);
  }
});

router.delete('/items/:id', async (req, res, next) => {
  try {
    const gone = await db.crmItems.deleteById(req.params.id);
    if (!gone) return res.status(404).json({ error: 'Item not found' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// All open tasks across customers, soonest due first (the reminder list).
router.get('/tasks', async (_req, res, next) => {
  try {
    const [items, src] = await Promise.all([db.crmItems.find({ type: 'task' }), loadSources()]);
    const customers = new Map(buildCustomers(src).map((c) => [c.email, c]));
    const today = new Date(new Date().toDateString());
    const tasks = items
      .filter((t) => !t.done)
      .map((t) => ({
        ...t,
        companyName: customers.get(norm(t.customerEmail))?.companyName || '',
        overdue: Boolean(t.dueAt) && new Date(t.dueAt) < today,
      }))
      .sort((a, b) => (a.dueAt || '9999').localeCompare(b.dueAt || '9999'));
    res.json({ tasks });
  } catch (err) {
    next(err);
  }
});

/* ------------------------------------------------------------------ sales reports */

router.get('/reports', async (req, res, next) => {
  try {
    const days = Math.min(365, Math.max(7, Number(req.query.days) || 90));
    const since = new Date(Date.now() - days * 86400000).toISOString();
    const src = await loadSources();
    const inRange = (r) => String(r.createdAt) >= since;
    const enquiries = src.enquiries.filter(inRange);
    const quotes = src.quotes.filter(inRange);

    const countBy = (rows, fn) => {
      const m = new Map();
      rows.forEach((r) => {
        const k = fn(r) || 'Unknown';
        m.set(k, (m.get(k) || 0) + 1);
      });
      return [...m.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
    };

    const countryByEmail = new Map();
    src.buyers.forEach((b) => countryByEmail.set(norm(b.email), b.country));
    src.samples.forEach((s) => !countryByEmail.has(norm(s.email)) && countryByEmail.set(norm(s.email), s.country));

    // Quote line items -> demand and value per product
    const productAgg = new Map();
    quotes.forEach((q) =>
      (q.items || []).forEach((it) => {
        const a = productAgg.get(it.productName) || { label: it.productName, quotes: 0, kg: 0, valueInr: 0 };
        a.quotes += 1;
        a.kg += Number(it.quantityKg) || 0;
        a.valueInr += Number(it.lineTotalInr) || 0;
        productAgg.set(it.productName, a);
      })
    );

    const approved = quotes.filter((q) => q.status === 'Approved');
    const monthly = new Map();
    const bump = (rows, field, valueFn) =>
      rows.forEach((r) => {
        const k = String(r.createdAt).slice(0, 7);
        const m = monthly.get(k) || { month: k, enquiries: 0, quotes: 0, approvedValueInr: 0 };
        m[field] += valueFn ? valueFn(r) : 1;
        monthly.set(k, m);
      });
    bump(enquiries, 'enquiries');
    bump(quotes, 'quotes');
    bump(approved, 'approvedValueInr', (q) => Number(q.totalEstimatedInr) || 0);

    res.json({
      days,
      totals: {
        enquiries: enquiries.length,
        quotes: quotes.length,
        approvedQuotes: approved.length,
        conversionPct: quotes.length ? Math.round((approved.length / quotes.length) * 1000) / 10 : 0,
        enquiryToQuotePct: enquiries.length ? Math.round((quotes.length / enquiries.length) * 1000) / 10 : 0,
        approvedValueInr: approved.reduce((s, q) => s + (Number(q.totalEstimatedInr) || 0), 0),
        pipelineValueInr: quotes.filter((q) => q.status !== 'Approved').reduce((s, q) => s + (Number(q.totalEstimatedInr) || 0), 0),
        customers: buildCustomers(src).length,
      },
      leadsByProduct: countBy(enquiries, (e) => e.productInterest).slice(0, 10),
      leadsByStatus: countBy(enquiries, (e) => e.status),
      quotesByStatus: countBy(quotes, (q) => q.status),
      leadsByCountry: countBy([...enquiries, ...quotes], (r) => countryByEmail.get(norm(r.email))).slice(0, 10),
      topProducts: [...productAgg.values()].sort((a, b) => b.valueInr - a.valueInr).slice(0, 10),
      monthly: [...monthly.values()].sort((a, b) => a.month.localeCompare(b.month)),
    });
  } catch (err) {
    next(err);
  }
});

/* ------------------------------------------------------------------ buyer message inbox */

router.get('/messages', async (_req, res, next) => {
  try {
    const all = await db.messages.find({}, { sort: { createdAt: 1 } });
    const threads = new Map();
    all.forEach((m) => {
      const t = threads.get(m.buyerEmail) || {
        buyerEmail: m.buyerEmail, buyerName: m.buyerName, companyName: m.companyName,
        last: null, unread: 0, count: 0,
      };
      t.last = m;
      t.count += 1;
      if (m.from === 'buyer' && !m.readByTeam) t.unread += 1;
      if (m.buyerName) t.buyerName = m.buyerName;
      if (m.companyName) t.companyName = m.companyName;
      threads.set(m.buyerEmail, t);
    });
    const list = [...threads.values()].sort((a, b) => String(b.last.createdAt).localeCompare(String(a.last.createdAt)));
    res.json({ threads: list, unread: list.reduce((s, t) => s + t.unread, 0) });
  } catch (err) {
    next(err);
  }
});

router.get('/messages/:email', async (req, res, next) => {
  try {
    const email = norm(decodeURIComponent(req.params.email));
    const msgs = await db.messages.find({ buyerEmail: email }, { sort: { createdAt: 1 } });
    for (const m of msgs) {
      if (m.from === 'buyer' && !m.readByTeam) await db.messages.updateById(m._id, { readByTeam: true });
    }
    res.json({ messages: msgs.map((m) => ({ ...m, readByTeam: true })) });
  } catch (err) {
    next(err);
  }
});

router.post('/messages/:email', async (req, res, next) => {
  try {
    const email = norm(decodeURIComponent(req.params.email));
    const text = cleanPlainText(String(req.body?.text || '')).slice(0, 2000);
    if (!text) return res.status(400).json({ error: 'Message cannot be empty' });
    const buyer = await db.buyerUsers.findOne({ email });
    if (!buyer) return res.status(404).json({ error: 'This customer has no buyer-portal account yet' });
    const message = await db.messages.create({
      buyerEmail: email,
      buyerName: buyer.name,
      companyName: buyer.companyName,
      reference: cleanPlainText(String(req.body?.reference || '')).slice(0, 40),
      from: 'team',
      senderName: 'NutraGen Export Desk',
      text,
      readByTeam: true,
      readByBuyer: false,
    });
    res.status(201).json({ message });
  } catch (err) {
    next(err);
  }
});

export default router;
