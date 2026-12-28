import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Search,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { deleteAnalysisRecord } from '../lib/firestoreService';
import type { AppRoute, SavedAnalysis } from '../types';

interface HistoryPageProps {
  onNavigate: (route: AppRoute) => void;
  analyses: SavedAnalysis[];
  loadingAnalyses: boolean;
  onRefresh: () => void;
}

export function HistoryPage({
  onNavigate,
  analyses,
  loadingAnalyses,
  onRefresh,
}: HistoryPageProps) {
  const { user } = useAuth();
  const [queryText, setQueryText] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'REAL' | 'FAKE'>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return analyses.filter((item) => {
      if (filter !== 'ALL' && item.prediction !== filter) return false;
      if (!q) return true;
      return (
        item.headline.toLowerCase().includes(q) ||
        item.contentSnippet.toLowerCase().includes(q) ||
        item.topKeywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [analyses, queryText, filter]);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    setError(null);
    try {
      await deleteAnalysisRecord(id);
      if (expandedId === id) setExpandedId(null);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete record.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="bg-[#F4F7FB] min-h-[calc(100vh-4rem)] py-10 sm:py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-[#0284C7] mb-1.5">Saved Verification Log</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1F3A] tracking-tight">
              Analysis History
            </h1>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('analyze')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SearchCheck className="w-4 h-4" />
            New Analysis
          </button>
        </div>

        {!user ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <h2 className="font-display text-xl font-bold text-[#0B1F3A] mb-2">
              Sign in to view your saved history
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
              Your analyzed headlines, confidence scores, and keyword explanations are stored
              privately in your account.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="px-6 py-2.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Sign In
            </button>
          </div>
        ) : (
          <>
            {/* Search and Filter controls */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  placeholder="Search headline, snippet, or keyword..."
                  className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-300 bg-[#F8FAFD] text-sm text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
                />
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
                {(['ALL', 'REAL', 'FAKE'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilter(tab)}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      filter === tab
                        ? 'bg-white text-[#0B1F3A] shadow-sm'
                        : 'text-slate-600 hover:text-[#0B1F3A]'
                    }`}
                  >
                    {tab === 'ALL' ? 'All Records' : tab}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {loadingAnalyses ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-20 rounded-xl bg-white border border-slate-200 animate-pulse" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                <p className="text-sm text-slate-600 mb-4">
                  {analyses.length === 0
                    ? 'You have not saved any article analyses yet.'
                    : 'No records match your current search or filter.'}
                </p>
                {analyses.length === 0 && (
                  <button
                    type="button"
                    onClick={() => onNavigate('analyze')}
                    className="px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#132E54] cursor-pointer"
                  >
                    Analyze First Article
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {filtered.map((item) => {
                  const isOpen = expandedId === item.id;
                  const isFake = item.prediction === 'FAKE';
                  return (
                    <div
                      key={item.id}
                      className="bg-white rounded-xl border border-slate-200 overflow-hidden"
                    >
                      <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <button
                          type="button"
                          onClick={() => setExpandedId(isOpen ? null : item.id)}
                          className="flex-1 text-left cursor-pointer"
                        >
                          <div className="flex flex-wrap items-center gap-2 text-xs mb-1">
                            <span
                              className={`inline-flex items-center gap-1 font-bold ${
                                isFake ? 'text-red-700' : 'text-emerald-700'
                              }`}
                            >
                              {isFake ? (
                                <ShieldAlert className="w-3.5 h-3.5" />
                              ) : (
                                <ShieldCheck className="w-3.5 h-3.5" />
                              )}
                              {item.prediction}
                            </span>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span className="font-mono text-slate-700 tabular-nums">
                              {item.confidence.toFixed(1)}% confidence
                            </span>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span className="text-slate-500">{item.riskLevel} risk</span>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span className="text-slate-500 tabular-nums">
                              {item.createdAt
                                ? item.createdAt.toLocaleString('en-US', {
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : 'Just now'}
                            </span>
                          </div>
                          <p className="font-display font-semibold text-[#0B1F3A] text-sm sm:text-base line-clamp-1">
                            {item.headline}
                          </p>
                        </button>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setExpandedId(isOpen ? null : item.id)}
                            aria-label="Toggle details"
                            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#0B1F3A] transition-colors cursor-pointer"
                          >
                            {isOpen ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            disabled={deletingId === item.id}
                            aria-label="Delete record"
                            className="p-2 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer disabled:opacity-40"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {isOpen && (
                        <div className="px-5 pb-5 pt-3 border-t border-slate-100 bg-[#F8FAFD] space-y-4 text-sm">
                          <div>
                            <h4 className="text-xs font-semibold text-slate-500 mb-1">
                              Submitted Excerpt
                            </h4>
                            <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                              {item.contentSnippet}
                            </p>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <h4 className="text-xs font-semibold text-slate-500 mb-1">
                                Analysis Summary
                              </h4>
                              <p className="text-slate-600 text-xs leading-relaxed">
                                {item.summary}
                              </p>
                            </div>
                            <div>
                              <h4 className="text-xs font-semibold text-slate-500 mb-1">
                                Model Explanation
                              </h4>
                              <p className="text-slate-600 text-xs leading-relaxed">
                                {item.explanation}
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-2 border-t border-slate-200/70">
                            <span>
                              Top keywords:{' '}
                              <span className="font-mono text-[#0B1F3A]">
                                {item.topKeywords.join(', ') || 'None'}
                              </span>
                            </span>
                            <span className="font-mono tabular-nums">
                              Margin: {item.svmMargin >= 0 ? '+' : ''}
                              {item.svmMargin.toFixed(4)} · Propagation: {item.propagationScore}
                              /100
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
