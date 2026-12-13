import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { buyerFor } from '@/lib/api/buyer';

export async function GET(request, { params }) {
  const auth = await buyerFor(request);
  if (auth.response) return auth.response;
  const { id } = await params;
  const { record, forbidden } = await db.quotes.findOwnedById(id, auth.buyer.email);
  if (forbidden) return NextResponse.json({ error: 'Access denied: you may only view your own quotes' }, { status: 403 });
  if (!record) return NextResponse.json({ error: 'Quote not found' }, { status: 404 });
  return NextResponse.json({ quote: record });
}
