import crypto from 'node:crypto';
import path from 'node:path';

export const SUPPORTED_LANGUAGES = Object.freeze({
  javascript: {
    id: 'javascript',
    label: 'JavaScript',
    extension: 'js',
    testFramework: 'Vitest / Jest',
    testFileName: 'solution.test.js',
  },
  python: {
    id: 'python',
    label: 'Python',
    extension: 'py',
    testFramework: 'pytest',
    testFileName: 'test_solution.py',
  },
  java: {
    id: 'java',
    label: 'Java',
    extension: 'java',
    testFramework: 'JUnit 5',
    testFileName: 'SolutionTest.java',
  },
});

export const MAX_CODE_LENGTH = 50000;
export const MAX_LINE_COUNT = 2000;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_CODE_FILE_BYTES = 512 * 1024; // 512 KB
export const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);
export const ALLOWED_CODE_EXTENSIONS = new Set(['.java', '.py', '.js', '.jsx']);
export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
export const SESSION_COOKIE_NAME = 'codesaathi_session';
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// Ephemeral fallback secret for local dev only if SESSION_SECRET is unset
const EPHEMERAL_DEV_SECRET = crypto.randomBytes(32).toString('hex');

export function getServerConfig() {
  const rawApiKey = process.env.GEMINI_API_KEY || '';
  const apiKey = rawApiKey.trim();
  const isVercel = Boolean(process.env.VERCEL);
  const appBaseUrl = (process.env.APP_BASE_URL || 'http://localhost:5173').trim().replace(/\/+$/, '');

  const defaultDbPath = isVercel
    ? '/tmp/codesaathi.db'
    : path.resolve(process.cwd(), 'data', 'codesaathi.db');

  const googleClientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
  const googleClientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim();
  const smtpHost = (process.env.SMTP_HOST || '').trim();
  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').trim();

  return {
    port: Number(process.env.PORT) || 3001,
    nodeEnv: process.env.NODE_ENV || 'development',
    appBaseUrl,
    trustProxy: process.env.TRUST_PROXY === 'true',
    geminiApiKey: apiKey,
    isGeminiConfigured: Boolean(apiKey && apiKey !== 'your_gemini_api_key_here'),
    geminiModel: (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim(),
    geminiVisionModel: (
      process.env.GEMINI_VISION_MODEL ||
      process.env.GEMINI_MODEL ||
      DEFAULT_GEMINI_MODEL
    ).trim(),
    databasePath: (process.env.DATABASE_PATH || defaultDbPath).trim(),
    sessionSecret: (process.env.SESSION_SECRET || EPHEMERAL_DEV_SECRET).trim(),
    isSessionSecretConfigured: Boolean(process.env.SESSION_SECRET?.trim()),
    googleClientId,
    googleClientSecret,
    googleCallbackUrl: (
      process.env.GOOGLE_CALLBACK_URL || `${appBaseUrl}/api/auth/google/callback`
    ).trim(),
    isGoogleOAuthConfigured: Boolean(googleClientId && googleClientSecret),
    smtp: {
      host: smtpHost,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      user: smtpUser,
      pass: smtpPass,
      from: (process.env.SMTP_FROM || smtpUser || 'no-reply@codesaathi.ai').trim(),
      isConfigured: Boolean(smtpHost && smtpUser && smtpPass),
    },
    allowedOrigins: (process.env.ALLOWED_ORIGIN || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  };
}
