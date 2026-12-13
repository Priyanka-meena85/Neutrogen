import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';

export async function GET() {
  const categories = await db.blogCategories.find({}, { sort: { name: 1 } });
  return NextResponse.json({ categories: categories.map((c) => c.name) });
}
