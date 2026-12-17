import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errors.js';
import { router } from './routes/index.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1); // Render sits behind a proxy; needed for correct rate limiting.
  app.use(helmet());
  app.use(cors({ origin: env.corsOrigin.includes('*') ? true : env.corsOrigin }));
  app.use(morgan(env.isProd ? 'tiny' : 'dev'));

  // Routes that accept base64 files parse their own larger body; skip the default parser for them.
  const bigBodyRoutes = /^\/api\/(statements(\/[^/]+\/import)?|nemo\/(voice-onboarding|transcribe))$/;
  const defaultJson = express.json({ limit: '1mb' });
  app.use((req, res, next) => (req.method === 'POST' && bigBodyRoutes.test(req.path) ? next() : defaultJson(req, res, next)));

  app.get('/', (_req, res) => res.json({ name: 'Nemo API', status: 'ok' }));
  app.use('/api', router);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
