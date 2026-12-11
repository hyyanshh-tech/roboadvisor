import React, { useState } from 'react';
import type { ColumnProfile, CorrelationMatrix } from '../types/analytics';

export function ColumnTypeBreakdown({
  typeCounts,
  totalColumns,
}: {
  typeCounts: Record<string, number>;
  totalColumns: number;
}) {
  const segments = [
    { key: 'numerical', label: 'Numerical', color: 'bg-blue-600' },
    { key: 'categorical', label: 'Categorical', color: 'bg-slate-800' },
    { key: 'datetime', label: 'Date / Time', color: 'bg-sky-500' },
    { key: 'boolean', label: 'Boolean', color: 'bg-indigo-500' },
    { key: 'text', label: 'Free Text', color: 'bg-slate-400' },
  ];

  const safeTotal = Math.max(1, totalColumns);

  return (
    <div className="space-y-3">
      <div className="flex h-3 w-full overflow-hidden rounded-sm bg-slate-100">
        {segments.map((seg) => {
          const count = typeCounts[seg.key] ?? 0;
          if (count === 0) return null;
          const pct = (count / safeTotal) * 100;
          return (
            <div
              key={seg.key}
              style={{ width: `${pct}%` }}
              className={`${seg.color} transition-all duration-300`}
              title={`${seg.label}: ${count} (${pct.toFixed(0)}%)`}
            />
          );
        })}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600">
        {segments.map((seg) => {
          const count = typeCounts[seg.key] ?? 0;
          return (
            <div key={seg.key} className="flex items-center gap-2 tabular-nums">
              <span className={`inline-block h-2.5 w-2.5 rounded-xs ${seg.color}`} />
              <span className="font-medium text-slate-700">{seg.label}:</span>
              <span className="font-mono text-slate-900">{count}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function NumericalDistributionViewer({ columns }: { columns: ColumnProfile[] }) {
  const numericCols = columns.filter((c) => c.inferredType === 'numerical' && c.histogram?.length);
  const [selectedName, setSelectedName] = useState<string>(numericCols[0]?.name ?? '');

  if (numericCols.length === 0) {
    return (
      <div className="py-8 text-center text-sm text-slate-500">
        No numerical columns detected in this dataset.
      </div>
    );
  }

  const activeCol = numericCols.find((c) => c.name === selectedName) ?? numericCols[0];
  const bins = activeCol.histogram ?? [];
  const maxCount = Math.max(1, ...bins.map((b) => b.count));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label htmlFor="num-dist-select" className="text-xs font-medium text-slate-600">
          Select Numerical Column
        </label>
        <select
          id="num-dist-select"
          value={activeCol.name}
          onChange={(e) => setSelectedName(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
        >
          {numericCols.map((col) => (
            <option key={col.name} value={col.name}>
              {col.name}
            </option>
          ))}
        </select>
      </div>

      {/* Histogram Bars */}
      <div className="pt-2">
        <div className="flex h-44 items-end gap-2 border-b border-slate-200 pb-1">
          {bins.map((bin, idx) => {
            const heightPct = (bin.count / maxCount) * 100;
            return (
              <div
                key={idx}
                className="group flex flex-1 flex-col items-center justify-end gap-1 h-full"
              >
                <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                  {bin.count}
                </span>
                <div
                  className="w-full rounded-t-xs bg-blue-600 transition-colors group-hover:bg-slate-900"
                  style={{ height: `${Math.max(4, heightPct * 0.78)}%` }}
                  title={`${bin.label}: ${bin.count} rows`}
                />
              </div>
            );
          })}
        </div>
        <div className="mt-1.5 flex gap-2">
          {bins.map((bin, idx) => (
            <div
              key={idx}
              className="flex-1 truncate text-center font-mono text-[10px] text-slate-500 tabular-nums"
              title={bin.label}
            >
              {bin.label}
            </div>
          ))}
        </div>
      </div>

      {/* Summary Statistics Row */}
      <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs sm:grid-cols-4">
        <div>
          <span className="text-slate-500">Mean</span>
          <div className="font-mono font-semibold text-slate-900 tabular-nums">
            {activeCol.mean?.toLocaleString() ?? '-'}
          </div>
        </div>
        <div>
          <span className="text-slate-500">Median</span>
          <div className="font-mono font-semibold text-slate-900 tabular-nums">
            {activeCol.median?.toLocaleString() ?? '-'}
          </div>
        </div>
        <div>
          <span className="text-slate-500">Std Dev</span>
          <div className="font-mono font-semibold text-slate-900 tabular-nums">
            {activeCol.stdDev?.toLocaleString() ?? '-'}
          </div>
        </div>
        <div>
          <span className="text-slate-500">IQR Outliers</span>
          <div className="font-mono font-semibold text-slate-900 tabular-nums">
            {activeCol.outlierCount ?? 0} ({activeCol.outlierPercent ?? 0}%)
          </div>
        </div>
      </div>
    </div>
  );
}

export function CategoricalDistributionViewer({ columns }: { columns: ColumnProfile[] }) {
  const catCols = columns.filter(
    (c) =>
      (c.inferredType === 'categorical' ||
        c.inferredType === 'boolean' ||
        c.inferredType === 'text') &&
      c.topValues?.length
  );
  const [selectedName, setSelectedName] = useState<string>(catCols[0]?.name ?? '');

  if (catCols.length === 0) {
    return (
      <div className="py-8 text-center text-sm text-slate-500">
        No categorical or boolean columns detected in this dataset.
      </div>
    );
  }

  const activeCol = catCols.find((c) => c.name === selectedName) ?? catCols[0];
  const topValues = activeCol.topValues ?? [];
  const maxCount = Math.max(1, ...topValues.map((t) => t.count));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label htmlFor="cat-dist-select" className="text-xs font-medium text-slate-600">
          Select Categorical / Boolean Column
        </label>
        <select
          id="cat-dist-select"
          value={activeCol.name}
          onChange={(e) => setSelectedName(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
        >
          {catCols.map((col) => (
            <option key={col.name} value={col.name}>
              {col.name} ({col.uniqueCount} unique)
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2.5">
        {topValues.map((item) => {
          const widthPct = (item.count / maxCount) * 100;
          return (
            <div key={item.value} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="truncate font-medium text-slate-800 max-w-[65%]" title={item.value}>
                  {item.value}
                </span>
                <span className="font-mono text-slate-600 tabular-nums">
                  {item.count.toLocaleString()} ({item.percent}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-xs bg-slate-100">
                <div
                  className="h-full bg-slate-800 transition-all duration-300"
                  style={{ width: `${Math.max(2, widthPct)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CorrelationHeatmap({ correlations }: { correlations: CorrelationMatrix }) {
  const [hoveredCell, setHoveredCell] = useState<{
    colA: string;
    colB: string;
    r: number;
  } | null>(null);

  if (correlations.columns.length < 2) {
    return (
      <div className="py-8 text-center text-sm text-slate-500">
        At least 2 non-constant numerical columns are required to compute a Pearson correlation matrix.
      </div>
    );
  }

  const cols = correlations.columns;

  const getCellStyle = (r: number) => {
    const abs = Math.abs(r);
    if (r >= 0) {
      const alpha = Math.min(0.92, 0.08 + abs * 0.84);
      return {
        backgroundColor: `rgba(37, 99, 235, ${alpha})`,
        color: abs >= 0.52 ? '#ffffff' : '#0f172a',
      };
    }
    const alpha = Math.min(0.92, 0.08 + abs * 0.84);
    return {
      backgroundColor: `rgba(220, 38, 38, ${alpha})`,
      color: abs >= 0.52 ? '#ffffff' : '#0f172a',
    };
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span>
          Pearson correlation (<span className="font-mono">r</span>) across {cols.length} numerical features
        </span>
        {hoveredCell ? (
          <span className="font-mono text-slate-900 tabular-nums">
            {hoveredCell.colA} × {hoveredCell.colB}: r = {hoveredCell.r.toFixed(3)}
          </span>
        ) : (
          <span className="text-slate-400">Hover any cell to inspect exact correlation</span>
        )}
      </div>

      <div className="overflow-x-auto pb-2">
        <table className="border-collapse text-xs">
          <thead>
            <tr>
              <th className="p-1.5 text-left font-medium text-slate-500" />
              {cols.map((col) => (
                <th
                  key={col}
                  className="max-w-[92px] truncate p-1.5 text-center font-mono text-[11px] font-medium text-slate-700"
                  title={col}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cols.map((rowCol, i) => (
              <tr key={rowCol}>
                <td
                  className="max-w-[130px] truncate pr-3 py-1 font-mono text-[11px] font-medium text-slate-700"
                  title={rowCol}
                >
                  {rowCol}
                </td>
                {cols.map((colCol, j) => {
                  const r = correlations.matrix[i]?.[j] ?? 0;
                  return (
                    <td key={colCol} className="p-0.5">
                      <div
                        onMouseEnter={() => setHoveredCell({ colA: rowCol, colB: colCol, r })}
                        onMouseLeave={() => setHoveredCell(null)}
                        style={getCellStyle(r)}
                        className="flex h-9 w-16 items-center justify-center rounded-xs font-mono text-[11px] font-medium tabular-nums transition-transform hover:scale-105"
                      >
                        {r.toFixed(2)}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
