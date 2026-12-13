import { db } from '@/lib/db/repository';
import { env } from '@/lib/config/env';
import { CATEGORIES } from '@/lib/data/categories';

// Markdown specification to help AI tools parse the NutraGen Agro Tech site/entities.
export async function GET() {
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

  return new Response(content, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
