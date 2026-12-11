import React from 'react';
import { Sparkles } from 'lucide-react';
import type { AIAnalysisResult, DatasetProfile } from '../types/analytics';

interface StatisticalViewProps {
  profile: DatasetProfile | null;
  analysis: AIAnalysisResult | null;
  isAnalyzing: boolean;
  onRunAIAnalysis: () => void;
  onGoToUpload: () => void;
}

export function StatisticalView({
  profile,
  analysis,
  isAnalyzing,
  onRunAIAnalysis,
  onGoToUpload,
}: StatisticalViewProps) {
  if (!profile) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <h2 className="font-display text-lg font-semibold text-slate-900">No Dataset Loaded</h2>
        <p className="mt-1 text-sm text-slate-600">
          Upload a dataset to view descriptive statistics, correlation pairs, and AI-recommended statistical tests.
        </p>
        <button
          type="button"
          onClick={onGoToUpload}
          className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Upload Dataset
        </button>
      </div>
    );
  }

  const numericColumns = profile.columns.filter((c) => c.inferredType === 'numerical');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Statistical Analysis
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Computed descriptive statistics and dynamic statistical test recommendations for{' '}
          <span className="font-mono text-slate-900">{profile.fileName}</span>.
        </p>
      </div>

      {/* Live Descriptive Statistics Table */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Computed Descriptive Statistics ({numericColumns.length} Numerical Columns)
          </h2>
        </div>

        {numericColumns.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">
            No numerical columns were detected for parametric descriptive statistics.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Column</th>
                  <th className="px-4 py-3 text-right font-semibold">Mean</th>
                  <th className="px-4 py-3 text-right font-semibold">Median</th>
                  <th className="px-4 py-3 text-right font-semibold">Std Dev</th>
                  <th className="px-4 py-3 text-right font-semibold">Min</th>
                  <th className="px-4 py-3 text-right font-semibold">Q1</th>
                  <th className="px-4 py-3 text-right font-semibold">Q3</th>
                  <th className="px-4 py-3 text-right font-semibold">Max</th>
                  <th className="px-4 py-3 text-right font-semibold">Skewness</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {numericColumns.map((col) => (
                  <tr key={col.name} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-mono font-semibold text-slate-900">
                      {col.name}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {col.mean?.toLocaleString() ?? '-'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {col.median?.toLocaleString() ?? '-'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {col.stdDev?.toLocaleString() ?? '-'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600">
                      {col.min?.toLocaleString() ?? '-'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600">
                      {col.q1?.toLocaleString() ?? '-'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600">
                      {col.q3?.toLocaleString() ?? '-'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600">
                      {col.max?.toLocaleString() ?? '-'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {col.skewness?.toFixed(2) ?? '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Top Correlation Pairs */}
      {profile.correlations.topPairs.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Strongest Linear Relationships (Pearson r)
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {profile.correlations.topPairs.slice(0, 6).map((pair) => (
              <div
                key={`${pair.colA}-${pair.colB}`}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs"
              >
                <span className="truncate font-mono text-slate-800 pr-2">
                  {pair.colA} × {pair.colB}
                </span>
                <span
                  className={`font-mono font-bold tabular-nums ${
                    pair.r >= 0 ? 'text-blue-700' : 'text-red-700'
                  }`}
                >
                  {pair.r >= 0 ? '+' : ''}
                  {pair.r.toFixed(3)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI Recommended Statistical Techniques */}
      {!analysis ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <h2 className="font-display text-base font-semibold text-slate-900">
            {isAnalyzing ? 'Selecting Statistical Tests...' : 'AI Statistical Recommendations Pending'}
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Run Gemini AI Advisor to identify which hypothesis tests, multivariate techniques, and statistical methods best fit your variables.
          </p>
          {!isAnalyzing && (
            <button
              type="button"
              onClick={onRunAIAnalysis}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Analyze with AI Advisor
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Recommended Statistical & Analytical Techniques
          </h2>
          <div className="grid gap-4 lg:grid-cols-2">
            {analysis.statisticalTechniques.map((tech, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-slate-900">
                    {tech.name}
                  </h3>
                  <span className="font-mono text-[11px] text-slate-400">
                    Method {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-800">What It Does</div>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                    {tech.whatItDoes}
                  </p>
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-800">Why Appropriate</div>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                    {tech.whyAppropriate}
                  </p>
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-800">Applicable Variables</div>
                  <p className="mt-0.5 font-mono text-xs text-blue-700">
                    {tech.applicableVariables.join(', ') || 'Dataset-wide'}
                  </p>
                </div>

                <div className="border-t border-slate-100 pt-2.5">
                  <div className="text-xs font-semibold text-slate-800">
                    Business Insight Generated
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-700">
                    {tech.businessInsightGenerated}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
