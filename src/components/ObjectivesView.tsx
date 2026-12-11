import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import type { AIAnalysisResult, DatasetProfile } from '../types/analytics';

interface ObjectivesViewProps {
  profile: DatasetProfile | null;
  analysis: AIAnalysisResult | null;
  isAnalyzing: boolean;
  onRunAIAnalysis: () => void;
  onGoToUpload: () => void;
  onInspectObjectiveAlgorithms: (objectiveId: string) => void;
}

export function ObjectivesView({
  profile,
  analysis,
  isAnalyzing,
  onRunAIAnalysis,
  onGoToUpload,
  onInspectObjectiveAlgorithms,
}: ObjectivesViewProps) {
  if (!profile) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <h2 className="font-display text-lg font-semibold text-slate-900">No Dataset Loaded</h2>
        <p className="mt-1 text-sm text-slate-600">
          Upload a dataset to identify viable analytical and machine learning objectives.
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
          {isAnalyzing ? 'Identifying Analytical Objectives...' : 'AI Analysis Required'}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Run Gemini AI Advisor to evaluate which supervised, unsupervised, forecasting, or exploratory objectives fit {profile.fileName}.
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Analytical Objectives
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Dynamic analytical pathways derived from the structure, variables, and business context of{' '}
          <span className="font-mono text-slate-900">{profile.fileName}</span>.
        </p>
      </div>

      <div className="space-y-4">
        {analysis.analyticalObjectives.map((obj, idx) => (
          <div key={obj.id} className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="text-xs font-medium text-slate-500">
                  <span className="font-mono text-slate-800">Objective {String(idx + 1).padStart(2, '0')}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-semibold text-blue-700">{obj.problemType}</span>
                  <span aria-hidden="true"> · </span>
                  <span
                    className={`font-semibold ${
                      obj.feasibility === 'High'
                        ? 'text-emerald-700'
                        : obj.feasibility === 'Moderate'
                          ? 'text-amber-700'
                          : 'text-red-700'
                    }`}
                  >
                    {obj.feasibility} Feasibility
                  </span>
                </div>
                <h2 className="mt-1.5 font-display text-lg font-bold text-slate-900">
                  {obj.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => onInspectObjectiveAlgorithms(obj.id)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0 self-start"
              >
                View Ranked Algorithms
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 md:grid-cols-2">
              <div className="space-y-3">
                <div>
                  <div className="text-xs font-semibold text-slate-800">Business Problem</div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">
                    {obj.businessProblem}
                  </p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-800">Business Relevance</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {obj.businessRelevance}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="text-xs font-semibold text-slate-800">
                    {obj.hasTargetVariable ? 'Possible Target Variable' : 'Target Variable Status'}
                  </div>
                  <p className="mt-1 font-mono text-xs font-semibold text-blue-700">
                    {obj.possibleTargetVariable}
                  </p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-800">
                    Relevant Input Variables ({obj.relevantInputVariables.length})
                  </div>
                  <p className="mt-1 font-mono text-xs leading-relaxed text-slate-700">
                    {obj.relevantInputVariables.length > 0
                      ? obj.relevantInputVariables.join(', ')
                      : 'All non-ID descriptive attributes'}
                  </p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-800">Feasibility Assessment</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {obj.feasibilityExplanation}
                  </p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
