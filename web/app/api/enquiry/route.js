import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { enquirySchema } from '@/lib/validators/schemas';
import { clientIp, submissionRateLimit, tooManyRequests, verifyTurnstileIfEnabled, readJsonBody } from '@/lib/middleware/security';
import { dispatchExportNotification } from '@/lib/services/notifyService';
import { emitAdminEvent } from '@/lib/services/eventBus';
import { createWithUniqueCode } from '@/lib/utils/codes';

export async function POST(request) {
  if (!submissionRateLimit(request)) return tooManyRequests('Too many requests, please try again later.');

  const body = await readJsonBody(request);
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

  const created = await createWithUniqueCode(db.enquiries, 'enquiryCode', 'NZ', () => ({
    ...parsed.data,
    status: 'New',
  }));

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
