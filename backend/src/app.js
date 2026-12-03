import express from 'express';
import compression from 'compression';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  corsMiddleware,
  csrfProtection,
  globalRateLimiter,
  helmetMiddleware,
  issueCsrfCookie,
  sanitizeRequestMiddleware,
} from './middleware/security.js';
import { logServerError } from './utils/logger.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';
import buyerRoutes from './routes/buyer.js';
import seoRoutes from './routes/seo.js';
import { ssrHtmlMiddleware } from './routes/ssrMeta.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(helmetMiddleware);
  app.use(corsMiddleware);
  app.use(compression());
  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        if (req.originalUrl.startsWith('/api/payments/webhook')) {
          req.rawBody = buf.toString('utf8');
        }
      },
    })
  );
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));
  app.use(sanitizeRequestMiddleware);
  app.use('/api', globalRateLimiter);

  // Double-Submit CSRF Token Issuer for browser sessions
  app.get('/api/csrf-token', (req, res) => {
    const csrfToken = issueCsrfCookie(req, res);
    res.json({ csrfToken });
  });

  // Serve uploaded blog/product images safely with nosniff + restricted CSP
  app.use(
    '/uploads',
    (_req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'; sandbox");
      next();
    },
    express.static(path.resolve(__dirname, '../uploads'), {
      maxAge: '7d',
      fallthrough: true,
    })
  );

  // Dynamic SEO & AI Discovery endpoints (sitemap.xml, robots.txt, llms.txt)
  app.use('/', seoRoutes);

  // REST API routes (CSRF verified for cookie-authenticated sessions)
  app.use('/api', publicRoutes);
  app.use('/api/admin', csrfProtection, adminRoutes);
  app.use('/api/buyer', csrfProtection, buyerRoutes);

  // SSR SEO meta pre-render for production dist/ builds
  app.use(ssrHtmlMiddleware);

  // 404 handler
  app.use((_req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
  });

  // Centralized error handler (never leaks stack traces or secrets in prod)
  app.use((err, _req, res, _next) => {
    const status = err.status || (err.message?.includes('CORS') ? 403 : 500);
    if (status >= 500) {
      logServerError('ServerError', err);
    }
    res.status(status).json({
      error: status >= 500 ? 'Internal server error' : err.message || 'Request failed',
    });
  });

  return app;
}
