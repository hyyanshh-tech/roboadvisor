import React, { useState } from 'react';
import { ShieldAlert, Sparkles } from 'lucide-react';
import type { AIAnalysisResult, DatasetProfile } from '../types/analytics';

interface PreprocessingViewProps {
  profile: DatasetProfile | null;
  analysis: AIAnalysisResult | null;
  isAnalyzing: boolean;
  onRunAIAnalysis: () => void;
  onGoToUpload: () => void;
}

export function PreprocessingView({
  profile,
  analysis,
  isAnalyzing,
  onRunAIAnalysis,
  onGoToUpload,
}: PreprocessingViewProps) {
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');

  if (!profile) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          No Dataset Loaded
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Upload a dataset first to receive AI-tailored data cleaning and feature engineering recommendations.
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

  if (!analysis) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          {isAnalyzing ? 'Generating Preprocessing Plan...' : 'AI Analysis Required'}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Run Gemini AI Advisor on <span className="font-mono">{profile.fileName}</span> to generate customized data preparation recommendations.
        </p>
        {!isAnalyzing && (
          <button
            type="button"
            onClick={onRunAIAnalysis}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Sparkles className="h-4 w-4" />
            Analyze with AI Advisor
          </button>
        )}
      </div>
    );
  }

  const recommendations = analysis.preprocessingRecommendations.filter(
    (r) => priorityFilter === 'all' || r.priority === priorityFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Preprocessing Recommendations
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Tailored data preparation steps identified from {profile.fileName}.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 self-start">
          {(['all', 'high', 'medium', 'low'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPriorityFilter(p)}
              className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                priorityFilter === p
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {p === 'all' ? 'All Priorities' : `${p} Priority`}
            </button>
          ))}
        </div>
      </div>

      {/* Non-destructive data notice */}
      <div className="flex items-start gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs text-slate-700">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        <span>
          <strong>Original Dataset Preserved:</strong> Your uploaded dataset is never modified automatically. Review these steps and apply them deliberately in your analytics or modeling pipeline.
        </span>
      </div>

      <div className="space-y-4">
        {recommendations.map((rec, idx) => (
          <div key={rec.id} className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-medium text-slate-500">
                <span className="font-mono text-slate-800">Step {String(idx + 1).padStart(2, '0')}</span>
                <span aria-hidden="true"> · </span>
                <span
                  className={`font-semibold uppercase ${
                    rec.priority === 'high'
                      ? 'text-red-700'
                      : rec.priority === 'medium'
                        ? 'text-amber-700'
                        : 'text-slate-600'
                  }`}
                >
                  {rec.priority} priority
                </span>
                {rec.targetColumns.length > 0 && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono text-blue-700">
                      {rec.targetColumns.join(', ')}
                    </span>
                  </>
                )}
              </div>
            </div>

            <h2 className="mt-2 font-display text-lg font-semibold text-slate-900">
              {rec.issueDetected}
            </h2>

            <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 md:grid-cols-3">
              <div>
                <div className="text-xs font-semibold text-slate-800">Why It Matters</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{rec.whyItMatters}</p>
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-800">Suitable Technique</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-700 font-medium">
                  {rec.suitableTechnique}
                </p>
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-800">Expected Improvement</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {rec.expectedImprovement}
                </p>
              </div>
            </div>
          </div>
        ))}

        {recommendations.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No recommendations match the "{priorityFilter}" priority filter.
          </div>
        )}
      </div>
    </div>
  );
}
