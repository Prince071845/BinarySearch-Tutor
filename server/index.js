/**
 * Express server entry point for the Socratic Binary Search Tutor.
 * - Applies Helmet, JSON payload limit, and API rate limiting
 * - Mounts /api routes (Gemini runs server-side only)
 * - In development, mounts Vite middleware on the same port (3000)
 * - In production (Render / single deployment), serves the built React app from dist/
 */

import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { createApiRouter } from './routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');

export function createApp(options = {}) {
  const app = express();
  const isProd = options.isProd ?? process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      // Allow embedding inside AI Studio preview iframe
      frameguard: false,
      crossOriginEmbedderPolicy: false,
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: isProd ? ["'self'"] : ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:'],
          connectSrc: isProd ? ["'self'"] : ["'self'", 'ws://localhost:*', 'http://localhost:*'],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: [
            "'self'",
            'https://aistudio.google.com',
            'https://*.google.com',
            'https://*.run.app',
          ],
        },
      },
    })
  );

  app.use(express.json({ limit: '16kb' }));

  // Malformed JSON body handler — generic message, no internals leaked
  app.use((err, _req, res, next) => {
    if (err && (err.type === 'entity.parse.failed' || err.status === 400)) {
      return res.status(400).json({ error: 'Invalid request body.' });
    }
    if (err && err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Request payload is too large.' });
    }
    return next(err);
  });

  const limiter = rateLimit({
    windowMs: options.rateLimitWindowMs ?? 60 * 1000,
    max: options.rateLimitMax ?? 60,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      error: 'Too many requests. Please wait a moment and try again.',
    },
  });

  app.use('/api', limiter, createApiRouter(options));

  // Unmatched API routes return clean JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint not found.' });
  });

  if (options.serveStatic !== false && isProd && fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR, { maxAge: '1h', index: false }));
    const indexFile = path.resolve(DIST_DIR, 'index.html');
    app.get('/{*splat}', (_req, res, next) => {
      if (!indexFile.startsWith(DIST_DIR + path.sep)) {
        return res.status(403).end();
      }
      return res.sendFile(indexFile, (err) => {
        if (err) next(err);
      });
    });
  }

  // Generic final error handler (never exposes stack traces or keys)
  app.use((_err, _req, res, _next) => {
    if (res.headersSent) return;
    res.status(500).json({
      error: 'Unable to process your request right now. Please try again.',
    });
  });

  return app;
}

export async function startServer(portOverride) {
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(portOverride ?? process.env.PORT ?? 3000);
  const host = '0.0.0.0';

  const app = createApp({ isProd, serveStatic: isProd });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      root: ROOT_DIR,
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  return new Promise((resolve) => {
    const server = app.listen(port, host, () => {
      console.log(`Binary Search Tutor server running on http://${host}:${port} (${isProd ? 'production' : 'development'})`);
      resolve(server);
    });
  });
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err?.message || 'Unknown error');
    process.exit(1);
  });
}
