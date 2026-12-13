import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { streamTdsPdf } from '@/lib/services/pdfService';
import { renderPdfToResponse } from '@/lib/utils/pdfResponse';

export async function GET(request, { params }) {
  const { slug } = await params;
  const { searchParams } = new URL(request.url);
  const product = await db.products.findOne({ slug: String(slug).toLowerCase() });
  if (!product) {
    return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  }
  const { buffer, headers } = await renderPdfToResponse(streamTdsPdf, product, searchParams.get('lang') || 'en');
  return new Response(buffer, { headers });
}
