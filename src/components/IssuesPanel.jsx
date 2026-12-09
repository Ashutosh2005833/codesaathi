import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, LocateFixed, Wrench } from 'lucide-react';
import { BilingualBlock } from './BilingualBlock';

const SEVERITY_STYLES = {
  error: {
    icon: AlertCircle,
    badge: 'bg-red-500/15 text-red-300 border-red-500/35',
    border: 'border-red-500/25 hover:border-red-500/50',
    label: 'ERROR',
  },
  warning: {
    icon: AlertTriangle,
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    border: 'border-amber-500/25 hover:border-amber-500/50',
    label: 'WARNING',
  },
  info: {
    icon: Info,
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
    border: 'border-sky-500/25 hover:border-sky-500/50',
    label: 'INFO',
  },
};

export function IssuesPanel({ issues = [], explanationMode, focusedLine, onSelectLine }) {
  if (issues.length === 0) {
    return (
      <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/20 p-6 text-center">
        <CheckCircle2 className="w-9 h-9 text-emerald-400 mx-auto mb-2.5" />
        <h3 className="text-base font-semibold text-emerald-200">No Bugs or Errors Detected</h3>
        <p className="text-sm text-emerald-300/80 mt-1">
          {explanationMode === 'hindi'
            ? 'आपके कोड में कोई गंभीर त्रुटि नहीं मिली।'
            : 'Gemini static review found zero errors or warnings in this snippet.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {issues.map((issue) => {
        const style = SEVERITY_STYLES[issue.severity] || SEVERITY_STYLES.warning;
        const Icon = style.icon;
        const isFocused = focusedLine === issue.line;
        const lineLabel =
          issue.endLine && issue.endLine > issue.line
            ? `Lines ${issue.line}-${issue.endLine}`
            : `Line ${issue.line}`;

        return (
          <article
            key={issue.id}
            className={`rounded-xl border bg-[#0f1623] p-4 transition-all ${style.border} ${
              isFocused ? 'ring-2 ring-indigo-500/60' : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${style.badge}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {style.label}
                </span>
                <span className="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-300">
                  {issue.category}
                </span>
                <h3 className="text-sm font-semibold text-white">{issue.title}</h3>
              </div>

              <button
                type="button"
                onClick={() => onSelectLine(issue.line)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/35 bg-indigo-500/15 hover:bg-indigo-500/25 px-2.5 py-1 text-xs font-mono font-medium text-indigo-300 transition-colors cursor-pointer"
                title="Highlight and jump to line in editor"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                {lineLabel}
              </button>
            </div>

            <div className="space-y-2.5">
              <BilingualBlock text={issue.explanation} mode={explanationMode} compact />

              <div className="rounded-lg border border-emerald-500/20 bg-emerald-950/15 p-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300 mb-1.5">
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Recommended Fix</span>
                </div>
                <BilingualBlock text={issue.suggestion} mode={explanationMode} compact />
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
