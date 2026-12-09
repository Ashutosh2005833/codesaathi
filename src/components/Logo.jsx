import React from 'react';
export function Logo({ size = 36, showText = true, subtitle = '' }) {
  return <div className="brand-lockup inline-flex items-center gap-2.5 select-none">
    <img src="/favicon.svg" width={size} height={size} className="shrink-0" alt="" />
    {showText && <div className="leading-tight"><span className="brand-name text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">CodeSaathi <span className="brand-ai">AI</span></span>{subtitle && <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">{subtitle}</p>}</div>}
  </div>;
}
