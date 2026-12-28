import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Printer,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { downloadSummaryReportPdf } from '../utils/pdfReport';
import type { AppRoute, IntegrationStatus, ModelMetrics, SavedAnalysis } from '../types';

interface ReportsProps {
  metrics: ModelMetrics | null;
  analyses: SavedAnalysis[];
  onNavigate: (route: AppRoute) => void;
}

export function ReportsPage({ metrics, analyses, onNavigate }: ReportsProps) {
  const fakeCount = analyses.filter((a) => a.prediction === 'FAKE').length;
  const realCount = analyses.filter((a) => a.prediction === 'REAL').length;

  const downloadCsv = () => {
    const header = [
      'Headline',
      'Prediction',
      'Confidence %',
      'Risk Level',
      'SVM Margin',
      'Propagation Score',
      'Keywords',
      'Timestamp',
    ];
    const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = analyses.map((a) =>
      [
        escape(a.headline),
        escape(a.prediction),
        a.confidence.toFixed(1),
        escape(a.riskLevel),
        a.svmMargin.toFixed(4),
        a.propagationScore,
        escape(a.topKeywords.join('; ')),
        escape(a.createdAt ? a.createdAt.toISOString() : ''),
      ].join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `misinfo-pulse-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadJson = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      modelMetrics: metrics,
      summary: { totalAnalyses: analyses.length, fakeCount, realCount },
      records: analyses.map((a) => ({
        ...a,
        createdAt: a.createdAt ? a.createdAt.toISOString() : null,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `misinfo-pulse-report-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0284C7] mb-1">Export & Documentation</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
            Reports
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Generate downloadable PDF summary reports, CSV exports, JSON bundles, or print views.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => downloadSummaryReportPdf(analyses, metrics)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download PDF
          </button>
          <button
            type="button"
            onClick={downloadCsv}
            disabled={analyses.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-[#0B1F3A] hover:bg-slate-50 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            Export CSV
          </button>
          <button
            type="button"
            onClick={downloadJson}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-[#0B1F3A] hover:bg-slate-50 text-xs font-semibold cursor-pointer"
          >
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] text-white text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pb-6 border-b border-slate-200">
          <div>
            <p className="text-xs text-slate-500">Saved Records</p>
            <p className="font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums">
              {analyses.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Fake Flagged</p>
            <p className="font-mono text-2xl font-bold text-red-700 tabular-nums">{fakeCount}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Real Identified</p>
            <p className="font-mono text-2xl font-bold text-emerald-700 tabular-nums">
              {realCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Holdout Accuracy</p>
            <p className="font-mono text-2xl font-bold text-[#0284C7] tabular-nums">
              {metrics ? `${metrics.accuracy.toFixed(1)}%` : '—'}
            </p>
          </div>
        </div>

        {analyses.length === 0 ? (
          <div className="text-center py-8 space-y-3">
            <p className="text-sm text-slate-600">
              No saved analyses available yet. Verify an article while signed in to populate report
              rows.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('analyze')}
              className="px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#132E54] cursor-pointer"
            >
              Open News Verification
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFD] text-xs font-semibold text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Headline</th>
                  <th className="px-4 py-3">Verdict</th>
                  <th className="px-4 py-3 text-right">Confidence</th>
                  <th className="px-4 py-3">Risk</th>
                  <th className="px-4 py-3 text-right">Propagation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analyses.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3 font-medium text-[#0B1F3A] max-w-sm truncate">
                      {a.headline}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          a.prediction === 'FAKE' ? 'text-red-700' : 'text-emerald-700'
                        }`}
                      >
                        {a.prediction === 'FAKE' ? (
                          <ShieldAlert className="w-3.5 h-3.5" />
                        ) : (
                          <ShieldCheck className="w-3.5 h-3.5" />
                        )}
                        {a.prediction}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                      {a.confidence.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{a.riskLevel}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                      {a.propagationScore}/100
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

interface SettingsPageProps {
  sidebarCollapsed: boolean;
  onToggleCollapse: () => void;
  onNavigate: (route: AppRoute) => void;
  integrations: IntegrationStatus | null;
}

export function SettingsPage({
  sidebarCollapsed,
  onToggleCollapse,
  onNavigate,
  integrations,
}: SettingsPageProps) {
  const [autoSave, setAutoSave] = useState<boolean>(() => {
    try {
      return localStorage.getItem('mp_autosave') !== 'false';
    } catch {
      return true;
    }
  });
  const [savedToast, setSavedToast] = useState(false);

  const handleToggleAutoSave = () => {
    const next = !autoSave;
    setAutoSave(next);
    try {
      localStorage.setItem('mp_autosave', String(next));
    } catch {
      // ignore storage errors
    }
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2000);
  };

  const integrationRows = integrations
    ? [
        integrations.svmEngine,
        integrations.geminiSearch,
        integrations.xApi,
        integrations.instagramApi,
        integrations.facebookApi,
      ]
    : [];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
      <div>
        <p className="text-xs font-semibold text-[#0284C7] mb-1">
          Workspace Preferences & Connections
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
          Settings
        </h1>
      </div>

      {savedToast && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 inline-flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          Preference saved locally.
        </div>
      )}

      {/* Integration Status Panel (Read-only — never exposes or asks for secret keys) */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="font-display font-bold text-[#0B1F3A] text-sm">
            Data Source & Integration Status
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Live backend connection states for ML modeling, web grounding, and official social
            APIs.
          </p>
        </div>
        <div className="divide-y divide-slate-100">
          {integrationRows.map((row) => (
            <div
              key={row.detail}
              className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div>
                <p className="text-xs font-semibold text-[#0B1F3A]">{row.detail}</p>
              </div>
              <span
                className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                  row.configured ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {row.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-200">
        <div className="p-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-[#0B1F3A] text-sm">
              Collapsed Left Sidebar
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Switch between full navigation rail and compact icon mode.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleCollapse}
            className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
              sidebarCollapsed ? 'bg-[#0284C7]' : 'bg-slate-300'
            }`}
            aria-label="Toggle collapsed sidebar"
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                sidebarCollapsed ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        <div className="p-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-[#0B1F3A] text-sm">
              Auto-Save Signed-In Verifications
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Automatically store predictions in Firestore history when signed in.
            </p>
          </div>
          <button
            type="button"
            onClick={handleToggleAutoSave}
            className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
              autoSave ? 'bg-[#0284C7]' : 'bg-slate-300'
            }`}
            aria-label="Toggle auto-save"
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                autoSave ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        <div className="p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-[#0B1F3A] text-sm">Account & Support</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage your analyst profile or contact the research team.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
            >
              Open Profile
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="px-4 py-2 rounded-lg bg-[#0B1F3A] text-xs font-semibold text-white hover:bg-[#132E54] cursor-pointer"
            >
              Contact Team
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
