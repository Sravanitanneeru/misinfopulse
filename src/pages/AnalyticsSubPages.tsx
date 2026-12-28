import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Calculator, Loader2, Plus, Trash2 } from 'lucide-react';
import { LiveReachGraph } from '../components/LiveReachGraph';
import { useAuth } from '../context/AuthContext';
import type { AppRoute, ModelMetrics, PropagationMetrics, SavedAnalysis } from '../types';

interface AnalyticsProps {
  metrics: ModelMetrics | null;
  analyses: SavedAnalysis[];
  onNavigate: (route: AppRoute) => void;
}

const SAMPLE_TRENDS = [
  { period: 'Week 1', fake: 18, real: 31, avgConf: 86.2 },
  { period: 'Week 2', fake: 24, real: 29, avgConf: 88.9 },
  { period: 'Week 3', fake: 16, real: 34, avgConf: 90.4 },
  { period: 'Week 4', fake: 28, real: 30, avgConf: 89.1 },
  { period: 'Week 5', fake: 21, real: 38, avgConf: 91.5 },
  { period: 'Week 6', fake: 19, real: 42, avgConf: 92.3 },
];

export function TrendAnalysisPage({ analyses, onNavigate }: AnalyticsProps) {
  const { user } = useAuth();
  const live = Boolean(user && analyses.length >= 2);

  const chartData = useMemo(() => {
    if (!live) return SAMPLE_TRENDS;
    const buckets = new Map<
      string,
      { period: string; fake: number; real: number; confSum: number; count: number; ts: number }
    >();
    analyses.forEach((a) => {
      const d = a.createdAt || new Date();
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const b = buckets.get(key) || {
        period: label,
        fake: 0,
        real: 0,
        confSum: 0,
        count: 0,
        ts: d.getTime(),
      };
      if (a.prediction === 'FAKE') b.fake += 1;
      else b.real += 1;
      b.confSum += a.confidence;
      b.count += 1;
      buckets.set(key, b);
    });
    return Array.from(buckets.values())
      .sort((a, b) => a.ts - b.ts)
      .map((b) => ({
        period: b.period,
        fake: b.fake,
        real: b.real,
        avgConf: Number((b.confSum / b.count).toFixed(1)),
      }));
  }, [live, analyses]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0284C7] mb-1">
            {live ? 'Live Account Timeline' : 'Sample Trend Preview'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
            Misinformation Trend Analysis
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Monitor how fake versus credible article classifications and confidence levels evolve
            across time.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('analyze')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#132E54] shrink-0 cursor-pointer"
        >
          Analyze Article
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="font-display text-base font-bold text-[#0B1F3A] mb-1">
            Classification Volume Over Time
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Comparing FAKE and REAL counts across analysis windows
          </p>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 12, fill: '#475569' }} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area
                  type="monotone"
                  dataKey="real"
                  name="Real News"
                  stroke="#15803D"
                  fill="#15803D"
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="fake"
                  name="Fake News"
                  stroke="#DC2626"
                  fill="#DC2626"
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="font-display text-base font-bold text-[#0B1F3A] mb-1">
            Average Confidence Trajectory
          </h2>
          <p className="text-xs text-slate-500 mb-4">Mean SVM calibrated probability (%)</p>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis domain={[50, 100]} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="avgConf"
                  name="Avg Confidence %"
                  stroke="#0284C7"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#0B1F3A' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SourceAnalysisPage({ metrics, onNavigate }: AnalyticsProps) {
  const combinedWeights = useMemo(() => {
    if (!metrics) return [];
    const fakeBars = metrics.topFakeTerms.slice(0, 6).map((t) => ({
      term: t.term,
      weight: Math.abs(t.weight),
      side: 'FAKE',
    }));
    const realBars = metrics.topRealTerms.slice(0, 6).map((t) => ({
      term: t.term,
      weight: Math.abs(t.weight),
      side: 'REAL',
    }));
    return [...fakeBars, ...realBars].sort((a, b) => b.weight - a.weight);
  }, [metrics]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0284C7] mb-1">
            Attribution & Lexical Indicators
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
            Source Analysis
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Inspect the learned SVM term weights separating institutional reporting from
            sensational or unattributed phrasing.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('url-verify')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#132E54] shrink-0 cursor-pointer"
        >
          Verify a URL
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="font-display text-base font-bold text-[#0B1F3A] mb-1">
          Top Learned Term Magnitudes (Real Backend SVM Weights)
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Red bars strongly push toward FAKE; green bars push toward REAL
        </p>
        <div className="h-[340px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={combinedWeights}
              layout="vertical"
              margin={{ top: 4, right: 20, left: 36, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 12, fill: '#475569' }} />
              <YAxis type="category" dataKey="term" width={92} tick={{ fontSize: 12, fill: '#0B1F3A' }} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
              <Bar dataKey="weight" name="|SVM Weight|" radius={[0, 6, 6, 0]} maxBarSize={22}>
                {combinedWeights.map((entry) => (
                  <Cell
                    key={`${entry.side}-${entry.term}`}
                    fill={entry.side === 'FAKE' ? '#DC2626' : '#15803D'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {metrics && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h3 className="font-display font-bold text-emerald-800 mb-3">
              Credible Attribution Indicators
            </h3>
            <ul className="divide-y divide-slate-100 text-sm">
              {metrics.topRealTerms.map((item) => (
                <li key={item.term} className="py-2 flex items-center justify-between">
                  <span className="text-slate-700 font-medium">{item.term}</span>
                  <span className="font-mono text-xs text-emerald-700 tabular-nums">
                    {item.weight.toFixed(3)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h3 className="font-display font-bold text-red-800 mb-3">
              Sensational / Misleading Indicators
            </h3>
            <ul className="divide-y divide-slate-100 text-sm">
              {metrics.topFakeTerms.map((item) => (
                <li key={item.term} className="py-2 flex items-center justify-between">
                  <span className="text-slate-700 font-medium">{item.term}</span>
                  <span className="font-mono text-xs text-red-700 tabular-nums">
                    +{item.weight.toFixed(3)}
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

const SAMPLE_SHARING_BUCKETS = [
  { band: 'Contained (0–27)', count: 108, color: '#15803D' },
  { band: 'Watch (28–51)', count: 64, color: '#0284C7' },
  { band: 'Elevated (52–74)', count: 59, color: '#D97706' },
  { band: 'Viral Risk (75–100)', count: 54, color: '#DC2626' },
];

export function SharingAnalysisPage({ analyses }: AnalyticsProps) {
  const { user } = useAuth();
  const live = Boolean(user && analyses.length > 0);
  const [selectedId, setSelectedId] = useState<string>('sample-viral');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('origin');

  const options = useMemo(() => {
    const saved = analyses.slice(0, 6).map((a) => ({
      id: a.id,
      title: a.headline,
      score: a.propagationScore,
      prediction: a.prediction,
    }));
    return [
      ...saved,
      {
        id: 'sample-viral',
        title: 'Example: Sensational Health Hoax (Simulated High Spread)',
        score: 86,
        prediction: 'FAKE' as const,
      },
      {
        id: 'sample-contained',
        title: 'Example: Institutional Science Report (Simulated Low Spread)',
        score: 18,
        prediction: 'REAL' as const,
      },
    ];
  }, [analyses]);

  const active = options.find((o) => o.id === selectedId) || options[0];
  const isHigh = active.score >= 55;
  const activeEdges = Math.max(3, Math.round((active.score / 100) * 10));

  const nodes = [
    { id: 'origin', label: 'Earliest Observed Post', detail: 'First timestamp in the current observation window (not guaranteed original author).', x: 95, y: 180, r: 22, tier: 0 },
    { id: 'n1', label: 'X Repost Cluster', detail: 'Rapid text resharing node observed on short-form feeds.', x: 265, y: 90, r: 16, tier: 1 },
    { id: 'n2', label: 'Facebook Group Share', detail: 'Cross-posted summary inside public community threads.', x: 265, y: 180, r: 16, tier: 1 },
    { id: 'n3', label: 'Instagram Story / Reel', detail: 'Visual screenshot or reel caption relaying the claim.', x: 265, y: 270, r: 16, tier: 1 },
    { id: 'h1', label: 'Forum Hub', detail: 'Secondary aggregation point driving external clicks.', x: 465, y: 70, r: 19, tier: 2 },
    { id: 'h2', label: 'Amplifier Account', detail: 'High-reach relay increasing cross-platform velocity.', x: 465, y: 180, r: 21, tier: 2 },
    { id: 'h3', label: 'Regional Channel', detail: 'Localized reposting translating or reframing headline.', x: 465, y: 290, r: 19, tier: 2 },
    { id: 'w1', label: 'Wide Reach A', detail: 'Late-stage cascading shares among unverified readers.', x: 665, y: 110, r: 14, tier: 3 },
    { id: 'w2', label: 'Wide Reach B', detail: 'Broader viral exposure tier triggered by high urgency score.', x: 665, y: 180, r: 14, tier: 3 },
    { id: 'w3', label: 'Wide Reach C', detail: 'Downstream comment threads asking for verification links.', x: 665, y: 250, r: 14, tier: 3 },
  ];

  const edges = [
    ['origin', 'n1'],
    ['origin', 'n2'],
    ['origin', 'n3'],
    ['n1', 'h1'],
    ['n2', 'h2'],
    ['n3', 'h3'],
    ['n1', 'h2'],
    ['h1', 'w1'],
    ['h2', 'w2'],
    ['h3', 'w3'],
  ];

  const nodeMap = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const selectedNode = nodeMap[selectedNodeId] || nodes[0];

  const buckets = useMemo(() => {
    if (!live) return SAMPLE_SHARING_BUCKETS;
    const c = { contained: 0, watch: 0, elevated: 0, viral: 0 };
    analyses.forEach((a) => {
      if (a.propagationScore >= 75) c.viral += 1;
      else if (a.propagationScore >= 52) c.elevated += 1;
      else if (a.propagationScore >= 28) c.watch += 1;
      else c.contained += 1;
    });
    return [
      { band: 'Contained (0–27)', count: c.contained, color: '#15803D' },
      { band: 'Watch (28–51)', count: c.watch, color: '#0284C7' },
      { band: 'Elevated (52–74)', count: c.elevated, color: '#D97706' },
      { band: 'Viral Risk (75–100)', count: c.viral, color: '#DC2626' },
    ];
  }, [live, analyses]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <p className="text-xs font-semibold text-[#0284C7] mb-1">
          {live ? 'Live Risk Tiers · Simulated Network Graph' : 'Sample Demonstration Schematic'}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
          Sharing Network
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          Interactive node-link visualization illustrating how a claim can cascade across platforms
          based on its propagation risk score. Does not scrape private accounts or fabricate real
          original authors.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1">
          <label className="block text-xs font-semibold text-slate-500 mb-1.5">
            Select Claim to Visualize
          </label>
          <select
            value={active.id}
            onChange={(e) => setSelectedId(e.target.value)}
            className="w-full max-w-xl px-3.5 py-2 rounded-lg border border-slate-300 bg-[#F8FAFD] text-sm text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
          >
            {options.map((opt) => (
              <option key={opt.id} value={opt.id}>
                [{opt.prediction} · {opt.score}/100] {opt.title}
              </option>
            ))}
          </select>
        </div>
        <div className="text-left sm:text-right shrink-0">
          <p className="text-xs text-slate-500">Propagation Score</p>
          <p
            className={`font-mono text-3xl font-bold tabular-nums ${
              isHigh ? 'text-red-700' : 'text-emerald-700'
            }`}
          >
            {active.score}/100
          </p>
        </div>
      </div>

      <div className="bg-[#0B1F3A] rounded-2xl border border-slate-800 p-4 sm:p-6 overflow-x-auto space-y-4">
        <svg viewBox="0 0 760 360" className="w-full min-w-[640px] h-auto">
          {edges.map(([fromId, toId], idx) => {
            const from = nodeMap[fromId];
            const to = nodeMap[toId];
            const activeEdge = idx < activeEdges;
            return (
              <line
                key={`${fromId}-${toId}`}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke={
                  activeEdge ? (isHigh ? '#EF4444' : '#38BDF8') : 'rgba(255,255,255,0.14)'
                }
                strokeWidth={activeEdge ? 2.5 : 1.5}
                strokeDasharray={activeEdge ? undefined : '5 5'}
              />
            );
          })}

          {nodes.map((node) => {
            const reached =
              node.tier === 0 ||
              (node.tier === 1 && active.score >= 15) ||
              (node.tier === 2 && active.score >= 45) ||
              (node.tier === 3 && active.score >= 70);
            const isSelected = selectedNode.id === node.id;
            const fill = !reached
              ? '#1E3A5F'
              : node.tier === 0
                ? '#0284C7'
                : isHigh
                  ? '#DC2626'
                  : '#16A34A';
            return (
              <g
                key={node.id}
                onClick={() => setSelectedNodeId(node.id)}
                className="cursor-pointer"
              >
                {isSelected && (
                  <circle cx={node.x} cy={node.y} r={node.r + 7} fill={fill} opacity={0.35} />
                )}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.r}
                  fill={fill}
                  stroke={isSelected ? '#38BDF8' : reached ? '#FFFFFF' : '#475569'}
                  strokeWidth={isSelected ? 3 : reached ? 2 : 1}
                />
                <text
                  x={node.x}
                  y={node.y + node.r + 16}
                  textAnchor="middle"
                  fill={reached ? '#E2E8F0' : '#64748B'}
                  fontSize="11"
                  fontFamily="Public Sans, sans-serif"
                >
                  {node.label}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="bg-white/10 rounded-xl px-4 py-3 text-xs text-slate-200 border border-white/10">
          <p className="font-display font-bold text-white">
            Selected Node: {selectedNode.label}
          </p>
          <p className="mt-0.5 text-slate-300">{selectedNode.detail}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {buckets.map((b) => (
          <div key={b.band} className="bg-white rounded-xl border border-slate-200 p-5">
            <p className="text-xs font-medium text-slate-500">{b.band}</p>
            <p
              className="font-display text-3xl font-bold tabular-nums mt-1"
              style={{ color: b.color }}
            >
              {b.count}
            </p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="font-display text-base font-bold text-[#0B1F3A] mb-4">
          Distribution of Share-Velocity Risk Tiers
        </h2>
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={buckets} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="band" tick={{ fontSize: 12, fill: '#475569' }} />
              <YAxis tick={{ fontSize: 12, fill: '#475569' }} allowDecimals={false} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
              <Bar dataKey="count" name="Articles" radius={[6, 6, 0, 0]} maxBarSize={64}>
                {buckets.map((entry) => (
                  <Cell key={entry.band} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

interface EditableObservation {
  id: string;
  timestamp: string;
  platform: 'Instagram' | 'Facebook' | 'X' | 'Web';
  engagements: number;
}

const DEFAULT_OBSERVATIONS: EditableObservation[] = [
  { id: 'o1', timestamp: '2026-12-24T08:15', platform: 'X', engagements: 42 },
  { id: 'o2', timestamp: '2026-12-24T08:40', platform: 'X', engagements: 118 },
  { id: 'o3', timestamp: '2026-12-24T09:10', platform: 'Facebook', engagements: 205 },
  { id: 'o4', timestamp: '2026-12-24T09:35', platform: 'Instagram', engagements: 340 },
  { id: 'o5', timestamp: '2026-12-24T10:05', platform: 'X', engagements: 280 },
  { id: 'o6', timestamp: '2026-12-24T10:20', platform: 'Web', engagements: 95 },
  { id: 'o7', timestamp: '2026-12-24T11:15', platform: 'Facebook', engagements: 410 },
];

export function PropagationNetworkPage({ onNavigate }: AnalyticsProps) {
  const [rows, setRows] = useState<EditableObservation[]>(DEFAULT_OBSERVATIONS);
  const [result, setResult] = useState<PropagationMetrics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const calculate = async () => {
    setError(null);
    setLoading(true);
    try {
      const observations = rows.map((r) => ({
        timestamp: new Date(r.timestamp).toISOString(),
        platform: r.platform,
        engagements: Number(r.engagements) || 0,
      }));
      const res = await fetch('/api/propagation/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ observations }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not compute propagation velocity.');
      setResult(data as PropagationMetrics);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to calculate propagation metrics.');
    } finally {
      setLoading(false);
    }
  };

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      {
        id: `o-${Date.now()}`,
        timestamp: '2026-12-24T12:00',
        platform: 'X',
        engagements: 50,
      },
    ]);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0284C7] mb-1">
            Timestamped Velocity Calculator · Sample Pre-Filled Dataset
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
            News Propagation Analysis
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Enter timestamped public post observations to measure sharing speed, peak hourly
            volume, cross-platform spread, and the earliest observed post in the window (does not
            claim to know an unobserved original source).
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('sharing')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#0B1F3A] text-sm font-semibold shrink-0 cursor-pointer"
        >
          View Sharing Network
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Second-by-Second Reach Visualizer (stays paused until Play or preset clicked) */}
      <LiveReachGraph showPresets autoPlay={false} />

      {/* Editable Observations Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-[#0B1F3A] text-base">
              Observation Timeline Inputs
            </h2>
            <p className="text-xs text-slate-500">
              Edit, add, or remove timestamps, then calculate real backend velocity metrics.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={addRow}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0B1F3A] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Row
            </button>
            <button
              type="button"
              onClick={calculate}
              disabled={loading || rows.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Calculator className="w-3.5 h-3.5" />}
              Calculate Velocity
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFD] text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-3 py-2">Timestamp</th>
                <th className="px-3 py-2">Platform</th>
                <th className="px-3 py-2">Engagements</th>
                <th className="px-3 py-2 w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="px-3 py-2">
                    <input
                      type="datetime-local"
                      value={row.timestamp}
                      onChange={(e) =>
                        setRows((prev) =>
                          prev.map((r) => (r.id === row.id ? { ...r, timestamp: e.target.value } : r))
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-[#F8FAFD] text-xs"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <select
                      value={row.platform}
                      onChange={(e) =>
                        setRows((prev) =>
                          prev.map((r) =>
                            r.id === row.id
                              ? { ...r, platform: e.target.value as EditableObservation['platform'] }
                              : r
                          )
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-[#F8FAFD] text-xs"
                    >
                      <option value="X">X</option>
                      <option value="Facebook">Facebook</option>
                      <option value="Instagram">Instagram</option>
                      <option value="Web">Web</option>
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min={0}
                      value={row.engagements}
                      onChange={(e) =>
                        setRows((prev) =>
                          prev.map((r) =>
                            r.id === row.id ? { ...r, engagements: Number(e.target.value) } : r
                          )
                        )
                      }
                      className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-[#F8FAFD] text-xs tabular-nums"
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => setRows((prev) => prev.filter((r) => r.id !== row.id))}
                      aria-label="Remove row"
                      className="p-1.5 text-slate-400 hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {error && <p className="text-xs text-red-700 font-medium">{error}</p>}
      </div>

      {result && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-[11px] font-medium text-slate-500">Observed Posts</p>
              <p className="font-display text-2xl font-bold text-[#0B1F3A] tabular-nums mt-1">
                {result.totalObservations}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-[11px] font-medium text-slate-500">Propagation Speed</p>
              <p className="font-display text-2xl font-bold text-[#0284C7] tabular-nums mt-1">
                {result.estimatedPostsPerHour} / hr
              </p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-[11px] font-medium text-slate-500">Peak Hourly Posts</p>
              <p className="font-display text-2xl font-bold text-red-700 tabular-nums mt-1">
                {result.peakHourlyPosts}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-[11px] font-medium text-slate-500">Elapsed Window</p>
              <p className="font-display text-2xl font-bold text-[#0B1F3A] tabular-nums mt-1">
                {result.elapsedHours} hr
              </p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 col-span-2 lg:col-span-1">
              <p className="text-[11px] font-medium text-slate-500">Earliest Observed</p>
              <p className="font-mono text-xs font-semibold text-[#0B1F3A] mt-2">
                {result.earliestObserved
                  ? new Date(result.earliestObserved).toLocaleString()
                  : 'N/A'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6">
              <h2 className="font-display font-bold text-[#0B1F3A] text-base mb-1">
                Hourly Sharing Velocity
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Observed post volume aggregated by hour
              </p>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={result.hourlyTimeline}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#475569' }} allowDecimals={false} />
                    <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                    <Bar dataKey="posts" name="Posts" fill="#0284C7" radius={[6, 6, 0, 0]} maxBarSize={48} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6">
              <h2 className="font-display font-bold text-[#0B1F3A] text-base mb-1">
                Platform-Wise Comparison
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Spread across {result.crossPlatformCount} platform(s)
              </p>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={result.platformCounts}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="platform" tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#475569' }} allowDecimals={false} />
                    <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                    <Bar dataKey="count" name="Observations" fill="#0B1F3A" radius={[6, 6, 0, 0]} maxBarSize={56} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
