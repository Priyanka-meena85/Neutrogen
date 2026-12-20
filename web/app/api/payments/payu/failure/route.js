import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { env } from '@/lib/config/env';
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

  if (order && order.paymentStatus !== 'Paid') {
    // Require a genuine, hash-verified callback before trusting it — otherwise anyone who
    // knows (or guesses) an order code could POST here and flip it to Failed (a griefing/DoS
    // vector against a legitimate, still-pending order).
    const { payuMerchantKey: key, payuSalt: salt } = env;
    const validHash = Boolean(key && salt) && verifyPayuReverseHash(body, salt, key);
    if (validHash) {
      await db.orders.updateById(order._id, { paymentStatus: 'Failed' });
    }
  }

  const emailParam = order ? `&email=${encodeURIComponent(order.email)}` : '';
  // 303 so the browser's follow-up navigation is a GET, not a replay of this POST.
  return NextResponse.redirect(`${env.siteUrl}/order/failed?code=${orderCode}${emailParam}`, { status: 303 });
}
