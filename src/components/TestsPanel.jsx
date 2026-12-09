import React, { useState } from 'react';
import { Check, Copy, Download, FlaskConical, ShieldCheck } from 'lucide-react';
import { BilingualBlock } from './BilingualBlock';

const TYPE_STYLES = {
  happy_path: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  edge_case: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  security: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  error_handling: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
};

export function TestsPanel({ tests, explanationMode }) {
  const [copied, setCopied] = useState(false);

  if (!tests) return null;

  const testLines = (tests.testCode || '').split(/\r?\n/);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(tests.testCode || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleDownload = () => {
    const blob = new Blob([tests.testCode || ''], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = tests.testFileName || 'generated_tests.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Header card */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0f1623] p-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <FlaskConical className="w-4 h-4 text-cyan-400" />
          <span className="text-sm font-semibold text-white">Generated Unit Tests</span>
          <span className="rounded-md border border-cyan-500/30 bg-cyan-500/15 px-2 py-0.5 text-xs font-mono text-cyan-300">
            {tests.framework}
          </span>
          <span className="text-xs font-mono text-slate-400">{tests.testFileName}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy Tests'}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-2.5 py-1.5 text-xs font-medium text-white transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download
          </button>
        </div>
      </div>

      {/* Safety disclaimer */}
      <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0d1320] px-3 py-2 text-xs text-slate-400">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
        <span>
          Tests are statically generated for your corrected code. Untrusted code is never executed on the server.
        </span>
      </div>

      {/* Structured test cases */}
      {tests.cases?.length > 0 && (
        <div className="grid grid-cols-1 gap-2.5">
          {tests.cases.map((tc, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-800 bg-[#0f1623] p-3.5 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <code className="text-xs font-mono font-semibold text-indigo-300">{tc.name}</code>
                <span
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                    TYPE_STYLES[tc.type] || TYPE_STYLES.happy_path
                  }`}
                >
                  {String(tc.type || 'happy_path').replace('_', ' ')}
                </span>
              </div>
              <BilingualBlock text={tc.description} mode={explanationMode} compact />
              {tc.expectedOutcome && (
                <p className="text-xs text-slate-400">
                  <span className="font-semibold text-slate-300">Expected:</span> {tc.expectedOutcome}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Test file source code with line numbers */}
      <div className="rounded-xl border border-slate-800 bg-[#0b101b] overflow-x-auto font-mono text-xs leading-6">
        <div className="border-b border-slate-800 bg-[#0f1623] px-3.5 py-2 text-[11px] font-semibold text-slate-400">
          {tests.testFileName}
        </div>
        <div className="py-2">
          {testLines.map((line, idx) => (
            <div key={idx} className="flex hover:bg-slate-800/30">
              <span className="w-11 shrink-0 select-none text-right pr-3 text-slate-500 border-r border-slate-800/60">
                {idx + 1}
              </span>
              <pre className="flex-1 whitespace-pre px-3 text-slate-200">{line}</pre>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
