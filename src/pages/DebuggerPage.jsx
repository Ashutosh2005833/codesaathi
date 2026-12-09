import React, { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bug,
  Camera,
  Download,
  FileDown,
  FlaskConical,
  GitCompareArrows,
  Languages,
  Loader2,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { CODE_SAMPLES, LANGUAGE_OPTIONS } from '../data/samples';
import {
  analyzeCode,
  fetchApiHealth,
  saveCodeSnippet,
  uploadCodeFile,
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBanner } from '../components/StatusBanner';
import { CodeEditor } from '../components/CodeEditor';
import { IssuesPanel } from '../components/IssuesPanel';
import { ExplanationPanel } from '../components/ExplanationPanel';
import { DiffViewer } from '../components/DiffViewer';
import { SecurityQualityPanel } from '../components/SecurityQualityPanel';
import { TestsPanel } from '../components/TestsPanel';
import { ScreenshotDebuggerPanel } from '../components/ScreenshotDebuggerPanel';

const TABS = [
  { id: 'issues', label: 'Issues', icon: Bug },
  { id: 'explanation', label: 'Explanations', icon: Languages },
  { id: 'diff', label: 'Code Diff', icon: GitCompareArrows },
  { id: 'security', label: 'Security & Quality', icon: ShieldAlert },
  { id: 'tests', label: 'Tests', icon: FlaskConical },
  { id: 'screenshot', label: 'Screenshot AI', icon: Camera },
];

export function DebuggerPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState(CODE_SAMPLES.javascript);
  const [fileName, setFileName] = useState('');
  const [explanationMode, setExplanationMode] = useState('both');
  const [activeTab, setActiveTab] = useState(
    searchParams.get('tab') === 'screenshot' ? 'screenshot' : 'issues'
  );
  const [focusedLine, setFocusedLine] = useState(null);

  const [health, setHealth] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [analyzedOriginalCode, setAnalyzedOriginalCode] = useState('');

  useEffect(() => {
    let active = true;
    fetchApiHealth()
      .then((data) => {
        if (active) setHealth(data);
      })
      .catch(() => {
        if (active) setHealth({ status: 'unreachable', geminiConfigured: false });
      });
    return () => {
      active = false;
    };
  }, []);

  // Load code/analysis passed from Dashboard ("Reopen in Debugger")
  useEffect(() => {
    const incoming = location.state;
    if (incoming?.screenshotResult) setActiveTab('screenshot');
    if (incoming?.code) {
      if (incoming.language && ['javascript', 'python', 'java'].includes(incoming.language)) {
        setLanguage(incoming.language);
      }
      setCode(incoming.code);
      if (incoming.title) setFileName(incoming.title);
      if (incoming.analysisResult) {
        setAnalysis(incoming.analysisResult);
        setAnalyzedOriginalCode(incoming.code);
        setActiveTab('issues');
      }
    }
  }, [location.state]);

  const handleLanguageChange = useCallback(
    (nextLang) => {
      if (nextLang === language) return;
      const isCurrentSample = Object.values(CODE_SAMPLES).includes(code);
      setLanguage(nextLang);
      setFileName('');
      if (isCurrentSample || !code.trim()) {
        setCode(CODE_SAMPLES[nextLang]);
      }
      setAnalysis(null);
      setError(null);
      setFocusedLine(null);
    },
    [language, code]
  );

  const handleLoadSample = useCallback(() => {
    setCode(CODE_SAMPLES[language]);
    setFileName('');
    setAnalysis(null);
    setError(null);
    setFocusedLine(null);
  }, [language]);

  const handleClear = useCallback(() => {
    setCode('');
    setFileName('');
    setAnalysis(null);
    setError(null);
    setFocusedLine(null);
  }, []);

  const handleAnalyze = useCallback(async () => {
    if (!code.trim() || isAnalyzing) return;

    setIsAnalyzing(true);
    setError(null);
    setNotice('');
    setFocusedLine(null);
    const snapshot = code;

    try {
      const result = await analyzeCode({ code: snapshot, language });
      setAnalysis(result);
      setAnalyzedOriginalCode(snapshot);
      setActiveTab('issues');
    } catch (err) {
      setError({
        code: err?.code || 'ANALYSIS_FAILED',
        message: err?.message || 'Unable to complete code analysis.',
      });
    } finally {
      setIsAnalyzing(false);
    }
  }, [code, language, isAnalyzing]);

  const handleUploadCodeFile = async (file) => {
    setError(null);
    setNotice('');
    try {
      const data = await uploadCodeFile(file);
      setLanguage(data.language);
      setCode(data.code);
      setFileName(data.fileName);
      setAnalysis(null);
      setFocusedLine(null);
      setNotice(`Loaded ${data.fileName} (${data.lineCount} lines) into editor.`);
    } catch (err) {
      setError({
        code: err?.code || 'UPLOAD_FAILED',
        message: err?.message || 'Unable to load code file.',
      });
    }
  };

  const handleSaveSnippet = async () => {
    if (!code.trim()) return;
    if (!user) {
      navigate('/login', { state: { from: '/debugger' } });
      return;
    }
    const defaultTitle =
      fileName || `${LANGUAGE_OPTIONS.find((l) => l.id === language)?.label || language} snippet`;
    try {
      await saveCodeSnippet({
        title: defaultTitle,
        language,
        code,
      });
      setNotice('Snippet saved to your dashboard.');
    } catch (err) {
      setError({ code: err?.code || 'SAVE_FAILED', message: err?.message || 'Could not save snippet.' });
    }
  };

  const handleDownloadCorrected = () => {
    if (!analysis?.correctedCode) return;
    const ext = LANGUAGE_OPTIONS.find((l) => l.id === language)?.fileExt || 'txt';
    const blob = new Blob([analysis.correctedCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `corrected_${fileName || `code.${ext}`}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadReport = () => {
    if (!analysis) return;
    const lines = [
      `# CodeSaathi AI Analysis Report`,
      `Language: ${analysis.language}`,
      `Model: ${analysis.model}`,
      `Analyzed At: ${analysis.analyzedAt}`,
      `Security Score: ${analysis.securityAnalysis?.score}/100 (${analysis.securityAnalysis?.riskLevel})`,
      `Quality Score: ${analysis.qualityAnalysis?.score}/100 (Grade ${analysis.qualityAnalysis?.grade})`,
      ``,
      `## Overall Assessment (English)`,
      analysis.summary?.overallAssessment?.english || '',
      ``,
      `## Overall Assessment (Hindi)`,
      analysis.summary?.overallAssessment?.hindi || '',
      ``,
      `## Detected Issues (${analysis.issues?.length || 0})`,
      ...(analysis.issues || []).map(
        (i) =>
          `- [Line ${i.line}] (${i.severity.toUpperCase()} / ${i.category}) ${i.title}: ${i.explanation?.english} | ${i.explanation?.hindi}`
      ),
      ``,
      `## Corrected Code`,
      '```' + analysis.language,
      analysis.correctedCode || '',
      '```',
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `codesaathi-report-${Date.now()}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleApplyFix = useCallback((correctedCode, detectedLang) => {
    if (detectedLang && ['javascript', 'python', 'java'].includes(detectedLang)) {
      setLanguage(detectedLang);
    }
    setCode(correctedCode);
    setFocusedLine(null);
  }, []);

  const issueCount = analysis?.issues?.length ?? 0;
  const testCaseCount = analysis?.tests?.cases?.length ?? 0;

  return (
    <div className="flex-1 flex flex-col">
      <div className="workspace-notice">AI suggestions require review. Code and screenshots are sent to Gemini; remove passwords, keys and private data before analysis.</div>
      {/* Sub-header Toolbar */}
      <div className="border-b border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-[#0b101b]/90 backdrop-blur-md">
        <div className="max-w-[1600px] mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Language Selector */}
            <div
              className="flex items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#0f1623] p-0.5"
              role="group"
              aria-label="Programming language"
            >
              {LANGUAGE_OPTIONS.map((opt) => {
                const active = language === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleLanguageChange(opt.id)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Bilingual Toggle */}
            <div
              className="flex items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#0f1623] p-0.5"
              role="group"
              aria-label="Explanation language"
            >
              {[
                { id: 'both', label: 'EN + हिन्दी' },
                { id: 'english', label: 'English' },
                { id: 'hindi', label: 'हिन्दी' },
              ].map((mode) => {
                const active = explanationMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setExplanationMode(mode.id)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                      active
                        ? 'bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>

            {/* Gemini Status */}
            {health && (
              <div
                className={`hidden md:inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                  health.geminiConfigured
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    health.geminiConfigured ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                <span>
                  {health.geminiConfigured
                    ? `Gemini Ready (${health.model || 'gemini-3.5-flash-lite'})`
                    : 'API Key Missing'}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {analysis && (
              <>
                <button
                  type="button"
                  onClick={handleDownloadCorrected}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="hidden sm:inline">Download Fix</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadReport}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-cyan-500" />
                  <span className="hidden sm:inline">Report (.md)</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleAnalyze}
              disabled={isAnalyzing || !code.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-all cursor-pointer"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Analyzing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Analyze Code</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <StatusBanner
        error={error}
        health={health}
        onRetry={handleAnalyze}
        onDismiss={() => setError(null)}
      />

      {notice && (
        <div className="mx-4 mt-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-700 dark:text-emerald-200 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} className="text-xs underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Main Split Workspace */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-6">
          <CodeEditor
            code={code}
            onChange={setCode}
            language={language}
            fileName={fileName}
            issues={analysis?.issues || []}
            focusedLine={focusedLine}
            onLoadSample={handleLoadSample}
            onClear={handleClear}
            onUploadCodeFile={handleUploadCodeFile}
            onOpenImageDebugger={() => setActiveTab('screenshot')}
            onSaveSnippet={handleSaveSnippet}
          />
        </div>

        <section className="lg:col-span-6 flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-[#0b101b] overflow-hidden shadow-xl h-[620px] lg:h-[calc(100vh-200px)] min-h-[460px]">
          <div
            role="tablist"
            aria-label="Analysis results"
            className="flex items-center gap-1 overflow-x-auto border-b border-slate-800/80 bg-[#0f1623] px-3 py-2"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  {analysis && tab.id === 'issues' && (
                    <span className="ml-0.5 rounded-full bg-slate-800 px-1.5 text-[10px] font-mono text-slate-200">
                      {issueCount}
                    </span>
                  )}
                  {analysis && tab.id === 'security' && (
                    <span className="ml-0.5 rounded-full bg-slate-800 px-1.5 text-[10px] font-mono text-cyan-300">
                      {analysis.securityAnalysis?.score ?? 0}
                    </span>
                  )}
                  {analysis && tab.id === 'tests' && (
                    <span className="ml-0.5 rounded-full bg-slate-800 px-1.5 text-[10px] font-mono text-slate-200">
                      {testCaseCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-4 text-slate-100">
            {activeTab === 'screenshot' ? (
              <ScreenshotDebuggerPanel
                explanationMode={explanationMode}
                key={location.key}
                initialResult={location.state?.screenshotResult}
                onApplyToEditor={handleApplyFix}
              />
            ) : isAnalyzing ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
                <div className="w-12 h-12 rounded-2xl border border-indigo-500/30 bg-indigo-500/10 flex items-center justify-center mb-4">
                  <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
                </div>
                <h2 className="text-base font-semibold text-white">
                  Analyzing with Google Gemini...
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 max-w-md mt-1.5 leading-relaxed">
                  Detecting bugs, highlighting lines, generating Hindi &amp; English explanations, auditing security, and writing unit tests.
                </p>
              </div>
            ) : !analysis ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-10 px-6">
                <div className="w-12 h-12 rounded-2xl border border-indigo-500/30 bg-indigo-500/10 flex items-center justify-center mb-4">
                  <Sparkles className="w-6 h-6 text-indigo-400" />
                </div>
                <h2 className="text-base font-semibold text-white">
                  Ready for AI Debugging &amp; Review
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 max-w-md mt-2 leading-relaxed">
                  Select <strong className="text-slate-200">JavaScript</strong>,{' '}
                  <strong className="text-slate-200">Python</strong>, or{' '}
                  <strong className="text-slate-200">Java</strong>, upload a code file or screenshot, or click{' '}
                  <strong className="text-indigo-300">Analyze Code</strong>.
                </p>
              </div>
            ) : (
              <>
                {activeTab === 'issues' && (
                  <IssuesPanel
                    issues={analysis.issues}
                    explanationMode={explanationMode}
                    focusedLine={focusedLine}
                    onSelectLine={(line) => setFocusedLine(line)}
                  />
                )}
                {activeTab === 'explanation' && (
                  <ExplanationPanel
                    summary={analysis.summary}
                    fixHighlights={analysis.fixHighlights}
                    explanationMode={explanationMode}
                  />
                )}
                {activeTab === 'diff' && (
                  <DiffViewer
                    originalCode={analyzedOriginalCode}
                    correctedCode={analysis.correctedCode}
                    onApplyFix={(fixed) => handleApplyFix(fixed)}
                  />
                )}
                {activeTab === 'security' && (
                  <SecurityQualityPanel
                    securityAnalysis={analysis.securityAnalysis}
                    qualityAnalysis={analysis.qualityAnalysis}
                    explanationMode={explanationMode}
                    onSelectLine={(line) => setFocusedLine(line)}
                  />
                )}
                {activeTab === 'tests' && (
                  <TestsPanel tests={analysis.tests} explanationMode={explanationMode} />
                )}
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
