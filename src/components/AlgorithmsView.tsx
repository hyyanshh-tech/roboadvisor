import React, { useEffect, useState } from 'react';
import { Award, Info, Sparkles } from 'lucide-react';
import type { AIAnalysisResult, DatasetProfile } from '../types/analytics';

interface AlgorithmsViewProps {
  profile: DatasetProfile | null;
  analysis: AIAnalysisResult | null;
  isAnalyzing: boolean;
  selectedObjectiveId: string | null;
  onSelectObjectiveId: (id: string) => void;
  onRunAIAnalysis: () => void;
  onGoToUpload: () => void;
}

export function AlgorithmsView({
  profile,
  analysis,
  isAnalyzing,
  selectedObjectiveId,
  onSelectObjectiveId,
  onRunAIAnalysis,
  onGoToUpload,
}: AlgorithmsViewProps) {
  const groups = analysis?.algorithmRecommendationsByObjective ?? [];
  const [activeId, setActiveId] = useState<string>(selectedObjectiveId ?? groups[0]?.objectiveId ?? '');

  useEffect(() => {
    if (selectedObjectiveId && groups.some((g) => g.objectiveId === selectedObjectiveId)) {
      setActiveId(selectedObjectiveId);
    } else if (groups.length > 0 && !groups.some((g) => g.objectiveId === activeId)) {
      setActiveId(groups[0].objectiveId);
    }
  }, [selectedObjectiveId, groups, activeId]);

  if (!profile) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <h2 className="font-display text-lg font-semibold text-slate-900">No Dataset Loaded</h2>
        <p className="mt-1 text-sm text-slate-600">
          Upload a dataset to receive dynamically ranked machine learning algorithm recommendations.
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
          {isAnalyzing ? 'Ranking Machine Learning Algorithms...' : 'AI Analysis Required'}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Run Gemini AI Advisor to dynamically rank the most suitable algorithms for each objective in {profile.fileName}.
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

  const activeGroup = groups.find((g) => g.objectiveId === activeId) ?? groups[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          ML Algorithm Recommendations
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Dynamically ranked models tailored to the size, feature types, quality, and objectives of{' '}
          <span className="font-mono text-slate-900">{profile.fileName}</span>.
        </p>
      </div>

      {/* Methodological Disclaimer */}
      <div className="flex items-start gap-3 rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-slate-800">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
        <span>
          <strong>Suitability Assessment Notice:</strong> Each AI Suitability Score (out of 100) reflects an AI-based technical assessment of how well the algorithm fits your dataset&apos;s structure, sample size, variable types, and business goal—it is not proven model accuracy from empirical training.
        </span>
      </div>

      {/* Objective Selector Tabs */}
      {groups.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5">
          {groups.map((group) => {
            const isActive = group.objectiveId === activeGroup?.objectiveId;
            return (
              <button
                key={group.objectiveId}
                type="button"
                onClick={() => {
                  setActiveId(group.objectiveId);
                  onSelectObjectiveId(group.objectiveId);
                }}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {group.objectiveTitle}
              </button>
            );
          })}
        </div>
      )}

      {activeGroup && (
        <div className="space-y-6">
          {/* Why #1 is Preferred Banner */}
          <div className="rounded-xl border border-slate-200 bg-slate-950 p-6 text-white">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-300">
              <Award className="h-4 w-4" />
              Why Rank #1 Is the Preferred Choice
            </div>
            <h2 className="mt-1.5 font-display text-lg font-bold">
              {activeGroup.algorithms[0]?.name} — {activeGroup.objectiveTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {activeGroup.preferredChoiceReason}
            </p>
          </div>

          {/* Ranked Algorithm Cards */}
          <div className="space-y-4">
            {activeGroup.algorithms.map((algo) => (
              <div
                key={`${activeGroup.objectiveId}-${algo.name}`}
                className="rounded-xl border border-slate-200 bg-white p-6"
              >
                <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-bold text-blue-700">Rank #{algo.rank}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-slate-700">{algo.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>Interpretability: {algo.interpretability}</span>
                      <span aria-hidden="true">·</span>
                      <span>Complexity: {algo.computationalComplexity}</span>
                    </div>
                    <h3 className="mt-1 font-display text-xl font-bold text-slate-900">
                      {algo.name}
                    </h3>
                  </div>

                  {/* AI Suitability Score */}
                  <div className="w-full sm:w-52 shrink-0">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-medium text-slate-600">AI Suitability Assessment</span>
                      <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                        {algo.aiSuitabilityScore}/100
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-xs bg-slate-100">
                      <div
                        className={`h-full ${
                          algo.rank === 1 ? 'bg-blue-600' : 'bg-slate-700'
                        }`}
                        style={{ width: `${algo.aiSuitabilityScore}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Why Recommended & Supporting Data Traits */}
                <div className="mt-4 grid gap-5 lg:grid-cols-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-800">
                      Why This Algorithm Is Recommended
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-slate-700">
                      {algo.whyRecommended}
                    </p>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-slate-800">
                      Supporting Dataset Characteristics
                    </div>
                    <ul className="mt-1 space-y-1 text-xs text-slate-600">
                      {algo.supportingDatasetCharacteristics.map((trait, i) => (
                        <li key={i}>• {trait}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Advantages & Disadvantages */}
                <div className="mt-4 grid gap-5 border-t border-slate-100 pt-4 sm:grid-cols-2">
                  <div>
                    <div className="text-xs font-semibold text-emerald-800">Advantages</div>
                    <ul className="mt-1 space-y-1 text-xs text-slate-600">
                      {algo.advantages.map((adv, i) => (
                        <li key={i}>+ {adv}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-red-800">Disadvantages</div>
                    <ul className="mt-1 space-y-1 text-xs text-slate-600">
                      {algo.disadvantages.map((dis, i) => (
                        <li key={i}>− {dis}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Preprocessing & Business Applications */}
                <div className="mt-4 grid gap-5 border-t border-slate-100 pt-4 sm:grid-cols-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-800">
                      Required Preprocessing
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {algo.preprocessingRequirements.join(' · ')}
                    </p>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-800">
                      Expected Business Applications
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {algo.expectedBusinessApplications.join(' · ')}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Comparison Matrix Table */}
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-5 py-4">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Algorithm Comparison Matrix — {activeGroup.objectiveTitle}
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Rank</th>
                    <th className="px-4 py-2.5 font-semibold">Algorithm</th>
                    <th className="px-4 py-2.5 text-right font-semibold">AI Score</th>
                    <th className="px-4 py-2.5 font-semibold">Category</th>
                    <th className="px-4 py-2.5 font-semibold">Interpretability</th>
                    <th className="px-4 py-2.5 font-semibold">Complexity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeGroup.algorithms.map((a) => (
                    <tr key={a.name} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-mono font-semibold text-blue-700 tabular-nums">
                        #{a.rank}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-slate-900">{a.name}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {a.aiSuitabilityScore}/100
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">{a.category}</td>
                      <td className="px-4 py-2.5 text-slate-700">{a.interpretability}</td>
                      <td className="px-4 py-2.5 text-slate-600">{a.computationalComplexity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
