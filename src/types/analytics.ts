export type NavSectionId =
  | 'dashboard'
  | 'upload'
  | 'overview'
  | 'quality'
  | 'preprocessing'
  | 'objectives'
  | 'algorithms'
  | 'statistical'
  | 'insights'
  | 'export'
  | 'settings';

export type ColumnDataType = 'numerical' | 'categorical' | 'datetime' | 'text' | 'boolean';

export interface ParsedDataset {
  fileName: string;
  fileSizeBytes: number;
  fileType: 'csv' | 'xlsx' | 'xls';
  sheetNames: string[];
  activeSheet: string;
  headers: string[];
  rows: Record<string, string>[];
  rowCount: number;
  columnCount: number;
  parseWarnings: string[];
}

export interface FrequencyItem {
  value: string;
  count: number;
  percent: number;
}

export interface HistogramBin {
  label: string;
  min: number;
  max: number;
  count: number;
}

export interface ColumnProfile {
  name: string;
  inferredType: ColumnDataType;
  nonNullCount: number;
  missingCount: number;
  missingPercent: number;
  uniqueCount: number;
  uniquePercent: number;
  isConstant: boolean;
  isIdLike: boolean;
  sampleValues: string[];
  inconsistencies: string[];
  // Numerical stats
  min?: number;
  max?: number;
  mean?: number;
  median?: number;
  stdDev?: number;
  q1?: number;
  q3?: number;
  iqr?: number;
  outlierCount?: number;
  outlierPercent?: number;
  skewness?: number;
  histogram?: HistogramBin[];
  // Categorical / Boolean / Date / Text stats
  topValues?: FrequencyItem[];
  minDate?: string;
  maxDate?: string;
  avgTextLength?: number;
}

export interface QualityIssue {
  id: string;
  severity: 'high' | 'medium' | 'low';
  category: 'missing' | 'duplicates' | 'outliers' | 'constant' | 'inconsistency' | 'size';
  column?: string;
  title: string;
  detail: string;
  impact: string;
}

export interface DataQualityBreakdown {
  overallScore: number;
  completenessScore: number;
  uniquenessScore: number;
  consistencyScore: number;
  structuralHealthScore: number;
  totalCells: number;
  totalMissingCells: number;
  totalMissingPercent: number;
  duplicateRowCount: number;
  duplicateRowPercent: number;
  constantColumns: string[];
  highMissingColumns: string[];
  highOutlierColumns: string[];
  inconsistentColumns: string[];
  issues: QualityIssue[];
  formulaExplanation: string;
}

export interface CorrelationPair {
  colA: string;
  colB: string;
  r: number;
}

export interface CorrelationMatrix {
  columns: string[];
  matrix: number[][];
  topPairs: CorrelationPair[];
}

export interface DatasetProfile {
  fileName: string;
  fileSizeBytes: number;
  rowCount: number;
  columnCount: number;
  typeCounts: Record<ColumnDataType, number>;
  numericalColumns: string[];
  categoricalColumns: string[];
  datetimeColumns: string[];
  textColumns: string[];
  booleanColumns: string[];
  possibleTargetVariables: string[];
  possibleInputVariables: string[];
  columns: ColumnProfile[];
  quality: DataQualityBreakdown;
  correlations: CorrelationMatrix;
  sampleRowsForAI: Record<string, string>[];
}

export interface PreprocessingRecommendation {
  id: string;
  issueDetected: string;
  targetColumns: string[];
  whyItMatters: string;
  suitableTechnique: string;
  expectedImprovement: string;
  priority: 'high' | 'medium' | 'low';
}

export interface AnalyticalObjective {
  id: string;
  title: string;
  problemType: string;
  businessProblem: string;
  hasTargetVariable: boolean;
  possibleTargetVariable: string;
  relevantInputVariables: string[];
  businessRelevance: string;
  feasibility: 'High' | 'Moderate' | 'Limited';
  feasibilityExplanation: string;
}

export interface AlgorithmRecommendation {
  name: string;
  rank: number;
  aiSuitabilityScore: number;
  category: string;
  whyRecommended: string;
  supportingDatasetCharacteristics: string[];
  advantages: string[];
  disadvantages: string[];
  preprocessingRequirements: string[];
  computationalComplexity: string;
  interpretability: 'High' | 'Medium' | 'Low';
  expectedBusinessApplications: string[];
}

export interface ObjectiveAlgorithmRanking {
  objectiveId: string;
  objectiveTitle: string;
  preferredChoiceReason: string;
  algorithms: AlgorithmRecommendation[];
}

export interface StatisticalTechnique {
  name: string;
  whatItDoes: string;
  whyAppropriate: string;
  applicableVariables: string[];
  businessInsightGenerated: string;
}

export interface IndustryApplication {
  industry: string;
  businessProblem: string;
  howAnalysisHelps: string;
  expectedOutcomes: string;
  strategicDecisions: string[];
  limitationsAndRisks: string;
}

export interface BusinessInsightsSection {
  businessDecisionIntelligence: {
    overview: string;
    revenueGrowth: string;
    costReduction: string;
    customerRetention: string;
    operationalEfficiency: string;
    potentialVsGuaranteedDisclaimer: string;
  };
  industryApplications: IndustryApplication[];
  limitationsAndRisks: string[];
  finalRecommendations: string[];
}

export interface AIAnalysisResult {
  datasetSummary: {
    inferredDomain: string;
    whatDatasetContains: string;
    analyticalReadiness: string;
    keyLimitations: string[];
  };
  preprocessingRecommendations: PreprocessingRecommendation[];
  analyticalObjectives: AnalyticalObjective[];
  algorithmRecommendationsByObjective: ObjectiveAlgorithmRanking[];
  statisticalTechniques: StatisticalTechnique[];
  businessInsights: BusinessInsightsSection;
}

export interface AnalysisPreferences {
  businessContextHint: string;
  preferredTargetHint: string;
  analysisFocus: 'balanced' | 'predictive' | 'exploratory' | 'executive';
}
