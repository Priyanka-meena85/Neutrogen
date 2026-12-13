import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category');
  const form = searchParams.get('form');
  const application = searchParams.get('application');
  const search = searchParams.get('search');

  let products = await db.products.find({}, { sort: { featured: -1, name: 1 } });

  if (category && category !== 'All') {
    products = products.filter((p) => p.category === category);
  }
  if (form && form !== 'All') {
    products = products.filter((p) => p.form === form);
  }
  if (application && application !== 'All') {
    products = products.filter((p) => (p.applications || []).includes(application));
  }
  if (search) {
    const q = search.trim().toLowerCase();
    products = products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.botanicalName || '').toLowerCase().includes(q) ||
        (p.activeCompounds || '').toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q)
    );
  }

  return NextResponse.json({ products });
}
