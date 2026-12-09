import path from 'node:path';
import {
  ALLOWED_CODE_EXTENSIONS,
  ALLOWED_IMAGE_MIMES,
  MAX_CODE_FILE_BYTES,
  MAX_CODE_LENGTH,
  MAX_IMAGE_BYTES,
  MAX_LINE_COUNT,
} from '../config.js';
import { ValidationError } from './validation.js';

/**
 * Verifies image file signature (magic bytes) so spoofed extensions/MIME types are rejected.
 */
export function detectImageSignature(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer.subarray(0, 8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]))
  ) {
    return 'image/png';
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

export function validateUploadedImage(file) {
  if (!file || !file.buffer) {
    throw new ValidationError('Please upload an image file (PNG, JPG, JPEG, or WEBP).');
  }

  if (file.size > MAX_IMAGE_BYTES || file.buffer.length > MAX_IMAGE_BYTES) {
    throw new ValidationError('Image exceeds the 10 MB maximum file size.');
  }

  const mime = String(file.mimetype || '').toLowerCase();
  if (!ALLOWED_IMAGE_MIMES.has(mime)) {
    throw new ValidationError('Unsupported image format. Allowed formats: PNG, JPG, JPEG, WEBP.');
  }

  const detectedMime = detectImageSignature(file.buffer);
  if (!detectedMime) {
    throw new ValidationError(
      'Uploaded file content is not a valid PNG, JPEG, or WEBP image.'
    );
  }

  if (detectedMime !== (mime === 'image/jpg' ? 'image/jpeg' : mime)) throw new ValidationError('Image content does not match the declared format.');
  return {
    mimeType: detectedMime,
    base64: file.buffer.toString('base64'),
    size: file.buffer.length,
    originalName: path.basename(file.originalname || 'screenshot'),
  };
}

export function validateUploadedCodeFile(file) {
  if (!file || !file.buffer) {
    throw new ValidationError('Please select a code file (.java, .py, .js, or .jsx).');
  }

  if (file.size > MAX_CODE_FILE_BYTES || file.buffer.length > MAX_CODE_FILE_BYTES) {
    throw new ValidationError('Code file exceeds the 512 KB upload limit.');
  }

  const fileName = path.basename(file.originalname || '');
  const ext = path.extname(fileName).toLowerCase();
  if (!ALLOWED_CODE_EXTENSIONS.has(ext)) {
    throw new ValidationError('Unsupported file type. Allowed extensions: .java, .py, .js, .jsx.');
  }

  if (file.buffer.includes(0)) {
    throw new ValidationError('Binary files are not permitted. Please upload a valid UTF-8 source file.');
  }

  let code;
  try { code = new TextDecoder('utf-8', { fatal: true }).decode(file.buffer); } catch { throw new ValidationError('Code file must contain valid UTF-8 text.'); }
  if (!code.trim()) {
    throw new ValidationError('Uploaded code file is empty.');
  }

  if (code.length > MAX_CODE_LENGTH) {
    throw new ValidationError(
      `Uploaded file exceeds the maximum ${MAX_CODE_LENGTH.toLocaleString()} character limit.`
    );
  }

  const lines = code.split(/\r?\n/);
  if (lines.length > MAX_LINE_COUNT) {
    throw new ValidationError(
      `Uploaded file exceeds the maximum ${MAX_LINE_COUNT.toLocaleString()} line limit.`
    );
  }

  const language = ext === '.java' ? 'java' : ext === '.py' ? 'python' : 'javascript';

  return {
    fileName,
    extension: ext,
    language,
    code,
    lineCount: lines.length,
  };
}
