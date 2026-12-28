import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Loader2, Share2, Trophy } from 'lucide-react';
import type { AppRoute, CrossPlatformComparisonResponse, SocialPlatform } from '../types';

interface PlatformSpreadCardProps {
  onNavigate: (route: AppRoute) => void;
}

const COLORS: Record<SocialPlatform, string> = {
  Facebook: '#0891B2',
  X: '#4F46E5',
  Instagram: '#E11D48',
  YouTube: '#DC2626',
};

const ROUTE_MAP: Record<SocialPlatform, AppRoute> = {
  Facebook: 'social-facebook',
  X: 'social-x',
  Instagram: 'social-instagram',
  YouTube: 'social-youtube',
};

export function PlatformSpreadCard({ onNavigate }: PlatformSpreadCardProps) {
  const [query, setQuery] = useState('viral government laptop claim');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<CrossPlatformComparisonResponse | null>(null);

  const runComparison = async (allowDemo: boolean) => {
    setLoading(true);
    try {
      const res = await fetch('/api/social/compare-platforms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, allowDemo }),
      });
      if (res.ok) {
        const json = (await res.json()) as CrossPlatformComparisonResponse;
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  };

  // Default 24-hour illustrative breakdown matching the user's specification (clearly labeled Demo)
  const chartData = data
    ? data.platforms
    : [
        { platform: 'Facebook' as SocialPlatform, label: 'Facebook', unit: 'posts' as const, count: 8000, engagements: 142500, sharePct: 47.1, mode: 'demo' as const },
        { platform: 'X' as SocialPlatform, label: 'X (Twitter)', unit: 'posts' as const, count: 5000, engagements: 96400, sharePct: 29.4, mode: 'demo' as const },
        { platform: 'Instagram' as SocialPlatform, label: 'Instagram', unit: 'posts' as const, count: 3000, engagements: 74200, sharePct: 17.6, mode: 'demo' as const },
        { platform: 'YouTube' as SocialPlatform, label: 'YouTube', unit: 'videos' as const, count: 1000, engagements: 58900, sharePct: 5.9, mode: 'demo' as const },
      ];

  const top = chartData[0];
  const isDemo = !data || data.mode === 'demo';

  return (
    <div className="bg-white rounded-2xl border border-cyan-100/90 shadow-sm overflow-hidden">
      <div className="h-1 bg-gradient-to-r from-cyan-500 via-indigo-500 to-rose-500" />
      <div className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-700 inline-flex items-center gap-1.5">
              <Share2 className="w-3.5 h-3.5" />
              5. Platform-Wise Spread (24 Hours) · {isDemo ? 'Demonstration Data' : 'Live Official APIs'}
            </p>
            <h2 className="font-display text-lg font-bold text-[#0B1633] mt-0.5">
              Which Platform Is Spreading the News More?
            </h2>
          </div>

          <div className="inline-flex items-center gap-2 rounded-xl bg-[#0B1633] text-white px-3.5 py-2 text-xs font-bold shrink-0 self-start">
            <Trophy className="w-4 h-4 text-amber-300" />
            <span>
              Answer: {top ? `${top.label} (${top.count.toLocaleString()} ${top.unit})` : 'No live data'}
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter claim keyword to compare across 4 platforms..."
            className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 bg-[#F8FAFD] text-xs sm:text-sm text-[#0B1633] focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => void runComparison(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B1633] hover:bg-[#132E54] text-white text-xs font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Compare (Demo 24h)
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void runComparison(false)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-cyan-200 bg-cyan-50 hover:bg-cyan-100 text-cyan-800 text-xs font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            Check Official APIs
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-7 h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip
                  formatter={(v, _name, item) => [
                    `${Number(v).toLocaleString()} ${(item?.payload as { unit?: string })?.unit || 'posts'}`,
                    '24h Volume',
                  ]}
                  contentStyle={{ borderRadius: 10, fontSize: 12 }}
                />
                <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={64}>
                  {chartData.map((entry) => (
                    <Cell key={entry.platform} fill={COLORS[entry.platform]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="lg:col-span-5 space-y-2.5">
            {chartData.map((item, idx) => (
              <button
                key={item.platform}
                type="button"
                onClick={() => onNavigate(ROUTE_MAP[item.platform])}
                className={`w-full text-left rounded-xl border p-3 transition-all hover:shadow-sm cursor-pointer ${
                  idx === 0 ? 'border-cyan-300 bg-cyan-50/50' : 'border-slate-200 bg-[#F8FAFD]'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#0B1633]">
                    #{idx + 1} {item.label}
                  </span>
                  <span className="font-mono font-bold text-[#0B1633] tabular-nums">
                    {item.count.toLocaleString()} {item.unit} · {item.sharePct}%
                  </span>
                </div>
                <div className="mt-1.5 h-2 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, item.sharePct)}%`,
                      backgroundColor: COLORS[item.platform],
                    }}
                  />
                </div>
              </button>
            ))}
          </div>
        </div>

        <p className="text-[11px] text-slate-500">
          {data?.note ||
            'DEMONSTRATION 24H SCENARIO — Official Meta/X/YouTube API tokens are absent, so sample counts (Facebook: 8,000, X: 5,000, Instagram: 3,000, YouTube: 1,000 videos) demonstrate platform comparison.'}
        </p>
      </div>
    </div>
  );
}
