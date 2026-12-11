import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  FileSpreadsheet,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import type { ParsedDataset } from '../types/analytics';
import { formatBytes } from '../utils/datasetParser';
import { SAMPLE_DATASETS } from '../utils/sampleDatasets';

interface DatasetUploadViewProps {
  parsedDataset: ParsedDataset | null;
  uploadProgress: number;
  isUploading: boolean;
  isAnalyzing: boolean;
  uploadError: string | null;
  onFileSelected: (file: File) => void;
  onSheetChange: (sheetName: string) => void;
  onLoadSampleDataset: (sampleId: string) => void;
  onRemoveDataset: () => void;
  onRunAIAnalysis: () => void;
  hasAnalysis: boolean;
}

export function DatasetUploadView({
  parsedDataset,
  uploadProgress,
  isUploading,
  isAnalyzing,
  uploadError,
  onFileSelected,
  onSheetChange,
  onLoadSampleDataset,
  onRemoveDataset,
  onRunAIAnalysis,
  hasAnalysis,
}: DatasetUploadViewProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [previewSearch, setPreviewSearch] = useState('');

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  const filteredRows = parsedDataset
    ? parsedDataset.rows
        .filter((row) => {
          if (!previewSearch.trim()) return true;
          const q = previewSearch.toLowerCase();
          return parsedDataset.headers.some((h) => (row[h] ?? '').toLowerCase().includes(q));
        })
        .slice(0, 50)
    : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Upload Dataset
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Upload a CSV or Excel dataset (.csv, .xlsx, .xls) for local profiling and dynamic Gemini AI analysis.
          </p>
        </div>
      </div>

      {/* Error Alert */}
      {uploadError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <div>
            <div className="font-semibold">File Validation Error</div>
            <p className="mt-0.5 text-red-800">{uploadError}</p>
          </div>
        </div>
      )}

      {/* Dropzone Card */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`rounded-xl border-2 border-dashed bg-white p-8 text-center transition-colors ${
          dragActive
            ? 'border-blue-600 bg-blue-50/40'
            : 'border-slate-300 hover:border-slate-400'
        }`}
      >
        <input
          ref={inputRef}
          id="dataset-file-input"
          type="file"
          accept=".csv,.xlsx,.xls,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFileSelected(file);
            e.target.value = '';
          }}
        />

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-slate-900 text-white">
          <UploadCloud className="h-6 w-6" />
        </div>
        <h2 className="mt-4 font-display text-lg font-semibold text-slate-900">
          {parsedDataset ? 'Replace Current Dataset' : 'Drag and drop your dataset here'}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Supports CSV (.csv) and Excel (.xlsx, .xls) up to 50 MB. Files are parsed locally in your browser before structured summaries are sent to Gemini AI.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0"
          >
            Browse Files
          </button>
          {SAMPLE_DATASETS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => onLoadSampleDataset(sample.id)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Try: {sample.label}
            </button>
          ))}
        </div>

        {/* Upload Progress Bar */}
        {isUploading && (
          <div className="mx-auto mt-6 max-w-md space-y-1.5 text-left">
            <div className="flex justify-between text-xs font-medium text-slate-600">
              <span>Parsing dataset...</span>
              <span className="font-mono tabular-nums">{uploadProgress}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full bg-blue-600 transition-all duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Active Dataset Summary & Preview */}
      {parsedDataset && (
        <div className="space-y-6">
          {/* File Metadata Strip */}
          <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="truncate font-display text-base font-semibold text-slate-900">
                  {parsedDataset.fileName}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
                  <span>{formatBytes(parsedDataset.fileSizeBytes)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{parsedDataset.fileType.toUpperCase()}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-900">
                    {parsedDataset.rowCount.toLocaleString()} rows
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-900">
                    {parsedDataset.columnCount} columns
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {parsedDataset.sheetNames.length > 1 && (
                <div className="flex items-center gap-2">
                  <label htmlFor="excel-sheet-select" className="text-xs font-medium text-slate-600">
                    Sheet:
                  </label>
                  <select
                    id="excel-sheet-select"
                    value={parsedDataset.activeSheet}
                    onChange={(e) => onSheetChange(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-900"
                  >
                    {parsedDataset.sheetNames.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="button"
                onClick={onRemoveDataset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove Dataset
              </button>

              <button
                type="button"
                onClick={onRunAIAnalysis}
                disabled={isAnalyzing}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {isAnalyzing
                  ? 'Analyzing...'
                  : hasAnalysis
                    ? 'Re-Analyze with AI'
                    : 'Analyze with AI Advisor'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {parsedDataset.parseWarnings.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              <span className="font-semibold">Parser Notice: </span>
              {parsedDataset.parseWarnings.join(' ')}
            </div>
          )}

          {/* Data Preview Table */}
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Dataset Preview
                </h3>
                <p className="text-xs text-slate-500 tabular-nums">
                  Showing {filteredRows.length} of {parsedDataset.rowCount.toLocaleString()} parsed rows
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={previewSearch}
                  onChange={(e) => setPreviewSearch(e.target.value)}
                  placeholder="Filter preview rows..."
                  aria-label="Filter preview rows"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5 font-mono text-[11px] font-semibold text-slate-500">
                      #
                    </th>
                    {parsedDataset.headers.map((header) => (
                      <th
                        key={header}
                        className="whitespace-nowrap px-4 py-2.5 font-semibold text-slate-800"
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/80">
                      <td className="px-4 py-2 font-mono text-[11px] text-slate-400 tabular-nums">
                        {idx + 1}
                      </td>
                      {parsedDataset.headers.map((header) => {
                        const val = row[header];
                        return (
                          <td
                            key={header}
                            className="max-w-[220px] truncate px-4 py-2 font-mono text-[12px] text-slate-700 tabular-nums"
                            title={val}
                          >
                            {val === '' ? (
                              <span className="text-slate-300 italic">missing</span>
                            ) : (
                              val
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  {filteredRows.length === 0 && (
                    <tr>
                      <td
                        colSpan={parsedDataset.headers.length + 1}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        No rows match "{previewSearch}".
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
