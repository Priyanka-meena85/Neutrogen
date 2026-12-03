// Vercel serverless entry. Modules are imported lazily so that any startup
// failure is caught, logged (visible in Vercel > Logs) and returned as JSON
// instead of an opaque FUNCTION_INVOCATION_FAILED crash.
let appPromise = null;

async function bootstrap() {
  const { connectDatabase } = await import('../backend/src/db/repository.js');
  const { seedDatabase } = await import('../backend/src/seed/seedData.js');
  const { createApp } = await import('../backend/src/app.js');
  await connectDatabase();
  await seedDatabase();
  return createApp();
}

function getApp() {
  if (!appPromise) {
    appPromise = bootstrap().catch((err) => {
      appPromise = null;
      throw err;
    });
  }
  return appPromise;
}

export default async function handler(req, res) {
  try {
    const app = await getApp();
    return app(req, res);
  } catch (err) {
    console.error('[api/index] Startup failure:', err && err.stack ? err.stack : err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: 'API failed to start. Check Vercel function logs and environment variables.',
        reason: err && err.name ? err.name : 'Error',
        // Startup errors are configuration problems; strip any connection strings before exposing.
        detail: String((err && err.message) || '')
          .replace(/[a-z+]+:\/\/\S+/gi, '[redacted-url]')
          .slice(0, 200),
      })
    );
  }
}
