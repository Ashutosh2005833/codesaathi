import crypto from 'node:crypto';
import { Router } from 'express';
import multer from 'multer';
import { getServerConfig, MAX_CODE_FILE_BYTES, MAX_IMAGE_BYTES, SUPPORTED_LANGUAGES } from '../config.js';
import { analyzeCodeWithGemini, ServiceError } from '../services/geminiService.js';
import {
  analyzeImageWithGemini,
  runAssistantChatWithGemini,
} from '../services/visionAndChatService.js';
import {
  validateUploadedCodeFile,
  validateUploadedImage,
} from '../utils/fileValidation.js';
import { validateAnalyzeRequest, ValidationError } from '../utils/validation.js';

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 6, fieldSize: 128 * 1024, parts: 8 },
});

const codeUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_CODE_FILE_BYTES, files: 1, fields: 2, parts: 3 },
});

function handleUploadMiddleware(middleware) {
  return (req, res, next) => {
    middleware(req, res, (err) => {
      if (!err) return next();
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          error: {
            code: 'FILE_TOO_LARGE',
            message: 'Uploaded file exceeds the maximum allowed size limit.',
          },
        });
      }
      return res.status(400).json({
        error: {
          code: 'UPLOAD_ERROR',
          message: err.message || 'File upload failed.',
        },
      });
    });
  };
}

function saveAnalysisHistory(db, user, { mode, language, title, sourceCode, correctedCode, result }) {
  if (!db || !user) return null;
  try {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO analysis_history
       (id, user_id, mode, language, title, source_code, corrected_code, error_count, warning_count, security_score, quality_score, result_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      user.id,
      mode,
      language,
      String(title || `${language} analysis`).slice(0, 120),
      String(sourceCode || ''),
      String(correctedCode || ''),
      Number(result?.summary?.errorCount ?? result?.issues?.filter((i) => i.severity === 'error').length ?? 0),
      Number(result?.summary?.warningCount ?? result?.issues?.filter((i) => i.severity === 'warning').length ?? 0),
      result?.securityAnalysis?.score ?? null,
      result?.qualityAnalysis?.score ?? null,
      JSON.stringify(result),
      now
    );
    return id;
  } catch {
    return null;
  }
}

export function createApiRouter(deps = {}) {
  const router = Router();
  const analyzeFn = deps.analyzeCode || analyzeCodeWithGemini;
  const analyzeImageFn = deps.analyzeImage || analyzeImageWithGemini;
  const assistantChatFn = deps.assistantChat || runAssistantChatWithGemini;
  const getConfig = deps.getConfig || getServerConfig;
  const db = deps.db || null;

  router.get('/health', (_req, res) => {
    const config = getConfig();
    res.json({
      status: 'ok',
      service: 'CodeSaathi AI API',
      geminiConfigured: config.isGeminiConfigured,
      model: config.geminiModel,
      visionModel: config.geminiVisionModel,
      googleOAuthEnabled: config.isGoogleOAuthConfigured,
      smtpEnabled: config.smtp.isConfigured,
      supportedLanguages: Object.keys(SUPPORTED_LANGUAGES),
      timestamp: new Date().toISOString(),
    });
  });

  router.post('/analyze', async (req, res, next) => {
    try {
      const validated = validateAnalyzeRequest(req.body);
      const result = await analyzeFn(validated, {
        config: getConfig(),
        aiClient: deps.aiClient,
      });

      const firstLine = validated.code.split(/\r?\n/)[0]?.trim() || `${validated.language} review`;
      const historyId = saveAnalysisHistory(db, req.user, {
        mode: 'code',
        language: validated.language,
        title: `${SUPPORTED_LANGUAGES[validated.language].label}: ${firstLine.slice(0, 50)}`,
        sourceCode: validated.code,
        correctedCode: result.correctedCode,
        result,
      });

      res.status(200).json({ ...result, historyId });
    } catch (err) {
      if (err instanceof ValidationError || err instanceof ServiceError) {
        return res.status(err.statusCode).json({
          error: {
            code: err.code,
            message: err.message,
          },
        });
      }
      return next(err);
    }
  });

  router.post(
    '/analyze-image',
    handleUploadMiddleware(imageUpload.single('image')),
    async (req, res, next) => {
      try {
        const validatedImage = validateUploadedImage(req.file);
        const userPrompt = String(req.body?.prompt || '').trim();

        const result = await analyzeImageFn(
          {
            mimeType: validatedImage.mimeType,
            base64: validatedImage.base64,
            userPrompt,
          },
          {
            config: getConfig(),
            aiClient: deps.aiClient,
          }
        );

        const lang = ['javascript', 'python', 'java'].includes(result.detectedLanguage)
          ? result.detectedLanguage
          : 'other';

        const historyId = saveAnalysisHistory(db, req.user, {
          mode: 'image',
          language: lang,
          title: `Screenshot Debug (${validatedImage.originalName})`,
          sourceCode: result.extractedCode || '[Screenshot Image]',
          correctedCode: result.correctedCode || '',
          result,
        });

        res.status(200).json({ ...result, historyId, fileName: validatedImage.originalName });
      } catch (err) {
        if (err instanceof ValidationError || err instanceof ServiceError) {
          return res.status(err.statusCode).json({
            error: {
              code: err.code,
              message: err.message,
            },
          });
        }
        return next(err);
      }
    }
  );

  router.post('/analyze-image/followup', async (req, res, next) => {
    try {
      const question = String(req.body?.question || '').trim();
      if (!question || question.length > 2000) {
        throw new ValidationError('Follow-up question must be between 1 and 2000 characters.');
      }

      const extractedCode = String(req.body?.extractedCode || '').slice(0, 15000);
      const extractedErrors = Array.isArray(req.body?.extractedErrors)
        ? req.body.extractedErrors.slice(0, 20)
        : [];
      const language = String(req.body?.language || 'unknown');
      const history = Array.isArray(req.body?.history) ? req.body.history : [];

      const contextMessage = `Follow-up about uploaded screenshot (${language}).
Extracted Code:\n${extractedCode || '(none)'}\n
Extracted Errors:\n${JSON.stringify(extractedErrors)}\n
User Question: ${question}`;

      const reply = await assistantChatFn(
        {
          message: contextMessage,
          language,
          history,
          mode: 'image-followup',
        },
        {
          config: getConfig(),
          aiClient: deps.aiClient,
        }
      );

      res.status(200).json({ reply });
    } catch (err) {
      if (err instanceof ValidationError || err instanceof ServiceError) {
        return res.status(err.statusCode).json({
          error: { code: err.code, message: err.message },
        });
      }
      return next(err);
    }
  });

  router.post(
    '/upload-code',
    handleUploadMiddleware(codeUpload.single('file')),
    (req, res, next) => {
      try {
        const parsed = validateUploadedCodeFile(req.file);
        res.status(200).json(parsed);
      } catch (err) {
        if (err instanceof ValidationError) {
          return res.status(err.statusCode).json({
            error: { code: err.code, message: err.message },
          });
        }
        return next(err);
      }
    }
  );

  return router;
}
