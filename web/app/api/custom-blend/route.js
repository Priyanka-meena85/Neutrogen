import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { customBlendSchema } from '@/lib/validators/schemas';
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

  const parsed = customBlendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid custom formulation request', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const blendCode = generateCode('NZB');
  const created = await db.customBlends.create({
    blendCode,
    ...parsed.data,
    status: 'Pending',
  });

  dispatchExportNotification('NEW_CUSTOM_BLEND', created);
  emitAdminEvent('NEW_CUSTOM_BLEND', `Custom OEM Blend ${created.blendCode} (${created.quantityKg} kg)`, created);

  return NextResponse.json(
    {
      message:
        'Custom OEM formulation request logged! Our R&D lab will share pilot pricing & sample timeline within 1 business day.',
      blendCode: created.blendCode,
      customBlend: created,
    },
    { status: 201 }
  );
}
