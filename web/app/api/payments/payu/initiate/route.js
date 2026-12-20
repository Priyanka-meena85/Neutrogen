import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { env } from '@/lib/config/env';
import { submissionRateLimit, tooManyRequests, readJsonBody } from '@/lib/middleware/security';
import { dispatchExportNotification } from '@/lib/services/notifyService';
import { emitAdminEvent } from '@/lib/services/eventBus';
import { computePayuForwardHash } from '@/lib/utils/payuHash';

export async function POST(request) {
  if (!submissionRateLimit(request)) return tooManyRequests('Too many requests, please try again later.');

  const body = await readJsonBody(request);
  const orderCode = String(body?.orderCode || '').trim().toUpperCase();
  const email = String(body?.email || '').trim().toLowerCase();
  const order = await db.orders.findOne({ orderCode });
  if (!order || !email || String(order.email || '').toLowerCase() !== email) {
    return NextResponse.json({ error: 'Order not found or email mismatch' }, { status: 404 });
  }
  if (order.paymentStatus === 'Paid') {
    return NextResponse.json({ error: 'This order has already been paid.' }, { status: 409 });
  }

  const { payuMerchantKey: key, payuSalt: salt } = env;

  if (!key || !salt) {
    if (env.isProd) {
      // A real production deployment must never silently "sandbox-approve" a real order —
      // that would mark a customer's order Paid with zero payment actually collected.
      return NextResponse.json(
        { error: 'Online payment is temporarily unavailable. Please try again shortly or contact us to complete your order.' },
        { status: 503 }
      );
    }
    // Local/dev convenience only: lets the cart -> order -> paid flow be tested end-to-end
    // before real PayU keys exist, without ever running in production.
    const updated = await db.orders.updateById(order._id, { paymentStatus: 'Paid', status: 'Processing' });
    emitAdminEvent('ORDER_PAID', `Order ${orderCode} paid (sandbox instant-verify, ₹${order.totalInr})`, updated);
    dispatchExportNotification('ORDER_PAID', updated);
    return NextResponse.json({
      mode: 'instant-verified',
      redirectUrl: `${env.siteUrl}/order/success?code=${orderCode}&email=${encodeURIComponent(order.email)}`,
    });
  }

  const txnid = order.orderCode;
  const amount = order.totalInr.toFixed(2);
  const productinfo = 'NutraGen Agro Retail Order';
  const firstname = String(order.buyerName || 'Buyer').trim().split(/\s+/)[0].slice(0, 60);
  const { phone } = order;
  const surl = `${env.apiPublicUrl}/api/payments/payu/success`;
  const furl = `${env.apiPublicUrl}/api/payments/payu/failure`;

  const hash = computePayuForwardHash({ key, txnid, amount, productinfo, firstname, email: order.email, salt });

  const action = env.payuMode === 'live' ? 'https://secure.payu.in/_payment' : 'https://test.payu.in/_payment';

  return NextResponse.json({
    mode: 'payu',
    action,
    params: { key, txnid, amount, productinfo, firstname, email: order.email, phone, surl, furl, api_version: '7', hash },
  });
}
