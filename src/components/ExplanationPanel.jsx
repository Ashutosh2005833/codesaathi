import React from 'react';
import { BookOpen, CheckCircle, Lightbulb } from 'lucide-react';
import { BilingualBlock } from './BilingualBlock';

export function ExplanationPanel({ summary, fixHighlights = [], explanationMode }) {
  if (!summary) return null;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-800 bg-[#0f1623] p-4">
        <div className="flex items-center gap-2 text-indigo-300 mb-3">
          <BookOpen className="w-4 h-4" />
          <h3 className="text-sm font-semibold">Overall Code Assessment</h3>
        </div>
        <BilingualBlock text={summary.overallAssessment} mode={explanationMode} />
      </div>

      <div className="rounded-xl border border-slate-800 bg-[#0f1623] p-4">
        <div className="flex items-center gap-2 text-amber-300 mb-3">
          <Lightbulb className="w-4 h-4" />
          <h3 className="text-sm font-semibold">Root Cause Analysis</h3>
        </div>
        <BilingualBlock text={summary.rootCauseSummary} mode={explanationMode} />
      </div>

      {fixHighlights.length > 0 && (
        <div className="rounded-xl border border-slate-800 bg-[#0f1623] p-4">
          <div className="flex items-center gap-2 text-emerald-300 mb-3">
            <CheckCircle className="w-4 h-4" />
            <h3 className="text-sm font-semibold">What Was Fixed Automatically</h3>
          </div>
          <ul className="space-y-2.5">
            {fixHighlights.map((item, idx) => (
              <li
                key={idx}
                className="rounded-lg border border-slate-800/90 bg-[#0b101b] p-3"
              >
                <BilingualBlock text={item} mode={explanationMode} compact />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
