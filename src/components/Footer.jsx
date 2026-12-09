import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="border-t border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-[#070b14]/90 backdrop-blur-md">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center gap-3 text-center sm:text-left">
          <Logo size={30} />
          <span className="hidden sm:inline text-slate-300 dark:text-slate-700">•</span>
          <p className="text-xs text-slate-600 dark:text-slate-400 inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            Static Gemini AI Review • Keys kept server-side • Never executes untrusted code
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-medium text-slate-600 dark:text-slate-400">
          <Link to="/" className="hover:text-indigo-500 transition-colors">Home</Link>
          <Link to="/debugger" className="hover:text-indigo-500 transition-colors">AI Debugger</Link>
          <Link to="/assistant" className="hover:text-indigo-500 transition-colors">AI Assistant</Link>
          <Link to="/about" className="hover:text-indigo-500 transition-colors">About</Link>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            Built by Ashutosh Kamat
          </span>
        </div>
      </div>
    </footer>
  );
}
