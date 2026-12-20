import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { plantTourSchema } from '@/lib/validators/schemas';
import { clientIp, submissionRateLimit, tooManyRequests, verifyTurnstileIfEnabled, readJsonBody } from '@/lib/middleware/security';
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

  const parsed = plantTourSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid plant tour booking' }, { status: 400 });
  }
  const created = await createWithUniqueCode(db.plantTours, 'tourCode', 'NZT', () => ({
    ...parsed.data,
    status: 'Requested',
  }));
  emitAdminEvent('NEW_PLANT_TOUR', `Video Plant Tour ${created.tourCode} (${created.companyName})`, created);
  return NextResponse.json(
    {
      message: 'Video plant audit tour scheduled! We will confirm your WhatsApp/Zoom link shortly.',
      tourCode: created.tourCode,
      plantTour: created,
    },
    { status: 201 }
  );
}
