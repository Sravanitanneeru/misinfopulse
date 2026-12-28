import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Eraser,
  ExternalLink,
  HelpCircle,
  Loader2,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { LiveReachGraph } from '../components/LiveReachGraph';
import { VerificationBreakdown } from '../components/VerificationBreakdown';
import { useAuth } from '../context/AuthContext';
import { saveAnalysisRecord } from '../lib/firestoreService';
import { downloadVerificationPdf } from '../utils/pdfReport';
import type { GlobalVerificationResult, PredictionResult, SampleHeadline } from '../types';

interface NewsVerificationPageProps {
  onAnalysisSaved: () => void;
  initialDraft?: { text: string; result?: PredictionResult | null } | null;
  onDraftConsumed?: () => void;
}

export function NewsVerificationPage({
  onAnalysisSaved,
  initialDraft,
  onDraftConsumed,
}: NewsVerificationPageProps) {
  const { user } = useAuth();
  const [headline, setHeadline] = useState('');
  const [articleText, setArticleText] = useState('');
  const [url, setUrl] = useState('');
  const [useWebEvidence, setUseWebEvidence] = useState(true);
  const [samples, setSamples] = useState<SampleHeadline[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GlobalVerificationResult | null>(null);
  const [saved, setSaved] = useState(false);
  const [showPipeline, setShowPipeline] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/samples')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.samples)) setSamples(data.samples);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (initialDraft?.text) {
      setArticleText(initialDraft.text);
      if (initialDraft.result?.headline) {
        setHeadline(initialDraft.result.headline);
      }
      onDraftConsumed?.();
    }
  }, [initialDraft, onDraftConsumed]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const combined = [headline.trim(), articleText.trim()].filter(Boolean).join('. ');
    if (combined.length < 15 && !url.trim()) {
      setError('Please enter a headline, article text (15+ characters), or a valid news URL.');
      return;
    }

    setError(null);
    setResult(null);
    setSaved(false);
    setLoading(true);

    try {
      const res = await fetch('/api/verify-global', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          headline: headline.trim(),
          articleText: articleText.trim(),
          url: url.trim(),
          useWebEvidence,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Verification failed.');

      const payload = data as GlobalVerificationResult;
      setResult(payload);

      let autoSave = true;
      try {
        autoSave = localStorage.getItem('mp_autosave') !== 'false';
      } catch {
        autoSave = true;
      }

      if (user?.emailVerified && autoSave) {
        try {
          await saveAnalysisRecord(combined || url.trim(), payload.mlResult);
          setSaved(true);
          onAnalysisSaved();
        } catch (saveErr) {
          console.error('Could not save verification record:', saveErr);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach verification backend.');
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setHeadline('');
    setArticleText('');
    setUrl('');
    setResult(null);
    setError(null);
    setSaved(false);
    setShowPipeline(false);
  };

  const verdict = result?.finalVerdict;
  const verdictClasses =
    verdict === 'FAKE'
      ? 'bg-red-50/80 border-red-200 text-red-800'
      : verdict === 'REAL'
        ? 'bg-emerald-50/80 border-emerald-200 text-emerald-800'
        : 'bg-amber-50/80 border-amber-200 text-amber-900';

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div>
        <p className="text-xs font-semibold text-[#0284C7] mb-1">
          Global News Verification Engine
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
          News Verification
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-3xl">
          Combines NLP preprocessing, TF-IDF + Linear SVM modeling, 8-sector classification, and
          live web evidence retrieval via Google Search grounding.
        </p>
      </div>

      {/* Input Workbench */}
      <form
        onSubmit={handleVerify}
        className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 shadow-sm space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#0B1F3A] mb-1.5">
              News Headline (Optional)
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="Enter headline..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-[#F8FAFD] text-sm text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B1F3A] mb-1.5">
              Article URL (Optional)
            </label>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.org/news/story"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-[#F8FAFD] text-sm text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#0B1F3A] mb-1.5">
            Complete News Article / Claim Text
          </label>
          <textarea
            value={articleText}
            onChange={(e) => setArticleText(e.target.value)}
            rows={5}
            maxLength={15000}
            placeholder="Paste your news article or headline here..."
            className="w-full rounded-xl border border-slate-300 bg-[#F8FAFD] px-4 py-3 text-sm text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0284C7] resize-y"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={useWebEvidence}
              onChange={(e) => setUseWebEvidence(e.target.checked)}
              className="rounded border-slate-300 text-[#0284C7] focus:ring-[#0284C7]"
            />
            Search accessible news websites & fact-check sources (Google Search grounding)
          </label>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
            >
              <Eraser className="w-4 h-4" />
              Clear
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#132E54] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Verifying...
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

        {samples.length > 0 && (
          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500">Test samples:</span>
            {samples.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setHeadline(s.label);
                  setArticleText(s.text);
                  setError(null);
                }}
                className="px-2.5 py-1 rounded-md border border-slate-200 bg-[#F8FAFD] hover:border-[#0284C7]/40 hover:bg-sky-50 text-slate-700 cursor-pointer"
              >
                {s.label}
              </button>
            ))}
          </div>
        )}
      </form>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-center gap-2.5 text-sm text-red-800"
        >
          <AlertCircle className="w-5 h-5 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#0284C7] mx-auto mb-3" />
          <p className="font-display font-semibold text-[#0B1F3A]">
            Running 8-Step Verification Pipeline
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Extracting claims, checking trusted sources, classifying sector, and scoring TF-IDF +
            SVM margin...
          </p>
        </div>
      )}

      {result && !loading && (
        <div className="space-y-5">
          {/* Main Verdict Card */}
          <div className={`rounded-2xl border p-6 sm:p-7 ${verdictClasses}`}>
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
              <div className="flex items-start gap-4">
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 text-white ${
                    verdict === 'FAKE'
                      ? 'bg-red-600'
                      : verdict === 'REAL'
                        ? 'bg-emerald-600'
                        : 'bg-amber-600'
                  }`}
                >
                  {verdict === 'FAKE' ? (
                    <ShieldAlert className="w-6 h-6" />
                  ) : verdict === 'REAL' ? (
                    <ShieldCheck className="w-6 h-6" />
                  ) : (
                    <HelpCircle className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold opacity-80">
                    Final Classification · Sector: {result.sector.sector} (
                    {result.sector.confidence}% match)
                  </p>
                  <div className="flex flex-wrap items-center gap-3 mt-0.5">
                    <h2 className="font-display text-3xl font-bold">
                      {result.verdictLabel || result.finalVerdict}
                    </h2>
                    {typeof result.finalConfidence === 'number' && (
                      <span className="font-mono text-sm font-bold px-2.5 py-1 rounded-lg bg-white/85 border border-black/10 text-[#0B1633] tabular-nums">
                        Confidence: {Math.round(result.finalConfidence)}%
                      </span>
                    )}
                  </div>
                  <p className="text-sm mt-1.5 max-w-2xl leading-relaxed opacity-95">
                    <strong>Reason:</strong> {result.verdictReason || result.evidence.summary}
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => downloadVerificationPdf(result)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#132E54] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PDF Report
                </button>
                <span className="font-mono text-xs opacity-80 tabular-nums">
                  ML Model: {result.mlResult.prediction} ({result.mlResult.confidence.toFixed(1)}%)
                </span>
                {saved && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Saved to history
                  </span>
                )}
              </div>
            </div>

            <p className="mt-4 pt-3 border-t border-current/15 text-xs opacity-80">
              {result.disclaimer}
            </p>
          </div>

          {/* Multi-Source Comparison Table + SVM / Logistic Regression / Random Forest Ensemble */}
          <VerificationBreakdown
            sourceComparison={result.sourceComparison}
            modelEnsemble={result.modelEnsemble}
          />

          {/* Live Second-by-Second Reach Graph for this verified claim */}
          <LiveReachGraph
            title={result.mlResult.headline}
            prediction={result.finalVerdict}
            propagationScore={result.mlResult.propagationScore}
            autoPlay
          />

          {/* Evidence Comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <h3 className="font-display font-bold text-emerald-800 text-sm mb-3">
                Supporting Evidence
              </h3>
              {result.evidence.supportingEvidence.length > 0 ? (
                <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
                  {result.evidence.supportingEvidence.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">
                  No corroborating evidence returned in this run (status: {result.evidence.status}).
                </p>
              )}
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <h3 className="font-display font-bold text-red-800 text-sm mb-3">
                Contradictory Evidence
              </h3>
              {result.evidence.contradictoryEvidence.length > 0 ? (
                <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
                  {result.evidence.contradictoryEvidence.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">
                  No directly contradicting evidence returned in this run.
                </p>
              )}
            </div>
          </div>

          {/* Related Source Links */}
          {result.evidence.sources.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display font-bold text-[#0B1633] text-sm">
                  Retrieved Source Links
                  {result.evidence.providerLabel ? ` (${result.evidence.providerLabel})` : ''}
                </h3>
                {result.evidenceSimilarity > 0 && (
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    Claim–Evidence overlap: {result.evidenceSimilarity}%
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {result.evidence.sources.map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-start justify-between gap-2 px-4 py-2.5 rounded-lg border border-indigo-100 bg-[#F8FAFF] hover:bg-indigo-50/70 text-xs transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[#0B1633] truncate">{src.title}</p>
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

          {/* SVM Attribution + Explanation */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 space-y-3">
              <h3 className="font-display font-bold text-[#0B1F3A] text-sm">
                SVM & NLP Explanation
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {result.mlResult.explanation}
              </p>
              <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-slate-500">Propagation Score</p>
                  <p className="font-mono font-bold text-[#0B1F3A] tabular-nums">
                    {result.mlResult.propagationScore}/100 ({result.mlResult.propagationLabel})
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Risk Tier</p>
                  <p className="font-mono font-bold text-[#0B1F3A]">
                    {result.mlResult.riskLevel}
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6">
              <h3 className="font-display font-bold text-[#0B1F3A] text-sm mb-3">
                Weighted Keywords (w · tf-idf)
              </h3>
              <div className="space-y-2.5">
                {result.mlResult.keywords.slice(0, 8).map((kw) => {
                  const maxAbs = Math.max(
                    ...result.mlResult.keywords.map((k) => Math.abs(k.contribution)),
                    0.05
                  );
                  const width = Math.max(8, Math.min(100, (Math.abs(kw.contribution) / maxAbs) * 100));
                  const pushFake = kw.direction === 'FAKE';
                  return (
                    <div key={kw.term} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-[#0B1F3A]">{kw.term}</span>
                        <span
                          className={`font-mono tabular-nums ${
                            pushFake ? 'text-red-700' : 'text-emerald-700'
                          }`}
                        >
                          {kw.contribution >= 0 ? '+' : ''}
                          {kw.contribution.toFixed(3)} · {kw.direction}
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            pushFake ? 'bg-red-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${width}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Pipeline Inspector */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowPipeline((p) => !p)}
              className="w-full px-6 py-3.5 flex items-center justify-between text-left hover:bg-[#F8FAFD] cursor-pointer"
            >
              <span className="text-xs font-bold text-[#0B1F3A]">
                Inspect NLP Preprocessing Pipeline ({result.mlResult.pipeline.cleanedTokenCount}{' '}
                tokens)
              </span>
              {showPipeline ? (
                <ChevronUp className="w-4 h-4 text-slate-500" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500" />
              )}
            </button>
            {showPipeline && (
              <div className="px-6 pb-5 pt-2 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono text-slate-600">
                <div>
                  <p className="font-sans font-semibold text-[#0B1F3A] mb-1">Cleaned Tokens</p>
                  {result.mlResult.pipeline.cleanedSample.join(', ') || 'None'}
                </div>
                <div>
                  <p className="font-sans font-semibold text-[#0B1F3A] mb-1">Stemmed</p>
                  {result.mlResult.pipeline.stemmedSample.join(', ') || 'None'}
                </div>
                <div>
                  <p className="font-sans font-semibold text-[#0B1F3A] mb-1">Bigrams</p>
                  {result.mlResult.pipeline.bigramSample.join(', ') || 'None'}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
