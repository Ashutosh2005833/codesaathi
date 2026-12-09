import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Bookmark,
  Bot,
  Camera,
  CheckCircle2,
  Code2,
  ExternalLink,
  History,
  Loader2,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import {
  clearAllHistory,
  deleteAssistantConversation,
  deleteHistoryItem,
  deleteSavedSnippet,
  fetchDashboardData,
  fetchHistoryItem,
  updateProfile,
} from '../services/api';
import { useAuth } from '../context/AuthContext';

export function DashboardPage() {
  const { setUser } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') === 'profile' ? 'profile' : 'history');
  useEffect(() => { if (searchParams.get('tab') === 'profile') setActiveTab('profile'); }, [searchParams]);

  const [fullName, setFullName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchDashboardData();
      setData(res);
      setFullName(res.user.fullName || '');
      setAvatarUrl(res.user.avatarUrl || '');
    } catch (err) {
      setError(err?.message || 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setError('');
    setNotice('');
    try {
      const res = await updateProfile({ fullName, avatarUrl });
      setUser(res.user);
      setData((prev) => (prev ? { ...prev, user: res.user } : prev));
      setNotice('Profile updated successfully.');
    } catch (err) {
      setError(err?.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleOpenHistory = async (id) => {
    try {
      const item = await fetchHistoryItem(id);
      navigate(item.mode === 'image' ? '/debugger?tab=screenshot' : '/debugger', {
        state: {
          code: item.sourceCode,
          language: ['javascript', 'python', 'java'].includes(item.language)
            ? item.language
            : 'javascript',
          title: item.title,
          analysisResult: item.mode === 'code' ? item.result : null,
          screenshotResult: item.mode === 'image' ? item.result : null,
        },
      });
    } catch (err) {
      setError(err?.message || 'Could not open history entry.');
    }
  };

  const handleDeleteHistory = async (id) => {
    try {
      await deleteHistoryItem(id);
      load();
    } catch (err) {
      setError(err?.message || 'Could not delete history entry.');
    }
  };

  const handleClearHistory = async () => {
    try {
      await clearAllHistory();
      load();
    } catch (err) {
      setError(err?.message || 'Could not clear history.');
    }
  };

  const handleDeleteSnippet = async (id) => {
    try {
      await deleteSavedSnippet(id);
      load();
    } catch (err) {
      setError(err?.message || 'Could not delete snippet.');
    }
  };

  const handleDeleteConversation = async (id) => {
    try {
      await deleteAssistantConversation(id);
      load();
    } catch (err) {
      setError(err?.message || 'Could not delete conversation.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
      </div>
    );
  }

  const user = data?.user;
  const stats = data?.stats || {};

  return (
    <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Profile Header */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0d1424]/90 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {user?.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.fullName}
              className="w-16 h-16 rounded-2xl object-cover border border-indigo-500/40"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-500 flex items-center justify-center text-white text-xl font-bold">
              {(user?.fullName || 'U').charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              {user?.fullName}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">{user?.email}</p>
            <div className="flex flex-wrap gap-2 mt-2">
              {user?.hasPassword && (
                <span className="rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[11px] font-medium text-indigo-600 dark:text-indigo-300">
                  Email &amp; Password
                </span>
              )}
              {user?.hasGoogle && (
                <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-300">
                  Google Connected
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/debugger')}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
        >
          <Code2 className="w-4 h-4" />
          Open AI Debugger
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div role="status" className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* User Statistics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Code Reviews', value: stats.totalAnalyses ?? 0, icon: History, color: 'text-indigo-500' },
          { label: 'Screenshot Audits', value: stats.imageAnalyses ?? 0, icon: Camera, color: 'text-cyan-500' },
          { label: 'Saved Snippets', value: stats.savedSnippets ?? 0, icon: Bookmark, color: 'text-violet-500' },
          {
            label: 'Avg Security Score',
            value: stats.avgSecurityScore != null ? `${stats.avgSecurityScore}/100` : '—',
            icon: ShieldCheck,
            color: 'text-emerald-500',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-[#0d1424]/85 p-4"
            >
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>{card.label}</span>
                <Icon className={`w-4 h-4 ${card.color}`} />
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2">{card.value}</p>
            </div>
          );
        })}
      </div>

      {/* Dashboard Tabs */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-[#0d1424]/85 overflow-hidden">
        <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0f1623] px-4 py-2.5">
          {[
            { id: 'history', label: `Analysis History (${data?.history?.length || 0})`, icon: History },
            { id: 'saved', label: `Saved Code (${data?.savedCode?.length || 0})`, icon: Bookmark },
            { id: 'chats', label: `AI Conversations (${data?.conversations?.length || 0})`, icon: Bot },
            { id: 'profile', label: 'Manage Profile', icon: UserIcon },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-5">
          {activeTab === 'history' && (
            <div className="space-y-3">
              {data?.history?.length > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 px-3 py-1.5 text-xs font-medium text-red-600 dark:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear All History
                  </button>
                </div>
              )}

              {!data?.history?.length ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
                  No analyses saved yet. Run a review in AI Debugger while signed in to track it here.
                </p>
              ) : (
                data.history.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090e1a] p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-indigo-500/15 px-2 py-0.5 text-[11px] font-semibold uppercase text-indigo-600 dark:text-indigo-300">
                          {item.language}
                        </span>
                        <span className="rounded bg-slate-200 dark:bg-slate-800 px-2 py-0.5 text-[11px] uppercase text-slate-600 dark:text-slate-300">
                          {item.mode}
                        </span>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                          {item.title}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {item.error_count} error(s) • {item.warning_count} warning(s)
                        {item.security_score != null ? ` • Security ${item.security_score}/100` : ''}
                        {' • '}
                        {new Date(item.created_at).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenHistory(item.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/35 bg-indigo-500/10 hover:bg-indigo-500/20 px-3 py-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-300 cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteHistory(item.id)}
                        aria-label="Delete history item"
                        className="rounded-lg border border-red-500/30 p-1.5 text-red-500 hover:bg-red-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'saved' && (
            <div className="space-y-3">
              {!data?.savedCode?.length ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
                  No saved snippets yet. Click &ldquo;Save&rdquo; in the AI Debugger toolbar to bookmark code here.
                </p>
              ) : (
                data.savedCode.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090e1a] p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-cyan-500/15 px-2 py-0.5 text-[11px] font-semibold uppercase text-cyan-700 dark:text-cyan-300">
                          {item.language}
                        </span>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                          {item.title}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono truncate max-w-xl">
                        {item.code.split(/\r?\n/)[0]}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          navigate('/debugger', {
                            state: { code: item.code, language: item.language, title: item.title },
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Load in Editor
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSnippet(item.id)}
                        aria-label="Delete saved snippet"
                        className="rounded-lg border border-red-500/30 p-1.5 text-red-500 hover:bg-red-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'chats' && (
            <div className="space-y-3">
              {!data?.conversations?.length ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
                  No AI conversations yet. Ask a question in the AI Assistant!
                </p>
              ) : (
                data.conversations.map((conv) => (
                  <div
                    key={conv.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090e1a] p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        {conv.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {conv.language} • {conv.message_count} messages • {new Date(conv.updated_at).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          navigate('/assistant', { state: { conversationId: conv.id } })
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                      >
                        Resume Chat
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteConversation(conv.id)}
                        aria-label="Delete conversation"
                        className="rounded-lg border border-red-500/30 p-1.5 text-red-500 hover:bg-red-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="max-w-lg space-y-4">
              <div>
                <label htmlFor="profile-name" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Full Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090e1a] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="profile-avatar" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Profile Picture URL (Optional)
                </label>
                <input
                  id="profile-avatar"
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://example.com/avatar.png"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090e1a] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
              >
                {savingProfile && <Loader2 className="w-4 h-4 animate-spin" />}
                Save Profile
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
