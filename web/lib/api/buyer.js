import { NextResponse } from 'next/server';
import { requireBuyer } from '../middleware/auth.js';

export async function buyerFor(request) {
  const result = await requireBuyer(request);
  return result.ok
    ? { buyer: result.buyer }
    : { response: result.response };
}

export function buyerPayload(buyer) {
  return {
    id: String(buyer._id || buyer.id),
    name: buyer.name,
    companyName: buyer.companyName,
    email: buyer.email,
    phone: buyer.phone,
    country: buyer.country,
    contractDiscountPct: buyer.contractDiscountPct || 0,
  };
}

export function invalidJson() {
  return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
}
