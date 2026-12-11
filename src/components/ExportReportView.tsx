import React, { useState } from 'react';
import { Check, Download, FileSpreadsheet, FileText, Sparkles } from 'lucide-react';
import type { AIAnalysisResult, DatasetProfile } from '../types/analytics';
import {
  exportAlgorithmsCsv,
  exportAnalysisPdfReport,
  exportProfilingCsv,
} from '../utils/reportExporter';

interface ExportReportViewProps {
  profile: DatasetProfile | null;
  analysis: AIAnalysisResult | null;
  isAnalyzing: boolean;
  onRunAIAnalysis: () => void;
  onGoToUpload: () => void;
}

export function ExportReportView({
  profile,
  analysis,
  isAnalyzing,
  onRunAIAnalysis,
  onGoToUpload,
}: ExportReportViewProps) {
  const [recentExport, setRecentExport] = useState<string | null>(null);

  if (!profile) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <h2 className="font-display text-lg font-semibold text-slate-900">No Dataset Loaded</h2>
        <p className="mt-1 text-sm text-slate-600">
          Upload and analyze a dataset first to generate downloadable PDF and CSV executive reports.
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

  const handleDownloadPdf = () => {
    if (!analysis) return;
    exportAnalysisPdfReport(profile, analysis);
    setRecentExport('PDF Executive Report');
  };

  const handleDownloadProfileCsv = () => {
    exportProfilingCsv(profile);
    setRecentExport('Column Profiling CSV');
  };

  const handleDownloadAlgorithmsCsv = () => {
    if (!analysis) return;
    exportAlgorithmsCsv(profile, analysis);
    setRecentExport('ML Recommendations CSV');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Export Report
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Download complete executive PDF and CSV deliverables generated from{' '}
          <span className="font-mono text-slate-900">{profile.fileName}</span>.
        </p>
      </div>

      {recentExport && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900">
          <Check className="h-4 w-4 text-emerald-600" />
          <span>Downloaded {recentExport}.</span>
        </div>
      )}

      {/* Export Action Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-950 p-6 text-white">
          <div>
            <FileText className="h-6 w-6 text-blue-400" />
            <h2 className="mt-3 font-display text-lg font-bold">Executive PDF Report</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Complete multi-page PDF containing dataset overview, profiling table, data quality audit, preprocessing roadmap, analytical objectives, ranked ML algorithms, statistical techniques, and business decision intelligence.
            </p>
          </div>
          <div className="mt-5">
            {analysis ? (
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Download className="h-4 w-4" />
                Download PDF Report
              </button>
            ) : (
              <button
                type="button"
                onClick={onRunAIAnalysis}
                disabled={isAnalyzing}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                {isAnalyzing ? 'Analyzing...' : 'Run AI to Unlock PDF'}
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
          <div>
            <FileSpreadsheet className="h-6 w-6 text-slate-800" />
            <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
              Profiling Summary CSV
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Structured spreadsheet export of all {profile.columnCount} columns, inferred types, missing percentages, unique counts, summary statistics, and IQR outlier counts.
            </p>
          </div>
          <div className="mt-5">
            <button
              type="button"
              onClick={handleDownloadProfileCsv}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-900 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Download Profiling CSV
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
          <div>
            <FileSpreadsheet className="h-6 w-6 text-blue-600" />
            <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
              ML Recommendations CSV
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Export all ranked machine learning algorithms across every identified objective, including AI suitability scores, complexity, interpretability, and rationales.
            </p>
          </div>
          <div className="mt-5">
            <button
              type="button"
              onClick={handleDownloadAlgorithmsCsv}
              disabled={!analysis}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-900 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Download className="h-4 w-4" />
              Download Algorithms CSV
            </button>
          </div>
        </div>
      </div>

      {/* Report Contents Checklist */}
      {analysis && (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Report Contents Preview ({profile.fileName})
          </h2>
          <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <div className="border-t border-slate-100 pt-3">
              <div className="font-semibold text-slate-800">Dataset & Quality</div>
              <div className="mt-1 text-slate-600 tabular-nums">
                {profile.rowCount.toLocaleString()} rows × {profile.columnCount} cols · Score{' '}
                {profile.quality.overallScore}/100
              </div>
            </div>
            <div className="border-t border-slate-100 pt-3">
              <div className="font-semibold text-slate-800">Preprocessing Plan</div>
              <div className="mt-1 text-slate-600 tabular-nums">
                {analysis.preprocessingRecommendations.length} tailored steps included
              </div>
            </div>
            <div className="border-t border-slate-100 pt-3">
              <div className="font-semibold text-slate-800">Objectives & ML Models</div>
              <div className="mt-1 text-slate-600 tabular-nums">
                {analysis.analyticalObjectives.length} objectives ·{' '}
                {analysis.algorithmRecommendationsByObjective.reduce(
                  (sum, g) => sum + g.algorithms.length,
                  0
                )}{' '}
                ranked models
              </div>
            </div>
            <div className="border-t border-slate-100 pt-3">
              <div className="font-semibold text-slate-800">Statistical & Business</div>
              <div className="mt-1 text-slate-600 tabular-nums">
                {analysis.statisticalTechniques.length} statistical tests ·{' '}
                {analysis.businessInsights.industryApplications.length} industry cases
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
