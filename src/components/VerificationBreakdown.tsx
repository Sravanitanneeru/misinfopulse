import { CheckCircle2, Cpu, ExternalLink, HelpCircle, ShieldAlert, TableProperties } from 'lucide-react';
import type { EnsembleAnalysisResult, SourceComparisonRow } from '../types';

interface VerificationBreakdownProps {
  sourceComparison?: SourceComparisonRow[];
  modelEnsemble?: EnsembleAnalysisResult;
}

const STATUS_BADGE: Record<SourceComparisonRow['status'], string> = {
  Confirmed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Debunked: 'bg-rose-100 text-rose-800 border-rose-200',
  'Partial match': 'bg-sky-100 text-sky-800 border-sky-200',
  'No confirmation found': 'bg-amber-100 text-amber-800 border-amber-200',
  'No matching report': 'bg-slate-100 text-slate-700 border-slate-200',
  Unavailable: 'bg-slate-100 text-slate-500 border-slate-200',
};

export function VerificationBreakdown({
  sourceComparison,
  modelEnsemble,
}: VerificationBreakdownProps) {
  if ((!sourceComparison || sourceComparison.length === 0) && !modelEnsemble) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Multi-Source Comparison Table */}
      {sourceComparison && sourceComparison.length > 0 && (
        <div className="bg-white rounded-xl border border-indigo-100 overflow-hidden shadow-sm">
          <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-[#F9FBFF] to-[#F4F6FF] border-b border-indigo-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TableProperties className="w-4 h-4 text-indigo-600" />
              <h3 className="font-display font-bold text-sm text-[#0B1633]">
                Multi-Source Cross-Comparison Table
              </h3>
            </div>
            <span className="text-[11px] text-slate-500">
              PIB · Fact-Check · Google News · News Sites · GDELT · Corpus
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50/70">
                  <th className="py-2.5 px-4 font-semibold">Source</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-4 font-semibold">Result</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sourceComparison.map((row) => (
                  <tr key={row.source} className="hover:bg-indigo-50/30 transition-colors">
                    <td className="py-2.5 px-4">
                      <p className="font-semibold text-[#0B1633]">{row.source}</p>
                      <p className="text-[10px] text-slate-400">{row.category}</p>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${STATUS_BADGE[row.status]}`}
                      >
                        {row.status === 'Confirmed' && <CheckCircle2 className="w-3 h-3" />}
                        {row.status === 'Debunked' && <ShieldAlert className="w-3 h-3" />}
                        {row.status === 'No confirmation found' && <HelpCircle className="w-3 h-3" />}
                        {row.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-slate-700">
                      <p>{row.result}</p>
                      {row.sampleTitle && (
                        <p className="text-[11px] text-slate-500 truncate max-w-md mt-0.5">
                          “{row.sampleTitle}”
                        </p>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      {row.sampleUrl ? (
                        <a
                          href={row.sampleUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-indigo-700 hover:underline"
                        >
                          Open <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Multi-Model ML Ensemble Comparison */}
      {modelEnsemble && (
        <div className="bg-white rounded-xl border border-indigo-100 overflow-hidden shadow-sm">
          <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-[#F9FBFF] to-[#F6F4FF] border-b border-indigo-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-violet-600" />
              <h3 className="font-display font-bold text-sm text-[#0B1633]">
                ML Model Ensemble (TF-IDF · SVM · Logistic Regression · Random Forest)
              </h3>
            </div>
            <span
              className={`font-mono text-xs font-bold px-2.5 py-0.5 rounded-md ${
                modelEnsemble.prediction === 'FAKE'
                  ? 'bg-rose-100 text-rose-800'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              Ensemble: {modelEnsemble.predictionLabel} ({modelEnsemble.confidence.toFixed(1)}%)
            </span>
          </div>

          <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {modelEnsemble.models.map((m) => {
              const isFake = m.prediction === 'FAKE';
              return (
                <div
                  key={m.id}
                  className={`rounded-xl border p-3.5 space-y-2 ${
                    isFake ? 'border-rose-200/80 bg-rose-50/40' : 'border-emerald-200/80 bg-emerald-50/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-display font-bold text-sm text-[#0B1633]">{m.name}</p>
                      <p className="text-[10px] text-slate-500">{m.features}</p>
                    </div>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-md shrink-0 ${
                        isFake ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
                      }`}
                    >
                      {m.prediction}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                      <span className="text-slate-600">Confidence</span>
                      <span className="font-bold text-[#0B1633]">{m.confidence.toFixed(1)}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${isFake ? 'bg-rose-500' : 'bg-emerald-500'}`}
                        style={{ width: `${Math.min(100, m.confidence)}%` }}
                      />
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-500 font-mono tabular-nums">
                    Holdout benchmark accuracy: {m.holdoutAccuracy.toFixed(1)}%
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
