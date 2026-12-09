import { SESSION_COOKIE_NAME, SESSION_TTL_MS } from '../config.js';
import { getUserBySessionToken } from '../services/authService.js';

export function getCookieOptions(config, maxAge = SESSION_TTL_MS) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.nodeEnv === 'production',
    path: '/',
    maxAge,
  };
}

export function setSessionCookie(res, rawToken, config) {
  res.cookie(SESSION_COOKIE_NAME, rawToken, getCookieOptions(config));
}

export function clearSessionCookie(res, config) {
  const { maxAge, ...options } = getCookieOptions(config);
  res.clearCookie(SESSION_COOKIE_NAME, options);
}

export function attachAuthUser(db) {
  return (req, _res, next) => {
    try {
      const token = req.cookies?.[SESSION_COOKIE_NAME];
      req.user = token ? getUserBySessionToken(db, token) : null;
      req.sessionToken = token || null;
    } catch {
      req.user = null;
      req.sessionToken = null;
    }
    next();
  };
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication required. Please sign in to access this resource.',
      },
    });
  }
  return next();
}
