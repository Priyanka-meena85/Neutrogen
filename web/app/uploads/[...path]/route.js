import fs from 'fs';
import path from 'path';
import { UPLOAD_DIR } from '@/lib/config/paths';

const CONTENT_TYPES = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

export async function GET(request, { params }) {
  const { path: segments } = await params;
  // Resolve inside UPLOAD_DIR only — reject any traversal outside it.
  const requested = path.normalize(path.join(UPLOAD_DIR, ...segments));
  if (!requested.startsWith(path.normalize(UPLOAD_DIR))) {
    return new Response('Not found', { status: 404 });
  }

  let data;
  try {
    data = fs.readFileSync(requested);
  } catch {
    return new Response('Not found', { status: 404 });
  }

  const ext = path.extname(requested).toLowerCase();
  const contentType = CONTENT_TYPES[ext] || 'application/octet-stream';

  return new Response(data, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=604800',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; img-src 'self'; sandbox",
    },
  });
}
