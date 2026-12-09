import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  Copy,
  ImagePlus,
  Loader2,
  MessageSquarePlus,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { analyzeImageFollowup, analyzeImageWithProgress } from '../services/api';
import { BilingualBlock } from './BilingualBlock';

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']);

export function ScreenshotDebuggerPanel({ explanationMode, onApplyToEditor, initialResult }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(initialResult || null);
  const [copiedFixed, setCopiedFixed] = useState(false);

  const [followupInput, setFollowupInput] = useState('');
  const [followupLoading, setFollowupLoading] = useState(false);
  const [followups, setFollowups] = useState([]);

  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const selectFile = useCallback((file) => {
    setError('');
    if (!file) return;

    if (!ALLOWED_TYPES.has(String(file.type || '').toLowerCase())) {
      setError('Unsupported image type. Please use PNG, JPG, JPEG, or WEBP.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Image exceeds the 10 MB maximum file size.');
      return;
    }

    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
    setSelectedFile(file);
    setResult(null);
    setFollowups([]);
    setUploadProgress(0);
  }, []);

  // Support clipboard paste anywhere inside screenshot debugger
  useEffect(() => {
    const handlePaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            selectFile(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [selectFile]);

  const handleRemoveImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl('');
    setResult(null);
    setFollowups([]);
    setUploadProgress(0);
    setError('');
  };

  const handleAnalyzeImage = async () => {
    if (!selectedFile || isAnalyzing) return;
    setError('');
    setIsAnalyzing(true);
    setUploadProgress(10);

    try {
      const data = await analyzeImageWithProgress({
        file: selectedFile,
        prompt,
        onProgress: (pct) => setUploadProgress(pct),
      });
      setResult(data);
      setFollowups([]);
    } catch (err) {
      setError(err?.message || 'Screenshot analysis failed.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCopyFixed = async () => {
    if (!result?.correctedCode) return;
    try {
      await navigator.clipboard.writeText(result.correctedCode);
      setCopiedFixed(true);
      setTimeout(() => setCopiedFixed(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleFollowupSubmit = async (e) => {
    e.preventDefault();
    const q = followupInput.trim();
    if (!q || followupLoading || !result) return;

    setFollowupLoading(true);
    setError('');
    try {
      const historyForApi = followups.flatMap((f) => [
        { role: 'user', content: f.question },
        { role: 'assistant', content: f.reply.english },
      ]);
      const data = await analyzeImageFollowup({
        question: q,
        extractedCode: result.extractedCode,
        extractedErrors: result.extractedErrors,
        language: result.detectedLanguage,
        history: historyForApi,
      });
      setFollowups((prev) => [...prev, { question: q, reply: data.reply }]);
      setFollowupInput('');
    } catch (err) {
      setError(err?.message || 'Unable to answer follow-up question.');
    } finally {
      setFollowupLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Privacy Warning */}
      <div className="rounded-xl border border-amber-500/35 bg-amber-950/25 px-3.5 py-2.5 text-xs text-amber-200 flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <span>
          <strong>Privacy Warning:</strong> Do not upload screenshots containing passwords, API keys, tokens, or confidential personal data.
        </span>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/35 bg-red-950/30 px-3.5 py-2.5 text-xs text-red-200 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Upload Dropzone / Preview */}
      {!selectedFile ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            const file = e.dataTransfer.files?.[0];
            if (file) selectFile(file);
          }}
          className={`rounded-2xl border-2 border-dashed p-6 text-center transition-all ${
            dragActive
              ? 'border-cyan-400 bg-cyan-500/10'
              : 'border-slate-700 bg-[#0f1623] hover:border-indigo-500/60'
          }`}
        >
          <UploadCloud className="w-10 h-10 text-cyan-400 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-white">
            Upload Code Screenshot or Handwritten Code
          </h3>
          <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
            Drag &amp; drop, paste from clipboard (<code className="font-mono">Ctrl+V / Cmd+V</code>), or upload VS Code, terminal errors, compiler errors, or camera photos (PNG, JPG, JPEG, WEBP up to 10 MB).
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              selectFile(e.target.files?.[0]);
              e.target.value = '';
            }}
            className="hidden"
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            capture="environment"
            onChange={(e) => {
              selectFile(e.target.files?.[0]);
              e.target.value = '';
            }}
            className="hidden"
          />

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              <ImagePlus className="w-4 h-4" />
              Choose Image
            </button>
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
            >
              <Camera className="w-4 h-4 text-cyan-400" />
              Use Camera
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-800 bg-[#0f1623] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs text-slate-300 font-mono truncate">
              {selectedFile.name} ({(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)
            </div>
            <button
              type="button"
              onClick={handleRemoveImage}
              className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 px-2.5 py-1 text-xs font-medium text-red-300 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Remove Image
            </button>
          </div>

          <div className="rounded-xl overflow-hidden border border-slate-800 bg-[#070b14] max-h-60 flex items-center justify-center">
            <img
              src={previewUrl}
              alt="Uploaded code screenshot preview"
              className="max-h-60 w-auto object-contain"
            />
          </div>

          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Optional: Add a question about this screenshot (e.g., Why is this NullPointerException happening?)"
            className="w-full rounded-xl border border-slate-800 bg-[#0b101b] px-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />

          {isAnalyzing && (
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>Uploading &amp; analyzing with Gemini multimodal...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleAnalyzeImage}
            disabled={isAnalyzing}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 disabled:opacity-50 py-2.5 text-xs sm:text-sm font-semibold text-white cursor-pointer"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Analyzing Screenshot...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Analyze Screenshot with AI
              </>
            )}
          </button>
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="space-y-4">
          {/* Metadata badges */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-indigo-500/35 bg-indigo-500/15 px-2.5 py-1 text-xs font-semibold text-indigo-300 uppercase">
              Language: {result.detectedLanguage}
            </span>
            <span className="rounded-md border border-cyan-500/35 bg-cyan-500/15 px-2.5 py-1 text-xs font-medium text-cyan-300">
              {String(result.imageType || 'other').replace('_', ' ')}
            </span>
          </div>

          {/* Summary */}
          <div className="rounded-xl border border-slate-800 bg-[#0f1623] p-4 space-y-3">
            <h4 className="text-sm font-semibold text-white">Screenshot Diagnosis</h4>
            <BilingualBlock text={result.summary?.overallAssessment} mode={explanationMode} compact />
            {result.summary?.rootCause?.english && (
              <div className="pt-2 border-t border-slate-800/80">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300 mb-1.5">
                  Root Cause
                </p>
                <BilingualBlock text={result.summary.rootCause} mode={explanationMode} compact />
              </div>
            )}
            {result.summary?.readabilityNote?.english && (
              <p className="text-xs text-slate-400 italic">
                Note: {explanationMode === 'hindi' ? result.summary.readabilityNote.hindi : result.summary.readabilityNote.english}
              </p>
            )}
          </div>

          {/* Extracted Errors */}
          {result.extractedErrors?.length > 0 && (
            <div className="rounded-xl border border-red-500/25 bg-red-950/15 p-3.5 space-y-1.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-red-300">
                Visible Error Messages
              </h4>
              {result.extractedErrors.map((errItem, idx) => (
                <div key={idx} className="text-xs font-mono text-red-200">
                  {errItem.line > 0 ? `[Line ${errItem.line}] ` : ''}
                  {errItem.message}
                </div>
              ))}
            </div>
          )}

          {/* Extracted Code */}
          {result.extractedCode && (
            <div className="rounded-xl border border-slate-800 bg-[#0b101b] overflow-hidden">
              <div className="border-b border-slate-800 bg-[#0f1623] px-3.5 py-2 text-xs font-semibold text-slate-300">
                Extracted Visible Code
              </div>
              <pre className="p-3.5 text-xs font-mono text-slate-300 overflow-x-auto whitespace-pre">
                {result.extractedCode}
              </pre>
            </div>
          )}

          {/* Detected Issues */}
          {result.issues?.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Mistakes &amp; Fixes ({result.issues.length})
              </h4>
              {result.issues.map((issue) => (
                <div
                  key={issue.id}
                  className="rounded-xl border border-slate-800 bg-[#0f1623] p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">{issue.title}</span>
                    <span className="rounded-md border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] font-mono text-indigo-300">
                      {issue.lineVisible && issue.line > 0 ? `Line ${issue.line}` : 'Line not visible'}
                    </span>
                  </div>
                  <BilingualBlock text={issue.explanation} mode={explanationMode} compact />
                  <div className="rounded-lg border border-emerald-500/20 bg-emerald-950/15 p-2.5">
                    <BilingualBlock text={issue.suggestion} mode={explanationMode} compact />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Corrected Code */}
          {result.correctedCode && (
            <div className="rounded-xl border border-emerald-500/30 bg-[#0b101b] overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0f1623] px-3.5 py-2">
                <span className="text-xs font-semibold text-emerald-300">Corrected Code</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyFixed}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-xs text-slate-200 cursor-pointer"
                  >
                    {copiedFixed ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedFixed ? 'Copied' : 'Copy Code'}
                  </button>
                  {onApplyToEditor && (
                    <button
                      type="button"
                      onClick={() => onApplyToEditor(result.correctedCode, result.detectedLanguage)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Apply to Editor
                    </button>
                  )}
                </div>
              </div>
              <pre className="p-3.5 text-xs font-mono text-emerald-200 overflow-x-auto whitespace-pre">
                {result.correctedCode}
              </pre>
            </div>
          )}

          {/* Follow-up questions */}
          <div className="rounded-xl border border-slate-800 bg-[#0f1623] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
              <MessageSquarePlus className="w-4 h-4" />
              <span>Ask Follow-up Questions About This Screenshot</span>
            </div>

            {followups.map((item, idx) => (
              <div key={idx} className="space-y-2 border-t border-slate-800/80 pt-2.5">
                <p className="text-xs font-semibold text-indigo-300">Q: {item.question}</p>
                <BilingualBlock text={item.reply} mode={explanationMode} compact />
              </div>
            ))}

            <form onSubmit={handleFollowupSubmit} className="flex gap-2">
              <input
                type="text"
                value={followupInput}
                onChange={(e) => setFollowupInput(e.target.value)}
                placeholder="Ask why this error occurred or how to fix it..."
                className="flex-1 rounded-lg border border-slate-700 bg-[#0b101b] px-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                disabled={followupLoading || !followupInput.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-3 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {followupLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                Ask
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
