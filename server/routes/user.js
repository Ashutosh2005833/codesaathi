import crypto from 'node:crypto';
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { updateUserProfile } from '../services/authService.js';
import { MAX_CODE_LENGTH, SUPPORTED_LANGUAGES } from '../config.js';
import { ValidationError } from '../utils/validation.js';

export function createUserRouter({ db }) {
  const router = Router();
  router.use(requireAuth);

  router.get('/dashboard', (req, res) => {
    const userId = req.user.id;

    const statsRow = db
      .prepare(
        `SELECT
           COUNT(*) AS total_analyses,
           SUM(CASE WHEN mode = 'image' THEN 1 ELSE 0 END) AS image_analyses,
           AVG(security_score) AS avg_security_score,
           AVG(quality_score) AS avg_quality_score
         FROM analysis_history
         WHERE user_id = ?`
      )
      .get(userId);

    const savedRow = db
      .prepare('SELECT COUNT(*) AS count FROM saved_code WHERE user_id = ?')
      .get(userId);

    const convRow = db
      .prepare('SELECT COUNT(*) AS count FROM conversations WHERE user_id = ?')
      .get(userId);

    const history = db
      .prepare(
        `SELECT id, mode, language, title, error_count, warning_count, security_score, quality_score, created_at
         FROM analysis_history
         WHERE user_id = ?
         ORDER BY created_at DESC
         LIMIT 25`
      )
      .all(userId);

    const savedCode = db
      .prepare(
        `SELECT id, title, language, code, notes, created_at, updated_at
         FROM saved_code
         WHERE user_id = ?
         ORDER BY updated_at DESC
         LIMIT 30`
      )
      .all(userId);

    const conversations = db
      .prepare(
        `SELECT c.id, c.title, c.language, c.created_at, c.updated_at,
                (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id) AS message_count
         FROM conversations c
         WHERE c.user_id = ?
         ORDER BY c.updated_at DESC
         LIMIT 30`
      )
      .all(userId);

    res.json({
      user: req.user,
      stats: {
        totalAnalyses: Number(statsRow?.total_analyses || 0),
        imageAnalyses: Number(statsRow?.image_analyses || 0),
        savedSnippets: Number(savedRow?.count || 0),
        totalConversations: Number(convRow?.count || 0),
        avgSecurityScore:
          statsRow?.avg_security_score != null ? Math.round(statsRow.avg_security_score) : null,
        avgQualityScore:
          statsRow?.avg_quality_score != null ? Math.round(statsRow.avg_quality_score) : null,
      },
      history,
      savedCode,
      conversations,
    });
  });

  router.patch('/profile', (req, res, next) => {
    try {
      const updated = updateUserProfile(db, req.user.id, {
        fullName: req.body?.fullName,
        avatarUrl: req.body?.avatarUrl,
      });
      res.json({ user: updated });
    } catch (err) {
      if (err instanceof ValidationError) {
        return res.status(err.statusCode).json({ error: { code: err.code, message: err.message } });
      }
      return next(err);
    }
  });

  router.get('/history/:id', (req, res) => {
    const row = db
      .prepare('SELECT * FROM analysis_history WHERE id = ? AND user_id = ?')
      .get(req.params.id, req.user.id);

    if (!row) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'History entry not found.' } });
    }

    let parsedResult = null;
    try {
      parsedResult = JSON.parse(row.result_json);
    } catch {
      parsedResult = null;
    }

    return res.json({
      id: row.id,
      mode: row.mode,
      language: row.language,
      title: row.title,
      sourceCode: row.source_code,
      correctedCode: row.corrected_code,
      result: parsedResult,
      createdAt: row.created_at,
    });
  });

  router.delete('/history/:id', (req, res) => {
    const info = db
      .prepare('DELETE FROM analysis_history WHERE id = ? AND user_id = ?')
      .run(req.params.id, req.user.id);
    if (!info.changes) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'History entry not found.' } });
    }
    return res.json({ ok: true });
  });

  router.delete('/history', (req, res) => {
    db.prepare('DELETE FROM analysis_history WHERE user_id = ?').run(req.user.id);
    res.json({ ok: true });
  });

  router.post('/saved-code', (req, res, next) => {
    try {
      const title = String(req.body?.title || '').trim();
      const language = String(req.body?.language || 'javascript').trim().toLowerCase();
      const code = req.body?.code;
      const notes = String(req.body?.notes || '').trim().slice(0, 500);

      if (!title || title.length > 100) {
        throw new ValidationError('Title must be between 1 and 100 characters.');
      }
      if (!Object.prototype.hasOwnProperty.call(SUPPORTED_LANGUAGES, language)) {
        throw new ValidationError('Unsupported language for saved code.');
      }
      if (typeof code !== 'string' || !code.trim() || code.length > MAX_CODE_LENGTH) {
        throw new ValidationError('Code must be a non-empty string within the size limit.');
      }

      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO saved_code (id, user_id, title, language, code, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, req.user.id, title, language, code, notes || null, now, now);

      const item = db.prepare('SELECT * FROM saved_code WHERE id = ? AND user_id = ?').get(id, req.user.id);
      return res.status(201).json({ item });
    } catch (err) {
      if (err instanceof ValidationError) {
        return res.status(err.statusCode).json({ error: { code: err.code, message: err.message } });
      }
      return next(err);
    }
  });

  router.delete('/saved-code/:id', (req, res) => {
    const info = db
      .prepare('DELETE FROM saved_code WHERE id = ? AND user_id = ?')
      .run(req.params.id, req.user.id);
    if (!info.changes) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Saved snippet not found.' } });
    }
    return res.json({ ok: true });
  });

  return router;
}
