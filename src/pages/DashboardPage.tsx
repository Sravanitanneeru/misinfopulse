import { useMemo } from 'react';
import {
  Area,
  AreaChart,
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
import {
  AlertTriangle,
  ArrowRight,
  History,
  SearchCheck,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { LiveReachGraph } from '../components/LiveReachGraph';
import { PlatformSpreadCard } from '../components/PlatformSpreadCard';
import { ViralPredictorCard } from '../components/ViralPredictorCard';
import { WorldActivityMap } from '../components/WorldActivityMap';
import { useAuth } from '../context/AuthContext';
import type { AppRoute, ModelMetrics, SavedAnalysis } from '../types';

interface DashboardPageProps {
  onNavigate: (route: AppRoute) => void;
  metrics: ModelMetrics | null;
  analyses: SavedAnalysis[];
  loadingAnalyses: boolean;
}

const SAMPLE_TREND = [
  { label: 'Mon', fake: 14, real: 22 },
  { label: 'Tue', fake: 19, real: 28 },
  { label: 'Wed', fake: 12, real: 25 },
  { label: 'Thu', fake: 24, real: 29 },
  { label: 'Fri', fake: 18, real: 31 },
  { label: 'Sat', fake: 15, real: 19 },
  { label: 'Sun', fake: 11, real: 18 },
];

const SAMPLE_SECTOR = [
  { sector: 'Health', count: 65 },
  { sector: 'Politics', count: 62 },
  { sector: 'Technology', count: 51 },
  { sector: 'Business', count: 48 },
  { sector: 'Intl Affairs', count: 44 },
  { sector: 'Sports', count: 36 },
];

const SAMPLE_SENTIMENT = [
  { sentiment: 'Positive', count: 28, color: '#15803D' },
  { sentiment: 'Negative', count: 31, color: '#DC2626' },
  { sentiment: 'Neutral', count: 19, color: '#64748B' },
  { sentiment: 'Questioning', count: 26, color: '#0284C7' },
  { sentiment: 'Uncertain', count: 14, color: '#D97706' },
];

const DEMO_TRENDING_MISINFO = [
  {
    headline: 'Government announces free laptops for every student (imposter website alerts)',
    risk: 'Critical',
    platforms: 'Facebook · X · YouTube',
  },
  {
    headline: 'Viral miracle vinegar cure claims to reverse chronic illness overnight',
    risk: 'High',
    platforms: 'Instagram · Facebook',
  },
  {
    headline: 'Unverified breaking earthquake warning forwarded without official bulletin',
    risk: 'High',
    platforms: 'X · Instagram · Facebook',
  },
];

export function DashboardPage({
  onNavigate,
  metrics,
  analyses,
  loadingAnalyses,
}: DashboardPageProps) {
  const { user } = useAuth();
  const usingLiveData = Boolean(user && analyses.length > 0);

  const stats = useMemo(() => {
    if (usingLiveData) {
      const total = analyses.length;
      const fakeCount = analyses.filter((a) => a.prediction === 'FAKE').length;
      const realCount = analyses.filter((a) => a.prediction === 'REAL').length;
      const unverified = analyses.filter((a) => a.riskLevel === 'Moderate').length;
      return { total, fakeCount, realCount, unverified };
    }
    return { total: 285, fakeCount: 113, realCount: 172, unverified: 34 };
  }, [usingLiveData, analyses]);

  const trendingFakeItems = useMemo(() => {
    const flagged = analyses.filter((a) => a.prediction === 'FAKE').slice(0, 3);
    if (flagged.length > 0) {
      return flagged.map((a) => ({
        headline: a.headline,
        risk: a.riskLevel,
        platforms: `Score ${a.propagationScore}/100 · ${a.confidence.toFixed(0)}% conf`,
        isStored: true,
      }));
    }
    return DEMO_TRENDING_MISINFO.map((d) => ({ ...d, isStored: false }));
  }, [analyses]);

  const pieData = [
    { name: 'Genuine News', value: stats.realCount, color: '#059669' },
    { name: 'Fake News', value: stats.fakeCount, color: '#E11D48' },
    { name: 'Unverified', value: stats.unverified, color: '#D97706' },
  ];

  const trendData = useMemo(() => {
    if (!usingLiveData) return SAMPLE_TREND;
    const grouped = new Map<string, { label: string; fake: number; real: number; order: number }>();
    analyses.forEach((a) => {
      const d = a.createdAt || new Date();
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const prev = grouped.get(key) || { label, fake: 0, real: 0, order: d.getTime() };
      if (a.prediction === 'FAKE') prev.fake += 1;
      else prev.real += 1;
      grouped.set(key, prev);
    });
    const sorted = Array.from(grouped.values()).sort((a, b) => a.order - b.order);
    return sorted.length >= 2
      ? sorted.slice(-10)
      : [{ label: 'Prior', fake: 0, real: 0 }, ...sorted.map(({ label, fake, real }) => ({ label, fake, real }))];
  }, [usingLiveData, analyses]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0284C7] mb-1">
            {usingLiveData
              ? 'Stored History + Demonstration Social/Geo Previews'
              : 'Module 7 Dashboard · Demonstration Preview (Sign in & verify news for live counts)'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B1633] tracking-tight">
            Global Dashboard
          </h1>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-[#0B1633] hover:bg-slate-50 text-xs font-semibold cursor-pointer"
          >
            <History className="w-3.5 h-3.5" />
            History
          </button>
          <button
            type="button"
            onClick={() => onNavigate('analyze')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg mp-cta-gradient text-white text-xs font-semibold cursor-pointer"
          >
            <SearchCheck className="w-3.5 h-3.5" />
            Verify News
          </button>
        </div>
      </div>

      {/* Sections 1, 2, 3 + Model Accuracy KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3.5">
        <div className="bg-white rounded-xl border border-indigo-200/70 overflow-hidden shadow-sm">
          <div className="h-1 bg-gradient-to-r from-indigo-500 to-blue-500" />
          <div className="p-4">
            <p className="text-[11px] font-semibold text-slate-500">1. Total News Analysed</p>
            <p className="font-display text-2xl font-extrabold text-indigo-700 tabular-nums mt-1">
              {stats.total}
            </p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-rose-200/70 overflow-hidden shadow-sm">
          <div className="h-1 bg-gradient-to-r from-rose-500 to-orange-400" />
          <div className="p-4">
            <p className="text-[11px] font-semibold text-slate-500">2. Fake News Detected</p>
            <p className="font-display text-2xl font-extrabold text-rose-600 tabular-nums mt-1">
              {stats.fakeCount}
            </p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-emerald-200/70 overflow-hidden shadow-sm">
          <div className="h-1 bg-gradient-to-r from-emerald-500 to-teal-400" />
          <div className="p-4">
            <p className="text-[11px] font-semibold text-slate-500">3. Genuine News</p>
            <p className="font-display text-2xl font-extrabold text-emerald-600 tabular-nums mt-1">
              {stats.realCount}
            </p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-amber-200/70 overflow-hidden shadow-sm">
          <div className="h-1 bg-gradient-to-r from-amber-500 to-yellow-400" />
          <div className="p-4">
            <p className="text-[11px] font-semibold text-slate-500">Unverified Claims</p>
            <p className="font-display text-2xl font-extrabold text-amber-600 tabular-nums mt-1">
              {stats.unverified}
            </p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-cyan-200/70 overflow-hidden shadow-sm">
          <div className="h-1 bg-gradient-to-r from-cyan-500 to-sky-400" />
          <div className="p-4">
            <p className="text-[11px] font-semibold text-slate-500">24h Volume (Demo)</p>
            <p className="font-display text-2xl font-extrabold text-cyan-700 tabular-nums mt-1">
              17,000
            </p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-violet-200/70 overflow-hidden shadow-sm">
          <div className="h-1 bg-gradient-to-r from-violet-500 to-fuchsia-500" />
          <div className="p-4">
            <p className="text-[11px] font-semibold text-slate-500">SVM Accuracy</p>
            <p className="font-display text-2xl font-extrabold text-violet-700 tabular-nums mt-1">
              {metrics ? `${metrics.accuracy.toFixed(1)}%` : '—'}
            </p>
          </div>
        </div>
      </div>

      {/* Section 4: Trending Misinformation + Section 7: Source Verification */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-rose-100/90 shadow-sm p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-rose-600 inline-flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                4. Trending Misinformation
              </p>
              <h2 className="font-display text-base font-bold text-[#0B1633] mt-0.5">
                High-Risk Flagged Claims
              </h2>
            </div>
            <span className="text-[11px] text-slate-400">
              {trendingFakeItems[0]?.isStored ? 'From your saved analyses' : 'Demo preview'}
            </span>
          </div>
          <div className="space-y-2.5">
            {trendingFakeItems.map((item, idx) => (
              <div
                key={idx}
                className="flex items-start justify-between gap-3 rounded-xl border border-rose-100 bg-rose-50/40 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-[#0B1633] leading-snug">
                    {item.headline}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{item.platforms}</p>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold uppercase shrink-0">
                  {item.risk}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-emerald-100/90 shadow-sm p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              7. Source Verification
            </p>
            <h2 className="font-display text-base font-bold text-[#0B1633]">
              Cross-Check Against Trusted Sources
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Every verification query checks <strong>PIB (Official Govt)</strong>,{' '}
              <strong>Fact-Check Websites</strong> (Alt News, AFP Fact Check, Snopes, BoomLive),{' '}
              <strong>Google News</strong>, <strong>Bing News</strong>, and{' '}
              <strong>GDELT Global API</strong>.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => onNavigate('analyze')}
              className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 font-semibold text-emerald-900 cursor-pointer"
            >
              Verify Claim
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('sources')}
              className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#F8FAFD] hover:bg-indigo-50 border border-slate-200 font-semibold text-[#0B1633] cursor-pointer"
            >
              Check Source
              <ArrowRight className="w-3.5 h-3.5 text-indigo-600" />
            </button>
          </div>
        </div>
      </div>

      {/* Section 5: Platform-Wise Spread (Instagram, Facebook, X, YouTube) */}
      <PlatformSpreadCard onNavigate={onNavigate} />

      {/* Section 6: News Spread Timeline (Continuous Live past 60s, paused until Play) */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 inline-flex items-center gap-1.5 px-1">
          <TrendingUp className="w-3.5 h-3.5" />
          6. News Spread Timeline (Continuous Live)
        </p>
        <LiveReachGraph showPresets autoPlay={false} />
      </div>

      {/* Section 8: Viral Prediction (ML Estimator) */}
      <ViralPredictorCard />

      {/* Supporting Charts: Pie + Trend + Sector + Sentiment */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-display text-sm font-bold text-[#0B1633] mb-3">
            Genuine vs Fake vs Unverified
          </h2>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" innerRadius={54} outerRadius={86} paddingAngle={2}>
                  {pieData.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-display text-sm font-bold text-[#0B1633] mb-3">
            Misinformation Activity Over Time
          </h2>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 6, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area type="monotone" dataKey="real" name="Genuine" stroke="#059669" fill="#059669" fillOpacity={0.12} strokeWidth={2} />
                <Area type="monotone" dataKey="fake" name="Fake" stroke="#E11D48" fill="#E11D48" fillOpacity={0.12} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 bg-white rounded-xl border border-indigo-100/90 shadow-sm p-5">
          <h2 className="font-display text-sm font-bold text-[#0B1633] mb-3">
            Sector Misinformation (Demo)
          </h2>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={SAMPLE_SECTOR} margin={{ left: -18 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="sector" tick={{ fontSize: 10, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 10, fill: '#475569' }} />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="count" fill="#4F46E5" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-display text-sm font-bold text-[#0B1633] mb-3">
            Public Reaction Indicators (Demo)
          </h2>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={SAMPLE_SENTIMENT} margin={{ left: -18 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="sentiment" tick={{ fontSize: 10, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 10, fill: '#475569' }} />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="count" radius={[5, 5, 0, 0]}>
                  {SAMPLE_SENTIMENT.map((entry) => (
                    <Cell key={entry.sentiment} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-sm font-bold text-[#0B1633] mb-2">
              Geographic &amp; Network Tools
            </h2>
            <div className="mb-3">
              <WorldActivityMap compact />
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <button
                type="button"
                onClick={() => onNavigate('geography')}
                className="px-3 py-1.5 rounded-lg bg-[#F8FAFD] hover:bg-indigo-50 border border-slate-200 font-medium text-[#0B1633] cursor-pointer"
              >
                Geo Map →
              </button>
              <button
                type="button"
                onClick={() => onNavigate('sharing')}
                className="px-3 py-1.5 rounded-lg bg-[#F8FAFD] hover:bg-indigo-50 border border-slate-200 font-medium text-[#0B1633] cursor-pointer"
              >
                Sharing Network →
              </button>
              <button
                type="button"
                onClick={() => onNavigate('social-youtube')}
                className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 font-medium text-red-800 cursor-pointer"
              >
                YouTube →
              </button>
            </div>
          </div>
          <p className="text-[11px] text-slate-400 mt-3">
            {loadingAnalyses ? 'Refreshing stored history...' : `${analyses.length} stored records loaded.`}
          </p>
        </div>
      </div>
    </div>
  );
}
