import React from 'react';
import { Code2, Languages, Loader2, ShieldCheck, Sparkles } from 'lucide-react';
import { LANGUAGE_OPTIONS } from '../data/samples';

export function Header({
  language,
  onLanguageChange,
  explanationMode,
  onExplanationModeChange,
  onAnalyze,
  isAnalyzing,
  health,
  canAnalyze,
}) {
  const statusBadge = (() => {
    if (!health) {
      return {
        dot: 'bg-slate-400',
        text: 'Checking API...',
        border: 'border-slate-700/70 bg-slate-800/60 text-slate-300',
      };
    }
    if (health.geminiConfigured) {
      return {
        dot: 'bg-emerald-400 shadow-[0_0_8px_#34d399]',
        text: `Gemini Ready (${health.model || 'gemini-3.5-flash-lite'})`,
        border: 'border-emerald-500/30 bg-emerald-950/30 text-emerald-300',
      };
    }
    return {
      dot: 'bg-amber-400',
      text: 'API Key Missing',
      border: 'border-amber-500/30 bg-amber-950/30 text-amber-300',
    };
  })();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0b101b]/95 backdrop-blur-md">
      <div className="max-w-[1600px] mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-500 p-[1px] shadow-lg shadow-indigo-500/20">
            <div className="w-full h-full rounded-[11px] bg-[#0b101b] flex items-center justify-center">
              <Code2 className="w-5 h-5 text-indigo-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-white">
                CodeSaathi <span className="text-indigo-400">AI</span>
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                <ShieldCheck className="w-3 h-3" /> Static Review
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden md:block">
              AI Debugging, Security Audit &amp; Bilingual (EN / हिन्दी) Code Review
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Server status */}
          <div
            className={`hidden md:inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${statusBadge.border}`}
            title="Server-side Gemini API status (API keys stay strictly on the backend)"
          >
            <span className={`w-2 h-2 rounded-full ${statusBadge.dot}`} />
            <span>{statusBadge.text}</span>
          </div>

          {/* Language Selector */}
          <div className="flex items-center rounded-lg border border-slate-800 bg-[#0f1623] p-0.5" role="group" aria-label="Programming language">
            {LANGUAGE_OPTIONS.map((opt) => {
              const active = language === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onLanguageChange(opt.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Bilingual Explanation Mode Toggle */}
          <div
            className="flex items-center rounded-lg border border-slate-800 bg-[#0f1623] p-0.5"
            role="group"
            aria-label="Explanation language"
          >
            <span className="px-2 text-slate-500 hidden sm:inline-flex items-center" title="Explanation language">
              <Languages className="w-3.5 h-3.5" />
            </span>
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
                  onClick={() => onExplanationModeChange(mode.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                    active
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>

          {/* Analyze Button */}
          <button
            type="button"
            onClick={onAnalyze}
            disabled={isAnalyzing || !canAnalyze}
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
    </header>
  );
}
