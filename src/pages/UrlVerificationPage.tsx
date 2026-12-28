import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Globe,
  Link2,
  Loader2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { saveAnalysisRecord } from '../lib/firestoreService';
import type { AppRoute, PredictionResult, UrlVerificationResult } from '../types';

interface UrlVerificationPageProps {
  onNavigate: (route: AppRoute) => void;
  onAnalysisSaved: () => void;
  onOpenFullAnalysis?: (text: string, result: PredictionResult) => void;
}

const SAMPLE_URLS = [
  {
    label: 'Credible science domain example',
    url: 'https://news.stanford.edu/stories/2025/sodium-ion-battery-grid-storage-study',
  },
  {
    label: 'Suspicious clickbait URL example',
    url: 'http://shocking-breaking-health-secret-999.xyz/miracle-cure-exposed-leaked-memo',
  },
];

export function UrlVerificationPage({
  onNavigate,
  onAnalysisSaved,
  onOpenFullAnalysis,
}: UrlVerificationPageProps) {
  const { user } = useAuth();
  const [urlInput, setUrlInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<UrlVerificationResult | null>(null);
  const [saved, setSaved] = useState(false);

  const handleVerify = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleaned = urlInput.trim();
    if (!cleaned) {
      setError('Please enter a news article URL to verify.');
      return;
    }

    setError(null);
    setResult(null);
    setSaved(false);
    setLoading(true);

    try {
      const res = await fetch('/api/verify-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: cleaned }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not verify URL.');
      const payload = data as UrlVerificationResult;
      setResult(payload);

      if (user?.emailVerified) {
        try {
          await saveAnalysisRecord(
            `${payload.url}\n${payload.extractedTitle}\n${payload.extractedExcerpt}`,
            payload.analysis
          );
          setSaved(true);
          onAnalysisSaved();
        } catch (saveErr) {
          console.error('Could not save URL verification:', saveErr);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error verifying URL.');
    } finally {
      setLoading(false);
    }
  };

  const isFake = result?.analysis.prediction === 'FAKE';

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-6">
      <div>
        <p className="text-xs font-semibold text-[#0284C7] mb-1.5">Domain & Link Screening</p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight mb-2">
          URL Verification
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
          Enter a news article URL to evaluate transport security, domain risk indicators, headline
          path signals, and extracted content through the TF-IDF + Linear SVM classifier.
        </p>
      </div>

      <form
        onSubmit={handleVerify}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
      >
        <label htmlFor="url-input" className="block text-sm font-semibold text-[#0B1F3A]">
          Article URL
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Link2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="url-input"
              type="text"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                if (error) setError(null);
              }}
              placeholder="https://example.org/news/article-headline"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-[#F8FAFD] text-sm text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#132E54] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Inspecting...
              </>
            ) : (
              <>
                Verify URL
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>

        <div className="pt-2 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500">Test examples:</span>
          {SAMPLE_URLS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setUrlInput(item.url);
                setError(null);
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-[#F8FAFD] hover:border-[#0284C7]/40 hover:bg-sky-50 text-slate-700 font-medium transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-start gap-2.5 text-sm text-red-800"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {result && !loading && (
        <div className="space-y-5">
          {/* Domain & Verdict Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div
              className={`lg:col-span-7 rounded-2xl border p-6 ${
                isFake
                  ? 'bg-red-50/70 border-red-200'
                  : 'bg-emerald-50/70 border-emerald-200'
              }`}
            >
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                      isFake ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {isFake ? (
                      <ShieldAlert className="w-5 h-5" />
                    ) : (
                      <ShieldCheck className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-600">Content Verdict</p>
                    <h2
                      className={`font-display text-2xl font-bold ${
                        isFake ? 'text-red-800' : 'text-emerald-800'
                      }`}
                    >
                      {result.analysis.prediction}
                    </h2>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-600">Confidence</p>
                  <p
                    className={`font-mono text-2xl font-bold tabular-nums ${
                      isFake ? 'text-red-700' : 'text-emerald-700'
                    }`}
                  >
                    {result.analysis.confidence.toFixed(1)}%
                  </p>
                </div>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed mb-3">
                {result.analysis.summary}
              </p>
              <p className="text-xs text-slate-600">
                {result.fetchNote}
                {saved && ' Saved to your Analysis History.'}
              </p>
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-[#0B1F3A] text-sm">
                  Domain Health Indicators
                </h3>
                <span className="font-mono text-lg font-bold text-[#0284C7] tabular-nums">
                  {result.domainScore}/100
                </span>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                  <span className="inline-flex items-center gap-1.5 text-slate-600">
                    <Globe className="w-3.5 h-3.5" /> Hostname
                  </span>
                  <span className="font-mono text-[#0B1F3A] truncate max-w-[180px]">
                    {result.hostname}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                  <span className="inline-flex items-center gap-1.5 text-slate-600">
                    {result.isHttps ? (
                      <Lock className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Unlock className="w-3.5 h-3.5 text-red-600" />
                    )}
                    HTTPS Transport
                  </span>
                  <span
                    className={`font-semibold ${
                      result.isHttps ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {result.isHttps ? 'Encrypted' : 'Unencrypted'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-600">Suspicious TLD</span>
                  <span
                    className={`font-semibold ${
                      result.signals.hasSuspiciousTld ? 'text-red-700' : 'text-emerald-700'
                    }`}
                  >
                    {result.signals.hasSuspiciousTld ? 'Flagged' : 'Clear'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-600">Clickbait URL Slug</span>
                  <span
                    className={`font-semibold ${
                      result.signals.hasClickbaitSlug ? 'text-red-700' : 'text-emerald-700'
                    }`}
                  >
                    {result.signals.hasClickbaitSlug ? 'Detected' : 'None'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-slate-600">Numeric/Hyphen Spam Pattern</span>
                  <span
                    className={`font-semibold ${
                      result.signals.hasNumericSpamHost ? 'text-amber-700' : 'text-emerald-700'
                    }`}
                  >
                    {result.signals.hasNumericSpamHost ? 'Warning' : 'Clear'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
            <h3 className="font-display font-bold text-[#0B1F3A] text-base">
              Extracted Text & Reasoning
            </h3>
            <p className="text-sm font-semibold text-[#0B1F3A]">{result.extractedTitle}</p>
            <p className="text-sm text-slate-600 leading-relaxed">{result.analysis.explanation}</p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() =>
                  onOpenFullAnalysis
                    ? onOpenFullAnalysis(
                        `${result.extractedTitle}\n\n${result.extractedExcerpt}`.trim(),
                        result.analysis
                      )
                    : onNavigate('analyze')
                }
                className="text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer"
              >
                Open full text in News Analysis workbench →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
