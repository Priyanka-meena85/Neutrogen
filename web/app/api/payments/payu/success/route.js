import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { env } from '@/lib/config/env';
import { emitAdminEvent } from '@/lib/services/eventBus';
import { dispatchExportNotification } from '@/lib/services/notifyService';
import { verifyPayuReverseHash } from '@/lib/utils/payuHash';
import { sanitizeBody } from '@/lib/middleware/security';

async function parseBody(request) {
  const contentType = request.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return sanitizeBody(await request.json().catch(() => ({})));
  }
  const form = await request.formData();
  return sanitizeBody(Object.fromEntries(form.entries()));
}

export async function POST(request) {
  const body = await parseBody(request);
  const orderCode = String(body.txnid || '').trim().toUpperCase();
  const order = await db.orders.findOne({ orderCode });
  // 303 so the browser's follow-up navigation is a GET, not a replay of this POST.
  if (!order) {
    return NextResponse.redirect(`${env.siteUrl}/order/failed?code=${orderCode}`, { status: 303 });
  }

  // Already processed (e.g. a retried/duplicate PayU callback) — don't re-verify or re-notify.
  if (order.paymentStatus === 'Paid') {
    return NextResponse.redirect(
      `${env.siteUrl}/order/success?code=${orderCode}&email=${encodeURIComponent(order.email)}`,
      { status: 303 }
    );
  }

  const { payuMerchantKey: key, payuSalt: salt } = env;
  // A payment can only ever be genuinely verified when the gateway is configured — never
  // trust an unverified callback into marking an order Paid.
  const validHash = Boolean(key && salt) && verifyPayuReverseHash(body, salt, key);
  if (!validHash || body.status !== 'success') {
    await db.orders.updateById(order._id, { paymentStatus: 'Failed' });
    return NextResponse.redirect(
      `${env.siteUrl}/order/failed?code=${orderCode}&email=${encodeURIComponent(order.email)}`,
      { status: 303 }
    );
  }

  const updated = await db.orders.updateById(order._id, {
    paymentStatus: 'Paid',
    status: 'Processing',
    payuTxnId: String(body.txnid || ''),
    payuPaymentId: String(body.mihpayid || ''),
  });
  emitAdminEvent('ORDER_PAID', `Order ${orderCode} paid via PayU (₹${order.totalInr})`, updated);
  dispatchExportNotification('ORDER_PAID', updated);
  return NextResponse.redirect(
    `${env.siteUrl}/order/success?code=${orderCode}&email=${encodeURIComponent(order.email)}`,
    { status: 303 }
  );
}
