import bcrypt from 'bcryptjs';
import { db } from '../db/repository.js';
import { env } from '../config/env.js';
import { INITIAL_PRODUCTS } from './productsSeed.js';
import { EXTRA_PRODUCTS } from './productsSeedExtra.js';
import { VEGETABLE_PRODUCTS } from './productsSeedVegetables.js';
import { INITIAL_BLOGS } from './blogsSeed.js';
import { slugify } from '../utils/sanitize.js';

const INITIAL_BATCHES = [
  {
    batchCode: 'NZ-2026-1124',
    productName: 'Organic Moringa Leaf Powder (100 Mesh)',
    packingDate: '2026-11-24',
    expiryDate: '2028-11-23',
    moisturePercent: '4.3%',
    microbialCount: 'TPC < 10,000 CFU/g | Heavy Metals & EtO: ND (USP/EU)',
    farmOrigin: 'Dindigul NPOP Organic Cluster #14, Tamil Nadu, India',
    labReportId: 'LAB-NZ-2026-8841',
    qcStatus: 'PASSED',
  },
  {
    batchCode: 'NZ-2026-1189',
    productName: 'Organic Ashwagandha Root Powder (>2.5% Withanolides)',
    packingDate: '2026-11-18',
    expiryDate: '2028-11-17',
    moisturePercent: '4.6%',
    microbialCount: 'Leaf-Free Verified | HPLC Withanolides: 2.84% | EtO-Free',
    farmOrigin: 'Neemuch Organic Contract Farm #09, MP, India',
    labReportId: 'LAB-NZ-2026-8892',
    qcStatus: 'PASSED',
  },
  {
    batchCode: 'NZ-2026-1205',
    productName: 'Organic Lakadong Turmeric Powder (5.6% Curcumin)',
    packingDate: '2026-11-29',
    expiryDate: '2028-11-28',
    moisturePercent: '4.2%',
    microbialCount: 'Lead < 0.2 ppm | Aflatoxins: Absent | USDA/EU Organic',
    farmOrigin: 'Jaintia Hills Organic Co-op, Meghalaya, India',
    labReportId: 'LAB-NZ-2026-8910',
    qcStatus: 'PASSED',
  },
  {
    batchCode: 'NZ-2026-1042',
    productName: 'Organic Safed Musli Powder (38%+ Natural Saponins)',
    packingDate: '2026-11-28',
    expiryDate: '2028-11-27',
    moisturePercent: '4.4%',
    microbialCount: 'Pure Peeled Root | Saponins: 39.2% | EtO-Free',
    farmOrigin: 'Raipuria Organic Cluster #04, Pali, Rajasthan, India',
    labReportId: 'LAB-NZ-2026-8703',
    qcStatus: 'PASSED',
  },
];

export async function seedDatabase() {
  // Insert any catalogue product whose slug is missing (also back-fills new categories on existing databases)
  let insertedProducts = 0;
  for (const p of [...INITIAL_PRODUCTS, ...EXTRA_PRODUCTS, ...VEGETABLE_PRODUCTS]) {
    const exists = await db.products.findOne({ slug: p.slug });
    if (!exists) {
      await db.products.create(p);
      insertedProducts += 1;
    } else if (VEGETABLE_PRODUCTS.includes(p) && exists.needsReview && exists.image === '/images/moringa-powder.webp') {
      // Replace the earlier generic placeholder with the NutraGen-branded pack image
      await db.products.updateById(exists._id, { image: p.image });
    } else if (p.needsReview && exists.needsReview === undefined) {
      // Back-fill the placeholder flag on databases seeded before it existed
      await db.products.updateById(exists._id, { needsReview: true });
    }
  }
  if (insertedProducts > 0) {
    console.log(`[Seed] Inserted ${insertedProducts} catalogue products`);
  }

  const DEFAULT_BLOG_CATEGORIES = ['Organic Botanicals', 'Export Guide', 'Nutraceutical Business', 'Storage & Quality'];
  for (const name of DEFAULT_BLOG_CATEGORIES) {
    const exists = await db.blogCategories.findOne({ name });
    if (!exists) {
      await db.blogCategories.create({ name, slug: slugify(name) });
    }
  }

  const blogCount = await db.blogs.count();
  if (blogCount === 0) {
    for (const b of INITIAL_BLOGS) {
      await db.blogs.create({
        ...b,
        canonicalUrl: `${env.siteUrl}/blog/${b.slug}`,
        ogImage: b.coverImage,
      });
    }
    console.log(`[Seed] Inserted ${INITIAL_BLOGS.length} organic SEO articles`);
  }

  const batchCount = await db.batchRecords.count();
  if (batchCount === 0) {
    for (const batch of INITIAL_BATCHES) {
      await db.batchRecords.create(batch);
    }
    console.log(`[Seed] Inserted ${INITIAL_BATCHES.length} batch traceability records`);
  }

  const adminCount = await db.adminUsers.count();
  if (adminCount === 0) {
    const passwordHash = env.adminPassword ? await bcrypt.hash(env.adminPassword, 12) : env.adminPasswordHash;
    await db.adminUsers.create({
      name: env.adminName,
      email: env.adminEmail,
      passwordHash,
      role: 'super_admin',
      tokenVersion: 0,
    });
    console.log(`[Seed] Created default admin account: ${env.adminEmail}`);
  }

  const seoSettings = await db.seoSettings.findOne({ key: 'global' });
  if (!seoSettings) {
    await db.seoSettings.create({
      key: 'global',
      siteTitle: 'NutraGen Agro Tech Private Limited | Organic Moringa, Ashwagandha & Safed Musli',
      siteDescription:
        'Preserving Nature. Delivering Quality. From Farm to Wellness. Certified Indian manufacturer & exporter of Organic Moringa Capsules, Moringa Leaf Powder, Ashwagandha Powder & Safed Musli Powder — serving B2B importers across the USA, UK, Europe, UAE and Africa, plus direct retail orders across India.',
      defaultOgImage: '/images/nutragen-flyer.webp',
      googleAnalyticsId: '',
      gscVerificationCode: '',
      robotsTxt: `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${env.siteUrl}/sitemap.xml\n`,
      contactPhone: '+91 96946 98030',
      contactEmail: 'exports@nutragenagrotech.com',
      whatsappNumber: '919694698030',
      manufacturingAddress: '96, Main Choraha, Raipuria, Pali, Rajasthan, India',
      corporateAddress:
        '8/B Jay Santoshi Appt., Opp. Jivan Park, N/H 8, Isanpur (Near Narol Circle), Ahmedabad, Gujarat, India',
      officeAddress:
        '8/B Jay Santoshi Appt., Opp. Jivan Park, N/H 8, Isanpur (Near Narol Circle), Ahmedabad, Gujarat, India',
      gstPlaceholder: '27AABCN0000A1Z5 (Placeholder)',
      cinPlaceholder: 'U15100MH2026PTC000000 (Placeholder)',
    });
    console.log('[Seed] Initialized global SEO & contact settings');
  }
}
