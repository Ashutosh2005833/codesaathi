import React, { useEffect, useRef } from 'react';
import { EditorState, StateEffect, StateField } from '@codemirror/state';
import {
  Decoration,
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
} from '@codemirror/view';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { bracketMatching, indentOnInput } from '@codemirror/language';
import { oneDark } from '@codemirror/theme-one-dark';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { java } from '@codemirror/lang-java';
import { BookmarkPlus, FileCode2, FileUp, ImagePlus, RotateCcw, Trash2 } from 'lucide-react';
import { LANGUAGE_OPTIONS } from '../data/samples';

const setHighlightsEffect = StateEffect.define();

function buildHighlightDecorations(doc, { issues = [], focusedLine = null }) {
  const lineSeverity = new Map();
  const rank = { error: 3, warning: 2, info: 1 };

  for (const issue of issues) {
    const start = Math.max(1, Math.min(issue.line || 1, doc.lines));
    const end = Math.max(start, Math.min(issue.endLine || start, doc.lines));
    for (let ln = start; ln <= end; ln++) {
      const existing = lineSeverity.get(ln);
      if (!existing || rank[issue.severity] > rank[existing]) {
        lineSeverity.set(ln, issue.severity);
      }
    }
  }

  const decorations = [];
  for (let ln = 1; ln <= doc.lines; ln++) {
    const isFocused = focusedLine === ln;
    const sev = lineSeverity.get(ln);
    if (!sev && !isFocused) continue;

    const lineObj = doc.line(ln);
    const cls = isFocused
      ? 'cm-ai-line-focused'
      : sev === 'error'
      ? 'cm-ai-line-error'
      : sev === 'warning'
      ? 'cm-ai-line-warning'
      : 'cm-ai-line-info';

    decorations.push(Decoration.line({ attributes: { class: cls } }).range(lineObj.from));
  }

  return Decoration.set(decorations, true);
}

const aiLineHighlightField = StateField.define({
  create() {
    return Decoration.none;
  },
  update(decorations, tr) {
    decorations = decorations.map(tr.changes);
    for (const effect of tr.effects) {
      if (effect.is(setHighlightsEffect)) {
        return buildHighlightDecorations(tr.state.doc, effect.value);
      }
    }
    return decorations;
  },
  provide: (field) => EditorView.decorations.from(field),
});

function getLanguageExtension(language) {
  switch (language) {
    case 'python':
      return python();
    case 'java':
      return java();
    case 'javascript':
    default:
      return javascript({ jsx: true });
  }
}

export function CodeEditor({
  code,
  onChange,
  language,
  fileName = '',
  issues = [],
  focusedLine = null,
  onLoadSample,
  onClear,
  onUploadCodeFile,
  onOpenImageDebugger,
  onSaveSnippet,
}) {
  const containerRef = useRef(null);
  const viewRef = useRef(null);
  const codeFileInputRef = useRef(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const langMeta = LANGUAGE_OPTIONS.find((l) => l.id === language) || LANGUAGE_OPTIONS[0];
  const displayFileName = fileName || `main.${langMeta.fileExt}`;
  const lineCount = code ? code.split(/\r?\n/).length : 1;

  useEffect(() => {
    if (!containerRef.current) return;

    const state = EditorState.create({
      doc: code,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        history(),
        indentOnInput(),
        bracketMatching(),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        getLanguageExtension(language),
        oneDark,
        aiLineHighlightField,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
        EditorView.theme({
          '&': { height: '100%' },
          '.cm-scroller': {
            overflow: 'auto',
            fontFamily: "'JetBrains Mono', ui-monospace, monospace",
          },
        }),
      ],
    });

    const view = new EditorView({
      state,
      parent: containerRef.current,
    });

    viewRef.current = view;
    view.dispatch({
      effects: setHighlightsEffect.of({ issues, focusedLine }),
    });

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== code) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: code },
      });
    }
  }, [code]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;

    view.dispatch({
      effects: setHighlightsEffect.of({ issues, focusedLine }),
    });

    if (focusedLine && focusedLine >= 1 && focusedLine <= view.state.doc.lines) {
      const line = view.state.doc.line(focusedLine);
      view.dispatch({
        effects: EditorView.scrollIntoView(line.from, { y: 'center' }),
      });
    }
  }, [issues, focusedLine]);

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file && onUploadCodeFile) {
      onUploadCodeFile(file);
    }
    e.target.value = '';
  };

  return (
    <section className="flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-[#0b101b] overflow-hidden shadow-xl h-[540px] lg:h-[calc(100vh-200px)] min-h-[460px]">
      {/* Editor Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-[#0f1623] px-3.5 py-2.5">
        <div className="flex items-center gap-2.5">
          <FileCode2 className="w-4 h-4 text-indigo-400" />
          <span className="text-xs font-semibold text-slate-200 font-mono">
            {displayFileName}
          </span>
          <span className="text-[11px] text-slate-500 font-mono">
            {lineCount} lines • {code.length} chars
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {issues.length > 0 && (
            <div className="hidden xl:flex items-center gap-1.5 mr-1">
              {errorCount > 0 && (
                <span className="rounded-md bg-red-500/15 border border-red-500/30 px-2 py-0.5 text-[11px] font-medium text-red-300">
                  {errorCount} {errorCount === 1 ? 'error' : 'errors'}
                </span>
              )}
              {warningCount > 0 && (
                <span className="rounded-md bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                  {warningCount} {warningCount === 1 ? 'warning' : 'warnings'}
                </span>
              )}
            </div>
          )}

          {onUploadCodeFile && (
            <>
              <input
                ref={codeFileInputRef}
                type="file"
                accept=".java,.py,.js,.jsx"
                onChange={handleFileChange}
                className="hidden"
                aria-label="Upload code file"
              />
              <button
                type="button"
                onClick={() => codeFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/35 bg-indigo-500/15 hover:bg-indigo-500/25 px-2.5 py-1 text-xs font-medium text-indigo-300 transition-colors cursor-pointer"
                title="Upload .java, .py, .js, or .jsx file"
              >
                <FileUp className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Upload File</span>
              </button>
            </>
          )}

          {onOpenImageDebugger && (
            <button
              type="button"
              onClick={onOpenImageDebugger}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/35 bg-cyan-500/15 hover:bg-cyan-500/25 px-2.5 py-1 text-xs font-medium text-cyan-300 transition-colors cursor-pointer"
              title="Debug a screenshot or handwritten code image"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span>Upload Image</span>
            </button>
          )}

          {onSaveSnippet && (
            <button
              type="button"
              onClick={onSaveSnippet}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/70 hover:bg-slate-700 px-2.5 py-1 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
              title="Save code snippet to dashboard"
            >
              <BookmarkPlus className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Save</span>
            </button>
          )}

          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/60 hover:bg-slate-700/70 px-2.5 py-1 text-xs font-medium text-slate-300 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sample</span>
          </button>

          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 hover:border-slate-700 bg-transparent hover:bg-slate-800/60 px-2 py-1 text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            title="Clear editor"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* CodeMirror Surface */}
      <div
        ref={containerRef}
        className="flex-1 overflow-hidden"
        aria-label={`${langMeta.label} code editor with line numbers`}
      />

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 bg-[#0d1320] px-3.5 py-1.5 text-[11px] text-slate-400">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-red-500/60 border border-red-400" />
            Error Line
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-500/60 border border-amber-400" />
            Warning Line
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-sky-500/60 border border-sky-400" />
            Info
          </span>
        </div>
        <span className="text-slate-500">Static AI analysis • Code is never executed</span>
      </div>
    </section>
  );
}
