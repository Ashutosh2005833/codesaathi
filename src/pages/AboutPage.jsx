import React from 'react';
import { Link } from 'react-router-dom';
import { Code2, Database, Languages, Lock, ShieldCheck, Sparkles } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="space-y-4">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
          <Sparkles className="w-3.5 h-3.5" /> About CodeSaathi AI
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
          Your Bilingual Partner for Cleaner, Safer Software
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
          CodeSaathi AI bridges the gap between cryptic compiler errors and true understanding. Built with React, Node.js, SQLite, and Google Gemini, it helps developers debug source code, analyze error screenshots, learn syntax in both English and Hindi, and audit application security.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {[
          {
            icon: Languages,
            title: 'English + हिन्दी Pedagogy',
            text: 'Every bug explanation, security remediation, and beginner chat response is generated side-by-side in simple English and natural Hindi (Devanagari).',
          },
          {
            icon: ShieldCheck,
            title: 'Zero Untrusted Code Execution',
            text: 'All reviews, screenshot debugging, and unit test generation run statically through Gemini. User code and uploaded files are never executed on the server.',
          },
          {
            icon: Lock,
            title: 'Server-Side Secrets & Secure Auth',
            text: 'Gemini API keys and OAuth credentials stay strictly on the Node.js backend. Passwords use salted scrypt hashing and HttpOnly session cookies.',
          },
          {
            icon: Database,
            title: 'Persistent Developer Workspace',
            text: 'Signed-in users can save code snippets, revisit past code & image analyses, and continue multi-turn AI mentor conversations anytime.',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#0d1424]/80 p-6 space-y-2.5"
            >
              <Icon className="w-6 h-6 text-indigo-500 dark:text-cyan-400" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{card.title}</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{card.text}</p>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-[#0b101b] p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Code2 className="w-6 h-6 text-indigo-500" />
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">Built by Ashutosh Kamat</p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Full-stack React + Node.js + SQLite + Google Gemini AI Platform
            </p>
          </div>
        </div>
        <Link
          to="/debugger"
          className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
        >
          Launch AI Debugger
        </Link>
      </div>
    </div>
  );
}
