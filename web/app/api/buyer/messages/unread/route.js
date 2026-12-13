import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { buyerFor } from '@/lib/api/buyer';

export async function GET(request) {
  const auth = await buyerFor(request);
  if (auth.response) return auth.response;
  const messages = await db.messages.find({ buyerEmail: auth.buyer.email.toLowerCase(), from: 'team' });
  return NextResponse.json({ unread: messages.filter((m) => !m.readByBuyer).length });
}
