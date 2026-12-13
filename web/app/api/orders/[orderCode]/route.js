import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';

export async function GET(request, { params }) {
  const { orderCode: rawCode } = await params;
  const { searchParams } = new URL(request.url);
  const orderCode = String(rawCode || '').trim().toUpperCase();
  const email = String(searchParams.get('email') || '').trim().toLowerCase();
  const order = await db.orders.findOne({ orderCode });
  if (!order || !email || String(order.email || '').toLowerCase() !== email) {
    return NextResponse.json({ error: 'Order not found or email mismatch' }, { status: 404 });
  }
  return NextResponse.json({ order });
}
