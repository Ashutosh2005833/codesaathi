import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { getServerConfig } from './config.js';
import { createDatabase } from './db.js';
import { attachAuthUser } from './middleware/auth.js';
import { createApiRouter } from './routes/analyze.js';
import { createAuthRouter } from './routes/auth.js';
import { createUserRouter } from './routes/user.js';
import { createAssistantRouter } from './routes/assistant.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, '..', 'dist');

export function createApp(deps = {}) {
  const app = express();
  const getConfig = deps.getConfig || getServerConfig;
  const config = getConfig();
  const db = deps.db || createDatabase(config.databasePath);

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (
          config.allowedOrigins.length === 0 ||
          config.allowedOrigins.includes(origin) ||
          /^https?:\/\/localhost(:\d+)?$/.test(origin)
        ) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '512kb' }));
  app.use(attachAuthUser(db));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: deps.rateLimitMax ?? 45,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests. Please wait a minute before trying again.',
      },
    },
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: deps.authRateLimitMax ?? 50,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: {
        code: 'AUTH_RATE_LIMIT',
        message: 'Too many authentication attempts. Please try again later.',
      },
    },
  });

  app.use('/api', apiLimiter);
  app.use('/api/auth', authLimiter, createAuthRouter({ db, getConfig, mailer: deps.mailer, fetchImpl: deps.fetchImpl }));
  app.use('/api/user', createUserRouter({ db }));
  app.use(
    '/api/assistant',
    createAssistantRouter({
      db,
      getConfig,
      assistantChat: deps.assistantChat,
      aiClient: deps.aiClient,
    })
  );
  app.use('/api', createApiRouter({ ...deps, db, getConfig }));

  app.use('/api/*', (_req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'API endpoint not found.',
      },
    });
  });

  // Serve production Vite build when running standalone Node server
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Global error handler — never leak internal stack traces or secrets
  app.use((err, _req, res, _next) => {
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({
        error: {
          code: 'INVALID_JSON',
          message: 'Invalid JSON request body.',
        },
      });
    }

    if (err?.message === 'Origin not allowed by CORS') {
      return res.status(403).json({
        error: {
          code: 'CORS_FORBIDDEN',
          message: 'Origin not allowed.',
        },
      });
    }

    return res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected server error occurred.',
      },
    });
  });

  return app;
}
