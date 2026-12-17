import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { createApp } from './app.js';
import { startScheduler } from './services/notifications/scheduler.js';

async function main() {
  await connectDatabase();
  const app = createApp();
  const server = app.listen(env.port, () => console.log(`[api] Nemo API listening on :${env.port}`));
  startScheduler();

  const shutdown = async (signal) => {
    console.log(`[api] ${signal} received, shutting down`);
    server.close();
    await disconnectDatabase();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[api] failed to start:', err);
  process.exit(1);
});
