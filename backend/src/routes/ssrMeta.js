import fs from 'fs';
import { db } from '../db/repository.js';
import { env } from '../config/env.js';
import { CATEGORY_BY_SLUG } from '../data/categories.js';
import { DIST_INDEX } from '../config/paths.js';

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const STATIC_META = {
  '/products': {
    title: 'Organic Botanicals & Superfoods Catalogue | Neutrazine Agrotec',
    description:
      'Explore USDA & EU Organic Moringa, Ashwagandha, Lakadong Turmeric, Tulsi, Amla, Wheatgrass, and dehydrated organic ingredients.',
  },
  '/process': {
    title: '8-Stage Organic Dehydration & EtO-Free Steam Sterilization | Neutrazine',
    description:
      'Discover how Neutrazine Agrotec processes shade-dried Moringa, leaf-free Ashwagandha, and cryo-milled superfoods with <5% moisture.',
  },
  '/bulk-quote': {
    title: 'Export Landed Cost Calculator & Custom OEM Blend Builder | Neutrazine',
    description:
      'Calculate multi-currency FOB/CIF export pricing, import duties by country, 20ft FCL container load, and custom OEM formulations.',
  },
  '/quality': {
    title: 'USDA/EU Organic Compliance Vault & Batch Traceability | Neutrazine',
    description:
      'Verify lot batch codes, download USDA NOP, EU TRACES TC, EtO-Free, and ICP-MS heavy metal compliance packs.',
  },
  '/contact': {
    title: 'Contact Export Desk & Order $99 R&D Sample Kit | Neutrazine Agrotec',
    description:
      'Request custom bulk pricing, 5-SKU DHL Express sample boxes, or speak with our Indian organic botanical export specialists.',
  },
  '/buyer': {
    title: 'International B2B Buyer Portal | Neutrazine Agrotec',
    description:
      'Manage container quotes, track R&D sample dispatches, download Proforma PDFs, and place 1-click reorders.',
  },
  '/blog': {
    title: 'Neutrazine Journal — Organic Botanical Export & Formulation Guides',
    description:
      'Actionable B2B insights on sourcing Organic Moringa, Ashwagandha Withanolides, EU TRACES compliance, and moisture storage SOPs.',
  },
};

export async function resolvePageMeta(urlPath) {
  const cleanPath = urlPath.split('?')[0].replace(/\/$/, '') || '/';
  const settings = await db.seoSettings.findOne({ key: 'global' });

  let title = settings?.siteTitle || 'Neutrazine Agrotec Private Limited (NutroGen Agro)';
  let description = settings?.siteDescription || 'Preserving Nature. Delivering Quality.';
  let ogImage = settings?.defaultOgImage || `${env.siteUrl}/images/nutrogen-flyer.webp`;
  if (ogImage.startsWith('/')) {
    ogImage = `${env.siteUrl}${ogImage}`;
  }
  const canonical = `${env.siteUrl}${cleanPath === '/' ? '/' : cleanPath}`;

  if (STATIC_META[cleanPath]) {
    title = STATIC_META[cleanPath].title;
    description = STATIC_META[cleanPath].description;
  } else if (cleanPath === '/categories') {
    title = 'Product Categories — Botanicals, Extracts, Spices, Teas & Seeds | Neutrazine';
    description = 'Browse all organic ingredient categories: botanicals, superfoods, extracts, spices, herbal teas, seeds and more.';
  } else if (cleanPath === '/about') {
    title = 'About Neutrazine Agrotec — Organic Botanical Manufacturer & Exporter';
    description = 'Learn about our farm-to-export process, facilities, quality commitments and the team behind NutroGen Agro.';
  } else if (cleanPath.startsWith('/category/')) {
    const cat = CATEGORY_BY_SLUG[cleanPath.replace('/category/', '').toLowerCase()];
    if (cat) {
      title = cat.metaTitle;
      description = cat.metaDescription;
    }
  } else if (cleanPath.startsWith('/products/')) {
    const slug = cleanPath.replace('/products/', '').toLowerCase();
    const prod = await db.products.findOne({ slug });
    if (prod) {
      title = prod.metaTitle || `${prod.name} Bulk Exporter | Neutrazine Agrotec`;
      description = prod.metaDescription || prod.shortDescription;
      const img = prod.image || ogImage;
      ogImage = img.startsWith('/') ? `${env.siteUrl}${img}` : img;
    }
  } else if (cleanPath.startsWith('/blog/')) {
    const slug = cleanPath.replace('/blog/', '').toLowerCase();
    const blog = await db.blogs.findOne({ slug });
    if (blog) {
      title = blog.metaTitle || blog.title;
      description = blog.metaDescription || blog.excerpt;
      const img = blog.ogImage || blog.coverImage || ogImage;
      ogImage = img.startsWith('/') ? `${env.siteUrl}${img}` : img;
    }
  }

  return {
    title,
    description,
    ogImage,
    canonical,
    gscVerificationCode: settings?.gscVerificationCode || '',
    bingVerificationCode: settings?.bingVerificationCode || '',
  };
}

export async function ssrHtmlMiddleware(req, res, next) {
  if (
    req.method !== 'GET' ||
    req.path.startsWith('/api') ||
    req.path.startsWith('/uploads') ||
    req.path === '/sitemap.xml' ||
    req.path === '/robots.txt' ||
    req.path === '/llms.txt' ||
    req.path.includes('.')
  ) {
    return next();
  }

  if (!fs.existsSync(DIST_INDEX)) {
    return next();
  }

  try {
    const html = fs.readFileSync(DIST_INDEX, 'utf8');
    const meta = await resolvePageMeta(req.path);
    const verificationTags = [
      meta.gscVerificationCode
        ? `<meta name="google-site-verification" content="${escapeHtml(meta.gscVerificationCode)}" />`
        : '',
      meta.bingVerificationCode
        ? `<meta name="msvalidate.01" content="${escapeHtml(meta.bingVerificationCode)}" />`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    const injected = html
      .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(meta.title)}</title>`)
      .replace(
        '</head>',
        `<meta property="og:type" content="website" />
<meta property="og:site_name" content="Neutrazine Agrotec (NutroGen Agro)" />
<meta property="og:title" content="${escapeHtml(meta.title)}" />
<meta property="og:description" content="${escapeHtml(meta.description)}" />
<meta property="og:image" content="${escapeHtml(meta.ogImage)}" />
<meta property="og:url" content="${escapeHtml(meta.canonical)}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escapeHtml(meta.title)}" />
<meta name="twitter:description" content="${escapeHtml(meta.description)}" />
<meta name="twitter:image" content="${escapeHtml(meta.ogImage)}" />
<link rel="canonical" href="${escapeHtml(meta.canonical)}" />
${verificationTags}
</head>`
      );

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(injected);
  } catch {
    return next();
  }
}
