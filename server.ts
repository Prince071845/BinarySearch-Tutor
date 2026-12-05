import { startServer } from './server/index.js';

startServer().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : 'Unknown startup error';
  console.error('Failed to start server:', message);
  process.exit(1);
});
