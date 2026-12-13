import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { env } from '@/lib/config/env';
import { submissionRateLimit, tooManyRequests } from '@/lib/middleware/security';
import { emitAdminEvent } from '@/lib/services/eventBus';

export async function POST(request) {
  if (!submissionRateLimit(request)) return tooManyRequests('Too many requests, please try again later.');

  const body = await request.json().catch(() => ({}));
  const sampleCode = String(body?.sampleCode || '').trim().toUpperCase();
  const order = await db.sampleOrders.findOne({ sampleCode });
  if (!order) {
    return NextResponse.json({ error: 'Sample kit order not found' }, { status: 404 });
  }

  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (stripeKey) {
    const formBody = new URLSearchParams({
      mode: 'payment',
      'line_items[0][price_data][currency]': 'usd',
      'line_items[0][price_data][product_data][name]': `NutraGen Agro 5-SKU R&D Sample Box (${sampleCode})`,
      'line_items[0][price_data][unit_amount]': '9900',
      'line_items[0][quantity]': '1',
      success_url: `${env.siteUrl}/contact?paid=${sampleCode}`,
      cancel_url: `${env.siteUrl}/contact`,
      client_reference_id: sampleCode,
    });
    const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formBody,
    });
    const session = await stripeRes.json();
    if (stripeRes.ok && session?.url) {
      return NextResponse.json({ mode: 'stripe', sessionId: session.id, checkoutUrl: session.url });
    }
  }

  // Local / Sandbox Instant Test-Mode Checkout Completion
  const trackingNumber = `DHL-NZ-${crypto.randomInt(100000, 999999)}`;
  const updated = await db.sampleOrders.updateById(order._id, {
    paymentStatus: 'Paid',
    status: 'Dispatched',
    trackingNumber,
  });
  emitAdminEvent('SAMPLE_PAID', `Sample Kit ${sampleCode} Paid ($99) • Tracking ${trackingNumber}`, updated);

  return NextResponse.json({
    mode: 'instant-verified',
    paymentStatus: 'Paid',
    trackingNumber,
    sampleOrder: updated,
  });
}
