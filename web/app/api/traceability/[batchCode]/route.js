import { NextResponse } from 'next/server';
import { db } from '@/lib/db/repository';

export async function GET(request, { params }) {
  const { batchCode: rawCode } = await params;
  const code = String(rawCode || '').trim().toUpperCase();
  if (!/^NZ-\d{4}-\d{3,6}$/.test(code)) {
    return NextResponse.json(
      { error: 'Invalid batch code format. Expected format like NZ-2026-1124.' },
      { status: 400 }
    );
  }

  const record = await db.batchRecords.findOne({ batchCode: code });
  if (!record) {
    return NextResponse.json(
      { error: `No batch record found for ${code}. Try sample code NZ-2026-1124.` },
      { status: 404 }
    );
  }

  return NextResponse.json({ batch: record });
}
