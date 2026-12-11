import React, { useCallback, useState } from 'react';
import { Menu, Sparkles, UploadCloud } from 'lucide-react';
import type {
  AIAnalysisResult,
  AnalysisPreferences,
  DatasetProfile,
  NavSectionId,
  ParsedDataset,
} from './types/analytics';
import { parseCsvText, parseExcelBuffer, parseUploadedFile } from './utils/datasetParser';
import { profileDataset } from './utils/datasetProfiler';
import { SAMPLE_DATASETS } from './utils/sampleDatasets';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { DatasetUploadView } from './components/DatasetUploadView';
import { DatasetOverviewView } from './components/DatasetOverviewView';
import { DataQualityView } from './components/DataQualityView';
import { PreprocessingView } from './components/PreprocessingView';
import { ObjectivesView } from './components/ObjectivesView';
import { AlgorithmsView } from './components/AlgorithmsView';
import { StatisticalView } from './components/StatisticalView';
import { BusinessInsightsView } from './components/BusinessInsightsView';
import { ExportReportView } from './components/ExportReportView';
import { SettingsView } from './components/SettingsView';

const SECTION_TITLES: Record<NavSectionId, string> = {
  dashboard: 'Dashboard',
  upload: 'Upload Dataset',
  overview: 'Dataset Overview',
  quality: 'Data Quality Analysis',
  preprocessing: 'Preprocessing Recommendations',
  objectives: 'Analytical Objectives',
  algorithms: 'ML Algorithm Recommendations',
  statistical: 'Statistical Analysis',
  insights: 'Business Insights',
  export: 'Export Report',
  settings: 'Settings',
};

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSectionId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [parsedDataset, setParsedDataset] = useState<ParsedDataset | null>(null);
  const [rawExcelBuffer, setRawExcelBuffer] = useState<ArrayBuffer | null>(null);
  const [profile, setProfile] = useState<DatasetProfile | null>(null);
  const [analysis, setAnalysis] = useState<AIAnalysisResult | null>(null);

  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [selectedObjectiveId, setSelectedObjectiveId] = useState<string | null>(null);

  const [preferences, setPreferences] = useState<AnalysisPreferences>({
    businessContextHint: '',
    preferredTargetHint: '',
    analysisFocus: 'balanced',
  });

  const runGeminiAnalysis = useCallback(
    async (targetProfile: DatasetProfile, prefs: AnalysisPreferences) => {
      setIsAnalyzing(true);
      setAiError(null);
      try {
        const res = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            profile: targetProfile,
            preferences: prefs,
          }),
        });

        const payload = (await res.json()) as {
          analysis?: AIAnalysisResult;
          error?: string;
        };

        if (!res.ok || !payload.analysis) {
          throw new Error(
            payload.error || `AI analysis request failed with status ${res.status}.`
          );
        }

        setAnalysis(payload.analysis);
        setSelectedObjectiveId(payload.analysis.analyticalObjectives[0]?.id ?? null);
      } catch (err) {
        setAiError(
          err instanceof Error
            ? err.message
            : 'Unable to complete Gemini AI analysis. Please verify server connectivity and try again.'
        );
      } finally {
        setIsAnalyzing(false);
      }
    },
    []
  );

  const activateParsedDataset = useCallback(
    async (parsed: ParsedDataset, excelBuf: ArrayBuffer | null) => {
      const computedProfile = profileDataset(parsed);
      setParsedDataset(parsed);
      setRawExcelBuffer(excelBuf);
      setProfile(computedProfile);
      setAnalysis(null);
      setAiError(null);
      setSelectedObjectiveId(null);

      // Reset target hint if column doesn't exist in new dataset
      const nextPrefs: AnalysisPreferences = {
        ...preferences,
        preferredTargetHint: parsed.headers.includes(preferences.preferredTargetHint)
          ? preferences.preferredTargetHint
          : '',
      };
      setPreferences(nextPrefs);
      setActiveSection('dashboard');
      await runGeminiAnalysis(computedProfile, nextPrefs);
    },
    [preferences, runGeminiAnalysis]
  );

  const handleFileSelected = async (file: File) => {
    setUploadError(null);
    setIsUploading(true);
    setUploadProgress(5);
    try {
      const { parsed, rawBuffer } = await parseUploadedFile(file, (pct) => setUploadProgress(pct));
      setIsUploading(false);
      await activateParsedDataset(parsed, rawBuffer ?? null);
    } catch (err) {
      setIsUploading(false);
      setUploadProgress(0);
      setUploadError(err instanceof Error ? err.message : 'Failed to parse uploaded file.');
    }
  };

  const handleSheetChange = async (sheetName: string) => {
    if (!parsedDataset || !rawExcelBuffer) return;
    setUploadError(null);
    try {
      const reparsed = parseExcelBuffer(
        rawExcelBuffer,
        parsedDataset.fileName,
        parsedDataset.fileSizeBytes,
        sheetName
      );
      await activateParsedDataset(reparsed, rawExcelBuffer);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to switch worksheet.');
    }
  };

  const handleLoadSampleDataset = async (sampleId: string) => {
    const sample = SAMPLE_DATASETS.find((s) => s.id === sampleId);
    if (!sample) return;
    setUploadError(null);
    setIsUploading(true);
    setUploadProgress(40);
    try {
      const parsed = parseCsvText(sample.csvContent, sample.fileName);
      setUploadProgress(100);
      setIsUploading(false);
      await activateParsedDataset(parsed, null);
    } catch (err) {
      setIsUploading(false);
      setUploadError(err instanceof Error ? err.message : 'Failed to load sample dataset.');
    }
  };

  const handleRemoveDataset = () => {
    setParsedDataset(null);
    setRawExcelBuffer(null);
    setProfile(null);
    setAnalysis(null);
    setUploadError(null);
    setAiError(null);
    setSelectedObjectiveId(null);
    setUploadProgress(0);
  };

  const handleManualAnalyze = () => {
    if (profile) {
      runGeminiAnalysis(profile, preferences);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        hasDataset={Boolean(profile)}
        hasAnalysis={Boolean(analysis)}
        datasetName={profile?.fileName}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="lg:pl-[280px]">
        {/* Top Workspace Header (3-Zone Contract) */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 py-3.5 backdrop-blur-xs sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0">
              <span className="font-display font-semibold text-slate-900 whitespace-nowrap">
                AI Analytics Advisor
              </span>
              <span aria-hidden="true">/</span>
              <span className="truncate font-medium text-slate-700">
                {SECTION_TITLES[activeSection]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {profile && !analysis && !isAnalyzing && (
              <button
                type="button"
                onClick={handleManualAnalyze}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Run AI Analysis
              </button>
            )}
            {activeSection !== 'upload' && (
              <button
                type="button"
                onClick={() => setActiveSection('upload')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                <UploadCloud className="h-3.5 w-3.5" />
                {profile ? 'Upload New' : 'Upload Dataset'}
              </button>
            )}
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="mx-auto max-w-[1200px] px-4 py-6 sm:px-8 sm:py-8">
          {activeSection === 'dashboard' && (
            <DashboardView
              profile={profile}
              analysis={analysis}
              isAnalyzing={isAnalyzing}
              aiError={aiError}
              onNavigate={setActiveSection}
              onRunAIAnalysis={handleManualAnalyze}
              onLoadSampleDataset={handleLoadSampleDataset}
            />
          )}

          {activeSection === 'upload' && (
            <DatasetUploadView
              parsedDataset={parsedDataset}
              uploadProgress={uploadProgress}
              isUploading={isUploading}
              isAnalyzing={isAnalyzing}
              uploadError={uploadError}
              onFileSelected={handleFileSelected}
              onSheetChange={handleSheetChange}
              onLoadSampleDataset={handleLoadSampleDataset}
              onRemoveDataset={handleRemoveDataset}
              onRunAIAnalysis={() => {
                if (profile) {
                  setActiveSection('dashboard');
                  runGeminiAnalysis(profile, preferences);
                }
              }}
              hasAnalysis={Boolean(analysis)}
            />
          )}

          {activeSection === 'overview' && (
            <DatasetOverviewView
              profile={profile}
              onGoToUpload={() => setActiveSection('upload')}
            />
          )}

          {activeSection === 'quality' && (
            <DataQualityView
              profile={profile}
              onGoToUpload={() => setActiveSection('upload')}
            />
          )}

          {activeSection === 'preprocessing' && (
            <PreprocessingView
              profile={profile}
              analysis={analysis}
              isAnalyzing={isAnalyzing}
              onRunAIAnalysis={handleManualAnalyze}
              onGoToUpload={() => setActiveSection('upload')}
            />
          )}

          {activeSection === 'objectives' && (
            <ObjectivesView
              profile={profile}
              analysis={analysis}
              isAnalyzing={isAnalyzing}
              onRunAIAnalysis={handleManualAnalyze}
              onGoToUpload={() => setActiveSection('upload')}
              onInspectObjectiveAlgorithms={(objId) => {
                setSelectedObjectiveId(objId);
                setActiveSection('algorithms');
              }}
            />
          )}

          {activeSection === 'algorithms' && (
            <AlgorithmsView
              profile={profile}
              analysis={analysis}
              isAnalyzing={isAnalyzing}
              selectedObjectiveId={selectedObjectiveId}
              onSelectObjectiveId={setSelectedObjectiveId}
              onRunAIAnalysis={handleManualAnalyze}
              onGoToUpload={() => setActiveSection('upload')}
            />
          )}

          {activeSection === 'statistical' && (
            <StatisticalView
              profile={profile}
              analysis={analysis}
              isAnalyzing={isAnalyzing}
              onRunAIAnalysis={handleManualAnalyze}
              onGoToUpload={() => setActiveSection('upload')}
            />
          )}

          {activeSection === 'insights' && (
            <BusinessInsightsView
              profile={profile}
              analysis={analysis}
              isAnalyzing={isAnalyzing}
              onRunAIAnalysis={handleManualAnalyze}
              onGoToUpload={() => setActiveSection('upload')}
            />
          )}

          {activeSection === 'export' && (
            <ExportReportView
              profile={profile}
              analysis={analysis}
              isAnalyzing={isAnalyzing}
              onRunAIAnalysis={handleManualAnalyze}
              onGoToUpload={() => setActiveSection('upload')}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              profile={profile}
              preferences={preferences}
              onUpdatePreferences={setPreferences}
              onRunAIAnalysis={handleManualAnalyze}
              onClearWorkspace={handleRemoveDataset}
              isAnalyzing={isAnalyzing}
            />
          )}
        </main>
      </div>
    </div>
  );
}
