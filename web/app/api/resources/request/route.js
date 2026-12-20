import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db/repository';
import { env } from '@/lib/config/env';
import { clientIp, submissionRateLimit, tooManyRequests, verifyTurnstileIfEnabled, readJsonBody } from '@/lib/middleware/security';
import { dispatchExportNotification } from '@/lib/services/notifyService';
import { emitAdminEvent } from '@/lib/services/eventBus';
import { RESOURCES, signResourceToken } from '@/lib/utils/resourceToken';

const resourceRequestSchema = z.object({
  name: z.string().trim().min(2).max(100),
  companyName: z.string().trim().min(2).max(140),
  email: z.string().trim().toLowerCase().email().max(150),
  resource: z.enum(Object.keys(RESOURCES)).default('catalogue'),
});

export async function POST(request) {
  if (!submissionRateLimit(request)) return tooManyRequests('Too many requests, please try again later.');

  const body = await readJsonBody(request);
  const turnstileError = await verifyTurnstileIfEnabled(
    body?.turnstileToken || body?.['cf-turnstile-response'],
    clientIp(request)
  );
  if (turnstileError) return turnstileError;

  const parsed = resourceRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Please complete all fields.' }, { status: 400 });
  }
  const { name, companyName, email, resource } = parsed.data;
  const info = RESOURCES[resource];
  const downloadUrl = `${env.siteUrl}${info.path}?token=${encodeURIComponent(signResourceToken(resource))}`;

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

  return NextResponse.json(
    { downloadUrl: `${info.path}?token=${encodeURIComponent(signResourceToken(resource))}` },
    { status: 201 }
  );
}
