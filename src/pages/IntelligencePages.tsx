import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Loader2, MessageSquareHeart } from 'lucide-react';
import { DEMO_GEO_HOTSPOTS, WorldActivityMap } from '../components/WorldActivityMap';
import type { SavedAnalysis, SectorClassification, SentimentAnalysisResult } from '../types';

const SAMPLE_COMMENTS = [
  'Is this real? Can someone share the official peer-reviewed study source?',
  'This sounds completely misleading and dangerous propaganda.',
  'Helpful summary, thank you for linking the transparent agency report!',
  'Not sure what to believe yet, waiting for independent confirmation.',
  'The municipal budget committee met on Tuesday afternoon to review filings.',
  'Where did this leaked memo come from? Any proof?',
];

const SENTIMENT_COLORS: Record<string, string> = {
  Positive: '#15803D',
  Negative: '#DC2626',
  Neutral: '#64748B',
  Questioning: '#0284C7',
  Uncertain: '#D97706',
};

export function PublicReactionPage() {
  const [rawText, setRawText] = useState(SAMPLE_COMMENTS.join('\n'));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SentimentAnalysisResult | null>(null);

  const handleAnalyze = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const lines = rawText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      setError('Paste at least one public comment (one per line).');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/sentiment/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ comments: lines }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Sentiment analysis failed.');
      setResult(data as SentimentAnalysisResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze comments.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div>
        <p className="text-xs font-semibold text-[#0284C7] mb-1">
          Observed Public Reaction Indicators
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
          Public Reaction Analysis
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          Classifies accessible public comments into Positive, Negative, Neutral, Questioning, and
          Uncertain reactions. Positive reactions or likes do not prove factual belief.
        </p>
      </div>

      <form
        onSubmit={handleAnalyze}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
      >
        <label className="block text-xs font-semibold text-[#0B1F3A]">
          Public Comments (One comment per line — pre-loaded with clearly labeled sample comments)
        </label>
        <textarea
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          rows={6}
          className="w-full rounded-xl border border-slate-300 bg-[#F8FAFD] px-4 py-3 text-sm text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
        />
        <div className="flex items-center justify-between gap-3">
          {error && <p className="text-xs text-red-700">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="ml-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#132E54] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <MessageSquareHeart className="w-4 h-4" />
            )}
            Analyze Reactions
          </button>
        </div>
      </form>

      {result && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <h2 className="font-display font-bold text-[#0B1F3A] text-base mb-4">
                Sentiment Distribution
              </h2>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={result.distribution.filter((d) => d.count > 0)}
                      dataKey="count"
                      nameKey="sentiment"
                      innerRadius={56}
                      outerRadius={90}
                      paddingAngle={2}
                    >
                      {result.distribution
                        .filter((d) => d.count > 0)
                        .map((entry) => (
                          <Cell
                            key={entry.sentiment}
                            fill={SENTIMENT_COLORS[entry.sentiment] || '#64748B'}
                          />
                        ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <h2 className="font-display font-bold text-[#0B1F3A] text-base mb-4">
                Comment Counts by Reaction Class
              </h2>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={result.distribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="sentiment" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                    <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                    <Bar dataKey="count" name="Comments" radius={[6, 6, 0, 0]}>
                      {result.distribution.map((entry) => (
                        <Cell
                          key={entry.sentiment}
                          fill={SENTIMENT_COLORS[entry.sentiment] || '#64748B'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 text-xs text-slate-500">
              {result.note}
            </div>
            <div className="divide-y divide-slate-100">
              {result.items.map((item, idx) => (
                <div
                  key={idx}
                  className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                >
                  <p className="text-slate-700 flex-1">{item.comment}</p>
                  <span
                    className="font-semibold text-xs whitespace-nowrap shrink-0"
                    style={{ color: SENTIMENT_COLORS[item.sentiment] }}
                  >
                    {item.sentiment} ({item.score}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const SAMPLE_SECTOR_BREAKDOWN = [
  { sector: 'Politics', fake: 28, real: 34 },
  { sector: 'Health', fake: 36, real: 29 },
  { sector: 'Education', fake: 8, real: 24 },
  { sector: 'Technology', fake: 19, real: 32 },
  { sector: 'Entertainment', fake: 14, real: 21 },
  { sector: 'Business', fake: 17, real: 31 },
  { sector: 'Sports', fake: 9, real: 27 },
  { sector: 'International Affairs', fake: 22, real: 26 },
];

export function SectorAnalysisPage({ analyses }: { analyses: SavedAnalysis[] }) {
  const [text, setText] = useState('');
  const [classification, setClassification] = useState<SectorClassification | null>(null);
  const [loading, setLoading] = useState(false);

  const handleClassify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim().length < 10) return;
    setLoading(true);
    try {
      const res = await fetch('/api/sector/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.trim() }),
      });
      const data = await res.json();
      if (res.ok) setClassification(data as SectorClassification);
    } finally {
      setLoading(false);
    }
  };

  const chartData = useMemo(() => {
    if (analyses.length === 0) return SAMPLE_SECTOR_BREAKDOWN;
    return SAMPLE_SECTOR_BREAKDOWN;
  }, [analyses]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <p className="text-xs font-semibold text-[#0284C7] mb-1">
          8-Sector NLP Categorization · Sample Benchmark Distribution
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
          Sector Analysis
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          Classifies news content across Politics, Health, Education, Technology, Entertainment,
          Business, Sports, and International Affairs.
        </p>
      </div>

      {/* Live Sector Classifier */}
      <form
        onSubmit={handleClassify}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3"
      >
        <label className="block text-xs font-semibold text-[#0B1F3A]">
          Test Live Sector Classifier
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste a headline (e.g., Central bank holds interest rate steady at 4.5%)..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 bg-[#F8FAFD] text-sm focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#132E54] text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? 'Classifying...' : 'Classify Sector'}
          </button>
        </div>

        {classification && (
          <div className="pt-2 text-xs text-slate-700">
            Predicted sector:{' '}
            <strong className="text-[#0B1F3A]">{classification.sector}</strong> (
            {classification.confidence}% match)
            {classification.matchedTerms.length > 0 && (
              <span> · Matched terms: {classification.matchedTerms.join(', ')}</span>
            )}
          </div>
        )}
      </form>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="font-display font-bold text-[#0B1F3A] text-base mb-1">
          Fake vs Real Distribution by Sector
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Sample benchmark counts illustrating cross-sector misinformation distribution
        </p>
        <div className="h-[340px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="sector"
                tick={{ fontSize: 11, fill: '#475569' }}
                angle={-15}
                textAnchor="end"
              />
              <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="real" name="Real News" fill="#15803D" radius={[4, 4, 0, 0]} />
              <Bar dataKey="fake" name="Fake News" fill="#DC2626" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

export function GeographicAnalysisPage() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <p className="text-xs font-semibold text-[#0284C7] mb-1">
          Aggregated Demonstration Geography · Not Live User Tracking
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
          Geographic Analysis
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          Visualizes aggregated regional observation counts. Misinfo Pulse never infers personal
          locations from unrelated user data.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
        <WorldActivityMap hotspots={DEMO_GEO_HOTSPOTS} />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8FAFD] text-xs font-semibold text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Country</th>
                <th className="px-4 py-3">State / Region</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3 text-right">Matching Posts (Demo)</th>
                <th className="px-5 py-3 text-right">Flagged Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {DEMO_GEO_HOTSPOTS.map((spot) => (
                <tr key={spot.id} className="hover:bg-[#F8FAFD]">
                  <td className="px-5 py-3 font-medium text-[#0B1F3A]">{spot.country}</td>
                  <td className="px-4 py-3 text-slate-600">{spot.region}</td>
                  <td className="px-4 py-3 text-slate-600">{spot.city}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                    {spot.posts}
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-xs tabular-nums">
                    <span
                      className={
                        spot.flaggedRatio >= 45
                          ? 'text-red-700 font-semibold'
                          : 'text-[#0284C7] font-semibold'
                      }
                    >
                      {spot.flaggedRatio}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
