import { NextResponse } from 'next/server';
import { issueCsrfCookie } from '@/lib/middleware/security';

export async function GET(request) {
  const draft = NextResponse.json({});
  const csrfToken = issueCsrfCookie(request, draft);
  return NextResponse.json({ csrfToken }, { headers: draft.headers });
}
