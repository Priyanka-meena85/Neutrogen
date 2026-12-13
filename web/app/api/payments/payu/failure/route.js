import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { env } from '@/lib/config/env';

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
  if (order) {
    await db.orders.updateById(order._id, { paymentStatus: 'Failed' });
  }
  const emailParam = order ? `&email=${encodeURIComponent(order.email)}` : '';
  return NextResponse.redirect(`${env.siteUrl}/order/failed?code=${orderCode}${emailParam}`);
}
