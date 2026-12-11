import React from 'react';
import { AlertCircle, Briefcase, Sparkles } from 'lucide-react';
import type { AIAnalysisResult, DatasetProfile } from '../types/analytics';

interface BusinessInsightsViewProps {
  profile: DatasetProfile | null;
  analysis: AIAnalysisResult | null;
  isAnalyzing: boolean;
  onRunAIAnalysis: () => void;
  onGoToUpload: () => void;
}

export function BusinessInsightsView({
  profile,
  analysis,
  isAnalyzing,
  onRunAIAnalysis,
  onGoToUpload,
}: BusinessInsightsViewProps) {
  if (!profile) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <h2 className="font-display text-lg font-semibold text-slate-900">No Dataset Loaded</h2>
        <p className="mt-1 text-sm text-slate-600">
          Upload a dataset to translate technical findings into executive business decision intelligence.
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
          {isAnalyzing ? 'Synthesizing Business Decision Intelligence...' : 'AI Analysis Required'}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Run Gemini AI Advisor to generate executive decision frameworks and domain-aligned industry examples for {profile.fileName}.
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

  const bdi = analysis.businessInsights.businessDecisionIntelligence;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Business Insights
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Translating analytical findings from{' '}
          <span className="font-mono text-slate-900">{profile.fileName}</span> into strategic management decisions.
        </p>
      </div>

      {/* Dedicated Business Decision Intelligence Section */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
            <Briefcase className="h-4 w-4" />
            Executive Management Framework
          </div>
          <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
            Business Decision Intelligence
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">{bdi.overview}</p>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Revenue Improvement Opportunities
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-700">{bdi.revenueGrowth}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Cost Reduction Levers
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-700">{bdi.costReduction}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Customer Retention & Behavior
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
              {bdi.customerRetention}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Operational Efficiency
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
              {bdi.operationalEfficiency}
            </p>
          </div>
        </div>

        {/* Potential vs Guaranteed Distinction */}
        <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-950">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div>
            <span className="font-semibold">Potential Outcomes vs. Guaranteed Results: </span>
            {bdi.potentialVsGuaranteedDisclaimer}
          </div>
        </div>
      </section>

      {/* Relevant Industry Applications */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          Industry Applications Grounded in This Dataset
        </h2>
        <div className="space-y-4">
          {analysis.businessInsights.industryApplications.map((app, idx) => (
            <div key={idx} className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="text-xs font-semibold text-blue-700">{app.industry}</div>
              <h3 className="mt-1 font-display text-base font-bold text-slate-900">
                {app.businessProblem}
              </h3>

              <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 md:grid-cols-2">
                <div>
                  <div className="text-xs font-semibold text-slate-800">How Analysis Helps</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {app.howAnalysisHelps}
                  </p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-800">Potential Outcomes</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {app.expectedOutcomes}
                  </p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-800">
                    Strategic Decisions Supported
                  </div>
                  <ul className="mt-1 space-y-1 text-xs text-slate-700">
                    {app.strategicDecisions.map((d, i) => (
                      <li key={i}>• {d}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-800">Limitations & Risks</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {app.limitationsAndRisks}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Final Recommendations & Risks */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Key Risks & Analytical Limitations
          </h2>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
            {analysis.businessInsights.limitationsAndRisks.map((risk, i) => (
              <li key={i}>• {risk}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-950 p-5 text-white">
          <h2 className="font-display text-base font-semibold text-white">
            Final Executive Action Plan
          </h2>
          <ol className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
            {analysis.businessInsights.finalRecommendations.map((rec, i) => (
              <li key={i}>
                <span className="font-mono font-semibold text-blue-300">
                  {String(i + 1).padStart(2, '0')}.{' '}
                </span>
                {rec}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
