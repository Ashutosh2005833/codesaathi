import React from 'react';

export function BilingualBlock({ text, mode = 'both', compact = false }) {
  if (!text) return null;

  const showEn = mode === 'both' || mode === 'english';
  const showHi = mode === 'both' || mode === 'hindi';

  if (mode === 'both') {
    return (
      <div className={`grid grid-cols-1 xl:grid-cols-2 gap-2.5 ${compact ? 'text-xs' : 'text-sm'}`}>
        <div className="rounded-lg border border-slate-800/80 bg-[#0d1320]/80 p-2.5">
          <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-indigo-300 mb-1">
            English
          </span>
          <p className="text-slate-200 leading-relaxed">{text.english}</p>
        </div>
        <div className="rounded-lg border border-slate-800/80 bg-[#0d1320]/80 p-2.5">
          <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-cyan-300 mb-1">
            हिन्दी
          </span>
          <p className="text-slate-200 leading-relaxed">{text.hindi}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={compact ? 'text-xs' : 'text-sm'}>
      {showEn && <p className="text-slate-200 leading-relaxed">{text.english}</p>}
      {showHi && <p className="text-slate-200 leading-relaxed">{text.hindi}</p>}
    </div>
  );
}
