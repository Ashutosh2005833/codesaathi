// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';
import {
  analyzeCodeWithGemini,
  buildAnalysisPrompt,
  ServiceError,
} from '../../server/services/geminiService.js';

const SAMPLE_AI_JSON = {
  summary: {
    status: 'issues_found',
    overallAssessment: {
      english: 'Found an assignment inside an if-condition.',
      hindi: 'if-condition में assignment ऑपरेटर की गलती मिली है।',
    },
    rootCauseSummary: {
      english: 'Used = instead of ===.',
      hindi: '=== के बजाय = का उपयोग किया गया है।',
    },
  },
  issues: [
    {
      line: 99,
      endLine: 105,
      severity: 'error',
      category: 'logic',
      title: 'Assignment in conditional',
      explanation: {
        english: 'Assigns instead of comparing.',
        hindi: 'तुलना करने के बजाय मान असाइन करता है।',
      },
      suggestion: {
        english: 'Use === for strict equality.',
        hindi: 'सख्त तुलना के लिए === का उपयोग करें।',
      },
    },
  ],
  correctedCode: '```javascript\nif (x === 1) {\n  return true;\n}\n```',
  fixHighlights: [
    {
      english: 'Replaced = with ===.',
      hindi: '= को === से बदला गया।',
    },
  ],
  securityAnalysis: {
    score: 120,
    riskLevel: 'low',
    findings: [],
  },
  qualityAnalysis: {
    score: 82,
    grade: 'B',
    complexity: 'Low',
    metrics: { readability: 85, maintainability: 80, reliability: 78 },
    recommendations: [],
  },
  tests: {
    framework: 'Vitest / Jest',
    testFileName: 'solution.test.js',
    testCode: '```javascript\ntest("works", () => expect(true).toBe(true));\n```',
    cases: [
      {
        name: 'test_strict_equality',
        type: 'happy_path',
        description: {
          english: 'Checks strict equality.',
          hindi: 'सख्त समानता की जांच करता है।',
        },
        expectedOutcome: 'Returns true only when x is 1',
      },
    ],
  },
};

describe('server/services/geminiService', () => {
  it('throws 503 GEMINI_NOT_CONFIGURED when API key is missing and never fakes results', async () => {
    await expect(
      analyzeCodeWithGemini(
        { code: 'const x = 1;', language: 'javascript', lineCount: 1 },
        {
          config: {
            isGeminiConfigured: false,
            geminiApiKey: '',
            geminiModel: 'gemini-2.5-flash',
          },
        }
      )
    ).rejects.toMatchObject({
      name: 'ServiceError',
      statusCode: 503,
      code: 'GEMINI_NOT_CONFIGURED',
    });
  });

  it('builds prompt with numbered lines and language instructions', () => {
    const prompt = buildAnalysisPrompt({
      code: 'def add(a, b):\n    return a + b',
      language: 'python',
    });
    expect(prompt).toContain('Python');
    expect(prompt).toContain('   1 | def add(a, b):');
    expect(prompt).toContain('   2 |     return a + b');
  });

  it('parses, strips code fences, and clamps line numbers and scores', async () => {
    const mockGenerateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify(SAMPLE_AI_JSON),
    });

    const result = await analyzeCodeWithGemini(
      { code: 'if (x = 1) {\n  return true;\n}', language: 'javascript', lineCount: 3 },
      {
        config: {
          isGeminiConfigured: true,
          geminiApiKey: 'test-key-never-returned',
          geminiModel: 'gemini-2.5-flash',
        },
        aiClient: { models: { generateContent: mockGenerateContent } },
      }
    );

    expect(mockGenerateContent).toHaveBeenCalledTimes(1);
    expect(result.issues[0].line).toBe(3); // clamped to lineCount=3
    expect(result.issues[0].endLine).toBe(3);
    expect(result.correctedCode).toBe('if (x === 1) {\n  return true;\n}');
    expect(result.tests.testCode).toBe('test("works", () => expect(true).toBe(true));');
    expect(result.securityAnalysis.score).toBe(100); // clamped from 120
    expect(JSON.stringify(result)).not.toContain('test-key-never-returned');
  });

  it('maps Gemini 401/429 errors and invalid JSON to clean ServiceErrors', async () => {
    const authClient = {
      models: { generateContent: vi.fn().mockRejectedValue({ status: 401, message: 'Invalid API key' }) },
    };
    await expect(
      analyzeCodeWithGemini(
        { code: 'let a = 1;', language: 'javascript', lineCount: 1 },
        {
          config: { isGeminiConfigured: true, geminiApiKey: 'bad', geminiModel: 'gemini-2.5-flash' },
          aiClient: authClient,
        }
      )
    ).rejects.toMatchObject({ statusCode: 502, code: 'GEMINI_AUTH_ERROR' });

    const rateClient = {
      models: { generateContent: vi.fn().mockRejectedValue({ status: 429, message: 'Quota exceeded' }) },
    };
    await expect(
      analyzeCodeWithGemini(
        { code: 'let a = 1;', language: 'javascript', lineCount: 1 },
        {
          config: { isGeminiConfigured: true, geminiApiKey: 'k', geminiModel: 'gemini-2.5-flash' },
          aiClient: rateClient,
        }
      )
    ).rejects.toMatchObject({ statusCode: 429, code: 'GEMINI_RATE_LIMIT' });

    const badJsonClient = {
      models: { generateContent: vi.fn().mockResolvedValue({ text: '{not json' }) },
    };
    await expect(
      analyzeCodeWithGemini(
        { code: 'let a = 1;', language: 'javascript', lineCount: 1 },
        {
          config: { isGeminiConfigured: true, geminiApiKey: 'k', geminiModel: 'gemini-2.5-flash' },
          aiClient: badJsonClient,
        }
      )
    ).rejects.toBeInstanceOf(ServiceError);
  });
});
