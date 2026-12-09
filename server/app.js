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
  const getConfig = () => { const base = getServerConfig(); const overrides = deps.getConfig?.() || {}; return { ...base, ...overrides, smtp: { ...base.smtp, ...overrides.smtp } }; };
  const config = getConfig();
  const db = deps.db || createDatabase(config.databasePath);

  app.set('trust proxy', config.trustProxy ? 1 : false);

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
          config.allowedOrigins.includes(origin) ||
          origin === config.appBaseUrl ||
          (config.nodeEnv !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))
        ) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    })
  );

  // Reject cross-site writes even when a browser can send a simple form POST.
  app.use('/api', (req, res, next) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.get('sec-fetch-site') === 'cross-site') {
      return res.status(403).json({error:{code:'CROSS_SITE_REQUEST',message:'Cross-site request rejected.'}});
    }
    res.set('Cache-Control', 'no-store');
    next();
  });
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
    if (err?.type === 'entity.too.large') return res.status(413).json({error:{code:'PAYLOAD_TOO_LARGE',message:'Request body is too large.'}});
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
