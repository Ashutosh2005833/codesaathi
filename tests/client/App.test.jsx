import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../../src/App';

const MOCK_ANALYSIS = {
  language: 'javascript',
  model: 'gemini-2.5-flash',
  analyzedAt: '2026-12-09T05:00:00.000Z',
  lineCount: 18,
  summary: {
    status: 'issues_found',
    errorCount: 1,
    warningCount: 0,
    infoCount: 0,
    overallAssessment: {
      english: 'Critical bug found in loop boundary.',
      hindi: 'लूप की सीमा में गंभीर बग मिला है।',
    },
    rootCauseSummary: {
      english: 'Used <= instead of <.',
      hindi: '< के स्थान पर <= का उपयोग किया गया।',
    },
  },
  issues: [
    {
      id: 'issue-1',
      line: 4,
      endLine: 4,
      severity: 'error',
      category: 'logic',
      title: 'Off-by-one loop error',
      explanation: {
        english: 'Loop runs past array bounds.',
        hindi: 'लूप ऐरे की सीमा से बाहर चला जाता है।',
      },
      suggestion: {
        english: 'Use i < items.length.',
        hindi: 'i < items.length का उपयोग करें।',
      },
    },
  ],
  correctedCode: 'function calculateCartTotal(items) {\n  return 0;\n}',
  fixHighlights: [
    {
      english: 'Fixed off-by-one loop.',
      hindi: 'लूप सीमा को सही किया गया।',
    },
  ],
  securityAnalysis: {
    score: 65,
    riskLevel: 'medium',
    findings: [
      {
        title: 'DOM XSS via innerHTML',
        severity: 'high',
        line: 17,
        cwe: 'CWE-79',
        description: {
          english: 'Unsanitized username written to innerHTML.',
          hindi: 'बिना सैनिटाइज़ किए username को innerHTML में लिखा गया।',
        },
        remediation: {
          english: 'Use textContent instead.',
          hindi: 'इसके बजाय textContent का उपयोग करें।',
        },
      },
    ],
  },
  qualityAnalysis: {
    score: 72,
    grade: 'C',
    complexity: 'Medium',
    metrics: { readability: 75, maintainability: 70, reliability: 65 },
    recommendations: [],
  },
  tests: {
    framework: 'Vitest / Jest',
    testFileName: 'solution.test.js',
    testCode: 'test("calculates total", () => {\n  expect(true).toBe(true);\n});',
    cases: [
      {
        name: 'test_empty_cart',
        type: 'edge_case',
        description: {
          english: 'Handles empty cart safely.',
          hindi: 'खाली कार्ट को सुरक्षित रूप से संभालता है।',
        },
        expectedOutcome: 'Returns "0.00"',
      },
    ],
  },
};

describe('CodeSaathi AI App', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders dashboard, switches languages, and runs live analysis flow', async () => {
    const fetchMock = vi.fn((url) => {
      if (url === '/api/health') {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ status: 'ok', geminiConfigured: true, model: 'gemini-2.5-flash' }),
        });
      }
      if (url === '/api/analyze') {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(MOCK_ANALYSIS),
        });
      }
      return Promise.reject(new Error('Unexpected fetch'));
    });

    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    expect(screen.getByText(/CodeSaathi/i)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText(/Gemini Ready/i)).toBeInTheDocument());

    // Trigger analysis
    fireEvent.click(screen.getByRole('button', { name: /Analyze Code/i }));

    // Issues tab shows English + Hindi explanation
    await waitFor(() => expect(screen.getByText('Off-by-one loop error')).toBeInTheDocument());
    expect(screen.getByText('लूप ऐरे की सीमा से बाहर चला जाता है।')).toBeInTheDocument();

    // Switch to Hindi-only mode and verify English paragraph hides in bilingual block
    fireEvent.click(screen.getByRole('button', { name: 'हिन्दी' }));
    expect(screen.queryByText('Loop runs past array bounds.')).not.toBeInTheDocument();
    expect(screen.getByText('लूप ऐरे की सीमा से बाहर चला जाता है।')).toBeInTheDocument();

    // Switch to Code Diff tab
    fireEvent.click(screen.getByRole('tab', { name: /Code Diff/i }));
    expect(screen.getByText('Original vs Corrected')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Apply Fix to Editor/i })).toBeInTheDocument();

    // Switch to Security & Quality tab
    fireEvent.click(screen.getByRole('tab', { name: /Security & Quality/i }));
    expect(screen.getByText('DOM XSS via innerHTML')).toBeInTheDocument();
    expect(screen.getByText('CWE-79')).toBeInTheDocument();

    // Switch to Tests tab
    fireEvent.click(screen.getByRole('tab', { name: /Tests/i }));
    expect(screen.getAllByText('solution.test.js').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('test_empty_cart')).toBeInTheDocument();
  });

  it('displays honest error banner when server reports missing GEMINI_API_KEY', async () => {
    const fetchMock = vi.fn((url) => {
      if (url === '/api/health') {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ status: 'ok', geminiConfigured: false }),
        });
      }
      if (url === '/api/analyze') {
        return Promise.resolve({
          ok: false,
          status: 503,
          json: () =>
            Promise.resolve({
              error: {
                code: 'GEMINI_NOT_CONFIGURED',
                message: 'GEMINI_API_KEY is not configured on the server.',
              },
            }),
        });
      }
      return Promise.reject(new Error('Unexpected fetch'));
    });

    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    await waitFor(() =>
      expect(screen.getByText(/GEMINI_API_KEY not detected on server/i)).toBeInTheDocument()
    );

    fireEvent.click(screen.getByRole('button', { name: /Analyze Code/i }));

    await waitFor(() =>
      expect(screen.getByText('Server Gemini API Key Not Configured')).toBeInTheDocument()
    );
  });
});
