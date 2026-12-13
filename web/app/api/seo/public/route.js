import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';

export async function GET() {
  const settings = await db.seoSettings.findOne({ key: 'global' });
  return NextResponse.json({
    siteTitle: settings?.siteTitle || 'NutraGen Agro Tech Private Limited | Organic Botanicals',
    siteDescription: settings?.siteDescription || '',
    defaultOgImage: settings?.defaultOgImage || '/images/nutragen-flyer.webp',
    googleAnalyticsId: settings?.googleAnalyticsId || '',
    gscVerificationCode: settings?.gscVerificationCode || '',
    bingVerificationCode: settings?.bingVerificationCode || '',
    contactPhone: settings?.contactPhone || '+91 96946 98030',
    contactEmail: settings?.contactEmail || 'exports@nutragenagrotech.com',
    whatsappNumber: settings?.whatsappNumber || '919694698030',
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
}
