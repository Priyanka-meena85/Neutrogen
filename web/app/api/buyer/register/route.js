import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { authRateLimit, tooManyRequests, readJsonBody } from '@/lib/middleware/security';
import { setAuthCookie, signBuyerToken } from '@/lib/middleware/auth';
import { buyerRegisterSchema } from '@/lib/validators/schemas';

export async function POST(request) {
  if (!authRateLimit(request)) return tooManyRequests('Too many requests, please try again later.');

  const body = await readJsonBody(request);
  const parsed = buyerRegisterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid registration data' }, { status: 400 });
  }
  const existing = await db.buyerUsers.findOne({ email: parsed.data.email });
  if (existing) {
    return NextResponse.json({ error: 'A buyer account with this email already exists' }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const created = await db.buyerUsers.create({
    name: parsed.data.name,
    companyName: parsed.data.companyName,
    email: parsed.data.email,
    phone: parsed.data.phone,
    country: parsed.data.country,
    contractDiscountPct: 0,
    passwordHash,
    tokenVersion: 0,
  });

  const token = signBuyerToken(created);
  const response = NextResponse.json(
    {
      token,
      buyer: {
        id: created._id,
        name: created.name,
        companyName: created.companyName,
        email: created.email,
        phone: created.phone,
        country: created.country,
        contractDiscountPct: created.contractDiscountPct || 0,
      },
    },
    { status: 201 }
  );
  setAuthCookie(response, 'nz_buyer_token', token, 24 * 60 * 60 * 1000);
  return response;
}
