import { Router } from 'express';
import { getServerConfig, SUPPORTED_LANGUAGES } from '../config.js';
import { analyzeCodeWithGemini, ServiceError } from '../services/geminiService.js';
import { validateAnalyzeRequest, ValidationError } from '../utils/validation.js';

export function createApiRouter(deps = {}) {
  const router = Router();
  const analyzeFn = deps.analyzeCode || analyzeCodeWithGemini;
  const getConfig = deps.getConfig || getServerConfig;

  router.get('/health', (_req, res) => {
    const config = getConfig();
    res.json({
      status: 'ok',
      service: 'CodeSaathi AI API',
      geminiConfigured: config.isGeminiConfigured,
      model: config.geminiModel,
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
      res.status(200).json(result);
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

  return router;
}
