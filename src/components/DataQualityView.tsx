import React from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import type { DatasetProfile } from '../types/analytics';

interface DataQualityViewProps {
  profile: DatasetProfile | null;
  onGoToUpload: () => void;
}

export function DataQualityView({ profile, onGoToUpload }: DataQualityViewProps) {
  if (!profile) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          No Dataset Loaded
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Upload a dataset to run automated missing value, duplicate, outlier, and consistency checks.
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

  const q = profile.quality;
  const missingColumns = profile.columns
    .filter((c) => c.missingCount > 0)
    .sort((a, b) => b.missingPercent - a.missingPercent);
  const outlierColumns = profile.columns
    .filter((c) => (c.outlierCount ?? 0) > 0)
    .sort((a, b) => (b.outlierPercent ?? 0) - (a.outlierPercent ?? 0));

  const subScores = [
    { label: 'Completeness (40% weight)', score: q.completenessScore, detail: `${q.totalMissingPercent}% missing cells` },
    { label: 'Uniqueness (20% weight)', score: q.uniquenessScore, detail: `${q.duplicateRowCount} duplicate rows` },
    { label: 'Consistency (20% weight)', score: q.consistencyScore, detail: `${q.inconsistentColumns.length} inconsistent cols` },
    { label: 'Structural Health (20% weight)', score: q.structuralHealthScore, detail: `${q.constantColumns.length} constant · ${q.highOutlierColumns.length} high-outlier cols` },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Data Quality Analysis
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Transparent data audit across {q.totalCells.toLocaleString()} cells in{' '}
          <span className="font-mono text-slate-900">{profile.fileName}</span>.
        </p>
      </div>

      {/* Overall Score & Transparent Formula */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-slate-950 p-6 text-white">
          <div className="text-xs font-medium text-blue-300">Overall Data Quality Score</div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-5xl font-bold tabular-nums">{q.overallScore}</span>
            <span className="text-sm text-slate-400">/ 100</span>
          </div>
          <div className="mt-3 text-xs text-slate-300">
            {q.overallScore >= 85
              ? 'Strong structural quality — ready for modeling with minimal cleaning.'
              : q.overallScore >= 65
                ? 'Moderate quality — targeted imputation or outlier handling recommended.'
                : 'Low quality — substantial data cleaning required before predictive modeling.'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {subScores.map((s) => (
              <div key={s.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">{s.label}</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    {s.score}/100
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-xs bg-slate-100">
                  <div
                    className={`h-full ${
                      s.score >= 80 ? 'bg-blue-600' : s.score >= 60 ? 'bg-amber-500' : 'bg-red-600'
                    }`}
                    style={{ width: `${s.score}%` }}
                  />
                </div>
                <div className="text-[11px] text-slate-500 tabular-nums">{s.detail}</div>
              </div>
            ))}
          </div>

          <div className="flex items-start gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
            <span>{q.formulaExplanation}</span>
          </div>
        </div>
      </div>

      {/* Missing Value Analysis & Outlier Analysis */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Missing Value Analysis
          </h2>
          {missingColumns.length === 0 ? (
            <div className="mt-4 flex items-center gap-2 text-sm text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              <span>Zero missing values detected across all {profile.columnCount} columns.</span>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {missingColumns.map((col) => (
                <div key={col.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-medium text-slate-800">{col.name}</span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      {col.missingCount.toLocaleString()} ({col.missingPercent}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-xs bg-slate-100">
                    <div
                      className={`h-full ${
                        col.missingPercent >= 25 ? 'bg-red-600' : 'bg-amber-500'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(2, col.missingPercent))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Potential Outliers (1.5 × IQR Method)
          </h2>
          {outlierColumns.length === 0 ? (
            <div className="mt-4 flex items-center gap-2 text-sm text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              <span>No significant IQR outliers detected in numerical columns.</span>
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 font-semibold">Column</th>
                    <th className="py-2 text-right font-semibold">Outliers</th>
                    <th className="py-2 text-right font-semibold">IQR Range</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {outlierColumns.map((col) => (
                    <tr key={col.name}>
                      <td className="py-2 font-mono font-medium text-slate-900">{col.name}</td>
                      <td className="py-2 text-right font-mono tabular-nums text-slate-700">
                        {col.outlierCount} ({col.outlierPercent}%)
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums text-slate-500">
                        [{col.q1}, {col.q3}]
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Flagged Quality Issues */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Detailed Quality Findings ({q.issues.length})
        </h2>
        {q.issues.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">
            No structural anomalies, duplicates, constant columns, or data inconsistencies found.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {q.issues.map((issue) => (
              <div key={issue.id} className="flex items-start gap-3 py-3.5 first:pt-0 last:pb-0">
                <AlertCircle
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    issue.severity === 'high'
                      ? 'text-red-600'
                      : issue.severity === 'medium'
                        ? 'text-amber-600'
                        : 'text-slate-500'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">{issue.title}</span>
                    <span
                      className={`text-[11px] font-semibold uppercase ${
                        issue.severity === 'high'
                          ? 'text-red-700'
                          : issue.severity === 'medium'
                            ? 'text-amber-700'
                            : 'text-slate-500'
                      }`}
                    >
                      · {issue.severity} severity
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">{issue.detail}</p>
                  <p className="mt-0.5 text-xs font-medium text-slate-700">Impact: {issue.impact}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
