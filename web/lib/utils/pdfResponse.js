import { PassThrough } from 'stream';

/**
 * Adapts the Express-style `streamXPdf(res, ...)` functions in pdfService.js (which call
 * res.setHeader + doc.pipe(res)) into a Next.js Route Handler Response, without changing
 * pdfService.js itself. A PassThrough stream stands in for the Express `res`.
 */
export async function renderPdfToResponse(streamFn, ...args) {
  const sink = new PassThrough();
  const headers = {};
  sink.setHeader = (name, value) => {
    headers[name] = value;
  };
  const chunks = [];
  sink.on('data', (chunk) => chunks.push(chunk));
  const done = new Promise((resolve, reject) => {
    sink.on('end', resolve);
    sink.on('error', reject);
  });
  streamFn(sink, ...args);
  await done;
  return { buffer: Buffer.concat(chunks), headers };
}
