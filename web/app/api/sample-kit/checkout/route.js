import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { env } from '@/lib/config/env';
import { submissionRateLimit, tooManyRequests, readJsonBody } from '@/lib/middleware/security';
import { emitAdminEvent } from '@/lib/services/eventBus';

export async function POST(request) {
  if (!submissionRateLimit(request)) return tooManyRequests('Too many requests, please try again later.');

  const body = await readJsonBody(request);
  const sampleCode = String(body?.sampleCode || '').trim().toUpperCase();
  const email = String(body?.email || '').trim().toLowerCase();
  const order = await db.sampleOrders.findOne({ sampleCode });
  if (!order || !email || String(order.email || '').toLowerCase() !== email) {
    return NextResponse.json({ error: 'Sample kit order not found or email mismatch' }, { status: 404 });
  }
  if (order.paymentStatus === 'Paid') {
    return NextResponse.json({ error: 'This sample kit has already been paid.' }, { status: 409 });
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
    // Stripe is configured but the session request itself failed — surface this as a
    // recoverable checkout error rather than silently falling through to an unpaid "Paid".
    return NextResponse.json({ error: 'Payment session could not be created. Please try again shortly.' }, { status: 502 });
  }

  if (env.isProd) {
    // A real production deployment must never silently "sandbox-approve" a real order —
    // that would mark a customer's sample kit Paid with zero payment actually collected.
    return NextResponse.json(
      { error: 'Online payment is temporarily unavailable. Please try again shortly or contact us to complete your order.' },
      { status: 503 }
    );
  }

  // Local/dev convenience only: lets the sample-kit -> paid -> dispatched flow be tested
  // end-to-end before a real Stripe key exists, without ever running in production.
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
