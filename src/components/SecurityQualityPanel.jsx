import React from 'react';
import { Award, LocateFixed, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react';
import { BilingualBlock } from './BilingualBlock';

function ScoreRing({ score = 0, label, subtitle }) {
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 80 ? '#34d399' : clamped >= 55 ? '#fbbf24' : '#f87171';

  return (
    <div className="flex items-center gap-4 rounded-xl border border-slate-800 bg-[#0f1623] p-4">
      <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
        <svg className="w-24 h-24 -rotate-90" viewBox="0 0 88 88">
          <circle
            cx="44"
            cy="44"
            r={radius}
            fill="none"
            stroke="#1e293b"
            strokeWidth="7"
          />
          <circle
            cx="44"
            cy="44"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-700"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold text-white">{clamped}</span>
          <span className="text-[10px] text-slate-400 uppercase">/ 100</span>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-white">{label}</h3>
        <p className="text-xs text-slate-400 mt-1">{subtitle}</p>
      </div>
    </div>
  );
}

const RISK_BADGES = {
  low: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  medium: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  high: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  critical: 'bg-red-500/15 text-red-300 border-red-500/30',
};

export function SecurityQualityPanel({
  securityAnalysis,
  qualityAnalysis,
  explanationMode,
  onSelectLine,
}) {
  if (!securityAnalysis || !qualityAnalysis) return null;

  const metrics = qualityAnalysis.metrics || {};

  return (
    <div className="space-y-5">
      {/* Top Score Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <ScoreRing
          score={securityAnalysis.score}
          label="Security Posture"
          subtitle={`Risk Level: ${String(securityAnalysis.riskLevel || 'low').toUpperCase()} • ${
            securityAnalysis.findings?.length || 0
          } finding(s)`}
        />
        <ScoreRing
          score={qualityAnalysis.score}
          label={`Code Quality (Grade ${qualityAnalysis.grade || 'B'})`}
          subtitle={`Complexity: ${qualityAnalysis.complexity || 'Medium'}`}
        />
      </div>

      {/* Sub-metrics */}
      <div className="rounded-xl border border-slate-800 bg-[#0f1623] p-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300 mb-3">
          <Award className="w-4 h-4 text-cyan-400" />
          <span>Quality Dimensions</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { label: 'Readability', value: metrics.readability ?? 0 },
            { label: 'Maintainability', value: metrics.maintainability ?? 0 },
            { label: 'Reliability', value: metrics.reliability ?? 0 },
          ].map((m) => (
            <div key={m.label} className="rounded-lg border border-slate-800/80 bg-[#0b101b] p-3">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-slate-300 font-medium">{m.label}</span>
                <span className="font-mono font-semibold text-white">{m.value}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    m.value >= 80
                      ? 'bg-emerald-400'
                      : m.value >= 55
                      ? 'bg-amber-400'
                      : 'bg-red-400'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, m.value))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Security Findings */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          {securityAnalysis.findings?.length ? (
            <ShieldAlert className="w-4 h-4 text-orange-400" />
          ) : (
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          )}
          <span>Security Findings</span>
        </div>

        {!securityAnalysis.findings?.length ? (
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/15 p-4 text-xs sm:text-sm text-emerald-200">
            No direct security vulnerabilities were flagged in this static review.
          </div>
        ) : (
          securityAnalysis.findings.map((finding, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-800 bg-[#0f1623] p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold uppercase ${
                      RISK_BADGES[finding.severity] || RISK_BADGES.medium
                    }`}
                  >
                    {finding.severity}
                  </span>
                  <span className="rounded-md border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] font-mono text-slate-300">
                    {finding.cwe}
                  </span>
                  <h4 className="text-sm font-semibold text-white">{finding.title}</h4>
                </div>

                {onSelectLine && (
                  <button
                    type="button"
                    onClick={() => onSelectLine(finding.line)}
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/35 bg-indigo-500/15 hover:bg-indigo-500/25 px-2.5 py-1 text-xs font-mono text-indigo-300 transition-colors cursor-pointer"
                  >
                    <LocateFixed className="w-3.5 h-3.5" />
                    Line {finding.line}
                  </button>
                )}
              </div>

              <BilingualBlock text={finding.description} mode={explanationMode} compact />

              <div className="rounded-lg border border-cyan-500/20 bg-cyan-950/15 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300 mb-1">
                  Remediation
                </p>
                <BilingualBlock text={finding.remediation} mode={explanationMode} compact />
              </div>
            </div>
          ))
        )}
      </div>

      {/* Quality Recommendations */}
      {qualityAnalysis.recommendations?.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <span>Code Quality Recommendations</span>
          </div>

          {qualityAnalysis.recommendations.map((rec, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-800 bg-[#0f1623] p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-white">{rec.title}</h4>
                <span className="rounded-md border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] font-medium uppercase text-slate-300">
                  {rec.priority} priority
                </span>
              </div>
              <BilingualBlock text={rec.description} mode={explanationMode} compact />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
