import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { env } from '@/lib/config/env';
import { submissionRateLimit, tooManyRequests } from '@/lib/middleware/security';
import { dispatchExportNotification } from '@/lib/services/notifyService';
import { emitAdminEvent } from '@/lib/services/eventBus';

export async function POST(request) {
  if (!submissionRateLimit(request)) return tooManyRequests('Too many requests, please try again later.');

  const body = await request.json().catch(() => ({}));
  const orderCode = String(body?.orderCode || '').trim().toUpperCase();
  const order = await db.orders.findOne({ orderCode });
  if (!order) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  }
  if (order.paymentStatus === 'Paid') {
    return NextResponse.json({ error: 'This order has already been paid.' }, { status: 409 });
  }

  const { payuMerchantKey: key, payuSalt: salt } = env;

  if (!key || !salt) {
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
  const { email } = order;
  const { phone } = order;
  const surl = `${env.apiPublicUrl}/api/payments/payu/success`;
  const furl = `${env.apiPublicUrl}/api/payments/payu/failure`;
  const emptyUdfs = new Array(10).fill('');

  const hash = crypto
    .createHash('sha512')
    .update([key, txnid, amount, productinfo, firstname, email, ...emptyUdfs, salt].join('|'))
    .digest('hex');

  const action = env.payuMode === 'live' ? 'https://secure.payu.in/_payment' : 'https://test.payu.in/_payment';

  return NextResponse.json({
    mode: 'payu',
    action,
    params: { key, txnid, amount, productinfo, firstname, email, phone, surl, furl, api_version: '7', hash },
  });
}
