import { MAX_CODE_LENGTH, MAX_LINE_COUNT, SUPPORTED_LANGUAGES } from '../config.js';

export class ValidationError extends Error {
  constructor(message, statusCode = 400, code = 'VALIDATION_ERROR') {
    super(message);
    this.name = 'ValidationError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

/**
 * Validates and normalizes the incoming /api/analyze request body.
 * Pure static validation — never executes user-supplied code.
 */
export function validateAnalyzeRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ValidationError('Request body must be a JSON object.');
  }

  const { code, language } = body;

  if (typeof language !== 'string' || !language.trim()) {
    throw new ValidationError('Language is required. Supported: javascript, python, java.');
  }

  const normalizedLang = language.trim().toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(SUPPORTED_LANGUAGES, normalizedLang)) {
    throw new ValidationError(
      `Unsupported language "${language}". Supported languages are: ${Object.keys(SUPPORTED_LANGUAGES).join(', ')}.`
    );
  }

  if (typeof code !== 'string') {
    throw new ValidationError('Code must be provided as a string.');
  }

  if (!code.trim()) {
    throw new ValidationError('Code cannot be empty. Please enter code to analyze.');
  }

  if (code.length > MAX_CODE_LENGTH) {
    throw new ValidationError(
      `Code exceeds maximum allowed length of ${MAX_CODE_LENGTH.toLocaleString()} characters.`
    );
  }

  const lines = code.split(/\r?\n/);
  if (lines.length > MAX_LINE_COUNT) {
    throw new ValidationError(
      `Code exceeds maximum allowed line count of ${MAX_LINE_COUNT.toLocaleString()} lines.`
    );
  }

  return {
    code,
    language: normalizedLang,
    lineCount: lines.length,
  };
}

/**
 * Clamps a 1-based line number within [1, maxLines].
 */
export function clampLineNumber(line, maxLines) {
  const num = Number(line);
  if (!Number.isFinite(num) || num < 1) {
    return 1;
  }
  return Math.min(Math.floor(num), Math.max(1, maxLines));
}

/**
 * Clamps a score within [0, 100].
 */
export function clampScore(value, fallback = 50) {
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return fallback;
  }
  return Math.max(0, Math.min(100, Math.round(num)));
}

/**
 * Formats code with explicit 1-based line numbers so Gemini reports accurate line references.
 */
export function formatCodeWithLineNumbers(code) {
  return code
    .split(/\r?\n/)
    .map((line, index) => `${String(index + 1).padStart(4, ' ')} | ${line}`)
    .join('\n');
}
