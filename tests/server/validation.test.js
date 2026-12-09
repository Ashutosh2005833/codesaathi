// @vitest-environment node
import { describe, it, expect } from 'vitest';
import {
  validateAnalyzeRequest,
  clampLineNumber,
  clampScore,
  formatCodeWithLineNumbers,
  ValidationError,
} from '../../server/utils/validation.js';
import { MAX_CODE_LENGTH, MAX_LINE_COUNT } from '../../server/config.js';

describe('server/utils/validation', () => {
  it('accepts valid JavaScript, Python, and Java requests and normalizes language', () => {
    const res = validateAnalyzeRequest({
      code: 'console.log("hi");\nconsole.log("bye");',
      language: '  JavaScript ',
    });
    expect(res.language).toBe('javascript');
    expect(res.lineCount).toBe(2);

    expect(validateAnalyzeRequest({ code: 'print(1)', language: 'PYTHON' }).language).toBe('python');
    expect(validateAnalyzeRequest({ code: 'class A {}', language: 'java' }).language).toBe('java');
  });

  it('rejects unsupported languages, empty code, and malformed bodies', () => {
    expect(() => validateAnalyzeRequest(null)).toThrow(ValidationError);
    expect(() => validateAnalyzeRequest({ code: 'fn main() {}', language: 'rust' })).toThrow(
      /Unsupported language/
    );
    expect(() => validateAnalyzeRequest({ code: '   \n  ', language: 'python' })).toThrow(
      /cannot be empty/
    );
    expect(() => validateAnalyzeRequest({ code: 12345, language: 'javascript' })).toThrow(
      /must be provided as a string/
    );
  });

  it('rejects oversized code length and line count', () => {
    const tooLong = 'a'.repeat(MAX_CODE_LENGTH + 1);
    expect(() => validateAnalyzeRequest({ code: tooLong, language: 'javascript' })).toThrow(
      /maximum allowed length/
    );

    const tooManyLines = new Array(MAX_LINE_COUNT + 1).fill('x').join('\n');
    expect(() => validateAnalyzeRequest({ code: tooManyLines, language: 'python' })).toThrow(
      /maximum allowed line count/
    );
  });

  it('clamps line numbers and scores within valid bounds', () => {
    expect(clampLineNumber(-5, 10)).toBe(1);
    expect(clampLineNumber(99, 10)).toBe(10);
    expect(clampLineNumber(4.7, 10)).toBe(4);
    expect(clampScore(-10)).toBe(0);
    expect(clampScore(140)).toBe(100);
    expect(clampScore('invalid', 72)).toBe(72);
  });

  it('formats source code with 1-based line numbers', () => {
    const formatted = formatCodeWithLineNumbers('line1\nline2');
    expect(formatted).toBe('   1 | line1\n   2 | line2');
  });
});
