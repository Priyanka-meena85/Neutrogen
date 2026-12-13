import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { env } from '@/lib/config/env';
import { emitAdminEvent } from '@/lib/services/eventBus';
import { dispatchExportNotification } from '@/lib/services/notifyService';

function verifyPayuReverseHash(body, salt, key) {
  const emptyUdfs = new Array(10).fill('');
  const expected = crypto
    .createHash('sha512')
    .update(
      [salt, body.status, ...emptyUdfs, body.email, body.firstname, body.productinfo, body.amount, body.txnid, key].join(
        '|'
      )
    )
    .digest('hex');
  const received = String(body.hash || '');
  return (
    received.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(received, 'utf8'))
  );
}

async function parseBody(request) {
  const contentType = request.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return request.json().catch(() => ({}));
  }
  const form = await request.formData();
  return Object.fromEntries(form.entries());
}

export async function POST(request) {
  const body = await parseBody(request);
  const orderCode = String(body.txnid || '').trim().toUpperCase();
  const order = await db.orders.findOne({ orderCode });
  if (!order) {
    return NextResponse.redirect(`${env.siteUrl}/order/failed?code=${orderCode}`);
  }

  const { payuMerchantKey: key, payuSalt: salt } = env;
  if (key && salt) {
    const validHash = verifyPayuReverseHash(body, salt, key);
    if (!validHash || body.status !== 'success') {
      await db.orders.updateById(order._id, { paymentStatus: 'Failed' });
      return NextResponse.redirect(
        `${env.siteUrl}/order/failed?code=${orderCode}&email=${encodeURIComponent(order.email)}`
      );
    }
  }

  const updated = await db.orders.updateById(order._id, {
    paymentStatus: 'Paid',
    status: 'Processing',
    payuTxnId: String(body.txnid || ''),
    payuPaymentId: String(body.mihpayid || ''),
  });
  emitAdminEvent('ORDER_PAID', `Order ${orderCode} paid via PayU (₹${order.totalInr})`, updated);
  dispatchExportNotification('ORDER_PAID', updated);
  return NextResponse.redirect(`${env.siteUrl}/order/success?code=${orderCode}&email=${encodeURIComponent(order.email)}`);
}
