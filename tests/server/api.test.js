// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../../server/app.js';

describe('Express API routes', () => {
  it('GET /api/health reports status without exposing secret API key', async () => {
    const app = createApp({
      getConfig: () => ({
        databasePath: ':memory:',
        port: 3001,
        geminiApiKey: 'super-secret-gemini-key',
        isGeminiConfigured: true,
        geminiModel: 'gemini-2.5-flash',
        allowedOrigins: [],
      }),
    });

    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.geminiConfigured).toBe(true);
    expect(res.body.supportedLanguages).toEqual(['javascript', 'python', 'java']);
    expect(JSON.stringify(res.body)).not.toContain('super-secret-gemini-key');
  });

  it('POST /api/analyze validates inputs and returns 400 on bad requests', async () => {
    const app = createApp({
      getConfig: () => ({
        databasePath: ':memory:',
        isGeminiConfigured: true,
        geminiApiKey: 'secret',
        geminiModel: 'gemini-2.5-flash',
        allowedOrigins: [],
      }),
    });

    const emptyRes = await request(app)
      .post('/api/analyze')
      .send({ code: '   ', language: 'python' });
    expect(emptyRes.status).toBe(400);
    expect(emptyRes.body.error.code).toBe('VALIDATION_ERROR');

    const badLang = await request(app)
      .post('/api/analyze')
      .send({ code: 'int x = 1;', language: 'cpp' });
    expect(badLang.status).toBe(400);
  });

  it('POST /api/analyze returns 503 when Gemini API key is missing', async () => {
    const app = createApp({
      getConfig: () => ({
        databasePath: ':memory:',
        isGeminiConfigured: false,
        geminiApiKey: '',
        geminiModel: 'gemini-2.5-flash',
        allowedOrigins: [],
      }),
    });

    const res = await request(app)
      .post('/api/analyze')
      .send({ code: 'print("hello")', language: 'python' });
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('GEMINI_NOT_CONFIGURED');
  });

  it('POST /api/analyze returns structured analysis when Gemini client succeeds', async () => {
    const mockAiClient = {
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            summary: {
              status: 'issues_found',
              overallAssessment: { english: 'Zero division risk.', hindi: 'शून्य से भाग का जोखिम।' },
              rootCauseSummary: { english: 'Missing empty list check.', hindi: 'खाली सूची की जांच नहीं है।' },
            },
            issues: [
              {
                line: 2,
                endLine: 2,
                severity: 'error',
                category: 'runtime',
                title: 'ZeroDivisionError on empty list',
                explanation: { english: 'Divides by len(nums) which can be 0.', hindi: 'len(nums) 0 होने पर त्रुटि होगी।' },
                suggestion: { english: 'Return 0 when nums is empty.', hindi: 'nums खाली होने पर 0 लौटाएं।' },
              },
            ],
            correctedCode: 'def avg(nums):\n    return sum(nums) / len(nums) if nums else 0',
            fixHighlights: [{ english: 'Guarded empty list.', hindi: 'खाली सूची के लिए सुरक्षा जोड़ी।' }],
            securityAnalysis: { score: 92, riskLevel: 'low', findings: [] },
            qualityAnalysis: {
              score: 88,
              grade: 'A',
              complexity: 'Low',
              metrics: { readability: 90, maintainability: 88, reliability: 86 },
              recommendations: [],
            },
            tests: {
              framework: 'pytest',
              testFileName: 'test_solution.py',
              testCode: 'def test_avg_empty():\n    assert avg([]) == 0',
              cases: [
                {
                  name: 'test_avg_empty',
                  type: 'edge_case',
                  description: { english: 'Empty list returns 0', hindi: 'खाली सूची 0 लौटाती है' },
                  expectedOutcome: '0',
                },
              ],
            },
          }),
        }),
      },
    };

    const app = createApp({
      getConfig: () => ({
        databasePath: ':memory:',
        isGeminiConfigured: true,
        geminiApiKey: 'test-key',
        geminiModel: 'gemini-2.5-flash',
        allowedOrigins: [],
      }),
      aiClient: mockAiClient,
    });

    const res = await request(app)
      .post('/api/analyze')
      .send({ code: 'def avg(nums):\n    return sum(nums) / len(nums)', language: 'python' });

    expect(res.status).toBe(200);
    expect(res.body.language).toBe('python');
    expect(res.body.issues).toHaveLength(1);
    expect(res.body.issues[0].line).toBe(2);
    expect(res.body.summary.overallAssessment.hindi).toContain('शून्य');
    expect(res.body.tests.framework).toBe('pytest');
  });
});
