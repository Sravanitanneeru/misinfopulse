import { useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import type { ModelMetrics, SourceCredibilityResult } from '../types';

export function SourceVerificationPage({ metrics }: { metrics: ModelMetrics | null }) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SourceCredibilityResult | null>(null);

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim().length < 3) {
      setError('Enter a publisher name, domain, or article URL.');
      return;
    }
    setError(null);
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch('/api/verify-source', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: input.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not assess source.');
      setResult(data as SourceCredibilityResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach source verification API.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div>
        <p className="text-xs font-semibold text-[#0284C7] mb-1">
          Transparent Editorial Assessment
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
          Source Verification
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          Inspect a website, publisher, or domain using transparent references and fact-checking
          records. Unfamiliar or smaller publishers are never automatically labeled fake.
        </p>
      </div>

      <form
        onSubmit={handleCheck}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row gap-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g., Reuters, nature.com, or https://example.org"
          className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 bg-[#F8FAFD] text-sm text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#132E54] text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
          Check Source
        </button>
      </form>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 flex items-center gap-2 text-sm text-red-800">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <p className="text-xs text-slate-500">
                Source Record · {result.status === 'live' ? 'Live Search Grounded' : 'Local Check'}
              </p>
              <h2 className="font-display text-2xl font-bold text-[#0B1F3A] mt-0.5">
                {result.publisher}
              </h2>
            </div>
            <span className="font-semibold text-sm text-[#0284C7]">
              {result.verificationStatus}
            </span>
          </div>

          <p className="text-sm text-slate-700 leading-relaxed">{result.assessmentSummary}</p>

          {result.criteriaNotes.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-500 mb-2">
                Transparent Criteria Observations
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
                {result.criteriaNotes.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </div>
          )}

          {result.relatedSources.length > 0 && (
            <div className="pt-3 border-t border-slate-200">
              <h3 className="text-xs font-semibold text-slate-500 mb-2">
                Retrieved References & Independent Links
              </h3>
              <div className="space-y-2">
                {result.relatedSources.map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-lg border border-slate-200 bg-[#F8FAFD] hover:bg-sky-50 text-xs transition-colors"
                  >
                    <span className="font-medium text-[#0B1F3A] truncate">{src.title}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Learned SVM Attribution Cues */}
      {metrics && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h3 className="font-display font-bold text-emerald-800 mb-3 text-sm">
              Learned Credible Attribution Cues (SVM)
            </h3>
            <ul className="divide-y divide-slate-100 text-xs">
              {metrics.topRealTerms.map((t) => (
                <li key={t.term} className="py-2 flex items-center justify-between">
                  <span className="font-medium text-slate-700">{t.term}</span>
                  <span className="font-mono text-emerald-700 tabular-nums">
                    {t.weight.toFixed(3)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h3 className="font-display font-bold text-red-800 mb-3 text-sm">
              Learned Sensational / Unverified Cues (SVM)
            </h3>
            <ul className="divide-y divide-slate-100 text-xs">
              {metrics.topFakeTerms.map((t) => (
                <li key={t.term} className="py-2 flex items-center justify-between">
                  <span className="font-medium text-slate-700">{t.term}</span>
                  <span className="font-mono text-red-700 tabular-nums">
                    +{t.weight.toFixed(3)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
