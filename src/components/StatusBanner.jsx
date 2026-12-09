import React from 'react';
import { AlertCircle, KeyRound, RefreshCw, X } from 'lucide-react';

export function StatusBanner({ error, health, onRetry, onDismiss }) {
  if (error) {
    const isMissingKey = error.code === 'GEMINI_NOT_CONFIGURED';
    return (
      <div
        role="alert"
        className="mx-4 mt-3 rounded-xl border border-red-500/35 bg-red-950/30 px-4 py-3 text-sm text-red-200 flex items-start justify-between gap-4"
      >
        <div className="flex items-start gap-3">
          {isMissingKey ? (
            <KeyRound className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          )}
          <div>
            <p className="font-semibold text-red-100">
              {isMissingKey ? 'Server Gemini API Key Not Configured' : 'Analysis Error'}
            </p>
            <p className="text-red-200/90 mt-0.5">{error.message}</p>
            {isMissingKey && (
              <p className="text-xs text-red-300/80 mt-1.5 font-mono">
                Set GEMINI_API_KEY in .env (local) or Vercel Project Environment Variables (production) and restart.
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {onRetry && !isMissingKey && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/30 bg-red-500/15 hover:bg-red-500/25 px-2.5 py-1 text-xs font-medium text-red-100 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          )}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss error"
              className="rounded-lg p-1 text-red-300 hover:bg-red-500/20 hover:text-red-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  if (health && health.geminiConfigured === false) {
    return (
      <div
        role="status"
        className="mx-4 mt-3 rounded-xl border border-amber-500/35 bg-amber-950/25 px-4 py-2.5 text-xs sm:text-sm text-amber-200 flex items-center gap-3"
      >
        <KeyRound className="w-4 h-4 text-amber-400 shrink-0" />
        <span>
          <strong className="font-semibold text-amber-100">GEMINI_API_KEY not detected on server:</strong>{' '}
          Add your Google Gemini API key to <code className="font-mono bg-amber-900/40 px-1.5 py-0.5 rounded">.env</code> to run live AI reviews. CodeSaathi AI never fakes AI responses.
        </span>
      </div>
    );
  }

  return null;
}
