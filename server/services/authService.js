import crypto from 'node:crypto';
import { SESSION_TTL_MS } from '../config.js';
import { ValidationError } from '../utils/validation.js';

export class AuthError extends Error {
  constructor(message, statusCode = 401, code = 'AUTH_ERROR') {
    super(message);
    this.name = 'AuthError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000; // 30 minutes

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function validateEmail(email) {
  const normalized = normalizeEmail(email);
  if (!normalized || !EMAIL_REGEX.test(normalized) || normalized.length > 254) {
    throw new ValidationError('Please enter a valid email address.');
  }
  return normalized;
}

export function validatePassword(password, label = 'Password') {
  if (typeof password !== 'string' || password.length < 8) {
    throw new ValidationError(`${label} must be at least 8 characters long.`);
  }
  if (password.length > 128) {
    throw new ValidationError(`${label} cannot exceed 128 characters.`);
  }
  return password;
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (typeof password !== 'string' || typeof storedHash !== 'string') {
    return false;
  }
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, salt, originalHex] = parts;
  const originalBuf = Buffer.from(originalHex, 'hex');
  const candidateBuf = crypto.scryptSync(password, salt, 64);
  if (originalBuf.length !== candidateBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(originalBuf, candidateBuf);
}

export function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

export function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    avatarUrl: row.avatar_url || null,
    hasPassword: Boolean(row.password_hash),
    hasGoogle: Boolean(row.google_id),
    createdAt: row.created_at,
  };
}

export function createSession(db, userId, userAgent = '') {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS).toISOString();
  const sessionId = crypto.randomUUID();

  db.prepare(
    `INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at, user_agent)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(sessionId, userId, tokenHash, expiresAt, now.toISOString(), String(userAgent || '').slice(0, 255));

  return { rawToken, sessionId, expiresAt };
}

export function getUserBySessionToken(db, rawToken) {
  if (!rawToken || typeof rawToken !== 'string') return null;

  const tokenHash = hashToken(rawToken);
  const row = db
    .prepare(
      `SELECT s.id AS session_id, s.expires_at, u.*
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash);

  if (!row) return null;

  if (Date.parse(row.expires_at) <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(row.session_id);
    return null;
  }

  return sanitizeUser(row);
}

export function revokeSession(db, rawToken) {
  if (!rawToken || typeof rawToken !== 'string') return;
  const tokenHash = hashToken(rawToken);
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}

export function registerUser(db, { fullName, email, password, confirmPassword, userAgent = '' }) {
  const cleanName = String(fullName || '').trim();
  if (cleanName.length < 2 || cleanName.length > 80) {
    throw new ValidationError('Full name must be between 2 and 80 characters.');
  }

  const cleanEmail = validateEmail(email);
  validatePassword(password);

  if (password !== confirmPassword) {
    throw new ValidationError('Password and Confirm Password do not match.');
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    throw new AuthError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const passwordHash = hashPassword(password);

  db.prepare(
    `INSERT INTO users (id, full_name, email, password_hash, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(id, cleanName, cleanEmail, passwordHash, now, now);

  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  const session = createSession(db, id, userAgent);

  return {
    user: sanitizeUser(userRow),
    session,
  };
}

export function loginUser(db, { email, password, userAgent = '' }) {
  const cleanEmail = validateEmail(email);
  if (typeof password !== 'string' || !password || password.length > 128) {
    throw new ValidationError('Password is required.');
  }

  const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);
  if (!userRow) {
    throw new AuthError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  if (!userRow.password_hash) {
    throw new AuthError(
      'This account uses Google Sign-In. Please continue with Google or reset your password.',
      401,
      'GOOGLE_ACCOUNT_ONLY'
    );
  }

  if (!verifyPassword(password, userRow.password_hash)) {
    throw new AuthError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const session = createSession(db, userRow.id, userAgent);
  return {
    user: sanitizeUser(userRow),
    session,
  };
}

export function upsertGoogleUser(db, { googleId, email, fullName, avatarUrl, userAgent = '' }) {
  const cleanEmail = validateEmail(email);
  const cleanName = String(fullName || cleanEmail.split('@')[0]).trim().slice(0, 80);
  const now = new Date().toISOString();

  let userRow = db.prepare('SELECT * FROM users WHERE google_id = ?').get(googleId);
  const emailOwner = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);
  // Do not silently merge a Google identity into an existing password account.
  if (emailOwner && (!userRow || userRow.id !== emailOwner.id)) {
    throw new AuthError('An account already uses this email. Sign in with its existing method.', 409, 'ACCOUNT_LINK_REQUIRED');
  }

  if (!userRow) {
    const id = crypto.randomUUID();
    db.prepare(
      `INSERT INTO users (id, full_name, email, google_id, avatar_url, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(id, cleanName, cleanEmail, googleId, avatarUrl || null, now, now);
    userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  } else {
    db.prepare(
      `UPDATE users
       SET google_id = COALESCE(google_id, ?),
           avatar_url = COALESCE(?, avatar_url),
           updated_at = ?
       WHERE id = ?`
    ).run(googleId, avatarUrl || null, now, userRow.id);
    userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userRow.id);
  }

  const session = createSession(db, userRow.id, userAgent);
  return {
    user: sanitizeUser(userRow),
    session,
  };
}

export function createPasswordReset(db, email) {
  const cleanEmail = validateEmail(email);
  const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);
  if (!userRow) {
    return null;
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + PASSWORD_RESET_TTL_MS).toISOString();

  db.prepare(
    `INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run(crypto.randomUUID(), userRow.id, tokenHash, expiresAt, now.toISOString());

  return {
    user: sanitizeUser(userRow),
    rawToken,
    expiresAt,
  };
}

export function resetPasswordWithToken(db, { token, password, confirmPassword }) {
  if (typeof token !== 'string' || !token.trim()) {
    throw new ValidationError('Reset token is required.');
  }
  validatePassword(password, 'New password');
  if (password !== confirmPassword) {
    throw new ValidationError('New password and Confirm Password do not match.');
  }

  const tokenHash = hashToken(token.trim());
  const row = db
    .prepare('SELECT * FROM password_reset_tokens WHERE token_hash = ?')
    .get(tokenHash);

  if (!row || row.used_at || Date.parse(row.expires_at) <= Date.now()) {
    throw new AuthError('Password reset link is invalid or has expired.', 400, 'INVALID_RESET_TOKEN');
  }

  const now = new Date().toISOString();
  const newHash = hashPassword(password);

  db.exec('BEGIN IMMEDIATE');
  try {
    const changed = db.prepare('UPDATE password_reset_tokens SET used_at = ? WHERE id = ? AND used_at IS NULL').run(now, row.id);
    if (!changed.changes) throw new AuthError('Reset link already used.', 400, 'INVALID_RESET_TOKEN');
    db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(newHash, now, row.user_id);
    db.prepare('UPDATE password_reset_tokens SET used_at = ? WHERE user_id = ? AND used_at IS NULL').run(now, row.user_id);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(row.user_id);
    db.exec('COMMIT');
  } catch (error) { db.exec('ROLLBACK'); throw error; }

  return true;
}

export function updateUserProfile(db, userId, { fullName, avatarUrl }) {
  const cleanName = String(fullName || '').trim();
  if (cleanName.length < 2 || cleanName.length > 80) {
    throw new ValidationError('Full name must be between 2 and 80 characters.');
  }

  let cleanAvatar = null;
  if (typeof avatarUrl === 'string' && avatarUrl.trim()) {
    const trimmed = avatarUrl.trim();
    const isSafeHttp = /^https?:\/\/.+/i.test(trimmed);
    const isSafeDataImage = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed);
    if (!isSafeHttp && !isSafeDataImage) {
      throw new ValidationError('Avatar must be an https/http URL or PNG/JPEG/WEBP image.');
    }
    if (trimmed.length > 350000) {
      throw new ValidationError('Avatar image is too large.');
    }
    cleanAvatar = trimmed;
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE users SET full_name = ?, avatar_url = ?, updated_at = ? WHERE id = ?').run(
    cleanName,
    cleanAvatar,
    now,
    userId
  );

  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  return sanitizeUser(row);
}
