import React from 'react';

export function Logo({ size = 36, showText = true, subtitle = '' }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-[0_4px_14px_rgba(99,102,241,0.35)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="cs-logo-grad" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6366F1" />
            <stop offset="50%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#06B6D4" />
          </linearGradient>
          <linearGradient id="cs-logo-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#070B14" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#cs-logo-bg)" stroke="url(#cs-logo-grad)" strokeWidth="2.5" />
        <path d="M24 22L14 32L24 42" stroke="#38BDF8" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M40 22L50 32L40 42" stroke="#818CF8" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M35 19L29 45" stroke="url(#cs-logo-grad)" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="48" cy="16" r="4" fill="#22D3EE" />
      </svg>

      {showText && (
        <div className="leading-tight">
          <span className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
            CodeSaathi{' '}
            <span className="bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400 bg-clip-text text-transparent">
              AI
            </span>
          </span>
          {subtitle && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
