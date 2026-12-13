import { NextResponse } from 'next/server';
import { COMPLIANCE_DOCS } from '@/lib/data/complianceDocs';
import { streamCompliancePdf } from '@/lib/services/pdfService';
import { renderPdfToResponse } from '@/lib/utils/pdfResponse';

export async function GET(request, { params }) {
  const { docId } = await params;
  const docInfo = COMPLIANCE_DOCS.find((d) => d.id === docId);
  if (!docInfo) {
    return NextResponse.json({ error: 'Compliance dossier not found' }, { status: 404 });
  }
  const { buffer, headers } = await renderPdfToResponse(streamCompliancePdf, docInfo);
  return new Response(buffer, { headers });
}
