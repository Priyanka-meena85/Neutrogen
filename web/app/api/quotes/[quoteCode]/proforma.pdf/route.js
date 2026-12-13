import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';
import { streamProformaPdf } from '@/lib/services/pdfService';
import { renderPdfToResponse } from '@/lib/utils/pdfResponse';

export async function GET(request, { params }) {
  const { quoteCode: rawCode } = await params;
  const { searchParams } = new URL(request.url);
  const quoteCode = String(rawCode || '').trim().toUpperCase();
  const email = String(searchParams.get('email') || '').trim().toLowerCase();
  const quote = await db.quotes.findOne({ quoteCode });
  if (!quote || !email || quote.email.toLowerCase() !== email) {
    return NextResponse.json({ error: 'Proforma quote not found or email mismatch' }, { status: 404 });
  }
  const { buffer, headers } = await renderPdfToResponse(streamProformaPdf, quote, searchParams.get('lang') || 'en');
  return new Response(buffer, { headers });
}
