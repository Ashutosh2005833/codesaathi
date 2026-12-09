import crypto from 'node:crypto';
import { Router } from 'express';
import multer from 'multer';
import { getServerConfig, MAX_IMAGE_BYTES, SUPPORTED_LANGUAGES } from '../config.js';
import { requireAuth } from '../middleware/auth.js';
import { ServiceError } from '../services/geminiService.js';
import { runAssistantChatWithGemini } from '../services/visionAndChatService.js';
import { validateUploadedImage } from '../utils/fileValidation.js';
import { ValidationError } from '../utils/validation.js';

const attachmentUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 6, fieldSize: 128 * 1024, parts: 8 },
});

function handleAttachmentMiddleware(req, res, next) {
  attachmentUpload.single('image')(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        error: { code: 'FILE_TOO_LARGE', message: 'Attached image exceeds the 10 MB limit.' },
      });
    }
    return res.status(400).json({
      error: { code: 'UPLOAD_ERROR', message: err.message || 'Attachment upload failed.' },
    });
  });
}

export function createAssistantRouter({
  db,
  getConfig = getServerConfig,
  assistantChat = runAssistantChatWithGemini,
  aiClient,
}) {
  const router = Router();

  router.get('/conversations', (req, res) => {
    if (!req.user) {
      return res.json({ conversations: [] });
    }
    const rows = db
      .prepare(
        `SELECT id, title, language, created_at, updated_at
         FROM conversations
         WHERE user_id = ?
         ORDER BY updated_at DESC
         LIMIT 40`
      )
      .all(req.user.id);
    return res.json({ conversations: rows });
  });

  router.get('/conversations/:id', requireAuth, (req, res) => {
    const conv = db
      .prepare('SELECT * FROM conversations WHERE id = ? AND user_id = ?')
      .get(req.params.id, req.user.id);
    if (!conv) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Conversation not found.' } });
    }
    const messages = db
      .prepare('SELECT id, role, content, has_image, image_mime, created_at FROM messages WHERE conversation_id = ? ORDER BY created_at ASC')
      .all(conv.id);
    return res.json({ conversation: conv, messages });
  });

  router.delete('/conversations/:id', requireAuth, (req, res) => {
    const info = db
      .prepare('DELETE FROM conversations WHERE id = ? AND user_id = ?')
      .run(req.params.id, req.user.id);
    if (!info.changes) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Conversation not found.' } });
    }
    return res.json({ ok: true });
  });

  router.post('/chat', handleAttachmentMiddleware, async (req, res, next) => {
    try {
      const message = String(req.body?.message || '').trim();
      const rawLang = String(req.body?.language || 'javascript').trim().toLowerCase();
      const language = Object.prototype.hasOwnProperty.call(SUPPORTED_LANGUAGES, rawLang)
        ? rawLang
        : 'javascript';

      let imageData = null;
      if (req.file) {
        imageData = validateUploadedImage(req.file);
      }

      if (!message && !imageData) {
        throw new ValidationError('Please enter a programming question or attach an image.');
      }

      if (message.length > 6000) {
        throw new ValidationError('Message exceeds 6000 characters.');
      }

      let clientHistory = [];
      if (typeof req.body?.history === 'string') {
        try {
          clientHistory = JSON.parse(req.body.history);
        } catch {
          clientHistory = [];
        }
      } else if (Array.isArray(req.body?.history)) {
        clientHistory = req.body.history;
      }

      let conversationId = req.user && req.body?.conversationId ? String(req.body.conversationId) : null;
      let dbHistory = [];

      if (req.user && conversationId) {
        const ownedConv = db
          .prepare('SELECT id FROM conversations WHERE id = ? AND user_id = ?')
          .get(conversationId, req.user.id);
        if (!ownedConv) {
          throw new ValidationError('Conversation not found.', 404, 'NOT_FOUND');
        }
        dbHistory = db
          .prepare('SELECT role, content FROM messages WHERE conversation_id = ? ORDER BY created_at DESC LIMIT 10')
          .all(conversationId).reverse();
      }

      const reply = await assistantChat(
        {
          message: message || 'Please explain the code or error in this image line-by-line.',
          language,
          history: dbHistory.length > 0 ? dbHistory : clientHistory,
          image: imageData,
          mode: 'assistant',
        },
        { config: getConfig(), aiClient }
      );

      if (req.user) {
        const now = new Date().toISOString();
        if (!conversationId) {
          conversationId = crypto.randomUUID();
          const title = (message || 'Image code question').slice(0, 70);
          db.prepare(
            `INSERT INTO conversations (id, user_id, title, language, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?)`
          ).run(conversationId, req.user.id, title, language, now, now);
        } else {
          db.prepare('UPDATE conversations SET updated_at = ?, language = ? WHERE id = ?').run(
            now,
            language,
            conversationId
          );
        }

        const userMsgContent = message || '[Uploaded image question]';
        const assistantSerialized = JSON.stringify(reply);

        db.prepare(
          `INSERT INTO messages (id, conversation_id, role, content, has_image, image_mime, created_at)
           VALUES (?, ?, 'user', ?, ?, ?, ?)`
        ).run(
          crypto.randomUUID(),
          conversationId,
          userMsgContent,
          imageData ? 1 : 0,
          imageData?.mimeType || null,
          now
        );

        db.prepare(
          `INSERT INTO messages (id, conversation_id, role, content, has_image, image_mime, created_at)
           VALUES (?, ?, 'assistant', ?, 0, NULL, ?)`
        ).run(
          crypto.randomUUID(),
          conversationId,
          assistantSerialized,
          new Date(Date.now() + 1).toISOString()
        );
      }

      res.status(200).json({
        conversationId,
        language,
        reply,
      });
    } catch (err) {
      if (err instanceof ValidationError || err instanceof ServiceError) {
        return res.status(err.statusCode).json({
          error: { code: err.code, message: err.message },
        });
      }
      return next(err);
    }
  });

  return router;
}
