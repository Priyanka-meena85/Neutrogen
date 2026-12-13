import { NextResponse } from 'next/server';
import { getActiveDbMode, getDbDegradedReason } from '@/lib/db/repository';
import { env } from '@/lib/config/env';

export async function GET() {
  const storage = getActiveDbMode();
  const degradedReason = getDbDegradedReason();
  const persistent = storage === 'mongodb' || !env.isServerless;
  return NextResponse.json({
    ok: true,
    service: 'nutragen-agrotec-web',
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
}
