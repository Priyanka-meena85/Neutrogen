import { env } from './config/env.js';
import { connectDatabase } from './db/repository.js';
import { seedDatabase } from './seed/seedData.js';
import { createApp } from './app.js';

async function bootstrap() {
  await connectDatabase();
  await seedDatabase();

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`[Server] NutraGen Agro Tech API running on http://localhost:${env.port} (${env.nodeEnv})`);
  });
}

bootstrap().catch((err) => {
  console.error('[Fatal] Failed to start server:', err);
  process.exit(1);
});
