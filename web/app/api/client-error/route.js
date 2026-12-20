import { db } from '@/lib/db/repository';
import { clientIp, submissionRateLimit, tooManyRequests, readJsonBody } from '@/lib/middleware/security';

// Lightweight browser error reporting (visible in Admin > Audit logs as CLIENT_ERROR).
export async function POST(request) {
  if (!submissionRateLimit(request)) return tooManyRequests('Too many requests, please try again later.');

  try {
    const body = await readJsonBody(request);
    const clip = (v, n) => String(v ?? '').replace(/\s+/g, ' ').slice(0, n);
    await db.auditLogs.create({
      adminId: 'client',
      adminEmail: 'browser',
      action: 'CLIENT_ERROR',
      resource: 'Frontend',
      resourceId: clip(body?.url, 120),
      details: clip(body?.message, 300),
      ip: clientIp(request),
      userAgent: clip(request.headers.get('user-agent'), 160),
    });
  } catch {
    /* never fail the page because error reporting failed */
  }
  return new Response(null, { status: 204 });
}
