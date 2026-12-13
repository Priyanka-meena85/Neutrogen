import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { sampleKitSchema } from '@/lib/validators/schemas';
import { clientIp, submissionRateLimit, tooManyRequests, verifyTurnstileIfEnabled } from '@/lib/middleware/security';
import { dispatchExportNotification } from '@/lib/services/notifyService';
import { emitAdminEvent } from '@/lib/services/eventBus';
import { generateCode } from '@/lib/utils/codes';

export async function POST(request) {
  if (!submissionRateLimit(request)) return tooManyRequests('Too many requests, please try again later.');

  const body = await request.json().catch(() => ({}));
  const turnstileError = await verifyTurnstileIfEnabled(
    body?.turnstileToken || body?.['cf-turnstile-response'],
    clientIp(request)
  );
  if (turnstileError) return turnstileError;

  const parsed = sampleKitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid sample kit order', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const sampleCode = generateCode('NZS');
  const created = await db.sampleOrders.create({
    sampleCode,
    ...parsed.data,
    feeUsd: 99,
    paymentStatus: 'Pending',
    trackingNumber: '',
    status: 'Requested',
  });

  dispatchExportNotification('NEW_SAMPLE_KIT', created);
  emitAdminEvent('NEW_SAMPLE_KIT', `New $99 Sample Kit ${created.sampleCode} (${created.country})`, created);

  return NextResponse.json(
    {
      message:
        'R&D Sample Kit order logged! Complete payment below or await our DHL Express link within 4 business hours.',
      sampleCode: created.sampleCode,
      sampleOrder: created,
    },
    { status: 201 }
  );
}
