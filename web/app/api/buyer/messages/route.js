import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { buyerFor, invalidJson } from '@/lib/api/buyer';
import { cleanPlainText } from '@/lib/utils/sanitize';
import { emitAdminEvent } from '@/lib/services/eventBus';
import { sanitizeBody } from '@/lib/middleware/security';

export async function GET(request) {
  const auth = await buyerFor(request);
  if (auth.response) return auth.response;
  const email = auth.buyer.email.toLowerCase();
  const messages = await db.messages.find({ buyerEmail: email }, { sort: { createdAt: 1 } });
  await Promise.all(messages.filter((m) => m.from === 'team' && !m.readByBuyer).map((m) => db.messages.updateById(m._id, { readByBuyer: true })));
  return NextResponse.json({ messages });
}

export async function POST(request) {
  const auth = await buyerFor(request);
  if (auth.response) return auth.response;
  const body = sanitizeBody(await request.json().catch(() => null));
  if (!body) return invalidJson();
  const email = auth.buyer.email.toLowerCase();
  const text = cleanPlainText(String(body.text || '')).slice(0, 2000);
  if (!text) return NextResponse.json({ error: 'Message cannot be empty' }, { status: 400 });
  let reference = String(body.reference || '').trim();
  if (reference) {
    const mine = await db.quotes.findOwnedByEmail(email);
    if (!mine.some((q) => q.quoteCode === reference)) reference = '';
  }
  const message = await db.messages.create({ buyerEmail: email, buyerName: auth.buyer.name || '', companyName: auth.buyer.companyName || '', reference, from: 'buyer', senderName: auth.buyer.name || auth.buyer.companyName || email, text, readByTeam: false, readByBuyer: true });
  emitAdminEvent('buyer-message', `New message from ${message.companyName || email}`);
  return NextResponse.json({ message }, { status: 201 });
}
