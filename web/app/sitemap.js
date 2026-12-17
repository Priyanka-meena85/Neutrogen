import { db } from '@/lib/db/repository';
import { env } from '@/lib/config/env';
import { CATEGORIES } from '@/lib/data/categories';

const LANGS = ['en', 'de', 'ar', 'es'];

// MongoDB (via mongoose .lean()) returns updatedAt as a real Date object, while the local
// JSON store keeps it as an ISO string — this normalizes either into "YYYY-MM-DD".
function toDateOnly(value, fallback) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return fallback;
  return date.toISOString().slice(0, 10);
}

function withAlternates(loc) {
  const languages = {};
  for (const l of LANGS) languages[l] = `${loc}?lang=${l}`;
  return { languages };
}

export default async function sitemap() {
  const [blogs, products] = await Promise.all([
    db.blogs.find({ status: 'Published' }),
    db.products.find({}),
  ]);

  const now = new Date().toISOString().split('T')[0];

  const staticUrls = [
    { loc: `${env.siteUrl}/`, lastmod: now, changefreq: 'weekly', priority: 1.0 },
    { loc: `${env.siteUrl}/products`, lastmod: now, changefreq: 'weekly', priority: 0.95 },
    { loc: `${env.siteUrl}/process`, lastmod: now, changefreq: 'monthly', priority: 0.85 },
    { loc: `${env.siteUrl}/bulk-quote`, lastmod: now, changefreq: 'weekly', priority: 0.9 },
    { loc: `${env.siteUrl}/quality`, lastmod: now, changefreq: 'monthly', priority: 0.85 },
    { loc: `${env.siteUrl}/contact`, lastmod: now, changefreq: 'monthly', priority: 0.8 },
    { loc: `${env.siteUrl}/blog`, lastmod: now, changefreq: 'daily', priority: 0.9 },
    { loc: `${env.siteUrl}/categories`, lastmod: now, changefreq: 'weekly', priority: 0.9 },
    { loc: `${env.siteUrl}/about`, lastmod: now, changefreq: 'monthly', priority: 0.7 },
    { loc: `${env.siteUrl}/privacy`, lastmod: now, changefreq: 'yearly', priority: 0.2 },
    { loc: `${env.siteUrl}/terms`, lastmod: now, changefreq: 'yearly', priority: 0.2 },
    { loc: `${env.siteUrl}/shipping-returns`, lastmod: now, changefreq: 'yearly', priority: 0.3 },
  ];

  const categoryUrls = CATEGORIES.map((c) => ({
    loc: `${env.siteUrl}/category/${c.slug}`,
    lastmod: now,
    changefreq: 'weekly',
    priority: 0.9,
  }));

  const productUrls = products.map((p) => ({
    loc: `${env.siteUrl}/products/${p.slug}`,
    lastmod: toDateOnly(p.updatedAt, now),
    changefreq: 'weekly',
    priority: 0.85,
  }));

  const blogUrls = blogs
    .filter((b) => !b.scheduleDate || new Date(b.scheduleDate) <= new Date())
    .map((b) => ({
      loc: `${env.siteUrl}/blog/${b.slug}`,
      lastmod: toDateOnly(b.updatedAt || b.publishDate, now),
      changefreq: 'weekly',
      priority: 0.8,
    }));

  return [...staticUrls, ...categoryUrls, ...productUrls, ...blogUrls].map((u) => ({
    url: u.loc,
    lastModified: u.lastmod,
    changeFrequency: u.changefreq,
    priority: u.priority,
    alternates: withAlternates(u.loc),
  }));
}
