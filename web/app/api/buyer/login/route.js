import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { authRateLimit, tooManyRequests, isAccountLocked, recordLoginFailure, clearLoginFailures, readJsonBody } from '@/lib/middleware/security';
import { setAuthCookie, signBuyerToken } from '@/lib/middleware/auth';
import { loginSchema } from '@/lib/validators/schemas';
import { buyerPayload } from '@/lib/api/buyer';

export async function POST(request) {
  if (!authRateLimit(request)) return tooManyRequests('Too many requests, please try again later.');
  const body = await readJsonBody(request);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid credentials' }, { status: 400 });
  const lockKey = `buyer:${parsed.data.email}`;
  if (isAccountLocked(lockKey)) return NextResponse.json({ error: 'Account temporarily locked after repeated failed attempts. Try again in 15 minutes.' }, { status: 429 });
  const buyer = await db.buyerUsers.findOne({ email: parsed.data.email });
  if (!buyer || !(await bcrypt.compare(parsed.data.password, buyer.passwordHash))) {
    recordLoginFailure(lockKey);
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
  }
  clearLoginFailures(lockKey);
  const token = signBuyerToken(buyer);
  const response = NextResponse.json({ token, buyer: buyerPayload(buyer) });
  setAuthCookie(response, 'nz_buyer_token', token, 24 * 60 * 60 * 1000);
  return response;
}
