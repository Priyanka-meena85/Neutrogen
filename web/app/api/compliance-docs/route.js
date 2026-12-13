import { NextResponse } from 'next/server';
import { COMPLIANCE_DOCS } from '@/lib/data/complianceDocs';

export async function GET() {
  return NextResponse.json({ docs: COMPLIANCE_DOCS });
}
