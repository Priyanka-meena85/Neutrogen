import { NextResponse } from 'next/server';
import { resolveBuyerFromRequest } from '@/lib/middleware/auth';

export async function GET(request) {
  const buyer = await resolveBuyerFromRequest(request).catch(() => null);
  return NextResponse.json({ authenticated: Boolean(buyer), buyer: buyer || null });
}
