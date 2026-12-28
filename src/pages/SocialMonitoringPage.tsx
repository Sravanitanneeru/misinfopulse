import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  AlertTriangle,
  ExternalLink,
  Globe,
  HelpCircle,
  Loader2,
  Radio,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type {
  IntegrationStatus,
  LiveSocialVerificationResponse,
  PlatformSearchResponse,
  SocialPlatform,
} from '../types';

interface SocialMonitoringPageProps {
  platform: SocialPlatform;
  integrations: IntegrationStatus | null;
}

const PLATFORM_STYLE: Record<
  SocialPlatform,
  {
    label: string;
    heroGradient: string;
    accentText: string;
    accentBorder: string;
    barColor: string;
    samples: string[];
  }
> = {
  Instagram: {
    label: 'Instagram Monitoring',
    heroGradient: 'from-[#0B1633] via-[#3B1245] to-[#BE123C]',
    accentText: 'text-rose-600',
    accentBorder: 'border-rose-200',
    barColor: '#E11D48',
    samples: ['viral AI deepfake reel', 'fake celebrity death rumor', 'health remedy reel hoax'],
  },
  Facebook: {
    label: 'Facebook Monitoring',
    heroGradient: 'from-[#070F24] via-[#172554] to-[#0284C7]',
    accentText: 'text-sky-700',
    accentBorder: 'border-sky-200',
    barColor: '#0284C7',
    samples: ['viral forwarded message hoax', 'school holiday rumor', 'fake bank alert post'],
  },
  X: {
    label: 'X (Twitter) Monitoring',
    heroGradient: 'from-[#070F24] via-[#1E1B4B] to-[#0891B2]',
    accentText: 'text-indigo-700',
    accentBorder: 'border-indigo-200',
    barColor: '#4F46E5',
    samples: ['breaking earthquake claim', 'AI election video viral', 'airline crash rumor'],
  },
  YouTube: {
    label: 'YouTube Monitoring',
    heroGradient: 'from-[#070F24] via-[#450A0A] to-[#DC2626]',
    accentText: 'text-red-700',
    accentBorder: 'border-red-200',
    barColor: '#DC2626',
    samples: ['viral fake news video', 'fact check youtube scam', 'deepfake explainer'],
  },
};

const WATCH_INTERVAL_MS = 30000;

export function SocialMonitoringPage({ platform, integrations }: SocialMonitoringPageProps) {
  const [activeTab, setActiveTab] = useState<'live-web' | 'official-api'>('live-web');

  // Live Public Web Verification state
  const [liveQuery, setLiveQuery] = useState('');
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveData, setLiveData] = useState<LiveSocialVerificationResponse | null>(null);
  const [liveWatch, setLiveWatch] = useState(false);
  const [lastSearchedQuery, setLastSearchedQuery] = useState('');
  const activePlatformRef = useRef(platform);
  activePlatformRef.current = platform;

  // Official API / Demo Mode state
  const [apiQuery, setApiQuery] = useState('');
  const [allowDemo, setAllowDemo] = useState(false);
  const [apiLoading, setApiLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [apiData, setApiData] = useState<PlatformSearchResponse | null>(null);

  const theme = PLATFORM_STYLE[platform];

  const statusObj =
    platform === 'X'
      ? integrations?.xApi
      : platform === 'Instagram'
        ? integrations?.instagramApi
        : platform === 'YouTube'
          ? integrations?.youtubeApi
          : integrations?.facebookApi;

  // Reset results cleanly when user switches platform tab
  useEffect(() => {
    setLiveWatch(false);
    setLiveData(null);
    setLiveError(null);
    setLastSearchedQuery('');
    setApiData(null);
    setApiError(null);
  }, [platform]);

  const runLiveVerify = useCallback(
    async (queryToRun?: string, isAutoRefresh = false) => {
      const clean = (queryToRun ?? liveQuery).trim();
      if (clean.length < 2) {
        if (!isAutoRefresh) {
          setLiveError('Enter a keyword, viral claim, or topic (at least 2 characters).');
        }
        return;
      }

      const targetPlatform = platform;
      if (!isAutoRefresh) {
        setLiveError(null);
      }
      setLiveLoading(true);

      try {
        const res = await fetch('/api/social/live-verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ platform: targetPlatform, query: clean }),
        });
        const payload = await res.json();
        if (!res.ok) throw new Error(payload?.error || 'Live verification failed.');
        if (activePlatformRef.current === targetPlatform) {
          setLiveData(payload as LiveSocialVerificationResponse);
          setLastSearchedQuery(clean);
          setLiveError(null);
        }
      } catch (err) {
        if (activePlatformRef.current === targetPlatform) {
          setLiveError(
            err instanceof Error ? err.message : 'Unable to reach live verification service.'
          );
        }
      } finally {
        if (activePlatformRef.current === targetPlatform) {
          setLiveLoading(false);
        }
      }
    },
    [liveQuery, platform]
  );

  // Opt-in Live Watch 30s polling (strictly OFF by default until user enables it)
  useEffect(() => {
    if (!liveWatch || activeTab !== 'live-web' || !lastSearchedQuery) return;
    const timer = window.setInterval(() => {
      void runLiveVerify(lastSearchedQuery, true);
    }, WATCH_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [liveWatch, activeTab, lastSearchedQuery, runLiveVerify]);

  const runOfficialSearch = async (useDemoOverride?: boolean) => {
    const clean = apiQuery.trim();
    if (clean.length < 2) {
      setApiError('Enter a keyword or claim (at least 2 characters) to search.');
      return;
    }

    const demoFlag = useDemoOverride ?? allowDemo;
    setApiError(null);
    setApiLoading(true);
    setApiData(null);

    try {
      const res = await fetch('/api/social/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform, query: clean, allowDemo: demoFlag }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload?.error || 'Search failed.');
      setApiData(payload as PlatformSearchResponse);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to reach monitoring API.');
    } finally {
      setApiLoading(false);
    }
  };

  const hasTimeline =
    Boolean(liveData) &&
    (liveData?.propagation.hourlyTimeline.length ?? 0) > 0 &&
    liveData!.propagation.totalObservations > 0;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      {/* Platform Header Banner */}
      <section
        className={`rounded-2xl bg-gradient-to-r ${theme.heroGradient} text-white p-6 sm:p-7 shadow-lg shadow-indigo-950/10 relative overflow-hidden`}
      >
        <div className="pointer-events-none absolute -right-12 -top-12 w-52 h-52 rounded-full bg-white/10 blur-3xl" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-cyan-200">
              <Globe className="w-3.5 h-3.5" />
              <span>Real-Time Public Web &amp; Fact-Check Verification</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              {theme.label}
            </h1>
            <p className="text-xs sm:text-sm text-slate-200/90 max-w-2xl leading-relaxed">
              Live checks public news reports and fact-check debunks mentioning{' '}
              <strong>{platform === 'X' ? 'X (Twitter)' : platform}</strong> using Google News &amp;
              Bing News in real time. Direct private account scraping is never performed.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-300/40 text-emerald-100 text-xs font-semibold">
              <Radio className="w-3.5 h-3.5" />
              Live Public Web: Active
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 text-slate-100 text-xs font-semibold">
              Official API: {statusObj?.label || 'Checking...'}
            </span>
          </div>
        </div>
      </section>

      {/* Mode Switcher */}
      <div className="inline-flex p-1 rounded-xl bg-white border border-slate-200 shadow-sm">
        <button
          type="button"
          onClick={() => setActiveTab('live-web')}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer inline-flex items-center gap-2 ${
            activeTab === 'live-web'
              ? 'bg-[#0B1633] text-white shadow-sm'
              : 'text-slate-600 hover:text-[#0B1633]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          Live Web Verification
        </button>
        <button
          type="button"
          onClick={() => {
            setLiveWatch(false);
            setActiveTab('official-api');
          }}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer inline-flex items-center gap-2 ${
            activeTab === 'official-api'
              ? 'bg-[#0B1633] text-white shadow-sm'
              : 'text-slate-600 hover:text-[#0B1633]'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          Official API / Demo Mode
        </button>
      </div>

      {/* TAB 1: LIVE PUBLIC WEB & FACT-CHECK VERIFICATION */}
      {activeTab === 'live-web' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runLiveVerify();
            }}
            className="bg-white rounded-2xl border border-indigo-100 p-5 sm:p-6 shadow-sm space-y-4"
          >
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={liveQuery}
                  onChange={(e) => {
                    setLiveQuery(e.target.value);
                    if (liveError) setLiveError(null);
                  }}
                  placeholder={`Enter viral ${platform} claim, headline, or topic to verify live...`}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-[#F8FAFD] text-sm text-[#0B1633] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <button
                type="submit"
                disabled={liveLoading}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl mp-cta-gradient text-white text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {liveLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Radio className="w-4 h-4" />
                )}
                Verify Live on {platform}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-slate-500">Quick fill:</span>
                {theme.samples.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => {
                      setLiveQuery(sample);
                      setLiveError(null);
                    }}
                    className="px-2.5 py-1 rounded-md border border-slate-200 text-slate-700 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-800 transition-colors cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-2 text-slate-700 font-medium cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={liveWatch}
                    disabled={!lastSearchedQuery}
                    onChange={(e) => setLiveWatch(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 disabled:opacity-40"
                  />
                  <span className="inline-flex items-center gap-1.5">
                    {liveWatch && (
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    )}
                    Live Watch (30s)
                  </span>
                </label>

                {lastSearchedQuery && (
                  <button
                    type="button"
                    onClick={() => void runLiveVerify(lastSearchedQuery, false)}
                    disabled={liveLoading}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${liveLoading ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                )}
              </div>
            </div>
          </form>

          {liveError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 flex items-center gap-2.5 text-sm text-rose-800"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{liveError}</span>
            </div>
          )}

          {!liveData && !liveLoading && (
            <div className="bg-white rounded-2xl border border-dashed border-indigo-200 p-8 text-center space-y-2">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-50 to-cyan-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mx-auto">
                <Radio className="w-5 h-5" />
              </div>
              <h2 className="font-display text-base font-bold text-[#0B1633]">
                Ready for Live {platform} Verification
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
                Enter any viral claim or news topic above to check live Google News, Bing News, and
                fact-check feeds linked with {platform}. Enable <strong>Live Watch (30s)</strong>{' '}
                after your first search if you want automatic real-time updates.
              </p>
            </div>
          )}

          {liveData && (
            <div className="space-y-5">
              {/* Verdict Banner */}
              <div
                className={`rounded-2xl border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
                  liveData.verdict === 'DEBUNK FOUND'
                    ? 'bg-rose-50/90 border-rose-200'
                    : liveData.verdict === 'CORROBORATED'
                      ? 'bg-emerald-50/90 border-emerald-200'
                      : 'bg-amber-50/90 border-amber-200'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 text-white shadow-sm ${
                      liveData.verdict === 'DEBUNK FOUND'
                        ? 'bg-rose-600'
                        : liveData.verdict === 'CORROBORATED'
                          ? 'bg-emerald-600'
                          : 'bg-amber-500'
                    }`}
                  >
                    {liveData.verdict === 'DEBUNK FOUND' ? (
                      <ShieldAlert className="w-5 h-5" />
                    ) : liveData.verdict === 'CORROBORATED' ? (
                      <ShieldCheck className="w-5 h-5" />
                    ) : (
                      <HelpCircle className="w-5 h-5" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                      {platform} Live Verification · {liveData.providerLabel}
                    </p>
                    <h2
                      className={`font-display text-2xl font-extrabold ${
                        liveData.verdict === 'DEBUNK FOUND'
                          ? 'text-rose-800'
                          : liveData.verdict === 'CORROBORATED'
                            ? 'text-emerald-800'
                            : 'text-amber-800'
                      }`}
                    >
                      {liveData.verdict === 'DEBUNK FOUND'
                        ? 'DEBUNK / FAKE ALERT'
                        : liveData.verdict === 'CORROBORATED'
                          ? 'CORROBORATED IN LIVE REPORTS'
                          : 'UNVERIFIED (Insufficient Sources)'}
                    </h2>
                    <p className="text-sm text-slate-800 leading-relaxed">{liveData.summary}</p>
                    <p className="text-[11px] text-slate-600 pt-1">
                      Last checked:{' '}
                      <strong className="tabular-nums">
                        {new Date(liveData.checkedAt).toLocaleTimeString()}
                      </strong>{' '}
                      · {liveData.disclaimer}
                    </p>
                  </div>
                </div>
              </div>

              {/* Real Count KPIs — Zero fabricated likes/views */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl border border-indigo-100 p-4 shadow-sm">
                  <p className="text-xs font-semibold text-slate-500">Live Public Matches</p>
                  <p className="font-display text-2xl font-extrabold text-[#0B1633] tabular-nums mt-1">
                    {liveData.counts.total}
                  </p>
                </div>
                <div className={`bg-white rounded-xl border ${theme.accentBorder} p-4 shadow-sm`}>
                  <p className="text-xs font-semibold text-slate-500">
                    {platform} Direct Mentions
                  </p>
                  <p
                    className={`font-display text-2xl font-extrabold ${theme.accentText} tabular-nums mt-1`}
                  >
                    {liveData.counts.platformMentions}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-rose-200/80 p-4 shadow-sm">
                  <p className="text-xs font-semibold text-slate-500">Debunk / Fact-Checks</p>
                  <p className="font-display text-2xl font-extrabold text-rose-600 tabular-nums mt-1">
                    {liveData.counts.debunkAlerts} / {liveData.counts.factChecks}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-emerald-200/80 p-4 shadow-sm">
                  <p className="text-xs font-semibold text-slate-500">Observed Speed</p>
                  <p className="font-display text-2xl font-extrabold text-emerald-700 tabular-nums mt-1">
                    {liveData.propagation.estimatedPostsPerHour}
                    <span className="text-xs font-semibold text-slate-500 ml-1">rep/hr</span>
                  </p>
                </div>
              </div>

              {/* Real Timestamped Timeline Chart */}
              {hasTimeline && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <h3 className="font-display font-bold text-[#0B1633] text-base">
                        Real Timestamped Coverage Timeline
                      </h3>
                      <p className="text-xs text-slate-500">
                        Calculated strictly from published timestamps of matched public reports.
                      </p>
                    </div>
                    {liveData.propagation.earliestObserved && (
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        Earliest:{' '}
                        {new Date(liveData.propagation.earliestObserved).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  <div className="h-[220px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={liveData.propagation.hourlyTimeline}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#475569' }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                        <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                        <Bar
                          dataKey="posts"
                          name="Matched Reports"
                          fill={theme.barColor}
                          radius={[6, 6, 0, 0]}
                          maxBarSize={44}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {/* Matched Live Articles List */}
              {liveData.articles.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-display font-bold text-[#0B1633] text-base">
                    Matched Live Reports &amp; Fact-Checks ({liveData.articles.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {liveData.articles.map((article) => (
                      <article
                        key={article.id}
                        className={`bg-white rounded-xl border p-4 flex flex-col justify-between gap-3 transition-shadow hover:shadow-md ${
                          article.isDebunk ? 'border-rose-200' : 'border-slate-200'
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <span
                              className={`font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                                article.isDebunk
                                  ? 'bg-rose-100 text-rose-800'
                                  : article.matchType === 'fact-check'
                                    ? 'bg-amber-100 text-amber-800'
                                    : article.matchType === 'platform-report'
                                      ? 'bg-indigo-100 text-indigo-800'
                                      : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {article.isDebunk
                                ? 'Debunk Alert'
                                : article.matchType === 'fact-check'
                                  ? 'Fact-Check'
                                  : article.matchType === 'platform-report'
                                    ? `${platform} Report`
                                    : 'Related Coverage'}
                            </span>
                            <span className="text-slate-400 font-medium">{article.provider}</span>
                          </div>
                          <h4 className="text-sm font-semibold text-[#0B1633] leading-snug">
                            {article.title}
                          </h4>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
                          <span className="truncate">
                            {article.publisher}
                            {article.publishedAt
                              ? ` · ${new Date(article.publishedAt).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                })}`
                              : ''}
                          </span>
                          <a
                            href={article.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-indigo-700 font-semibold hover:underline shrink-0"
                          >
                            Open <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: OFFICIAL API / OPT-IN DEMONSTRATION MODE */}
      {activeTab === 'official-api' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runOfficialSearch();
            }}
            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
          >
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={apiQuery}
                  onChange={(e) => {
                    setApiQuery(e.target.value);
                    if (apiError) setApiError(null);
                  }}
                  placeholder={`Search official ${platform} API posts by keyword or claim...`}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-[#F8FAFD] text-sm text-[#0B1633] focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
                />
              </div>
              <button
                type="submit"
                disabled={apiLoading}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#0B1633] hover:bg-[#132E54] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {apiLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                Search Official API
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allowDemo}
                  onChange={(e) => setAllowDemo(e.target.checked)}
                  className="rounded border-slate-300 text-[#0284C7] focus:ring-[#0284C7]"
                />
                Allow clearly labeled Demonstration Mode when official API credentials are absent
              </label>
              <span className="text-slate-400">{statusObj?.detail}</span>
            </div>
          </form>

          {apiError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 flex items-center gap-2.5 text-sm text-red-800"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{apiError}</span>
            </div>
          )}

          {apiData && (
            <>
              <div
                className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm ${
                  apiData.mode === 'live'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : apiData.mode === 'demo'
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">
                      {apiData.mode === 'live'
                        ? 'Live Official API Data'
                        : apiData.mode === 'demo'
                          ? 'Demonstration Mode — Simulated Sample Records'
                          : apiData.mode === 'error'
                            ? 'API Request Error'
                            : 'Official API Credentials Not Configured'}
                    </p>
                    <p className="text-xs mt-0.5 leading-relaxed">{apiData.message}</p>
                  </div>
                </div>

                {apiData.mode === 'unconfigured' && (
                  <button
                    type="button"
                    onClick={() => {
                      setAllowDemo(true);
                      void runOfficialSearch(true);
                    }}
                    className="px-4 py-2 rounded-lg bg-[#0B1633] text-white text-xs font-semibold hover:bg-[#132E54] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Preview Demo Mode
                  </button>
                )}
              </div>

              {apiData.posts.length > 0 && (
                <>
                  <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Matching Posts</p>
                      <p className="font-display text-2xl font-bold text-[#0B1633] tabular-nums mt-1">
                        {apiData.metrics.matchingPosts}
                      </p>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Available Views</p>
                      <p className="font-display text-2xl font-bold text-[#0284C7] tabular-nums mt-1">
                        {apiData.metrics.totalViews !== null
                          ? apiData.metrics.totalViews.toLocaleString()
                          : 'N/A'}
                      </p>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Likes / Reactions</p>
                      <p className="font-display text-2xl font-bold text-[#0B1633] tabular-nums mt-1">
                        {apiData.metrics.totalLikes.toLocaleString()}
                      </p>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Comments</p>
                      <p className="font-display text-2xl font-bold text-[#0B1633] tabular-nums mt-1">
                        {apiData.metrics.totalComments.toLocaleString()}
                      </p>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Shares / Reposts</p>
                      <p className="font-display text-2xl font-bold text-[#0B1633] tabular-nums mt-1">
                        {apiData.metrics.totalShares.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200 p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <h2 className="font-display font-bold text-[#0B1633] text-base">
                        Hourly Engagement Growth
                      </h2>
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        Estimated speed: {apiData.propagation.estimatedPostsPerHour} posts/hr
                      </span>
                    </div>
                    <div className="h-[240px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={apiData.propagation.hourlyTimeline}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                          <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#475569' }} />
                          <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                          <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                          <Bar
                            dataKey="engagements"
                            name="Total Engagements"
                            fill="#0284C7"
                            radius={[6, 6, 0, 0]}
                            maxBarSize={48}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {apiData.posts.map((post) => (
                      <article
                        key={post.id}
                        className="bg-white rounded-xl border border-slate-200 p-5 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                          <span className="font-semibold text-[#0B1633]">{post.authorHandle}</span>
                          <span className="tabular-nums">
                            {new Date(post.publishedAt).toLocaleString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed">{post.text}</p>
                        {post.hashtags && post.hashtags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {post.hashtags.map((tag) => (
                              <span
                                key={tag}
                                className="text-[11px] font-mono text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-md"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs text-slate-500 tabular-nums">
                          <span>
                            Likes: {post.likes.toLocaleString()} · Comments:{' '}
                            {post.comments.toLocaleString()} · Shares: {post.shares.toLocaleString()}
                            {post.views !== null ? ` · Views: ${post.views.toLocaleString()}` : ''}
                          </span>
                          {post.url.startsWith('http') && (
                            <a
                              href={post.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#0284C7] font-semibold hover:underline"
                            >
                              View post <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
