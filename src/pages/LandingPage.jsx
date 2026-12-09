import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Bug,
  Camera,
  CheckCircle2,
  FileCode2,
  FlaskConical,
  GitCompareArrows,
  Languages,
  LayoutDashboard,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

const FEATURES = [
  {
    icon: Bug,
    title: 'AI Error Detection & Line Highlighting',
    desc: 'Pinpoints syntax, logic, runtime, and security bugs directly on numbered lines with one-click jump & highlight.',
    accent: 'from-rose-500/20 to-indigo-500/20 border-rose-500/30 text-rose-400',
    to: '/debugger',
  },
  {
    icon: Camera,
    title: 'AI Screenshot & Image Debugger',
    desc: 'Upload, paste, drag-drop, or snap VS Code screenshots, terminal errors, compiler logs, or handwritten code.',
    accent: 'from-cyan-500/20 to-blue-500/20 border-cyan-500/30 text-cyan-400',
    to: '/debugger?tab=screenshot',
  },
  {
    icon: Bot,
    title: 'Bilingual AI Coding Assistant',
    desc: 'Ask questions in Hindi & English with beginner-friendly line-by-line breakdowns of brackets, semicolons, and casing.',
    accent: 'from-violet-500/20 to-purple-500/20 border-violet-500/30 text-violet-400',
    to: '/assistant',
  },
  {
    icon: GitCompareArrows,
    title: 'Auto-Fix & Split Code Diff',
    desc: 'Compare original vs. AI-corrected code side-by-side or unified, copy fixes, or apply them straight to the editor.',
    accent: 'from-emerald-500/20 to-teal-500/20 border-emerald-500/30 text-emerald-400',
    to: '/debugger',
  },
  {
    icon: ShieldCheck,
    title: 'Security & Quality Audit',
    desc: 'AI-assisted CWE-mapped vulnerability review, 0–100 security & quality scores, and maintainability recommendations.',
    accent: 'from-amber-500/20 to-orange-500/20 border-amber-500/30 text-amber-400',
    to: '/debugger',
  },
  {
    icon: FlaskConical,
    title: 'Automated Unit Test Generation',
    desc: 'Generates ready-to-run Vitest/Jest, pytest, and JUnit 5 test suites statically without executing untrusted code.',
    accent: 'from-indigo-500/20 to-cyan-500/20 border-indigo-500/30 text-indigo-400',
    to: '/debugger',
  },
];

export function LandingPage() {
  return (
    <div className="premium-landing relative overflow-hidden">
      {/* Ambient background gradients */}
      <div className="pointer-events-none absolute inset-x-0 -top-40 h-[520px] bg-gradient-to-br from-indigo-600/20 via-purple-600/15 to-cyan-500/20 blur-3xl dark:opacity-100 opacity-60" />

      {/* Hero Section */}
      <section className="premium-hero relative max-w-[1440px] mx-auto px-4 sm:px-6 pt-14 pb-20 lg:pt-20 lg:pb-28 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-300 backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>AI developer workspace • English &amp; हिन्दी</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.1]">
            From error to clarity.{' '}
            <span className="bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-400 bg-clip-text text-transparent">
              Code with confidence.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
            Your bilingual AI coding companion for Java, Python, and JavaScript. Debug source code or error screenshots, get crystal-clear Hindi &amp; English explanations, review security, and generate unit test suggestions.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <Link
              to="/debugger"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-indigo-600/25 transition-all"
            >
              <Bug className="w-4 h-4" />
              Open AI Debugger
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              to="/assistant"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700/80 bg-white/80 dark:bg-slate-900/70 hover:bg-slate-100 dark:hover:bg-slate-800 px-5 py-3.5 text-sm font-semibold text-slate-800 dark:text-slate-100 backdrop-blur-md transition-all"
            >
              <Bot className="w-4 h-4 text-cyan-500" />
              Try AI Assistant
            </Link>

            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-semibold text-indigo-600 dark:text-cyan-300 hover:underline"
            >
              Create Free Account →
            </Link>
          </div>

          <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Java, Python &amp; JavaScript
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Languages className="w-4 h-4 text-cyan-500" /> Bilingual (EN + हिन्दी)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FileCode2 className="w-4 h-4 text-violet-500" /> Code &amp; Screenshot Uploads
            </span>
          </div>
        </div>

        {/* Hero Glass Preview Card */}
        <div className="lg:col-span-6">
          <div className="premium-preview rounded-2xl border border-slate-200/90 dark:border-slate-800/90 bg-white/80 dark:bg-[#0b1120]/90 backdrop-blur-xl shadow-2xl shadow-indigo-950/30 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-[#0f172a]/90">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-500/80" />
                <span className="w-3 h-3 rounded-full bg-amber-500/80" />
                <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
                <span className="ml-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                  UserRepository.java — Example review
                </span>
              </div>
              <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-300">
                Illustrative preview
              </span>
            </div>

            <div className="p-5 space-y-4 font-mono text-xs">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-200 p-3.5 space-y-1.5">
                <div className="flex gap-3 text-slate-500">
                  <span>06</span>
                  <code>String sql = &quot;SELECT * FROM users WHERE name=&apos;&quot; + user + &quot;&apos;&quot;;</code>
                </div>
                <div className="flex gap-3 bg-rose-500/15 border-l-2 border-rose-500 px-1.5 py-0.5 text-rose-200">
                  <span className="text-rose-400">07</span>
                  <code>if (role == &quot;ADMIN&quot;) return &quot;FULL_ACCESS&quot;;</code>
                </div>
                <div className="flex gap-3 bg-emerald-500/15 border-l-2 border-emerald-500 px-1.5 py-0.5 text-emerald-200">
                  <span className="text-emerald-400">✓</span>
                  <code>if (&quot;ADMIN&quot;.equals(role)) return &quot;FULL_ACCESS&quot;;</code>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-sans">
                <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/5 p-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-500 dark:text-indigo-300">
                    English Explanation
                  </span>
                  <p className="text-xs text-slate-700 dark:text-slate-200 mt-1 leading-relaxed">
                    Line 7 compares Strings using <code className="font-mono">==</code> (reference equality) instead of <code className="font-mono">.equals()</code>.
                  </p>
                </div>
                <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/5 p-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-300">
                    हिन्दी व्याख्या
                  </span>
                  <p className="text-xs text-slate-700 dark:text-slate-200 mt-1 leading-relaxed">
                    लाइन 7 में String की तुलना <code className="font-mono">==</code> से की गई है, जो गलत है। इसके बजाय <code className="font-mono">.equals()</code> का उपयोग करें।
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="premium-features max-w-[1440px] mx-auto px-4 sm:px-6 py-16 border-t border-slate-200/80 dark:border-slate-800/80">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-cyan-400">
            Platform Capabilities
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-2">
            Everything You Need to Debug, Learn &amp; Ship Safely
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-2.5">
            Designed for students, interviewees, and full-stack developers who want clear answers in both English and Hindi.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <Link
                key={feat.title}
                to={feat.to}
                className="group rounded-2xl border border-slate-200/90 dark:border-slate-800/90 bg-white/75 dark:bg-[#0d1424]/80 hover:border-indigo-500/50 p-6 backdrop-blur-md transition-all hover:-translate-y-1 shadow-sm hover:shadow-xl hover:shadow-indigo-950/20"
              >
                <div className={`w-11 h-11 rounded-xl border bg-gradient-to-br flex items-center justify-center mb-4 ${feat.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-indigo-500 dark:group-hover:text-cyan-300 transition-colors">
                  {feat.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                  {feat.desc}
                </p>
              </Link>
            );
          })}
        </div>

        {/* Bottom CTA Strip */}
        <div className="mt-14 rounded-2xl border border-indigo-500/30 bg-gradient-to-r from-indigo-600/15 via-purple-600/15 to-cyan-600/15 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center shrink-0">
              <LayoutDashboard className="w-6 h-6 text-indigo-500 dark:text-cyan-300" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Save Code, Track History &amp; Sync AI Conversations
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                Sign in to access your personal developer dashboard, saved snippets, and past debugging reports.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/register"
              className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              Get Started Free
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
