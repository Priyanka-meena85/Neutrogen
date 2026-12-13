import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { enquirySchema } from '@/lib/validators/schemas';
import { clientIp, submissionRateLimit, tooManyRequests, verifyTurnstileIfEnabled } from '@/lib/middleware/security';
import { dispatchExportNotification } from '@/lib/services/notifyService';
import { emitAdminEvent } from '@/lib/services/eventBus';
import { generateCode } from '@/lib/utils/codes';
import crypto from 'crypto';

export async function POST(request) {
  if (!submissionRateLimit(request)) return tooManyRequests('Too many requests, please try again later.');

  const body = await request.json().catch(() => ({}));
  const turnstileError = await verifyTurnstileIfEnabled(
    body?.turnstileToken || body?.['cf-turnstile-response'],
    clientIp(request)
  );
  if (turnstileError) return turnstileError;

  const parsed = enquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid enquiry data', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  let enquiryCode = generateCode('NZ');
  const existing = await db.enquiries.findOne({ enquiryCode });
  if (existing) {
    enquiryCode = `NZ-${crypto.randomInt(10000, 99999)}`;
  }

  const created = await db.enquiries.create({
    enquiryCode,
    ...parsed.data,
    status: 'New',
  });

  dispatchExportNotification('NEW_ENQUIRY', created);
  emitAdminEvent('NEW_ENQUIRY', `New Enquiry ${created.enquiryCode} from ${created.companyName}`, created);

  return NextResponse.json(
    {
      message: 'Enquiry received successfully. Our B2B export desk will contact you within 4 business hours.',
      enquiryCode: created.enquiryCode,
      enquiry: created,
    },
    { status: 201 }
  );
}
