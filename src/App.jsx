import React, { useCallback, useEffect, useState } from 'react';
import {
  Bug,
  FlaskConical,
  GitCompareArrows,
  Languages,
  Loader2,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { CODE_SAMPLES } from './data/samples';
import { analyzeCode, fetchApiHealth } from './services/api';
import { Header } from './components/Header';
import { StatusBanner } from './components/StatusBanner';
import { CodeEditor } from './components/CodeEditor';
import { IssuesPanel } from './components/IssuesPanel';
import { ExplanationPanel } from './components/ExplanationPanel';
import { DiffViewer } from './components/DiffViewer';
import { SecurityQualityPanel } from './components/SecurityQualityPanel';
import { TestsPanel } from './components/TestsPanel';

const TABS = [
  { id: 'issues', label: 'Issues', icon: Bug },
  { id: 'explanation', label: 'Explanations', icon: Languages },
  { id: 'diff', label: 'Code Diff', icon: GitCompareArrows },
  { id: 'security', label: 'Security & Quality', icon: ShieldAlert },
  { id: 'tests', label: 'Tests', icon: FlaskConical },
];

export default function App() {
  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState(CODE_SAMPLES.javascript);
  const [explanationMode, setExplanationMode] = useState('both');
  const [activeTab, setActiveTab] = useState('issues');
  const [focusedLine, setFocusedLine] = useState(null);

  const [health, setHealth] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState(null);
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

  const handleLanguageChange = useCallback(
    (nextLang) => {
      if (nextLang === language) return;
      const isCurrentSample = Object.values(CODE_SAMPLES).includes(code);
      setLanguage(nextLang);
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
    setAnalysis(null);
    setError(null);
    setFocusedLine(null);
  }, [language]);

  const handleClear = useCallback(() => {
    setCode('');
    setAnalysis(null);
    setError(null);
    setFocusedLine(null);
  }, []);

  const handleAnalyze = useCallback(async () => {
    if (!code.trim() || isAnalyzing) return;

    setIsAnalyzing(true);
    setError(null);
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

  const handleApplyFix = useCallback((correctedCode) => {
    setCode(correctedCode);
    setFocusedLine(null);
  }, []);

  const issueCount = analysis?.issues?.length ?? 0;
  const testCaseCount = analysis?.tests?.cases?.length ?? 0;

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col">
      <Header
        language={language}
        onLanguageChange={handleLanguageChange}
        explanationMode={explanationMode}
        onExplanationModeChange={setExplanationMode}
        onAnalyze={handleAnalyze}
        isAnalyzing={isAnalyzing}
        health={health}
        canAnalyze={Boolean(code.trim())}
      />

      <StatusBanner
        error={error}
        health={health}
        onRetry={handleAnalyze}
        onDismiss={() => setError(null)}
      />

      <main className="flex-1 max-w-[1600px] w-full mx-auto p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Pane: Code Editor */}
        <div className="lg:col-span-6">
          <CodeEditor
            code={code}
            onChange={setCode}
            language={language}
            issues={analysis?.issues || []}
            focusedLine={focusedLine}
            onLoadSample={handleLoadSample}
            onClear={handleClear}
          />
        </div>

        {/* Right Pane: AI Insights Dashboard */}
        <section className="lg:col-span-6 flex flex-col rounded-2xl border border-slate-800/90 bg-[#0b101b] overflow-hidden shadow-xl h-[620px] lg:h-[calc(100vh-148px)] min-h-[460px]">
          {/* Tabs */}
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
                    <span className="ml-0.5 rounded-full bg-slate-800 px-1.5 py-0.2 text-[10px] font-mono text-slate-200">
                      {issueCount}
                    </span>
                  )}
                  {analysis && tab.id === 'security' && (
                    <span className="ml-0.5 rounded-full bg-slate-800 px-1.5 py-0.2 text-[10px] font-mono text-cyan-300">
                      {analysis.securityAnalysis?.score ?? 0}
                    </span>
                  )}
                  {analysis && tab.id === 'tests' && (
                    <span className="ml-0.5 rounded-full bg-slate-800 px-1.5 py-0.2 text-[10px] font-mono text-slate-200">
                      {testCaseCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Panel Content */}
          <div className="flex-1 overflow-y-auto p-4">
            {isAnalyzing ? (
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
                  <strong className="text-slate-200">Java</strong>, paste your code or use the preloaded sample, and click{' '}
                  <strong className="text-indigo-300">Analyze Code</strong>.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-lg w-full mt-6 text-left">
                  {[
                    'Line-by-line AI error detection & editor highlighting',
                    'Automatic code fix with Split & Unified diff',
                    'Natural Hindi (हिन्दी) & English explanations',
                    'OWASP security score, quality grade & unit tests',
                  ].map((item) => (
                    <div
                      key={item}
                      className="rounded-xl border border-slate-800/90 bg-[#0f1623] px-3 py-2.5 text-xs text-slate-300"
                    >
                      {item}
                    </div>
                  ))}
                </div>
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
                    onApplyFix={handleApplyFix}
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
                  <TestsPanel
                    tests={analysis.tests}
                    explanationMode={explanationMode}
                  />
                )}
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
