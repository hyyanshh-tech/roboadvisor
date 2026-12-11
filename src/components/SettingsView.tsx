import React, { useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, Sparkles, Trash2, XCircle } from 'lucide-react';
import type { AnalysisPreferences, DatasetProfile } from '../types/analytics';

interface SettingsViewProps {
  profile: DatasetProfile | null;
  preferences: AnalysisPreferences;
  onUpdatePreferences: (next: AnalysisPreferences) => void;
  onRunAIAnalysis: () => void;
  onClearWorkspace: () => void;
  isAnalyzing: boolean;
}

interface HealthStatus {
  status: string;
  geminiConfigured: boolean;
  model: string;
}

export function SettingsView({
  profile,
  preferences,
  onUpdatePreferences,
  onRunAIAnalysis,
  onClearWorkspace,
  isAnalyzing,
}: SettingsViewProps) {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  const checkHealth = async () => {
    setCheckingHealth(true);
    setHealthError(null);
    try {
      const res = await fetch('/api/health');
      if (!res.ok) throw new Error(`Health check failed (HTTP ${res.status})`);
      const data = (await res.json()) as HealthStatus;
      setHealth(data);
    } catch (err) {
      setHealthError(err instanceof Error ? err.message : 'Unable to reach backend API.');
    } finally {
      setCheckingHealth(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Configure analytical focus preferences, target variable hints, and verify server-side Gemini connectivity.
        </p>
      </div>

      {/* Analysis Preferences */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            AI Advisor Analysis Preferences
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Guide Gemini AI with optional domain context or a specific target variable from your uploaded dataset.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label
              htmlFor="pref-focus"
              className="block text-xs font-semibold text-slate-800"
            >
              Analytical Focus
            </label>
            <select
              id="pref-focus"
              value={preferences.analysisFocus}
              onChange={(e) =>
                onUpdatePreferences({
                  ...preferences,
                  analysisFocus: e.target.value as AnalysisPreferences['analysisFocus'],
                })
              }
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              <option value="balanced">Balanced (Predictive + Exploratory + Business)</option>
              <option value="predictive">Predictive Modeling Priority</option>
              <option value="exploratory">Exploratory & Unsupervised Discovery</option>
              <option value="executive">Executive Strategy & ROI Focus</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="pref-target"
              className="block text-xs font-semibold text-slate-800"
            >
              Preferred Target Variable Hint (Optional)
            </label>
            {profile ? (
              <select
                id="pref-target"
                value={preferences.preferredTargetHint}
                onChange={(e) =>
                  onUpdatePreferences({
                    ...preferences,
                    preferredTargetHint: e.target.value,
                  })
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="">Auto-detect best targets from dataset</option>
                {profile.columns.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.inferredType})
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="pref-target"
                type="text"
                value={preferences.preferredTargetHint}
                onChange={(e) =>
                  onUpdatePreferences({
                    ...preferences,
                    preferredTargetHint: e.target.value,
                  })
                }
                placeholder="e.g., churned, monthly_revenue_usd"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="pref-context"
            className="block text-xs font-semibold text-slate-800"
          >
            Business Context or Decision Goal (Optional)
          </label>
          <textarea
            id="pref-context"
            rows={3}
            value={preferences.businessContextHint}
            onChange={(e) =>
              onUpdatePreferences({
                ...preferences,
                businessContextHint: e.target.value,
              })
            }
            placeholder="Describe your industry, decision timeline, or specific business question (e.g., 'Identify top drivers of 90-day customer churn for retention budget allocation')."
            className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onRunAIAnalysis}
            disabled={!profile || isAnalyzing}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {isAnalyzing ? 'Re-Running AI Analysis...' : 'Apply & Re-Run AI Analysis'}
          </button>

          <button
            type="button"
            onClick={onClearWorkspace}
            disabled={!profile}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Loaded Dataset
          </button>
        </div>
      </div>

      {/* Server-Side Gemini Configuration Check */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Server-Side Gemini API Connection
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              API credentials remain securely on the server and are never exposed to the browser.
            </p>
          </div>
          <button
            type="button"
            onClick={checkHealth}
            disabled={checkingHealth}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checkingHealth ? 'animate-spin' : ''}`} />
            Verify Connection
          </button>
        </div>

        {healthError ? (
          <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-900">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{healthError}</span>
          </div>
        ) : health ? (
          <div
            className={`flex items-start gap-2.5 rounded-lg border p-3.5 text-xs ${
              health.geminiConfigured
                ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                : 'border-amber-200 bg-amber-50 text-amber-950'
            }`}
          >
            {health.geminiConfigured ? (
              <>
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <div className="font-semibold">
                    Server Gemini API Ready · Model: <span className="font-mono">{health.model}</span>
                  </div>
                  <p className="mt-0.5 text-emerald-800">
                    Requests are authenticated server-side via environment variables.
                  </p>
                </div>
              </>
            ) : (
              <>
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div>
                  <div className="font-semibold">GEMINI_API_KEY Not Detected on Server</div>
                  <p className="mt-1 text-amber-900">
                    To enable live Gemini AI analysis, add <code className="font-mono">GEMINI_API_KEY</code> in AI Studio <strong>Settings &gt; Secrets</strong> (or in your <code className="font-mono">.env</code> / Vercel Environment Variables) and restart the server.
                  </p>
                </div>
              </>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
