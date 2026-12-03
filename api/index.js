import { connectDatabase } from '../backend/src/db/repository.js';
import { seedDatabase } from '../backend/src/seed/seedData.js';
import { createApp } from '../backend/src/app.js';

let appPromise = null;

function getApp() {
  if (!appPromise) {
    appPromise = (async () => {
      await connectDatabase();
      await seedDatabase();
      return createApp();
    })().catch((err) => {
      appPromise = null;
      throw err;
    });
  }
  return appPromise;
}

export default async function handler(req, res) {
  const app = await getApp();
  return app(req, res);
}
