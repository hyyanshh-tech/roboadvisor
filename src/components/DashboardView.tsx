import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  Compass,
  Download,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import type { AIAnalysisResult, DatasetProfile, NavSectionId } from '../types/analytics';
import { formatBytes } from '../utils/datasetParser';
import { SAMPLE_DATASETS } from '../utils/sampleDatasets';
import { ColumnTypeBreakdown } from './Charts';

interface DashboardViewProps {
  profile: DatasetProfile | null;
  analysis: AIAnalysisResult | null;
  isAnalyzing: boolean;
  aiError: string | null;
  onNavigate: (section: NavSectionId) => void;
  onRunAIAnalysis: () => void;
  onLoadSampleDataset: (sampleId: string) => void;
}

export function DashboardView({
  profile,
  analysis,
  isAnalyzing,
  aiError,
  onNavigate,
  onRunAIAnalysis,
  onLoadSampleDataset,
}: DashboardViewProps) {
  if (!profile) {
    return (
      <div className="space-y-8">
        {/* Hero Onboarding Banner */}
        <div className="rounded-xl border border-slate-200 bg-white p-8 sm:p-10">
          <div className="max-w-4xl">
            <div className="text-xs font-semibold tracking-wide text-blue-700">
              AI Analytics Advisor · Executive Data Science Workspace
            </div>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl text-balance">
              Turn Your Data Into Intelligent Business Decisions.
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              Upload any CSV or Excel dataset. The platform profiles every column locally, audits data quality, consults Gemini AI to identify viable analytical objectives, ranks suitable machine learning algorithms, and translates findings into business decision intelligence.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                <UploadCloud className="h-4 w-4" />
                Upload CSV or Excel Dataset
              </button>
              <button
                type="button"
                onClick={() => onLoadSampleDataset(SAMPLE_DATASETS[0].id)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0"
              >
                Load Sample Customer Churn CSV
              </button>
              <button
                type="button"
                onClick={() => onLoadSampleDataset(SAMPLE_DATASETS[1].id)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0"
              >
                Load Sample Retail Sales CSV
              </button>
            </div>
          </div>
        </div>

        {/* 4-Step Workflow Overview */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: '01. Ingest & Profile',
              title: 'Automated Schema Audit',
              desc: 'Parses .csv, .xlsx, and .xls files locally to detect types, missingness, duplicates, outliers, and correlations.',
            },
            {
              step: '02. Quality & Cleaning',
              title: 'Preprocessing Roadmap',
              desc: 'Quantifies dataset readiness with a transparent weighted score and tailored cleaning strategies.',
            },
            {
              step: '03. Dynamic ML Ranking',
              title: 'Objective-Driven Algorithms',
              desc: 'Identifies supervised or exploratory tasks and dynamically ranks suitable ML and statistical methods.',
            },
            {
              step: '04. Decision Intelligence',
              title: 'Executive Report & Export',
              desc: 'Maps technical recommendations to revenue, retention, cost, and downloadable PDF/CSV briefs.',
            },
          ].map((item) => (
            <div key={item.step} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="font-mono text-xs font-medium text-blue-700">{item.step}</div>
              <h2 className="mt-2 font-display text-base font-semibold text-slate-900">
                {item.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const topObjective = analysis?.analyticalObjectives?.[0];
  const topAlgoGroup = analysis?.algorithmRecommendationsByObjective?.[0];
  const topAlgorithm = topAlgoGroup?.algorithms?.[0];

  return (
    <div className="space-y-6">
      {/* Page Title & Action */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Executive Dashboard
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
            <span className="font-mono font-medium text-slate-900">{profile.fileName}</span>
            <span aria-hidden="true">·</span>
            <span>{formatBytes(profile.fileSizeBytes)}</span>
            <span aria-hidden="true">·</span>
            <span>{profile.rowCount.toLocaleString()} rows</span>
            <span aria-hidden="true">·</span>
            <span>{profile.columnCount} columns</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            Change Dataset
          </button>
          {analysis ? (
            <button
              type="button"
              onClick={() => onNavigate('export')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Export PDF Report
            </button>
          ) : (
            <button
              type="button"
              onClick={onRunAIAnalysis}
              disabled={isAnalyzing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {isAnalyzing ? 'Analyzing with Gemini...' : 'Run AI Analysis'}
            </button>
          )}
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Dataset Scale</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {profile.rowCount.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-600 tabular-nums">
            Total rows across {profile.columnCount} columns
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Data Quality Score</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {profile.quality.overallScore}
            </span>
            <span className="text-xs font-medium text-slate-500">/ 100</span>
          </div>
          <div className="mt-1 text-xs text-slate-600 tabular-nums">
            {profile.quality.totalMissingPercent}% missing · {profile.quality.duplicateRowCount} duplicates
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Analytical Objectives</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {analysis ? analysis.analyticalObjectives.length : 'Pending'}
          </div>
          <div className="mt-1 truncate text-xs text-slate-600">
            {topObjective ? topObjective.problemType : 'Run AI Advisor to identify tasks'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Top Ranked Algorithm</div>
          <div className="mt-1.5 font-display text-base font-bold leading-snug text-slate-900">
            {topAlgorithm ? topAlgorithm.name : 'Pending AI'}
          </div>
          <div className="mt-1 text-xs text-slate-600 tabular-nums">
            {topAlgorithm
              ? `AI Suitability: ${topAlgorithm.aiSuitabilityScore}/100`
              : `${profile.possibleTargetVariables.length} candidate target(s) detected`}
          </div>
        </div>
      </div>

      {/* AI Error Banner if any */}
      {aiError && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div>
              <div className="text-sm font-semibold text-red-900">
                Gemini AI Analysis Could Not Complete
              </div>
              <p className="mt-1 text-xs text-red-800">{aiError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRunAIAnalysis}
            disabled={isAnalyzing}
            className="rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 whitespace-nowrap shrink-0"
          >
            Retry AI Analysis
          </button>
        </div>
      )}

      {/* Loading Skeleton while Gemini Runs */}
      {isAnalyzing && (
        <div className="rounded-xl border border-blue-200 bg-white p-6">
          <div className="flex items-center gap-3">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
            <div>
              <div className="font-display text-sm font-semibold text-slate-900">
                Gemini AI Advisor is analyzing {profile.fileName}...
              </div>
              <p className="text-xs text-slate-600">
                Evaluating column distributions, data quality constraints, analytical objectives, and algorithm suitability.
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="h-16 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-16 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-16 animate-pulse rounded-lg bg-slate-100" />
          </div>
        </div>
      )}

      {/* Column Type Distribution Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Schema Composition
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('overview')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
          >
            Explore Column Profiles
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="mt-4">
          <ColumnTypeBreakdown
            typeCounts={profile.typeCounts}
            totalColumns={profile.columnCount}
          />
        </div>
      </div>

      {/* AI Executive Summary + Top Spotlights */}
      {analysis && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-blue-700">
                  Inferred Domain · {analysis.datasetSummary.inferredDomain}
                </div>
                <h2 className="mt-1 font-display text-lg font-semibold text-slate-900">
                  Dataset Intelligence Summary
                </h2>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-slate-700">
              {analysis.datasetSummary.whatDatasetContains}
            </p>
            <div className="border-t border-slate-100 pt-3">
              <div className="text-xs font-semibold text-slate-800">Analytical Readiness</div>
              <p className="mt-1 text-sm text-slate-600">
                {analysis.datasetSummary.analyticalReadiness}
              </p>
            </div>
            {analysis.datasetSummary.keyLimitations.length > 0 && (
              <div className="border-t border-slate-100 pt-3">
                <div className="text-xs font-semibold text-slate-800">Key Data Limitations</div>
                <ul className="mt-1.5 space-y-1 text-xs text-slate-600">
                  {analysis.datasetSummary.keyLimitations.map((lim, i) => (
                    <li key={i}>• {lim}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="space-y-4">
            {/* Quality Quick Card */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-display text-sm font-semibold text-slate-900">
                  <ShieldCheck className="h-4 w-4 text-blue-600" />
                  Quality Findings
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('quality')}
                  className="text-xs font-semibold text-blue-700 hover:underline"
                >
                  Inspect
                </button>
              </div>
              <p className="mt-2 text-xs text-slate-600 tabular-nums">
                {profile.quality.issues.length} issue(s) flagged across{' '}
                {profile.quality.totalCells.toLocaleString()} total data cells.
              </p>
            </div>

            {/* Objectives Quick Card */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-display text-sm font-semibold text-slate-900">
                  <Compass className="h-4 w-4 text-blue-600" />
                  Primary Objective
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('objectives')}
                  className="text-xs font-semibold text-blue-700 hover:underline"
                >
                  All ({analysis.analyticalObjectives.length})
                </button>
              </div>
              {topObjective && (
                <div className="mt-2 space-y-1">
                  <div className="text-sm font-semibold text-slate-800">
                    {topObjective.title}
                  </div>
                  <div className="text-xs text-slate-600">
                    Target: <span className="font-mono">{topObjective.possibleTargetVariable}</span> · Feasibility: {topObjective.feasibility}
                  </div>
                </div>
              )}
            </div>

            {/* Algorithm Quick Card */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-display text-sm font-semibold text-slate-900">
                  <BrainCircuit className="h-4 w-4 text-blue-600" />
                  Preferred Algorithm
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('algorithms')}
                  className="text-xs font-semibold text-blue-700 hover:underline"
                >
                  Rankings
                </button>
              </div>
              {topAlgorithm && (
                <div className="mt-2 space-y-1">
                  <div className="text-sm font-semibold text-slate-800">
                    #1 {topAlgorithm.name}
                  </div>
                  <p className="line-clamp-2 text-xs text-slate-600">
                    {topAlgorithm.whyRecommended}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
