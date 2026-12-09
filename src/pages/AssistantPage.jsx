import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  AlertCircle,
  Bot,
  Check,
  Copy,
  History,
  ImagePlus,
  Loader2,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteAssistantConversation,
  fetchAssistantConversation,
  fetchAssistantConversations,
  sendAssistantChat,
} from '../services/api';
import { LANGUAGE_OPTIONS } from '../data/samples';
import { useAuth } from '../context/AuthContext';

const STARTER_PROMPTS = [
  'Why does Java throw NullPointerException and how do I fix missing semicolons?',
  'Explain Python indentation, brackets, and list vs dict syntax in Hindi and English.',
  'Why is === safer than == in JavaScript? Give a line-by-line beginner example.',
];

export function AssistantPage() {
  const { user } = useAuth();
  const location = useLocation();

  const [language, setLanguage] = useState('javascript');
  const [explanationMode, setExplanationMode] = useState('both');
  const [conversationId, setConversationId] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [attachmentPreview, setAttachmentPreview] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [copiedIdx, setCopiedIdx] = useState(null);

  const sentImageUrls = useRef(new Set());
  const fileInputRef = useRef(null);
  const endRef = useRef(null);

  const loadConversations = async () => {
    try {
      const data = await fetchAssistantConversations();
      setConversations(data.conversations || []);
    } catch {
      // ignore if offline
    }
  };

  useEffect(() => {
    if (user) {
      loadConversations();
    } else {
      setConversations([]);
    }
  }, [user]);

  useEffect(() => {
    const incomingId = location.state?.conversationId;
    if (incomingId && user) {
      handleSelectConversation(incomingId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state?.conversationId, user]);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    return () => {
      if (attachmentPreview && !sentImageUrls.current.has(attachmentPreview)) URL.revokeObjectURL(attachmentPreview);
    };
  }, [attachmentPreview]);
  useEffect(() => () => { for (const url of sentImageUrls.current) URL.revokeObjectURL(url); sentImageUrls.current.clear(); }, []);

  const handleSelectConversation = async (id) => {
    if (sending) return;
    setError('');
    try {
      const data = await fetchAssistantConversation(id);
      setConversationId(data.conversation.id);
      setLanguage(data.conversation.language || 'javascript');
      const hydrated = (data.messages || []).map((m) => {
        if (m.role === 'assistant') {
          try {
            return { role: 'assistant', reply: JSON.parse(m.content) };
          } catch {
            return { role: 'assistant', reply: { english: m.content, hindi: '', lineByLine: [] } };
          }
        }
        return { role: 'user', text: m.content, hasImage: Boolean(m.has_image) };
      });
      setMessages(hydrated);
    } catch (err) {
      setError(err?.message || 'Unable to load conversation.');
    }
  };

  const handleDeleteConversation = async (e, id) => {
    e.stopPropagation();
    if (sending) return;
    try {
      await deleteAssistantConversation(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (conversationId === id) {
        handleNewChat();
      }
    } catch (err) {
      setError(err?.message || 'Unable to delete conversation.');
    }
  };

  const handleNewChat = () => {
    if (sending) return;
    for (const url of sentImageUrls.current) URL.revokeObjectURL(url);
    sentImageUrls.current.clear();
    setConversationId(null);
    setMessages([]);
    setInput('');
    setAttachment(null);
    if (attachmentPreview) URL.revokeObjectURL(attachmentPreview);
    setAttachmentPreview('');
    setError('');
  };

  const handleAttachFile = (file) => {
    if (!file) return;
    setError('');
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type.toLowerCase())) {
      setError('Only PNG, JPG, JPEG, or WEBP images can be attached.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Image attachment exceeds 10 MB limit.');
      return;
    }
    if (attachmentPreview) URL.revokeObjectURL(attachmentPreview);
    setAttachment(file);
    setAttachmentPreview(URL.createObjectURL(file));
  };

  const handleSend = async (customText) => {
    const text = (typeof customText === 'string' ? customText : input).trim();
    if ((!text && !attachment) || sending) return;

    setError('');
    setSending(true);

    const userEntry = {
      role: 'user',
      text: text || 'Please explain the code or error in this attached image.',
      hasImage: Boolean(attachment),
      imageUrl: attachmentPreview || null,
    };

    const historyForApi = messages.slice(-10).map((m) => ({
      role: m.role,
      content: m.role === 'user' ? m.text : m.reply?.english || '',
    }));

    setMessages((prev) => [...prev, userEntry]);
    setInput('');

    const fileToSend = attachment;
    if (attachmentPreview) sentImageUrls.current.add(attachmentPreview);
    setAttachment(null);
    setAttachmentPreview('');

    try {
      const data = await sendAssistantChat({
        message: text,
        language,
        conversationId,
        history: historyForApi,
        image: fileToSend,
      });

      if (data.conversationId) {
        setConversationId(data.conversationId);
        if (user) loadConversations();
      }

      setMessages((prev) => [...prev, { role: 'assistant', reply: data.reply }]);
    } catch (err) {
      setMessages((prev) => prev.slice(0, -1));
      setInput(text);
      if (fileToSend) { setAttachment(fileToSend); setAttachmentPreview(userEntry.imageUrl || ''); }
      setError(err?.message || 'Assistant could not respond.');
    } finally {
      setSending(false);
    }
  };

  const handleCopyReply = async (reply, idx) => {
    const parts = [
      reply.english,
      reply.hindi ? `\nहिन्दी:\n${reply.hindi}` : '',
      reply.codeSnippet ? `\n\n${reply.codeSnippet}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(parts);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="max-w-[1440px] w-full mx-auto px-4 py-4 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-12 workspace-notice rounded-xl">Do not share API keys or private data. Chat messages and uploaded images are sent to Gemini. Signed-in conversations are stored locally in SQLite.</div>
      {/* Sidebar: Chat History */}
      <aside className="lg:col-span-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-[#0b101b] p-3.5 flex flex-col h-[260px] lg:h-[calc(100vh-140px)]">
        <button
          type="button"
          onClick={handleNewChat}
          disabled={sending}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New Chat
        </button>

        <div className="mt-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
          <History className="w-3.5 h-3.5" />
          <span>Chat History</span>
        </div>

        <div className="mt-2 flex-1 overflow-y-auto space-y-1.5">
          {!user ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 px-2 py-3 leading-relaxed">
              Sign in to save your AI coding conversations across sessions.
            </p>
          ) : conversations.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 px-2 py-3">
              No saved chats yet. Start asking a question!
            </p>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv.id}
                onClick={() => handleSelectConversation(conv.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSelectConversation(conv.id);
                }}
                className={`group flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs cursor-pointer transition-colors ${
                  conversationId === conv.id
                    ? 'bg-indigo-600/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/30'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <span className="truncate font-medium">{conv.title}</span>
                <button
                  type="button"
                  onClick={(e) => handleDeleteConversation(e, conv.id)}
                  aria-label="Delete conversation"
                  className="opacity-70 hover:opacity-100 text-slate-400 hover:text-red-400 p-0.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Main Chat Panel */}
      <section className="lg:col-span-9 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-[#0b101b] flex flex-col h-[620px] lg:h-[calc(100vh-140px)] overflow-hidden">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#0f1623] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-cyan-500" />
            <div>
              <h1 className="text-sm font-bold text-slate-900 dark:text-white">
                CodeSaathi AI Coding Assistant
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Beginner-friendly line-by-line mentor in English &amp; हिन्दी
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b101b] p-0.5">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLanguage(opt.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                    language === opt.id
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b101b] p-0.5">
              {[
                { id: 'both', label: 'EN + हिन्दी' },
                { id: 'english', label: 'EN' },
                { id: 'hindi', label: 'हिन्दी' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setExplanationMode(m.id)}
                  className={`px-2 py-1 rounded-md text-xs font-medium cursor-pointer ${
                    explanationMode === m.id
                      ? 'bg-cyan-500/20 text-cyan-700 dark:text-cyan-300'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-4 py-8">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center mb-3">
                <Sparkles className="w-6 h-6 text-indigo-400" />
              </div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Ask Any Coding Question in Hindi or English
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-lg mt-1.5">
                Paste code, upload an error screenshot, or ask about brackets, semicolons, capitalization, and syntax for Java, Python, or JavaScript.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-2 max-w-xl w-full text-left">
                {STARTER_PROMPTS.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => handleSend(sample)}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0f1623] hover:border-indigo-500/50 px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-300 transition-colors text-left cursor-pointer"
                  >
                    &ldquo;{sample}&rdquo;
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) =>
              msg.role === 'user' ? (
                <div key={idx} className="flex justify-end">
                  <div className="max-w-2xl rounded-2xl bg-indigo-600 text-white px-4 py-3 text-sm space-y-2 shadow-md">
                    {msg.imageUrl && (
                      <img
                        src={msg.imageUrl}
                        alt="Attached code screenshot"
                        className="max-h-44 rounded-lg border border-white/20"
                      />
                    )}
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  </div>
                </div>
              ) : (
                <div key={idx} className="flex justify-start">
                  <div className="max-w-3xl w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0f1623] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-600 dark:text-cyan-300">
                        <Bot className="w-4 h-4" />
                        CodeSaathi AI
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyReply(msg.reply, idx)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2 py-1 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {copiedIdx === idx ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedIdx === idx ? 'Copied' : 'Copy Response'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 text-sm">
                      {(explanationMode === 'both' || explanationMode === 'english') && msg.reply.english && (
                        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b101b] p-3">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-500 dark:text-indigo-300">
                            English
                          </span>
                          <p className="text-slate-800 dark:text-slate-200 whitespace-pre-wrap mt-1 leading-relaxed">
                            {msg.reply.english}
                          </p>
                        </div>
                      )}
                      {(explanationMode === 'both' || explanationMode === 'hindi') && msg.reply.hindi && (
                        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b101b] p-3">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-300">
                            हिन्दी
                          </span>
                          <p className="text-slate-800 dark:text-slate-200 whitespace-pre-wrap mt-1 leading-relaxed">
                            {msg.reply.hindi}
                          </p>
                        </div>
                      )}
                    </div>

                    {msg.reply.lineByLine?.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Line-by-Line Breakdown
                        </p>
                        {msg.reply.lineByLine.map((step, sIdx) => (
                          <div
                            key={sIdx}
                            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b101b] p-2.5 text-xs space-y-1"
                          >
                            <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-300">
                              {step.lineLabel}
                            </span>
                            {(explanationMode === 'both' || explanationMode === 'english') && step.english && (
                              <p className="text-slate-700 dark:text-slate-300">{step.english}</p>
                            )}
                            {(explanationMode === 'both' || explanationMode === 'hindi') && step.hindi && (
                              <p className="text-slate-700 dark:text-slate-300">{step.hindi}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {msg.reply.codeSnippet && (
                      <pre className="rounded-xl border border-slate-800 bg-[#070b14] p-3 text-xs font-mono text-emerald-300 overflow-x-auto whitespace-pre">
                        {msg.reply.codeSnippet}
                      </pre>
                    )}

                    {(msg.reply.tip?.english || msg.reply.tip?.hindi) && (
                      <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                        <strong>Pro Tip: </strong>
                        {explanationMode === 'hindi' ? msg.reply.tip.hindi : msg.reply.tip.english}
                      </div>
                    )}
                  </div>
                </div>
              )
            )
          )}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
              <span>CodeSaathi AI is writing a bilingual explanation...</span>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Error Banner */}
        {error && (
          <div role="alert" className="mx-4 mb-2 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#0f1623] p-3 space-y-2"
        >
          {attachmentPreview && (
            <div className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b101b] px-2.5 py-1.5 text-xs">
              <img src={attachmentPreview} alt="Attachment preview" className="w-8 h-8 rounded object-cover" />
              <span className="max-w-[180px] truncate text-slate-700 dark:text-slate-300">{attachment?.name}</span>
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(attachmentPreview);
                  setAttachment(null);
                  setAttachmentPreview('');
                }}
                className="text-slate-400 hover:text-red-400 cursor-pointer"
                aria-label="Remove attachment"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="flex items-end gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                handleAttachFile(e.target.files?.[0]);
                e.target.value = '';
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Attach screenshot image (PNG, JPG, WEBP up to 10MB)"
              className="p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b101b] text-slate-600 dark:text-slate-300 hover:border-cyan-500 cursor-pointer"
            >
              <ImagePlus className="w-4 h-4" />
            </button>

            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Ask in English or Hindi (e.g., Why am I getting syntax error on line 4?)..."
              className="flex-1 resize-none rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b101b] px-3.5 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />

            <button
              type="submit"
              disabled={sending || (!input.trim() && !attachment)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 disabled:opacity-50 px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
