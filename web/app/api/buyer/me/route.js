import { NextResponse } from 'next/server';
import { buyerFor } from '@/lib/api/buyer';

export async function GET(request) {
  const auth = await buyerFor(request);
  if (auth.response) return auth.response;
  return NextResponse.json({ buyer: auth.buyer });
}
