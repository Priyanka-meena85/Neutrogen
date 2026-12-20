import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { buyerFor, invalidJson } from '@/lib/api/buyer';
import { sanitizeBody } from '@/lib/middleware/security';

export async function GET(request) {
  const auth = await buyerFor(request);
  if (auth.response) return auth.response;
  const buyer = await db.buyerUsers.findById(auth.buyer.id);
  return NextResponse.json({ wishlist: buyer?.wishlist || [] });
}

export async function PUT(request) {
  const auth = await buyerFor(request);
  if (auth.response) return auth.response;
  const body = sanitizeBody(await request.json().catch(() => null));
  if (!body) return invalidJson();
  const wanted = Array.isArray(body.wishlist) ? body.wishlist.map((s) => String(s)).slice(0, 100) : null;
  if (!wanted) return NextResponse.json({ error: 'wishlist must be a list of product slugs' }, { status: 400 });
  const products = await db.products.find({});
  const valid = new Set(products.map((p) => p.slug));
  const wishlist = [...new Set(wanted.filter((slug) => valid.has(slug)))];
  await db.buyerUsers.updateById(auth.buyer.id, { wishlist });
  return NextResponse.json({ wishlist });
}
