import React, { useMemo, useState } from 'react';
import { Check, Columns2, Copy, GitCompareArrows, Rows3, Sparkles } from 'lucide-react';
import { computeLineDiff } from '../utils/diff';

export function DiffViewer({ originalCode = '', correctedCode = '', onApplyFix }) {
  const [viewMode, setViewMode] = useState('split'); // 'split' | 'unified'
  const [copied, setCopied] = useState(false);

  const diff = useMemo(
    () => computeLineDiff(originalCode, correctedCode),
    [originalCode, correctedCode]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(correctedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted environment
    }
  };

  return (
    <div className="space-y-3">
      {/* Controls bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#0f1623] p-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
            <GitCompareArrows className="w-4 h-4 text-indigo-400" />
            <span>Original vs Corrected</span>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-mono">
            <span className="rounded bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-emerald-300">
              +{diff.stats.added}
            </span>
            <span className="rounded bg-red-500/15 border border-red-500/30 px-1.5 py-0.5 text-red-300">
              -{diff.stats.removed}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Split / Unified toggle */}
          <div className="flex items-center rounded-lg border border-slate-800 bg-[#0b101b] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('split')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'split'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" />
              Split
            </button>
            <button
              type="button"
              onClick={() => setViewMode('unified')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'unified'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Rows3 className="w-3.5 h-3.5" />
              Unified
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy Fix'}
          </button>

          {onApplyFix && diff.hasChanges && (
            <button
              type="button"
              onClick={() => onApplyFix(correctedCode)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Apply Fix to Editor
            </button>
          )}
        </div>
      </div>

      {/* Diff Table */}
      <div className="rounded-xl border border-slate-800 bg-[#0b101b] overflow-x-auto font-mono text-xs leading-6">
        {viewMode === 'split' ? (
          <div className="min-w-[640px]">
            <div className="grid grid-cols-2 border-b border-slate-800 bg-[#0f1623] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <div className="px-3 py-2 border-r border-slate-800">Original Code</div>
              <div className="px-3 py-2 text-emerald-300">AI Corrected Code</div>
            </div>
            {diff.splitRows.map((row, idx) => (
              <div key={idx} className="grid grid-cols-2 border-b border-slate-900/80 last:border-b-0">
                {/* Left */}
                <div
                  className={`flex border-r border-slate-800/80 ${
                    row.left.type === 'removed'
                      ? 'bg-red-500/12 text-red-200'
                      : row.left.type === 'empty'
                      ? 'bg-slate-900/40 text-slate-600'
                      : 'text-slate-300'
                  }`}
                >
                  <span className="w-10 shrink-0 select-none text-right pr-2.5 text-slate-500 border-r border-slate-800/60">
                    {row.left.lineNumber ?? ''}
                  </span>
                  <span className="w-5 shrink-0 select-none text-center text-red-400">
                    {row.left.type === 'removed' ? '-' : ''}
                  </span>
                  <pre className="flex-1 whitespace-pre overflow-x-auto pr-3">{row.left.content}</pre>
                </div>

                {/* Right */}
                <div
                  className={`flex ${
                    row.right.type === 'added'
                      ? 'bg-emerald-500/12 text-emerald-200'
                      : row.right.type === 'empty'
                      ? 'bg-slate-900/40 text-slate-600'
                      : 'text-slate-300'
                  }`}
                >
                  <span className="w-10 shrink-0 select-none text-right pr-2.5 text-slate-500 border-r border-slate-800/60">
                    {row.right.lineNumber ?? ''}
                  </span>
                  <span className="w-5 shrink-0 select-none text-center text-emerald-400">
                    {row.right.type === 'added' ? '+' : ''}
                  </span>
                  <pre className="flex-1 whitespace-pre overflow-x-auto pr-3">{row.right.content}</pre>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="min-w-[460px]">
            {diff.unified.map((entry, idx) => {
              const rowClass =
                entry.type === 'added'
                  ? 'bg-emerald-500/12 text-emerald-200'
                  : entry.type === 'removed'
                  ? 'bg-red-500/12 text-red-200'
                  : 'text-slate-300';
              const marker = entry.type === 'added' ? '+' : entry.type === 'removed' ? '-' : ' ';

              return (
                <div key={idx} className={`flex border-b border-slate-900/70 last:border-b-0 ${rowClass}`}>
                  <span className="w-10 shrink-0 select-none text-right pr-2 text-slate-500 border-r border-slate-800/60">
                    {entry.oldLineNumber ?? ''}
                  </span>
                  <span className="w-10 shrink-0 select-none text-right pr-2 text-slate-500 border-r border-slate-800/60">
                    {entry.newLineNumber ?? ''}
                  </span>
                  <span
                    className={`w-5 shrink-0 select-none text-center font-bold ${
                      entry.type === 'added'
                        ? 'text-emerald-400'
                        : entry.type === 'removed'
                        ? 'text-red-400'
                        : 'text-slate-600'
                    }`}
                  >
                    {marker}
                  </span>
                  <pre className="flex-1 whitespace-pre overflow-x-auto pr-3">{entry.content}</pre>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
