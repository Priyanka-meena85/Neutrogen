import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { streamCatalogPdf } from '@/lib/services/pdfService';
import { renderPdfToResponse } from '@/lib/utils/pdfResponse';
import { verifyResourceToken } from '@/lib/utils/resourceToken';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  if (!verifyResourceToken('catalogue', searchParams.get('token'))) {
    return NextResponse.json(
      { error: 'This download link has expired. Please request the catalogue again.' },
      { status: 403 }
    );
  }
  const products = (await db.products.find({})).filter((p) => p.inStock !== false);
  const { buffer, headers } = await renderPdfToResponse(streamCatalogPdf, products);
  return new Response(buffer, { headers });
}
