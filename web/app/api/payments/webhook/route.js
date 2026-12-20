import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { env } from '@/lib/config/env';
import { emitAdminEvent } from '@/lib/services/eventBus';
import { sanitizeBody } from '@/lib/middleware/security';

function verifyStripeWebhookSignature(request, rawBody, secret) {
  const sigHeader = request.headers.get('stripe-signature') || '';
  if (!sigHeader || !rawBody) return false;
  const parts = {};
  for (const seg of sigHeader.split(',')) {
    const [k, v] = seg.split('=');
    if (k && v) parts[k.trim()] = v.trim();
  }
  const timestamp = Number(parts.t);
  const v1 = parts.v1;
  if (!timestamp || !v1 || Math.abs(Math.floor(Date.now() / 1000) - timestamp) > 300) {
    return false;
  }
  const expected = crypto.createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex');
  if (expected.length !== v1.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(v1, 'utf8'));
}

export async function POST(request) {
  const rawBody = await request.text();

  const webhookSecret = env.stripeWebhookSecret;
  if (webhookSecret || env.isProd) {
    if (!webhookSecret || !verifyStripeWebhookSignature(request, rawBody, webhookSecret)) {
      return NextResponse.json({ error: 'Invalid or missing webhook signature' }, { status: 401 });
    }
  }

  const body = sanitizeBody(JSON.parse(rawBody || '{}'));
  const sampleCode = String(body?.data?.object?.client_reference_id || body?.sampleCode || '')
    .trim()
    .toUpperCase();
  if (!sampleCode) {
    return NextResponse.json({ error: 'Missing sampleCode reference' }, { status: 400 });
  }
  const order = await db.sampleOrders.findOne({ sampleCode });
  if (!order) {
    return NextResponse.json({ error: 'Sample order not found' }, { status: 404 });
  }
  const trackingNumber = order.trackingNumber || `DHL-NZ-${crypto.randomInt(100000, 999999)}`;
  const updated = await db.sampleOrders.updateById(order._id, {
    paymentStatus: 'Paid',
    status: 'Dispatched',
    trackingNumber,
  });
  emitAdminEvent('SAMPLE_PAID', `Webhook Confirmed Payment for ${sampleCode}`, updated);
  return NextResponse.json({ ok: true, sampleOrder: updated });
}
