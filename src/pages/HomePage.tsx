import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Eraser,
  ExternalLink,
  HelpCircle,
  History,
  Link2,
  Loader2,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { LiveReachGraph } from '../components/LiveReachGraph';
import { VerificationBreakdown } from '../components/VerificationBreakdown';
import { useAuth } from '../context/AuthContext';
import { saveAnalysisRecord } from '../lib/firestoreService';
import type {
  AppRoute,
  GlobalVerificationResult,
  ModelMetrics,
  PredictionResult,
  SavedAnalysis,
} from '../types';

interface HomePageProps {
  onNavigate: (route: AppRoute, sectionId?: string) => void;
  metrics: ModelMetrics | null;
  analyses: SavedAnalysis[];
  onAnalysisSaved: () => void;
  onOpenFullAnalysis?: (text: string, result: PredictionResult) => void;
}

const QUICK_REAL =
  'Researchers at Stanford University reported Tuesday that improved sodium-ion batteries maintained 89 percent storage capacity after 3,000 laboratory cycles, according to preliminary findings published in a peer-reviewed journal.';

const QUICK_FAKE =
  'BREAKING BOMBSHELL! Doctors are furious after a secret leaked memo exposed that drinking salty vinegar cures all chronic diseases overnight! Share urgently before this post is deleted!';

const QUICK_LAPTOPS =
  'Government announces free laptops for every student.';

export function HomePage({
  onNavigate,
  metrics,
  analyses,
  onAnalysisSaved,
  onOpenFullAnalysis,
}: HomePageProps) {
  const { user } = useAuth();
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verification, setVerification] = useState<GlobalVerificationResult | null>(null);
  const [saved, setSaved] = useState(false);

  const handleAnalyze = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = text.trim();
    if (trimmed.length < 10) {
      setError('Please enter at least 10 characters of a headline or news claim to verify.');
      return;
    }

    setError(null);
    setVerification(null);
    setSaved(false);
    setLoading(true);

    try {
      const res = await fetch('/api/verify-global', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          headline: trimmed.split(/[.!?\n]/)[0]?.slice(0, 180) || trimmed.slice(0, 180),
          articleText: trimmed,
          useWebEvidence: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not verify news against live sources.');

      const verified = data as GlobalVerificationResult;
      setVerification(verified);

      let autoSave = true;
      try {
        autoSave = localStorage.getItem('mp_autosave') !== 'false';
      } catch {
        autoSave = true;
      }

      if (user?.emailVerified && autoSave) {
        try {
          await saveAnalysisRecord(trimmed, verified.mlResult);
          setSaved(true);
          onAnalysisSaved();
        } catch (saveErr) {
          console.error('Could not save analysis:', saveErr);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach verification server.');
    } finally {
      setLoading(false);
    }
  };

  const fakeCount = analyses.filter((a) => a.prediction === 'FAKE').length;
  const realCount = analyses.filter((a) => a.prediction === 'REAL').length;
  const verdict = verification?.finalVerdict;
  const isFake = verdict === 'FAKE';
  const isReal = verdict === 'REAL';

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      {/* Focused Hero + Instant Analyzer */}
      <section className="bg-white rounded-2xl border border-indigo-100/90 overflow-hidden shadow-lg shadow-indigo-950/[0.06]">
        <div className="mp-hero-gradient px-6 py-7 sm:px-8 sm:py-8 text-white relative overflow-hidden">
          <div className="pointer-events-none absolute -right-16 -top-16 w-64 h-64 rounded-full bg-cyan-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -left-10 -bottom-20 w-56 h-56 rounded-full bg-violet-500/25 blur-3xl" />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-cyan-300 mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Fact &amp; Spread Intelligence</span>
              </div>
              <h1
                className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white mb-2"
                style={{ textWrap: 'balance' }}
              >
                Check if a news article is{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-sky-200 to-violet-300">
                  real or fake
                </span>
              </h1>
              <p className="text-sm sm:text-base text-slate-300 max-w-2xl">
                Paste any headline or news excerpt below for instant NLP &amp; Linear SVM
                verification plus live second-by-second spread projection.
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8">
        <form onSubmit={handleAnalyze} className="space-y-4">
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError(null);
            }}
            rows={5}
            maxLength={15000}
            placeholder="Paste your news article or headline here..."
            aria-label="News article or headline"
            className="w-full rounded-xl border border-slate-300 bg-[#F8FAFD] px-4 py-3.5 text-sm sm:text-base text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0284C7] focus:border-[#0284C7] resize-y"
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500">Try sample:</span>
              <button
                type="button"
                onClick={() => {
                  setText(QUICK_REAL);
                  setError(null);
                }}
                className="px-2.5 py-1 rounded-md border border-slate-200 text-slate-700 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-800 transition-colors cursor-pointer"
              >
                Real News
              </button>
              <button
                type="button"
                onClick={() => {
                  setText(QUICK_FAKE);
                  setError(null);
                }}
                className="px-2.5 py-1 rounded-md border border-slate-200 text-slate-700 hover:bg-red-50 hover:border-red-200 hover:text-red-800 transition-colors cursor-pointer"
              >
                Fake News
              </button>
              <button
                type="button"
                onClick={() => {
                  setText(QUICK_LAPTOPS);
                  setError(null);
                }}
                className="px-2.5 py-1 rounded-md border border-indigo-200 bg-indigo-50/60 text-indigo-800 hover:bg-indigo-100 transition-colors cursor-pointer"
              >
                Free Laptops Claim
              </button>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {text && (
                <button
                  type="button"
                  onClick={() => {
                    setText('');
                    setVerification(null);
                    setError(null);
                    setSaved(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Eraser className="w-4 h-4" />
                  Clear
                </button>
              )}
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl mp-cta-gradient text-white text-sm font-semibold transition-all cursor-pointer disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Checking Sources...
                  </>
                ) : (
                  <>
                    <SearchCheck className="w-4 h-4" />
                    Verify News
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 flex items-center gap-2.5 text-sm text-red-800"
          >
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Live Multi-Source Verification Result */}
        {verification && !loading && (
          <div
            className={`mt-6 rounded-xl border p-5 sm:p-6 space-y-4 ${
              isFake
                ? 'bg-rose-50/80 border-rose-200'
                : isReal
                  ? 'bg-emerald-50/80 border-emerald-200'
                  : 'bg-amber-50/80 border-amber-200'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
                    isFake
                      ? 'bg-rose-600 text-white'
                      : isReal
                        ? 'bg-emerald-600 text-white'
                        : 'bg-amber-500 text-white'
                  }`}
                >
                  {isFake ? (
                    <ShieldAlert className="w-5 h-5" />
                  ) : isReal ? (
                    <ShieldCheck className="w-5 h-5" />
                  ) : (
                    <HelpCircle className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Live Source Check{verification.evidence.providerLabel ? ` · ${verification.evidence.providerLabel}` : ''}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 mt-0.5">
                    <span
                      className={`font-display text-2xl font-extrabold ${
                        isFake
                          ? 'text-rose-800'
                          : isReal
                            ? 'text-emerald-800'
                            : 'text-amber-800'
                      }`}
                    >
                      {verification.verdictLabel ||
                        (isReal
                          ? 'Likely Real'
                          : isFake
                            ? 'Potentially Fake'
                            : 'Unverified')}
                    </span>
                    {typeof verification.finalConfidence === 'number' && (
                      <span className="font-mono text-sm font-bold px-2.5 py-0.5 rounded-lg bg-white/90 border border-black/10 text-[#0B1633] tabular-nums">
                        Confidence: {Math.round(verification.finalConfidence)}%
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-800 mt-1.5 leading-relaxed">
                    <strong>Reason:</strong>{' '}
                    {verification.verdictReason || verification.evidence.summary}
                  </p>
                  {verification.evidence.timeframeChecked && (
                    <p className="text-[11px] text-slate-600 mt-1">
                      Timeframe checked: <strong>{verification.evidence.timeframeChecked}</strong>
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* 6-Source Comparison Table + SVM / Logistic Regression / Random Forest Ensemble */}
            <VerificationBreakdown
              sourceComparison={verification.sourceComparison}
              modelEnsemble={verification.modelEnsemble}
            />

            {/* Live Evidence Sources Found */}
            {verification.evidence.sources.length > 0 && (
              <div className="pt-3 border-t border-black/10 space-y-2">
                <p className="text-xs font-bold text-[#0B1633]">
                  Live News &amp; Fact-Check Sources Checked ({verification.evidence.sources.length}):
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {verification.evidence.sources.slice(0, 6).map((src, idx) => (
                    <a
                      key={`${src.url}-${idx}`}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-start justify-between gap-2 rounded-lg bg-white/90 hover:bg-white border border-black/10 px-3 py-2 text-xs transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#0B1633] truncate">{src.title}</p>
                        {src.snippet && (
                          <p className="text-[11px] text-slate-500 mt-0.5 truncate">{src.snippet}</p>
                        )}
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Separate ML Writing-Style Signal */}
            <div className="pt-3 border-t border-black/10 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="text-slate-700">
                <span className="font-semibold text-[#0B1633]">Writing-style ML signal (separate from fact check):</span>{' '}
                {verification.mlResult.prediction} ({verification.mlResult.confidence.toFixed(1)}% ·{' '}
                {verification.mlResult.riskLevel} linguistic risk)
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {saved && (
                  <span className="inline-flex items-center gap-1 text-emerald-800 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Saved
                  </span>
                )}
                <div className="inline-flex items-center gap-1.5">
                  <span className="text-slate-500">Live check:</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('social-instagram')}
                    className="font-semibold text-rose-700 hover:underline cursor-pointer"
                  >
                    Instagram
                  </button>
                  <span className="text-slate-300">·</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('social-facebook')}
                    className="font-semibold text-sky-700 hover:underline cursor-pointer"
                  >
                    Facebook
                  </button>
                  <span className="text-slate-300">·</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('social-x')}
                    className="font-semibold text-indigo-700 hover:underline cursor-pointer"
                  >
                    X
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onOpenFullAnalysis
                      ? onOpenFullAnalysis(text.trim(), verification.mlResult)
                      : onNavigate('analyze')
                  }
                  className="font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer"
                >
                  Open full report →
                </button>
              </div>
            </div>
          </div>
        )}
        </div>
      </section>

      {/* Second-by-Second News Reach Graph — only runs after the user verifies news */}
      <section>
        {verification ? (
          <LiveReachGraph
            title={verification.mlResult.headline}
            prediction={verification.finalVerdict}
            propagationScore={verification.mlResult.propagationScore}
            autoPlay
          />
        ) : (
          <div className="bg-white rounded-2xl border border-dashed border-indigo-200 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-50 to-cyan-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-[#0B1633]">
                  Second-by-Second Reach Graph
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-xl">
                  Enter a news headline or claim above and click <strong>Verify News</strong> to
                  check Google News &amp; Bing News first and generate its reach timeline. Nothing
                  animates until you verify a headline.
                </p>
              </div>
            </div>
            <span className="text-[11px] font-semibold text-indigo-600 bg-indigo-50 border border-indigo-100 px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 self-start sm:self-center">
              Waiting for headline
            </span>
          </div>
        )}
      </section>

      {/* Color-Coded 4-Metric Snapshot */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-cyan-200/70 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
          <div className="h-1 bg-gradient-to-r from-cyan-500 to-indigo-500" />
          <div className="p-5 flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-slate-500">SVM Accuracy</p>
              <p className="font-display text-2xl font-extrabold text-cyan-700 tabular-nums mt-1">
                {metrics ? `${metrics.accuracy.toFixed(1)}%` : '—'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-violet-200/70 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
          <div className="h-1 bg-gradient-to-r from-indigo-500 to-violet-500" />
          <div className="p-5 flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-slate-500">Saved Analyses</p>
              <p className="font-display text-2xl font-extrabold text-violet-700 tabular-nums mt-1">
                {user ? analyses.length : '—'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
              <History className="w-5 h-5" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-rose-200/70 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
          <div className="h-1 bg-gradient-to-r from-rose-500 to-orange-400" />
          <div className="p-5 flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-slate-500">Fake Flagged</p>
              <p className="font-display text-2xl font-extrabold text-rose-600 tabular-nums mt-1">
                {user ? fakeCount : '—'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-emerald-200/70 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
          <div className="h-1 bg-gradient-to-r from-emerald-500 to-teal-400" />
          <div className="p-5 flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-slate-500">Real Identified</p>
              <p className="font-display text-2xl font-extrabold text-emerald-600 tabular-nums mt-1">
                {user ? realCount : '—'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
        </div>
      </section>

      {/* Three Clear Color-Accented Next Actions */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('url-verify')}
          className="text-left bg-white rounded-xl border border-cyan-100 hover:border-cyan-400/70 hover:shadow-md hover:shadow-cyan-500/10 p-5 transition-all group cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-sky-500 text-white flex items-center justify-center shadow-sm">
              <Link2 className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-cyan-600 group-hover:translate-x-0.5 transition-all" />
          </div>
          <h2 className="font-display font-bold text-[#0B1633] text-base mb-1">
            URL Verification
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Inspect a news link for HTTPS, suspicious domain signals, and headline risk.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="text-left bg-white rounded-xl border border-indigo-100 hover:border-indigo-400/70 hover:shadow-md hover:shadow-indigo-500/10 p-5 transition-all group cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-500 text-white flex items-center justify-center shadow-sm">
              <BarChart3 className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all" />
          </div>
          <h2 className="font-display font-bold text-[#0B1633] text-base mb-1">
            Analytics Dashboard
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            View Fake vs Real charts, risk distributions, trends, and global reach radar.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('history')}
          className="text-left bg-white rounded-xl border border-violet-100 hover:border-violet-400/70 hover:shadow-md hover:shadow-violet-500/10 p-5 transition-all group cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-500 text-white flex items-center justify-center shadow-sm">
              <History className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-violet-600 group-hover:translate-x-0.5 transition-all" />
          </div>
          <h2 className="font-display font-bold text-[#0B1633] text-base mb-1">
            Analysis History
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Search, review, and export your previous verification records anytime.
          </p>
        </button>
      </section>
    </div>
  );
}
