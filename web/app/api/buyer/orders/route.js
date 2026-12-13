import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { buyerFor } from '@/lib/api/buyer';

export async function GET(request) {
  const auth = await buyerFor(request);
  if (auth.response) return auth.response;
  const email = auth.buyer.email.toLowerCase();
  const [quotes, sampleOrders, customBlends, enquiries] = await Promise.all([
    db.quotes.findOwnedByEmail(email), db.sampleOrders.findOwnedByEmail(email),
    db.customBlends.findOwnedByEmail(email), db.enquiries.findOwnedByEmail(email),
  ]);
  return NextResponse.json({ quotes, sampleOrders, customBlends, enquiries });
}
