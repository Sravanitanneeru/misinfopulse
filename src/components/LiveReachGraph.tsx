import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FastForward, Pause, Play, Radio, RotateCcw, TrendingUp } from 'lucide-react';

export interface ReachPoint {
  sec: number;
  label: string;
  totalReach: number;
  totalShares: number;
  reachPerSec: number;
  sharesPerSec: number;
  xReach: number;
  fbReach: number;
  igReach: number;
  webReach: number;
  xShares: number;
  fbShares: number;
  igShares: number;
  webShares: number;
  phase: 'Initial Launch' | 'Viral Acceleration' | 'Sustained Live' | 'Secondary Wave';
}

interface LiveReachGraphProps {
  /** Article headline or scenario name */
  title?: string;
  /** Real SVM prediction if linked to an analyzed article */
  prediction?: 'FAKE' | 'REAL' | 'UNVERIFIED';
  /** Computed 0-100 propagation risk score from backend SVM + stylometry */
  propagationScore?: number;
  /** Compact layout for embedding on cards */
  compact?: boolean;
  /** Start playing automatically on mount or when score changes */
  autoPlay?: boolean;
  /** Allow switching between Fake Viral vs Real Steady sample presets when no article is active */
  showPresets?: boolean;
}

type ViewMode = 'cumulative' | 'velocity' | 'platforms';
type WindowMode = 'sliding' | 'full';

const INITIAL_MARK_SECONDS = 60;
const SLIDING_WINDOW_SECONDS = 60;
const MAX_CACHED_SECONDS = 3600; // cap stored history at 1 hour for smooth rendering

function formatElapsed(sec: number): string {
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${mins}m ${String(rem).padStart(2, '0')}s`;
}

function getPlatformWeights(sec: number, normalized: number) {
  // Smooth continuous shift over time:
  // 0-60s: X leads breaking window; after 60s: Facebook & Instagram sustain resharing & echo waves.
  const t = Math.min(1, sec / 60);
  const postWave = sec > 60 ? Math.sin((sec - 60) * 0.065) * 0.05 : 0;
  const rawX = Math.max(0.20, 0.54 - t * 0.28 + (sec > 60 ? -0.02 - postWave * 0.5 : 0));
  const rawFb = Math.max(0.18, 0.20 + t * 0.13 + (sec > 60 ? 0.03 + postWave * 0.6 : 0));
  const rawIg = Math.max(0.14, 0.14 + Math.pow(t, 1.25) * 0.24 + (sec > 60 ? 0.04 + Math.max(0, postWave) : 0));
  const rawWeb = 0.12 + (1 - normalized) * 0.05;
  const sum = rawX + rawFb + rawIg + rawWeb;
  return {
    x: rawX / sum,
    fb: rawFb / sum,
    ig: rawIg / sum,
    web: rawWeb / sum,
  };
}

/**
 * Generates a deterministic continuous diffusion sequence from 0..endSec.
 * 0-60s follows a logistic curve parameterized by the backend SVM risk score;
 * after 60s it continues seamlessly with sustained live readings, reshares, and secondary echo waves.
 * Clearly labeled as a simulation model — NOT live official social API telemetry.
 */
function buildContinuousDiffusion(
  score: number,
  seedOffset: number,
  endSec: number
): {
  points: ReachPoint[];
  peakSec: number;
} {
  const normalized = Math.max(8, Math.min(100, score)) / 100;
  const carryingCapacity = Math.round(1800 + Math.pow(normalized, 2.2) * 48000);
  const growthRate = 0.08 + normalized * 0.14;
  const midpoint = 34 - normalized * 14;
  const baseShareRatio = 0.04 + normalized * 0.085;
  const baseline = 1 / (1 + Math.exp(-growthRate * (0 - midpoint)));

  const safeEnd = Math.min(MAX_CACHED_SECONDS, Math.max(INITIAL_MARK_SECONDS, endSec));
  const points: ReachPoint[] = [];

  let prevTotalReach = 0;
  let totalShares = 0;
  let peakSec = 0;
  let maxVelocity = 0;

  for (let s = 0; s <= safeEnd; s++) {
    let reachPerSec = 1;
    let totalReach = 1;
    let phase: ReachPoint['phase'] = 'Initial Launch';

    if (s <= INITIAL_MARK_SECONDS) {
      const rawLogistic = 1 / (1 + Math.exp(-growthRate * (s - midpoint)));
      const normalizedCurve = (rawLogistic - baseline) / (1 - baseline);
      const ripple = 1 + 0.06 * Math.sin(s * 0.85 + seedOffset) + 0.03 * Math.cos(s * 1.9);
      const computed = s === 0 ? 1 : Math.round(carryingCapacity * normalizedCurve);
      totalReach = Math.max(prevTotalReach, computed);
      const rawDelta = s === 0 ? 1 : Math.max(0, totalReach - prevTotalReach);
      reachPerSec = s === 0 ? 1 : Math.max(1, Math.round(rawDelta * ripple));
      phase = s < 15 ? 'Initial Launch' : 'Viral Acceleration';
    } else {
      // Sustained live stream after 60s: gentle decay floor + periodic secondary reshare waves
      const dt = s - INITIAL_MARK_SECONDS;
      const steadyBase = Math.max(
        6,
        Math.round((carryingCapacity * (0.0045 + normalized * 0.0075)) / (1 + dt * 0.0035))
      );
      const waveA = Math.max(0, Math.sin(dt * 0.095 + seedOffset));
      const waveB = Math.max(0, Math.sin(dt * 0.042 + seedOffset * 0.5));
      const waveBoost = 1 + waveA * (0.45 + normalized * 0.65) + waveB * 0.35;
      const microRipple = 1 + 0.09 * Math.sin(s * 0.77 + seedOffset) + 0.04 * Math.cos(s * 1.53);

      reachPerSec = Math.max(3, Math.round(steadyBase * waveBoost * microRipple));
      totalReach = prevTotalReach + reachPerSec;
      phase = waveA > 0.72 ? 'Secondary Wave' : 'Sustained Live';
    }

    // Reshare ratio stays slightly elevated during viral & secondary echo waves
    const shareWaveFactor =
      s > INITIAL_MARK_SECONDS && phase === 'Secondary Wave' ? 1.25 : 1.0;
    const sharesPerSec =
      s === 0 ? 0 : Math.max(1, Math.round(reachPerSec * baseShareRatio * shareWaveFactor));
    totalShares += sharesPerSec;

    if (reachPerSec > maxVelocity) {
      maxVelocity = reachPerSec;
      peakSec = s;
    }

    const w = getPlatformWeights(s, normalized);
    // Shares skew slightly heavier on X and Facebook than Web News
    const sx = w.x * 1.18;
    const sfb = w.fb * 1.12;
    const sig = w.ig * 0.96;
    const sweb = w.web * 0.55;
    const sSum = sx + sfb + sig + sweb;

    points.push({
      sec: s,
      label: formatElapsed(s),
      totalReach,
      totalShares,
      reachPerSec,
      sharesPerSec,
      xReach: Math.round(totalReach * w.x),
      fbReach: Math.round(totalReach * w.fb),
      igReach: Math.round(totalReach * w.ig),
      webReach: Math.round(totalReach * w.web),
      xShares: Math.round(totalShares * (sx / sSum)),
      fbShares: Math.round(totalShares * (sfb / sSum)),
      igShares: Math.round(totalShares * (sig / sSum)),
      webShares: Math.round(totalShares * (sweb / sSum)),
      phase,
    });

    prevTotalReach = totalReach;
  }

  return { points, peakSec };
}

export function LiveReachGraph({
  title,
  prediction,
  propagationScore,
  compact = false,
  autoPlay = false,
  showPresets = false,
}: LiveReachGraphProps) {
  const [preset, setPreset] = useState<'fake' | 'real'>('fake');
  const [viewMode, setViewMode] = useState<ViewMode>('platforms');
  const [windowMode, setWindowMode] = useState<WindowMode>('sliding');
  const [speed, setSpeed] = useState<1 | 2 | 5 | 10>(2);
  const [isPlaying, setIsPlaying] = useState<boolean>(autoPlay);
  const [currentSec, setCurrentSec] = useState<number>(0);

  const effectiveScore =
    typeof propagationScore === 'number'
      ? propagationScore
      : preset === 'fake'
        ? 86
        : 24;

  const effectivePrediction: 'FAKE' | 'REAL' | 'UNVERIFIED' =
    prediction ?? (preset === 'fake' ? 'FAKE' : 'REAL');

  const isHighRisk = effectivePrediction === 'FAKE' || effectiveScore >= 55;
  const primaryColor = isHighRisk ? '#E11D48' : '#0284C7';
  const fillColor = isHighRisk ? '#FB7185' : '#38BDF8';

  const seedOffset = useMemo(() => {
    const str = title || preset;
    let sum = 0;
    for (let i = 0; i < str.length; i++) sum += str.charCodeAt(i);
    return (sum % 17) * 0.4;
  }, [title, preset]);

  // Expand curve cache in clean 60s chunks as live time moves past 60s
  const targetEndSec = Math.max(120, Math.ceil((currentSec + 30) / 60) * 60);

  const { points, peakSec } = useMemo(
    () => buildContinuousDiffusion(effectiveScore, seedOffset, targetEndSec),
    [effectiveScore, seedOffset, targetEndSec]
  );

  // Restart timeline smoothly when a new analyzed article comes in
  useEffect(() => {
    if (typeof propagationScore === 'number') {
      setCurrentSec(0);
      setIsPlaying(autoPlay);
    }
  }, [propagationScore, title, autoPlay]);

  // Continuous live tick loop — never stops at 60s!
  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs = Math.max(100, Math.round(1000 / speed));
    const timer = window.setInterval(() => {
      setCurrentSec((prev) => {
        if (prev >= MAX_CACHED_SECONDS) {
          setIsPlaying(false);
          return MAX_CACHED_SECONDS;
        }
        return prev + 1;
      });
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, speed]);

  const safeCurrentIdx = Math.min(points.length - 1, currentSec);
  const latest = points[safeCurrentIdx] || points[0];

  const { visibleData, domainStart, domainEnd } = useMemo(() => {
    const sliceAll = points.slice(0, safeCurrentIdx + 1);
    if (windowMode === 'sliding' && safeCurrentIdx > SLIDING_WINDOW_SECONDS) {
      const start = safeCurrentIdx - SLIDING_WINDOW_SECONDS;
      return {
        visibleData: sliceAll.slice(start),
        domainStart: start,
        domainEnd: safeCurrentIdx,
      };
    }
    return {
      visibleData: sliceAll,
      domainStart: 0,
      domainEnd: Math.max(INITIAL_MARK_SECONDS, safeCurrentIdx),
    };
  }, [points, safeCurrentIdx, windowMode]);

  const windowMaxReach = useMemo(() => {
    const maxVal = visibleData.reduce((m, p) => Math.max(m, p.totalReach), 100);
    return Math.ceil(maxVal * 1.08);
  }, [visibleData]);

  const windowMaxVelocity = useMemo(() => {
    const maxVal = visibleData.reduce((m, p) => Math.max(m, p.reachPerSec), 20);
    return Math.max(20, Math.ceil(maxVal * 1.2));
  }, [visibleData]);

  const windowMaxPlatform = useMemo(() => {
    const maxVal = visibleData.reduce(
      (m, p) => Math.max(m, p.xReach, p.fbReach, p.igReach, p.webReach),
      50
    );
    return Math.ceil(maxVal * 1.12);
  }, [visibleData]);

  const recentFeed = useMemo(
    () => visibleData.slice(-5).reverse(),
    [visibleData]
  );

  const platformRanking = useMemo(() => {
    const denom = Math.max(1, latest.xReach + latest.fbReach + latest.igReach + latest.webReach);
    return [
      { id: 'x', name: 'X (Twitter)', reach: latest.xReach, shares: latest.xShares, color: '#4F46E5' },
      { id: 'fb', name: 'Facebook', reach: latest.fbReach, shares: latest.fbShares, color: '#0891B2' },
      { id: 'ig', name: 'Instagram', reach: latest.igReach, shares: latest.igShares, color: '#E11D48' },
      { id: 'web', name: 'Web News', reach: latest.webReach, shares: latest.webShares, color: '#059669' },
    ]
      .map((item) => ({
        ...item,
        sharePct: Number(((item.reach / denom) * 100).toFixed(1)),
      }))
      .sort((a, b) => b.reach - a.reach);
  }, [latest]);

  const topPlatform = platformRanking[0];
  const isPast60 = currentSec > INITIAL_MARK_SECONDS;
  const scrubberMax = Math.max(180, Math.ceil((currentSec + 60) / 60) * 60);

  const handleReset = () => {
    setCurrentSec(0);
    setIsPlaying(true);
  };

  const handleJumpForward = () => {
    if (currentSec < INITIAL_MARK_SECONDS) {
      setCurrentSec(INITIAL_MARK_SECONDS + 5);
    } else {
      setCurrentSec((prev) => Math.min(MAX_CACHED_SECONDS, prev + 30));
    }
    setIsPlaying(true);
  };

  const handlePresetSwitch = (next: 'fake' | 'real') => {
    setPreset(next);
    setCurrentSec(0);
    setIsPlaying(true);
  };

  return (
    <div className="bg-white rounded-2xl border border-indigo-100/90 shadow-lg shadow-indigo-950/[0.06] overflow-hidden">
      {/* Vibrant Accent Header */}
      <div className="h-1 mp-accent-bar" />
      <div className="p-5 sm:p-6 border-b border-indigo-100/70 bg-gradient-to-r from-[#F9FBFF] via-white to-[#F6F4FF] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-indigo-600 uppercase tracking-wider">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isPlaying
                      ? isPast60
                        ? 'bg-emerald-500 animate-pulse'
                        : 'bg-rose-500 animate-pulse'
                      : 'bg-indigo-400'
                  }`}
                />
                {isPast60 ? <Radio className="w-3.5 h-3.5 text-emerald-600" /> : <TrendingUp className="w-3.5 h-3.5" />}
                {isPlaying
                  ? isPast60
                    ? 'Continuous Live (60s+)'
                    : 'Playing Second-by-Second Reach'
                  : 'Continuous Live Reach Preview'}
              </span>
              <span className="text-[11px] text-slate-400">·</span>
              <span className="text-[11px] font-medium text-slate-500">
                Simulated projection from SVM risk score ({effectiveScore}/100)
              </span>
              {currentSec > 0 && (
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                    latest.phase === 'Secondary Wave'
                      ? 'bg-violet-100 text-violet-800'
                      : latest.phase === 'Sustained Live'
                        ? 'bg-emerald-100 text-emerald-800'
                        : latest.phase === 'Viral Acceleration'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-sky-100 text-sky-800'
                  }`}
                >
                  {latest.phase}
                </span>
              )}
            </div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0B1633] leading-snug">
              {title
                ? title
                : preset === 'fake'
                  ? 'High-Risk Viral News Spread (Continuous Live)'
                  : 'Credible News Steady Reach (Continuous Live)'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {showPresets && (
              <div className="inline-flex rounded-lg border border-indigo-100 bg-white p-0.5 text-xs shadow-sm">
                <button
                  type="button"
                  onClick={() => handlePresetSwitch('fake')}
                  className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
                    preset === 'fake'
                      ? 'bg-gradient-to-r from-rose-600 to-orange-500 text-white shadow-sm'
                      : 'text-slate-600 hover:text-[#0B1633]'
                  }`}
                >
                  Fake Spike
                </button>
                <button
                  type="button"
                  onClick={() => handlePresetSwitch('real')}
                  className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
                    preset === 'real'
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-sm'
                      : 'text-slate-600 hover:text-[#0B1633]'
                  }`}
                >
                  Real Steady
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg mp-cta-gradient text-white text-xs font-semibold cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? 'Pause' : currentSec > 0 ? 'Resume' : 'Play'}
            </button>

            <button
              type="button"
              onClick={handleJumpForward}
              title={currentSec < 60 ? 'Jump straight past 60s to see live readings & shares' : 'Skip forward 30 seconds'}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold cursor-pointer"
            >
              <FastForward className="w-3.5 h-3.5" />
              {currentSec < 60 ? 'Jump 60s+' : '+30s'}
            </button>

            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset timer to 0 seconds"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <div className="inline-flex rounded-lg border border-indigo-100 bg-white p-0.5 text-[11px] font-mono shadow-sm">
              {([1, 2, 5, 10] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`px-2 py-1 rounded font-semibold cursor-pointer ${
                    speed === s ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-indigo-700'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live KPI Row: Elapsed + Total Readings + Total Shares + Rates */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-1">
          <div className="rounded-xl bg-white border border-indigo-100 px-3.5 py-2.5 shadow-sm">
            <p className="text-[11px] text-indigo-600 font-semibold">Live Clock</p>
            <p className="font-mono text-xl font-bold text-[#0B1633] tabular-nums">
              {formatElapsed(currentSec)}
            </p>
            <p className="text-[10px] text-slate-500">
              {isPast60 ? 'Past 60s · Live' : '0s–60s launch'}
            </p>
          </div>
          <div className="rounded-xl bg-white border border-rose-100 px-3.5 py-2.5 shadow-sm">
            <p className="text-[11px] text-rose-600 font-semibold">Total Readings</p>
            <p className="font-mono text-xl font-bold tabular-nums" style={{ color: primaryColor }}>
              {latest.totalReach.toLocaleString()}
            </p>
            <p className="text-[10px] text-slate-500">Cumulative views</p>
          </div>
          <div className="rounded-xl bg-white border border-violet-100 px-3.5 py-2.5 shadow-sm">
            <p className="text-[11px] text-violet-700 font-semibold">Total Shares</p>
            <p className="font-mono text-xl font-bold text-violet-700 tabular-nums">
              {latest.totalShares.toLocaleString()}
            </p>
            <p className="text-[10px] text-slate-500">Cumulative reshares</p>
          </div>
          <div className="rounded-xl bg-white border border-cyan-100 px-3.5 py-2.5 shadow-sm">
            <p className="text-[11px] text-cyan-700 font-semibold">Reading / Sec</p>
            <p className="font-mono text-xl font-bold text-[#0B1633] tabular-nums">
              +{latest.reachPerSec.toLocaleString()}
            </p>
            <p className="text-[10px] text-slate-500">Live rate now</p>
          </div>
          <div className="rounded-xl bg-white border border-emerald-100 px-3.5 py-2.5 shadow-sm col-span-2 sm:col-span-1">
            <p className="text-[11px] text-emerald-700 font-semibold">Sharing / Sec</p>
            <p className="font-mono text-xl font-bold text-[#0B1633] tabular-nums">
              +{latest.sharesPerSec.toLocaleString()}
            </p>
            <p className="text-[10px] text-slate-500">Live shares now</p>
          </div>
        </div>

        {/* Chart View & Window Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-slate-200 bg-[#F8FAFD] p-1 text-xs">
            {([
              { id: 'platforms', label: 'By Platform' },
              { id: 'cumulative', label: 'Readings & Shares' },
              { id: 'velocity', label: 'Sec-to-Sec Speed' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === tab.id
                    ? 'bg-white text-[#0B1633] shadow-sm'
                    : 'text-slate-600 hover:text-[#0B1633]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setWindowMode('sliding')}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${
                windowMode === 'sliding' ? 'bg-[#0B1633] text-white' : 'text-slate-600 hover:text-[#0B1633]'
              }`}
            >
              Live 60s Window
            </button>
            <button
              type="button"
              onClick={() => setWindowMode('full')}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${
                windowMode === 'full' ? 'bg-[#0B1633] text-white' : 'text-slate-600 hover:text-[#0B1633]'
              }`}
            >
              Full History (0s–Now)
            </button>
          </div>
        </div>
      </div>

      {/* Main Chart Canvas */}
      <div className="p-5 sm:p-6">
        <div className={`relative ${compact ? 'h-[260px] w-full' : 'h-[320px] w-full'}`}>
          {currentSec === 0 && !isPlaying && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-xl bg-white/80 backdrop-blur-[1px] text-center px-4">
              <p className="font-display text-sm font-bold text-[#0B1633]">
                Ready for continuous live reading &amp; sharing
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-md">
                Starts at 0s and keeps streaming past 60s continuously with live readings, total
                shares, and echo waves. Nothing runs until you press Play.
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPlaying(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg mp-cta-gradient text-white text-xs font-semibold cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Play Live
                </button>
                <button
                  type="button"
                  onClick={handleJumpForward}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold cursor-pointer"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  Jump to 60s+
                </button>
              </div>
            </div>
          )}

          <ResponsiveContainer width="100%" height="100%">
            {viewMode === 'cumulative' ? (
              <AreaChart data={visibleData} margin={{ top: 10, right: 16, left: -4, bottom: 4 }}>
                <defs>
                  <linearGradient id="reachGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={fillColor} stopOpacity={0.32} />
                    <stop offset="95%" stopColor={fillColor} stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="shareGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#7C3AED" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="sec"
                  type="number"
                  domain={[domainStart, domainEnd]}
                  tickFormatter={(v) => formatElapsed(Number(v))}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <YAxis
                  domain={[0, windowMaxReach]}
                  tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : `${v}`)}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <Tooltip
                  labelFormatter={(label) => `Elapsed ${formatElapsed(Number(label))}`}
                  formatter={(value) => Number(value).toLocaleString()}
                  contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {domainStart <= INITIAL_MARK_SECONDS && domainEnd >= INITIAL_MARK_SECONDS && currentSec >= 55 && (
                  <ReferenceLine
                    x={INITIAL_MARK_SECONDS}
                    stroke="#059669"
                    strokeDasharray="4 4"
                    label={{ value: '60s → Live', position: 'top', fontSize: 10, fill: '#059669' }}
                  />
                )}
                {peakSec >= domainStart && peakSec <= domainEnd && currentSec >= peakSec && (
                  <ReferenceLine
                    x={peakSec}
                    stroke="#0B1633"
                    strokeDasharray="3 3"
                    label={{ value: `Peak (${formatElapsed(peakSec)})`, position: 'insideTopRight', fontSize: 10, fill: '#0B1633' }}
                  />
                )}
                <Area
                  type="monotone"
                  dataKey="totalReach"
                  name="Total Readings"
                  stroke={primaryColor}
                  strokeWidth={2.5}
                  fill="url(#reachGrad)"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="totalShares"
                  name="Total Shares"
                  stroke="#7C3AED"
                  strokeWidth={2.2}
                  fill="url(#shareGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            ) : viewMode === 'velocity' ? (
              <AreaChart data={visibleData} margin={{ top: 10, right: 16, left: -4, bottom: 4 }}>
                <defs>
                  <linearGradient id="velGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284C7" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#0284C7" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="sec"
                  type="number"
                  domain={[domainStart, domainEnd]}
                  tickFormatter={(v) => formatElapsed(Number(v))}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <YAxis
                  domain={[0, windowMaxVelocity]}
                  tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${v}`)}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <Tooltip
                  labelFormatter={(label) => `Elapsed ${formatElapsed(Number(label))}`}
                  formatter={(value) => Number(value).toLocaleString()}
                  contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {domainStart <= INITIAL_MARK_SECONDS && domainEnd >= INITIAL_MARK_SECONDS && currentSec >= 55 && (
                  <ReferenceLine
                    x={INITIAL_MARK_SECONDS}
                    stroke="#059669"
                    strokeDasharray="4 4"
                    label={{ value: '60s → Live', position: 'top', fontSize: 10, fill: '#059669' }}
                  />
                )}
                <Area
                  type="monotone"
                  dataKey="reachPerSec"
                  name="Readings / sec"
                  stroke="#0284C7"
                  strokeWidth={2.5}
                  fill="url(#velGrad)"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="sharesPerSec"
                  name="Shares / sec"
                  stroke="#E11D48"
                  strokeWidth={2.2}
                  fillOpacity={0}
                  isAnimationActive={false}
                />
              </AreaChart>
            ) : (
              <LineChart data={visibleData} margin={{ top: 10, right: 16, left: -4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="sec"
                  type="number"
                  domain={[domainStart, domainEnd]}
                  tickFormatter={(v) => formatElapsed(Number(v))}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <YAxis
                  domain={[0, windowMaxPlatform]}
                  tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : `${v}`)}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <Tooltip
                  labelFormatter={(label) => `Elapsed ${formatElapsed(Number(label))}`}
                  formatter={(value) => Number(value).toLocaleString()}
                  contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {domainStart <= INITIAL_MARK_SECONDS && domainEnd >= INITIAL_MARK_SECONDS && currentSec >= 55 && (
                  <ReferenceLine
                    x={INITIAL_MARK_SECONDS}
                    stroke="#059669"
                    strokeDasharray="4 4"
                    label={{ value: '60s → Live', position: 'top', fontSize: 10, fill: '#059669' }}
                  />
                )}
                <Line type="monotone" dataKey="xReach" name="X (Twitter)" stroke="#4F46E5" strokeWidth={2.5} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="fbReach" name="Facebook" stroke="#0891B2" strokeWidth={2.5} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="igReach" name="Instagram" stroke="#E11D48" strokeWidth={2.5} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="webReach" name="Web News" stroke="#059669" strokeWidth={2.2} dot={false} isAnimationActive={false} />
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* Dynamic Continuous Scrubber Slider */}
        <div className="mt-4 flex items-center gap-3">
          <span className="font-mono text-[11px] text-slate-400 tabular-nums">0s</span>
          <input
            type="range"
            min={0}
            max={scrubberMax}
            value={currentSec}
            onChange={(e) => {
              setIsPlaying(false);
              setCurrentSec(Number(e.target.value));
            }}
            aria-label="Scrub live timeline"
            className="flex-1 accent-[#0B1633] cursor-pointer"
          />
          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
            {formatElapsed(scrubberMax)}+
          </span>
        </div>

        {/* Live Platform Readings + Shares Ranking */}
        <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-[#0B1633]">
                Live Platform Readings &amp; Shares (at t = {formatElapsed(currentSec)})
              </h3>
              <p className="text-[11px] text-slate-500">
                Continuous projection past 60s showing both total readings and reshares per platform (simulated model).
              </p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-lg bg-[#0B1633] text-white px-3 py-1.5 text-xs font-semibold shrink-0">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: currentSec === 0 ? '#94A3B8' : topPlatform.color }}
              />
              <span>
                {currentSec === 0
                  ? 'Waiting to start (0s)'
                  : `#1 Leading: ${topPlatform.name} (${topPlatform.sharePct}%)`}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {platformRanking.map((p, idx) => (
              <div
                key={p.id}
                className={`rounded-xl border p-3 ${
                  idx === 0
                    ? 'border-[#0284C7]/60 bg-sky-50/50'
                    : 'border-slate-200 bg-[#F8FAFD]'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#0B1633]">
                    #{idx + 1} {p.name}
                  </span>
                  <span className="font-mono font-bold tabular-nums text-[#0B1633]">
                    {p.sharePct}%
                  </span>
                </div>
                <div className="mt-2 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-[width] duration-200"
                    style={{ width: `${Math.min(100, p.sharePct)}%`, backgroundColor: p.color }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] tabular-nums">
                  <span className="text-slate-700 font-semibold">
                    {p.reach.toLocaleString()} reads
                  </span>
                  <span className="text-violet-700 font-semibold">
                    {p.shares.toLocaleString()} shares
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Continuous Second-by-Second Ticker Strip */}
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-5 gap-2">
          {recentFeed.map((pt, idx) => (
            <div
              key={pt.sec}
              className={`rounded-lg px-3 py-2 text-[11px] border ${
                idx === 0
                  ? 'bg-[#0B1633] text-white border-[#0B1633]'
                  : 'bg-[#F8FAFD] text-slate-600 border-slate-100'
              }`}
            >
              <div className="flex items-center justify-between font-mono font-semibold">
                <span>t = {formatElapsed(pt.sec)}</span>
                <span className={idx === 0 ? 'text-[#38BDF8]' : 'text-[#0284C7]'}>
                  +{pt.reachPerSec.toLocaleString()}/s
                </span>
              </div>
              <p className={`mt-0.5 tabular-nums ${idx === 0 ? 'text-slate-200' : 'text-slate-600'}`}>
                Reads: {pt.totalReach.toLocaleString()}
              </p>
              <p className={`tabular-nums ${idx === 0 ? 'text-violet-300' : 'text-violet-600'}`}>
                Shares: {pt.totalShares.toLocaleString()} (+{pt.sharesPerSec}/s)
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
