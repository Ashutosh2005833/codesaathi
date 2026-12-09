export const SUPPORTED_LANGUAGES = Object.freeze({
  javascript: {
    id: 'javascript',
    label: 'JavaScript',
    extension: 'js',
    testFramework: 'Vitest / Jest',
    testFileName: 'solution.test.js',
  },
  python: {
    id: 'python',
    label: 'Python',
    extension: 'py',
    testFramework: 'pytest',
    testFileName: 'test_solution.py',
  },
  java: {
    id: 'java',
    label: 'Java',
    extension: 'java',
    testFramework: 'JUnit 5',
    testFileName: 'SolutionTest.java',
  },
});

export const MAX_CODE_LENGTH = 50000;
export const MAX_LINE_COUNT = 2000;
export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

export function getServerConfig() {
  const rawApiKey = process.env.GEMINI_API_KEY || '';
  const apiKey = rawApiKey.trim();

  return {
    port: Number(process.env.PORT) || 3001,
    geminiApiKey: apiKey,
    isGeminiConfigured: Boolean(apiKey && apiKey !== 'your_gemini_api_key_here'),
    geminiModel: (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim(),
    allowedOrigins: (process.env.ALLOWED_ORIGIN || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  };
}
