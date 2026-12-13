/** Initialize the database and idempotent seed data once per Next.js server instance. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.NEXT_PHASE === 'phase-production-build') return;

  const [{ connectDatabase }, { seedDatabase }] = await Promise.all([
    import('./lib/db/repository.js'),
    import('./lib/seed/seedData.js'),
  ]);

  await connectDatabase();
  await seedDatabase();
}
