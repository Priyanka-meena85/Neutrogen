import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';

export async function GET(request, { params }) {
  const { slug } = await params;
  const product = await db.products.findOne({ slug: String(slug).toLowerCase() });
  if (!product) {
    return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  }
  return NextResponse.json({ product });
}
