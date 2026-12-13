import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { CATEGORIES } from '@/lib/data/categories';

export async function GET() {
  const products = await db.products.find({});
  const categories = CATEGORIES.map((c) => {
    const items = products.filter((p) => p.category === c.name);
    return {
      ...c,
      productCount: items.length,
      sampleProducts: items.slice(0, 3).map((p) => ({ name: p.name, slug: p.slug, image: p.image })),
      image: items[0]?.image || '/images/nutragen-flyer.webp',
      minMoqKg: items.length ? Math.min(...items.map((p) => Number(p.moqKg || 0)).filter(Boolean)) : null,
    };
  });
  return NextResponse.json({ categories });
}
