import React, { useState } from 'react';
import { Search } from 'lucide-react';
import type { ColumnDataType, DatasetProfile } from '../types/analytics';
import {
  CategoricalDistributionViewer,
  ColumnTypeBreakdown,
  CorrelationHeatmap,
  NumericalDistributionViewer,
} from './Charts';

interface DatasetOverviewViewProps {
  profile: DatasetProfile | null;
  onGoToUpload: () => void;
}

export function DatasetOverviewView({ profile, onGoToUpload }: DatasetOverviewViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ColumnDataType>('all');

  if (!profile) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          No Dataset Loaded Yet
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Upload a CSV or Excel dataset to inspect column profiling, distributions, and correlation heatmaps.
        </p>
        <button
          type="button"
          onClick={onGoToUpload}
          className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Go to Upload Dataset
        </button>
      </div>
    );
  }

  const filteredColumns = profile.columns.filter((col) => {
    const matchesType = typeFilter === 'all' || col.inferredType === typeFilter;
    const matchesQuery =
      !searchTerm.trim() || col.name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesType && matchesQuery;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Dataset Overview
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Automated structural profile computed directly from{' '}
          <span className="font-mono text-slate-900">{profile.fileName}</span>.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Rows × Columns</div>
          <div className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
            {profile.rowCount.toLocaleString()} × {profile.columnCount}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Numerical / Categorical</div>
          <div className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
            {profile.typeCounts.numerical} / {profile.typeCounts.categorical}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">DateTime / Boolean / Text</div>
          <div className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
            {profile.typeCounts.datetime} / {profile.typeCounts.boolean} / {profile.typeCounts.text}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Candidate Targets</div>
          <div className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
            {profile.possibleTargetVariables.length}
          </div>
        </div>
      </div>

      {/* Variable Roles & Type Breakdown */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Column Type Breakdown
          </h2>
          <ColumnTypeBreakdown
            typeCounts={profile.typeCounts}
            totalColumns={profile.columnCount}
          />
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Detected Variable Roles
          </h2>
          <div className="space-y-2 text-xs">
            <div>
              <span className="font-semibold text-slate-700">Possible Target Variables: </span>
              <span className="font-mono text-slate-800">
                {profile.possibleTargetVariables.length > 0
                  ? profile.possibleTargetVariables.join(', ')
                  : 'None clearly isolated (exploratory/unsupervised)'}
              </span>
            </div>
            <div>
              <span className="font-semibold text-slate-700">Independent Input Variables: </span>
              <span className="font-mono text-slate-600">
                {profile.possibleInputVariables.length > 0
                  ? profile.possibleInputVariables.join(', ')
                  : 'None'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Column Profiling Table */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Column Profiling Table
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {filteredColumns.length} of {profile.columnCount} columns displayed
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {(['all', 'numerical', 'categorical', 'datetime', 'boolean', 'text'] as const).map(
                (t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTypeFilter(t)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                      typeFilter === t
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t}
                  </button>
                )
              )}
            </div>

            <div className="relative w-full sm:w-52">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search columns..."
                aria-label="Search columns"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Column Name</th>
                <th className="px-4 py-3 font-semibold">Inferred Type</th>
                <th className="px-4 py-3 text-right font-semibold">Missing</th>
                <th className="px-4 py-3 text-right font-semibold">Unique</th>
                <th className="px-4 py-3 font-semibold">Distribution / Stats</th>
                <th className="px-4 py-3 text-right font-semibold">Outliers</th>
                <th className="px-4 py-3 font-semibold">Sample Values</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredColumns.map((col) => (
                <tr key={col.name} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                    {col.name}
                    {col.isIdLike && (
                      <span className="ml-2 font-sans text-[11px] font-normal text-slate-500">
                        · ID
                      </span>
                    )}
                    {col.isConstant && (
                      <span className="ml-2 font-sans text-[11px] font-medium text-amber-700">
                        · Constant
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 capitalize text-slate-700">{col.inferredType}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                    {col.missingCount.toLocaleString()} ({col.missingPercent}%)
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                    {col.uniqueCount.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-600 tabular-nums">
                    {col.inferredType === 'numerical' && col.mean !== undefined
                      ? `μ=${col.mean} · med=${col.median} · [${col.min}, ${col.max}]`
                      : col.inferredType === 'datetime' && col.minDate
                        ? `${col.minDate} → ${col.maxDate}`
                        : col.topValues?.[0]
                          ? `Top: "${col.topValues[0].value}" (${col.topValues[0].percent}%)`
                          : '-'}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                    {col.outlierCount !== undefined
                      ? `${col.outlierCount} (${col.outlierPercent}%)`
                      : '-'}
                  </td>
                  <td
                    className="max-w-[200px] truncate px-4 py-3 font-mono text-[11px] text-slate-500"
                    title={col.sampleValues.join(', ')}
                  >
                    {col.sampleValues.slice(0, 3).join(', ') || '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Distributions Side by Side */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 font-display text-base font-semibold text-slate-900">
            Numerical Data Distribution
          </h2>
          <NumericalDistributionViewer columns={profile.columns} />
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 font-display text-base font-semibold text-slate-900">
            Categorical & Boolean Distribution
          </h2>
          <CategoricalDistributionViewer columns={profile.columns} />
        </div>
      </div>

      {/* Correlation Heatmap */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 font-display text-base font-semibold text-slate-900">
          Numerical Correlation Heatmap
        </h2>
        <CorrelationHeatmap correlations={profile.correlations} />
      </div>
    </div>
  );
}
