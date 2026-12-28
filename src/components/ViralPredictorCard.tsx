import { useState } from 'react';
import { Flame, Loader2, Sparkles } from 'lucide-react';
import type { SentimentLabel, ViralPredictionResult } from '../types';

export function ViralPredictorCard() {
  const [previousSharingRate, setPreviousSharingRate] = useState(180);
  const [currentEngagement, setCurrentEngagement] = useState(4200);
  const [timeIntervalHours, setTimeIntervalHours] = useState(6);
  const [sentiment, setSentiment] = useState<SentimentLabel>('Negative');
  const [platformCount, setPlatformCount] = useState(4);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ViralPredictionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handlePredict = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/viral/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          previousSharingRate,
          currentEngagement,
          timeIntervalHours,
          sentiment,
          platformCount,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Prediction failed.');
      setResult(data as ViralPredictionResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach viral predictor API.');
    } finally {
      setLoading(false);
    }
  };

  const badgeTone =
    result?.potential === 'High Viral Potential'
      ? 'bg-rose-600 text-white'
      : result?.potential === 'Medium Viral Potential'
        ? 'bg-amber-500 text-white'
        : 'bg-emerald-600 text-white';

  const panelTone =
    result?.potential === 'High Viral Potential'
      ? 'bg-rose-50/70 border-rose-200'
      : result?.potential === 'Medium Viral Potential'
        ? 'bg-amber-50/70 border-amber-200'
        : 'bg-emerald-50/70 border-emerald-200';

  return (
    <div className="bg-white rounded-2xl border border-indigo-100/90 shadow-sm overflow-hidden">
      <div className="h-1 bg-gradient-to-r from-violet-600 via-rose-500 to-amber-500" />
      <div className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-violet-600 inline-flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5" />
              8. Viral Prediction (ML Estimator)
            </p>
            <h2 className="font-display text-lg font-bold text-[#0B1633] mt-0.5">
              Predict Future Viral Potential
            </h2>
            <p className="text-xs text-slate-500">
              Estimate Low / Medium / High Viral Potential using 5 propagation features.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => {
                setPreviousSharingRate(12);
                setCurrentEngagement(140);
                setTimeIntervalHours(18);
                setSentiment('Neutral');
                setPlatformCount(1);
              }}
              className="px-2.5 py-1 rounded-md border border-emerald-200 bg-emerald-50 text-emerald-800 font-medium cursor-pointer"
            >
              Low Preset
            </button>
            <button
              type="button"
              onClick={() => {
                setPreviousSharingRate(85);
                setCurrentEngagement(1200);
                setTimeIntervalHours(10);
                setSentiment('Questioning');
                setPlatformCount(2);
              }}
              className="px-2.5 py-1 rounded-md border border-amber-200 bg-amber-50 text-amber-800 font-medium cursor-pointer"
            >
              Medium Preset
            </button>
            <button
              type="button"
              onClick={() => {
                setPreviousSharingRate(320);
                setCurrentEngagement(14500);
                setTimeIntervalHours(4);
                setSentiment('Negative');
                setPlatformCount(4);
              }}
              className="px-2.5 py-1 rounded-md border border-rose-200 bg-rose-50 text-rose-800 font-medium cursor-pointer"
            >
              High Preset
            </button>
          </div>
        </div>

        <form onSubmit={handlePredict} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Sharing Rate (/hr)
            </label>
            <input
              type="number"
              min={0}
              max={100000}
              value={previousSharingRate}
              onChange={(e) => setPreviousSharingRate(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-[#F8FAFD] text-sm font-mono text-[#0B1633] focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Current Engagement
            </label>
            <input
              type="number"
              min={0}
              max={10000000}
              value={currentEngagement}
              onChange={(e) => setCurrentEngagement(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-[#F8FAFD] text-sm font-mono text-[#0B1633] focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Time Interval (hrs)
            </label>
            <input
              type="number"
              min={0.5}
              step={0.5}
              max={720}
              value={timeIntervalHours}
              onChange={(e) => setTimeIntervalHours(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-[#F8FAFD] text-sm font-mono text-[#0B1633] focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Sentiment
            </label>
            <select
              value={sentiment}
              onChange={(e) => setSentiment(e.target.value as SentimentLabel)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-[#F8FAFD] text-sm text-[#0B1633] focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              <option value="Negative">Negative</option>
              <option value="Questioning">Questioning</option>
              <option value="Uncertain">Uncertain</option>
              <option value="Positive">Positive</option>
              <option value="Neutral">Neutral</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Platforms (1–4)
            </label>
            <select
              value={platformCount}
              onChange={(e) => setPlatformCount(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-[#F8FAFD] text-sm font-mono text-[#0B1633] focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              <option value={1}>1 platform</option>
              <option value={2}>2 platforms</option>
              <option value={3}>3 platforms</option>
              <option value={4}>4 platforms (All)</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg mp-cta-gradient text-white text-sm font-semibold cursor-pointer disabled:opacity-60 h-[38px]"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Predict
          </button>
        </form>

        {error && <p className="text-xs text-rose-700 font-medium">{error}</p>}

        {result && (
          <div className={`rounded-xl border p-4 space-y-3 ${panelTone}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className={`px-3 py-1 rounded-lg text-xs font-extrabold ${badgeTone}`}>
                  {result.potential}
                </span>
                <span className="font-mono text-sm font-bold text-[#0B1633] tabular-nums">
                  Probability: {result.probability}%
                </span>
                <span className="font-mono text-xs text-slate-600 tabular-nums">
                  ({result.engagementVelocity.toLocaleString()} engagements/hr)
                </span>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-800">{result.summary}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 pt-1">
              {result.factors.map((f) => (
                <div
                  key={f.feature}
                  className="bg-white/90 rounded-lg border border-black/5 px-3 py-2 text-[11px]"
                >
                  <p className="font-semibold text-[#0B1633] truncate">{f.feature}</p>
                  <p className="text-slate-500 truncate">{f.inputValue}</p>
                  <p
                    className={`font-mono font-bold mt-0.5 tabular-nums ${
                      f.direction === 'Increases'
                        ? 'text-rose-600'
                        : f.direction === 'Reduces'
                          ? 'text-emerald-700'
                          : 'text-slate-500'
                    }`}
                  >
                    {f.impact >= 0 ? '+' : ''}
                    {f.impact} ({f.direction})
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
