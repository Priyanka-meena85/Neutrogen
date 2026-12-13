import { NextResponse } from 'next/server';
import { globalRateLimit, tooManyRequests, csrfProtection } from '@/lib/middleware/security';

// Runs on every /api/* request before its route handler — mirrors the old Express app's
// global rate limiter + admin/buyer CSRF double-submit-cookie check, so individual route
// handlers only need to worry about auth + their own business logic. Proxy always runs on
// the Node.js runtime (no `runtime` config needed/allowed).
export const config = {
  matcher: '/api/:path*',
};

export function proxy(request) {
  if (!globalRateLimit(request)) {
    return tooManyRequests('Too many requests, please try again later.');
  }

  const { pathname } = request.nextUrl;
  if (pathname.startsWith('/api/admin') || pathname.startsWith('/api/buyer')) {
    const csrfError = csrfProtection(request);
    if (csrfError) return csrfError;
  }

  return NextResponse.next();
}
