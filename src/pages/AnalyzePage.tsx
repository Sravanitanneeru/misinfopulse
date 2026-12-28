import { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eraser,
  Loader2,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { saveAnalysisRecord } from '../lib/firestoreService';
import type { AppRoute, PredictionResult, SampleHeadline } from '../types';

interface AnalyzePageProps {
  onNavigate: (route: AppRoute) => void;
  onAnalysisSaved: () => void;
  initialDraft?: { text: string; result?: PredictionResult | null } | null;
  onDraftConsumed?: () => void;
}

export function AnalyzePage({
  onNavigate,
  onAnalysisSaved,
  initialDraft,
  onDraftConsumed,
}: AnalyzePageProps) {
  const { user } = useAuth();
  const [text, setText] = useState('');
  const [samples, setSamples] = useState<SampleHeadline[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [showPipeline, setShowPipeline] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/samples')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.samples)) {
          setSamples(data.samples);
        }
      })
      .catch(() => {
        // Non-fatal: samples list stays empty
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (initialDraft?.text) {
      setText(initialDraft.text);
      if (initialDraft.result) {
        setResult(initialDraft.result);
      }
      setError(null);
      setSavedSuccess(false);
      onDraftConsumed?.();
    }
  }, [initialDraft, onDraftConsumed]);

  const handleAnalyze = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = text.trim();
    if (trimmed.length < 15) {
      setError('Please enter at least 15 characters of a news article or headline to analyze.');
      return;
    }

    setError(null);
    setSavedSuccess(false);
    setIsLoading(true);
    setResult(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'Unable to complete analysis.');
      }

      const prediction = payload as PredictionResult;
      setResult(prediction);

      // Automatically save to Firestore if user is signed in with a verified email and auto-save is enabled
      let autoSaveEnabled = true;
      try {
        autoSaveEnabled = localStorage.getItem('mp_autosave') !== 'false';
      } catch {
        autoSaveEnabled = true;
      }
      if (user?.emailVerified && autoSaveEnabled) {
        setIsSaving(true);
        try {
          await saveAnalysisRecord(trimmed, prediction);
          setSavedSuccess(true);
          onAnalysisSaved();
        } catch (saveErr) {
          console.error('Could not save analysis to Firestore:', saveErr);
        } finally {
          setIsSaving(false);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error while analyzing text.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleManualSave = async () => {
    if (!result || !user?.emailVerified || isSaving || savedSuccess) return;
    setIsSaving(true);
    setError(null);
    try {
      await saveAnalysisRecord(text.trim(), result);
      setSavedSuccess(true);
      onAnalysisSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save record to history.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleClear = () => {
    setText('');
    setResult(null);
    setError(null);
    setSavedSuccess(false);
    setShowPipeline(false);
  };

  const isFake = result?.prediction === 'FAKE';

  return (
    <div className="bg-[#F4F7FB] min-h-[calc(100vh-4rem)] py-10 sm:py-14">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <p className="text-xs font-semibold text-[#0284C7] mb-2">Verification Workbench</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1F3A] tracking-tight mb-3">
            Analyze News Credibility
          </h1>
          <p className="text-base text-slate-600 max-w-2xl leading-relaxed">
            Paste a headline or article excerpt below. Our backend runs NLP preprocessing, TF-IDF
            vectorization, and Linear SVM classification to deliver an explainable verdict.
          </p>
        </div>

        {/* Input Card */}
        <form
          onSubmit={handleAnalyze}
          className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm mb-8"
        >
          <label
            htmlFor="news-input"
            className="block text-sm font-semibold text-[#0B1F3A] mb-3"
          >
            News Article or Headline
          </label>
          <textarea
            id="news-input"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError(null);
            }}
            rows={7}
            maxLength={15000}
            placeholder="Paste your news article or headline here..."
            className="w-full rounded-xl border border-slate-300 bg-[#F8FAFD] px-4 py-3.5 text-sm sm:text-base text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0284C7] focus:border-[#0284C7] transition-shadow resize-y"
          />

          <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-slate-500 tabular-nums">
              {text.length.toLocaleString()} / 15,000 characters · Minimum 15 characters
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleClear}
                disabled={isLoading && !text}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Eraser className="w-4 h-4" />
                Clear
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <SearchCheck className="w-4 h-4" />
                    Analyze News
                  </>
                )}
              </button>
            </div>
          </div>

          {samples.length > 0 && (
            <div className="mt-6 pt-5 border-t border-slate-200">
              <p className="text-xs font-medium text-slate-500 mb-3">
                Load an unseen sample article to test the SVM model:
              </p>
              <div className="flex flex-wrap gap-2">
                {samples.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => {
                      setText(sample.text);
                      setError(null);
                      setSavedSuccess(false);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-[#F8FAFD] hover:bg-sky-50 hover:border-[#0284C7]/40 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>

        {/* Error state */}
        {error && (
          <div
            role="alert"
            className="mb-8 rounded-xl border border-red-200 bg-red-50 p-4 flex items-start gap-3 text-sm text-red-800"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Loading state */}
        {isLoading && (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#0284C7] mx-auto mb-3" />
            <p className="font-display font-semibold text-[#0B1F3A] mb-1">
              Running NLP & Linear SVM Classification
            </p>
            <p className="text-xs text-slate-500">
              Tokenizing text, computing TF-IDF weights, and evaluating hyperplane margin...
            </p>
          </div>
        )}

        {/* Results Panel */}
        {result && !isLoading && (
          <div className="space-y-6">
            {/* Primary Verdict Banner */}
            <div
              className={`rounded-2xl border p-6 sm:p-8 ${
                isFake
                  ? 'bg-red-50/70 border-red-200'
                  : 'bg-emerald-50/70 border-emerald-200'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-start gap-4">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                      isFake ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {isFake ? (
                      <ShieldAlert className="w-6 h-6" />
                    ) : (
                      <ShieldCheck className="w-6 h-6" />
                    )}
                  </div>
                  <div>
                    <p
                      className={`text-xs font-semibold mb-1 ${
                        isFake ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      Classification Verdict
                    </p>
                    <h2
                      className={`font-display text-3xl font-bold tracking-tight ${
                        isFake ? 'text-red-800' : 'text-emerald-800'
                      }`}
                    >
                      {result.prediction}
                    </h2>
                    <p className="text-sm text-slate-700 mt-1.5 max-w-xl leading-relaxed">
                      {result.summary}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
                  <span className="text-xs font-medium text-slate-600">Confidence Score</span>
                  <span
                    className={`font-mono text-4xl font-bold tabular-nums ${
                      isFake ? 'text-red-700' : 'text-emerald-700'
                    }`}
                  >
                    {result.confidence.toFixed(1)}%
                  </span>
                  <span className="text-xs font-medium text-slate-600">
                    Risk Level: <strong className="text-[#0B1F3A]">{result.riskLevel}</strong>
                  </span>
                </div>
              </div>

              {/* Calibrated probability bar */}
              <div className="mt-6 pt-5 border-t border-slate-300/60">
                <div className="flex items-center justify-between text-xs font-medium mb-2 tabular-nums">
                  <span className="text-emerald-800">
                    REAL probability: {result.realProbability.toFixed(1)}%
                  </span>
                  <span className="text-red-800">
                    FAKE probability: {result.fakeProbability.toFixed(1)}%
                  </span>
                </div>
                <div className="h-3 w-full rounded-full overflow-hidden bg-slate-200 flex">
                  <div
                    className="h-full bg-emerald-600 transition-all duration-500"
                    style={{ width: `${result.realProbability}%` }}
                  />
                  <div
                    className="h-full bg-red-600 transition-all duration-500"
                    style={{ width: `${result.fakeProbability}%` }}
                  />
                </div>
              </div>

              {/* Save status strip */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs">
                {user?.emailVerified ? (
                  savedSuccess ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-800 font-medium">
                      <CheckCircle2 className="w-4 h-4" />
                      Saved to your persistent Analysis History
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleManualSave}
                      disabled={isSaving}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#0B1F3A] hover:text-[#0284C7] cursor-pointer"
                    >
                      <BookmarkCheck className="w-4 h-4" />
                      {isSaving ? 'Saving...' : 'Save to History'}
                    </button>
                  )
                ) : (
                  <span className="text-slate-700">
                    <button
                      type="button"
                      onClick={() => onNavigate('login')}
                      className="font-semibold text-[#0B1F3A] underline hover:text-[#0284C7] cursor-pointer"
                    >
                      Sign in with Google
                    </button>{' '}
                    to automatically store analyses in your history and dashboard.
                  </span>
                )}

                <span className="font-mono text-slate-600 tabular-nums">
                  SVM margin: {result.svmMargin >= 0 ? '+' : ''}
                  {result.svmMargin.toFixed(4)} · Propagation: {result.propagationScore}/100 (
                  {result.propagationLabel})
                </span>
              </div>
            </div>

            {/* Explanation + Keywords grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 space-y-5">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#0B1F3A] mb-2">
                    Prediction Explanation
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{result.explanation}</p>
                </div>

                <div className="pt-4 border-t border-slate-200 space-y-3">
                  <h4 className="text-xs font-semibold text-slate-500">Propagation & Signal Profile</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-xs text-slate-500">Viral Risk</p>
                      <p className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                        {result.propagationScore}/100
                      </p>
                      <p className="text-xs text-slate-500">{result.propagationLabel}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Exclamations</p>
                      <p className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                        {result.pipeline.stylometry.exclamationCount}
                      </p>
                      <p className="text-xs text-slate-500">Emotional punctuation</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Sensational Cues</p>
                      <p className="font-mono font-semibold text-red-700 tabular-nums">
                        {result.pipeline.stylometry.sensationalHitCount}
                      </p>
                      <p className="text-xs text-slate-500">Flagged phrases</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Attribution Cues</p>
                      <p className="font-mono font-semibold text-emerald-700 tabular-nums">
                        {result.pipeline.stylometry.attributionHitCount}
                      </p>
                      <p className="text-xs text-slate-500">Source indicators</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 sm:p-7">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
                    Important Keywords (SVM Weights)
                  </h3>
                  <span className="text-xs text-slate-500">w · tf-idf contribution</span>
                </div>

                {result.keywords.length === 0 ? (
                  <div className="py-8 text-center text-sm text-slate-500 flex flex-col items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-amber-600" />
                    <p>
                      Very few high-weight terms overlapped with the training vocabulary. Try
                      pasting a longer news paragraph for richer keyword attribution.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {result.keywords.map((kw) => {
                      const maxAbs = Math.max(
                        ...result.keywords.map((k) => Math.abs(k.contribution)),
                        0.05
                      );
                      const widthPct = Math.max(
                        8,
                        Math.min(100, (Math.abs(kw.contribution) / maxAbs) * 100)
                      );
                      const pushFake = kw.direction === 'FAKE';
                      return (
                        <div key={kw.term} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-[#0B1F3A]">{kw.term}</span>
                            <span
                              className={`font-mono font-medium tabular-nums ${
                                pushFake ? 'text-red-700' : 'text-emerald-700'
                              }`}
                            >
                              {kw.contribution >= 0 ? '+' : ''}
                              {kw.contribution.toFixed(3)} · {kw.direction}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                pushFake ? 'bg-red-500' : 'bg-emerald-500'
                              }`}
                              style={{ width: `${widthPct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Expandable NLP Pipeline Inspector */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowPipeline((p) => !p)}
                className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-[#F8FAFD] transition-colors cursor-pointer"
              >
                <div>
                  <span className="font-display text-sm font-bold text-[#0B1F3A]">
                    Inspect NLP Preprocessing Pipeline
                  </span>
                  <span className="ml-3 text-xs text-slate-500 tabular-nums">
                    {result.pipeline.originalWordCount} words ·{' '}
                    {result.pipeline.cleanedTokenCount} cleaned tokens
                  </span>
                </div>
                {showPipeline ? (
                  <ChevronUp className="w-4 h-4 text-slate-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-500" />
                )}
              </button>

              {showPipeline && (
                <div className="px-6 pb-6 pt-2 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
                  <div>
                    <h4 className="font-semibold text-[#0B1F3A] mb-2">
                      Cleaned Tokens (Stopwords Removed)
                    </h4>
                    <p className="font-mono text-slate-600 leading-relaxed break-words">
                      {result.pipeline.cleanedSample.join(', ') || 'None'}
                    </p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-[#0B1F3A] mb-2">Stemmed Tokens</h4>
                    <p className="font-mono text-slate-600 leading-relaxed break-words">
                      {result.pipeline.stemmedSample.join(', ') || 'None'}
                    </p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-[#0B1F3A] mb-2">Extracted Bigrams</h4>
                    <p className="font-mono text-slate-600 leading-relaxed break-words">
                      {result.pipeline.bigramSample.join(', ') || 'None'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
