import { Router } from 'express';
import { db } from '../db/repository.js';
import { env } from '../config/env.js';
import { CATEGORIES } from '../data/categories.js';

const router = Router();
const LANGS = ['en', 'de', 'ar', 'es'];

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

router.get('/sitemap.xml', async (_req, res, next) => {
  try {
    const [blogs, products] = await Promise.all([
      db.blogs.find({ status: 'Published' }),
      db.products.find({}),
    ]);

    const now = new Date().toISOString().split('T')[0];
    const urls = [
      { loc: `${env.siteUrl}/`, lastmod: now, changefreq: 'weekly', priority: '1.0' },
      { loc: `${env.siteUrl}/products`, lastmod: now, changefreq: 'weekly', priority: '0.95' },
      { loc: `${env.siteUrl}/process`, lastmod: now, changefreq: 'monthly', priority: '0.85' },
      { loc: `${env.siteUrl}/bulk-quote`, lastmod: now, changefreq: 'weekly', priority: '0.9' },
      { loc: `${env.siteUrl}/quality`, lastmod: now, changefreq: 'monthly', priority: '0.85' },
      { loc: `${env.siteUrl}/contact`, lastmod: now, changefreq: 'monthly', priority: '0.8' },
      { loc: `${env.siteUrl}/blog`, lastmod: now, changefreq: 'daily', priority: '0.9' },
      { loc: `${env.siteUrl}/categories`, lastmod: now, changefreq: 'weekly', priority: '0.9' },
      { loc: `${env.siteUrl}/about`, lastmod: now, changefreq: 'monthly', priority: '0.7' },
      { loc: `${env.siteUrl}/privacy`, lastmod: now, changefreq: 'yearly', priority: '0.2' },
      { loc: `${env.siteUrl}/terms`, lastmod: now, changefreq: 'yearly', priority: '0.2' },
      { loc: `${env.siteUrl}/shipping-returns`, lastmod: now, changefreq: 'yearly', priority: '0.3' },
      ...CATEGORIES.map((c) => ({
        loc: `${env.siteUrl}/category/${c.slug}`,
        lastmod: now,
        changefreq: 'weekly',
        priority: '0.9',
      })),
      ...products.map((p) => ({
        loc: `${env.siteUrl}/products/${p.slug}`,
        lastmod: (p.updatedAt || now).slice(0, 10),
        changefreq: 'weekly',
        priority: '0.85',
      })),
      ...blogs
        .filter((b) => !b.scheduleDate || new Date(b.scheduleDate) <= new Date())
        .map((b) => ({
          loc: `${env.siteUrl}/blog/${b.slug}`,
          lastmod: (b.updatedAt || b.publishDate || now).slice(0, 10),
          changefreq: 'weekly',
          priority: '0.8',
        })),
    ];

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
      ...urls.map((u) => {
        const alternates = LANGS.map(
          (l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${escapeXml(u.loc)}?lang=${l}"/>`
        ).join('\n');
        return `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${escapeXml(u.lastmod)}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(u.loc)}"/>
${alternates}
  </url>`;
      }),
      '</urlset>',
    ].join('\n');

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(xml);
  } catch (err) {
    next(err);
  }
});

router.get('/robots.txt', async (_req, res, next) => {
  try {
    const settings = await db.seoSettings.findOne({ key: 'global' });
    const robots =
      settings?.robotsTxt ||
      `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${env.siteUrl}/sitemap.xml\n`;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(robots);
  } catch (err) {
    next(err);
  }
});

// LLMS.txt — Proposed markdown specification to help AI tools parse NutraGen / NutraGen Agro entities
router.get('/llms.txt', async (_req, res, next) => {
  try {
    const [products, settings] = await Promise.all([
      db.products.find({}),
      db.seoSettings.findOne({ key: 'global' }),
    ]);

    const productLines = products
      .map(
        (p) =>
          `- [${p.name}](${env.siteUrl}/products/${p.slug}): ${p.botanicalName || p.category} (${p.form}, MOQ ${p.moqKg} kg, HS ${p.hsCode || '1211.90'}) — ${p.shortDescription}`
      )
      .join('\n');

    const content = `# NutraGen Agro Tech Private Limited

> Preserving Nature. Delivering Quality. From Farm to Wellness. Indian manufacturer & exporter of USDA/EU Organic botanical powders, capsules, superfoods, and dehydrated vegetables.

## Facilities & Contact
- Manufacturing Unit: ${settings?.manufacturingAddress || '96, Main Choraha, Raipuria, Pali, Rajasthan, India'}
- Corporate Office: ${settings?.corporateAddress || '8/B Jay Santoshi Appt., Opp. Jivan Park, N/H 8, Isanpur (Near Narol Circle), Ahmedabad, Gujarat, India'}
- WhatsApp / Phone: ${settings?.contactPhone || '+91 79845 07975'}
- Export Desk Email: ${settings?.contactEmail || 'exports@nutragenagrotech.com'}

## Key Interactive B2B Pages
- [Export Product Catalogue](${env.siteUrl}/products): Browse all certified organic botanicals, capsules, powders, and dehydrated ingredients with Technical Data Sheets (PDF).
- [8-Stage Processing & Sterilization](${env.siteUrl}/process): Shade-drying (<42°C), EtO-free steam sterilization, and 100-mesh cryo-milling.
- [Export Quote, Margin & OEM Studio](${env.siteUrl}/bulk-quote): Calculate FOB/CIF prices in USD/EUR/AED/GBP/INR, destination customs duties, distributor margins, and custom OEM blends.
- [Compliance & Batch Traceability Vault](${env.siteUrl}/quality): Verify harvest lot codes and download compliance dossiers (USDA NOP, EU TRACES TC, ISO 22000, Halal, Kosher).
- [Journal & Buyer Guides](${env.siteUrl}/blog): Export regulations, heavy-metal ICP-MS standards, and botanical sourcing guides.
- [XML Sitemap](${env.siteUrl}/sitemap.xml)

## Product Categories
${CATEGORIES.map((c) => `- [${c.name}](${env.siteUrl}/category/${c.slug}): ${c.tagline}`).join('\n')}

## Flagship Organic Products & Export Catalogue
${productLines}
`;

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(content);
  } catch (err) {
    next(err);
  }
});

export default router;
