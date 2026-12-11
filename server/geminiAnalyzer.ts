import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { AIAnalysisResult, AnalysisPreferences, DatasetProfile } from '../src/types/analytics.ts';

export const GEMINI_MODEL = 'gemini-4-hydrogen';

export class AnalyzerError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, statusCode = 500, code = 'ANALYZER_ERROR') {
    super(message);
    this.name = 'AnalyzerError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function isGeminiKeyConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY' && key !== 'your_api_key_here');
}

function createGeminiClient(): GoogleGenAI {
  if (!isGeminiKeyConfigured()) {
    throw new AnalyzerError(
      'GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Settings > Secrets (or .env for local deployment) and retry.',
      503,
      'MISSING_API_KEY'
    );
  }

  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildCompactProfilePayload(
  profile: DatasetProfile,
  preferences?: Partial<AnalysisPreferences>
) {
  return {
    fileName: profile.fileName,
    rowCount: profile.rowCount,
    columnCount: profile.columnCount,
    typeCounts: profile.typeCounts,
    numericalColumns: profile.numericalColumns,
    categoricalColumns: profile.categoricalColumns,
    datetimeColumns: profile.datetimeColumns,
    textColumns: profile.textColumns,
    booleanColumns: profile.booleanColumns,
    possibleTargetVariables: profile.possibleTargetVariables,
    possibleInputVariables: profile.possibleInputVariables,
    dataQuality: {
      overallScore: profile.quality.overallScore,
      completenessScore: profile.quality.completenessScore,
      uniquenessScore: profile.quality.uniquenessScore,
      consistencyScore: profile.quality.consistencyScore,
      structuralHealthScore: profile.quality.structuralHealthScore,
      totalMissingPercent: profile.quality.totalMissingPercent,
      duplicateRowCount: profile.quality.duplicateRowCount,
      duplicateRowPercent: profile.quality.duplicateRowPercent,
      constantColumns: profile.quality.constantColumns,
      highMissingColumns: profile.quality.highMissingColumns,
      highOutlierColumns: profile.quality.highOutlierColumns,
      inconsistentColumns: profile.quality.inconsistentColumns,
    },
    columns: profile.columns.slice(0, 45).map((col) => ({
      name: col.name,
      inferredType: col.inferredType,
      nonNullCount: col.nonNullCount,
      missingCount: col.missingCount,
      missingPercent: col.missingPercent,
      uniqueCount: col.uniqueCount,
      isConstant: col.isConstant,
      isIdLike: col.isIdLike,
      inconsistencies: col.inconsistencies,
      ...(col.inferredType === 'numerical'
        ? {
            min: col.min,
            max: col.max,
            mean: col.mean,
            median: col.median,
            stdDev: col.stdDev,
            q1: col.q1,
            q3: col.q3,
            outlierCount: col.outlierCount,
            outlierPercent: col.outlierPercent,
            skewness: col.skewness,
          }
        : {}),
      ...(col.inferredType === 'datetime'
        ? { minDate: col.minDate, maxDate: col.maxDate }
        : {}),
      ...(col.topValues ? { topValues: col.topValues.slice(0, 5) } : {}),
    })),
    topCorrelations: profile.correlations.topPairs.slice(0, 8),
    representativeSampleRows: profile.sampleRowsForAI.slice(0, 8),
    userPreferences: {
      businessContextHint: preferences?.businessContextHint?.trim() || '',
      preferredTargetHint: preferences?.preferredTargetHint?.trim() || '',
      analysisFocus: preferences?.analysisFocus || 'balanced',
    },
  };
}

const analysisResponseSchema = {
  type: Type.OBJECT,
  properties: {
    datasetSummary: {
      type: Type.OBJECT,
      properties: {
        inferredDomain: { type: Type.STRING },
        whatDatasetContains: { type: Type.STRING },
        analyticalReadiness: { type: Type.STRING },
        keyLimitations: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['inferredDomain', 'whatDatasetContains', 'analyticalReadiness', 'keyLimitations'],
    },
    preprocessingRecommendations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          issueDetected: { type: Type.STRING },
          targetColumns: { type: Type.ARRAY, items: { type: Type.STRING } },
          whyItMatters: { type: Type.STRING },
          suitableTechnique: { type: Type.STRING },
          expectedImprovement: { type: Type.STRING },
          priority: { type: Type.STRING },
        },
        required: [
          'id',
          'issueDetected',
          'targetColumns',
          'whyItMatters',
          'suitableTechnique',
          'expectedImprovement',
          'priority',
        ],
      },
    },
    analyticalObjectives: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          problemType: { type: Type.STRING },
          businessProblem: { type: Type.STRING },
          hasTargetVariable: { type: Type.BOOLEAN },
          possibleTargetVariable: { type: Type.STRING },
          relevantInputVariables: { type: Type.ARRAY, items: { type: Type.STRING } },
          businessRelevance: { type: Type.STRING },
          feasibility: { type: Type.STRING },
          feasibilityExplanation: { type: Type.STRING },
        },
        required: [
          'id',
          'title',
          'problemType',
          'businessProblem',
          'hasTargetVariable',
          'possibleTargetVariable',
          'relevantInputVariables',
          'businessRelevance',
          'feasibility',
          'feasibilityExplanation',
        ],
      },
    },
    algorithmRecommendationsByObjective: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          objectiveId: { type: Type.STRING },
          objectiveTitle: { type: Type.STRING },
          preferredChoiceReason: { type: Type.STRING },
          algorithms: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                rank: { type: Type.INTEGER },
                aiSuitabilityScore: { type: Type.INTEGER },
                category: { type: Type.STRING },
                whyRecommended: { type: Type.STRING },
                supportingDatasetCharacteristics: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                advantages: { type: Type.ARRAY, items: { type: Type.STRING } },
                disadvantages: { type: Type.ARRAY, items: { type: Type.STRING } },
                preprocessingRequirements: { type: Type.ARRAY, items: { type: Type.STRING } },
                computationalComplexity: { type: Type.STRING },
                interpretability: { type: Type.STRING },
                expectedBusinessApplications: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: [
                'name',
                'rank',
                'aiSuitabilityScore',
                'category',
                'whyRecommended',
                'supportingDatasetCharacteristics',
                'advantages',
                'disadvantages',
                'preprocessingRequirements',
                'computationalComplexity',
                'interpretability',
                'expectedBusinessApplications',
              ],
            },
          },
        },
        required: ['objectiveId', 'objectiveTitle', 'preferredChoiceReason', 'algorithms'],
      },
    },
    statisticalTechniques: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          whatItDoes: { type: Type.STRING },
          whyAppropriate: { type: Type.STRING },
          applicableVariables: { type: Type.ARRAY, items: { type: Type.STRING } },
          businessInsightGenerated: { type: Type.STRING },
        },
        required: [
          'name',
          'whatItDoes',
          'whyAppropriate',
          'applicableVariables',
          'businessInsightGenerated',
        ],
      },
    },
    businessInsights: {
      type: Type.OBJECT,
      properties: {
        businessDecisionIntelligence: {
          type: Type.OBJECT,
          properties: {
            overview: { type: Type.STRING },
            revenueGrowth: { type: Type.STRING },
            costReduction: { type: Type.STRING },
            customerRetention: { type: Type.STRING },
            operationalEfficiency: { type: Type.STRING },
            potentialVsGuaranteedDisclaimer: { type: Type.STRING },
          },
          required: [
            'overview',
            'revenueGrowth',
            'costReduction',
            'customerRetention',
            'operationalEfficiency',
            'potentialVsGuaranteedDisclaimer',
          ],
        },
        industryApplications: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              industry: { type: Type.STRING },
              businessProblem: { type: Type.STRING },
              howAnalysisHelps: { type: Type.STRING },
              expectedOutcomes: { type: Type.STRING },
              strategicDecisions: { type: Type.ARRAY, items: { type: Type.STRING } },
              limitationsAndRisks: { type: Type.STRING },
            },
            required: [
              'industry',
              'businessProblem',
              'howAnalysisHelps',
              'expectedOutcomes',
              'strategicDecisions',
              'limitationsAndRisks',
            ],
          },
        },
        limitationsAndRisks: { type: Type.ARRAY, items: { type: Type.STRING } },
        finalRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: [
        'businessDecisionIntelligence',
        'industryApplications',
        'limitationsAndRisks',
        'finalRecommendations',
      ],
    },
  },
  required: [
    'datasetSummary',
    'preprocessingRecommendations',
    'analyticalObjectives',
    'algorithmRecommendationsByObjective',
    'statisticalTechniques',
    'businessInsights',
  ],
};

function sanitizeAnalysisResult(raw: unknown): AIAnalysisResult {
  if (!raw || typeof raw !== 'object') {
    throw new AnalyzerError('AI response was not a structured JSON object.', 502, 'INVALID_AI_JSON');
  }
  const obj = raw as Record<string, unknown>;
  if (
    !obj.datasetSummary ||
    !Array.isArray(obj.analyticalObjectives) ||
    !Array.isArray(obj.algorithmRecommendationsByObjective) ||
    !Array.isArray(obj.statisticalTechniques) ||
    !obj.businessInsights
  ) {
    throw new AnalyzerError(
      'AI response was missing required analytical sections. Please retry the analysis.',
      502,
      'INCOMPLETE_AI_JSON'
    );
  }

  const parsed = raw as AIAnalysisResult;

  // Normalize ranks, scores, and priorities safely
  parsed.preprocessingRecommendations = (parsed.preprocessingRecommendations ?? []).map(
    (rec, idx) => ({
      ...rec,
      id: rec.id || `prep-${idx + 1}`,
      targetColumns: Array.isArray(rec.targetColumns) ? rec.targetColumns : [],
      priority:
        rec.priority === 'high' || rec.priority === 'medium' || rec.priority === 'low'
          ? rec.priority
          : 'medium',
    })
  );

  parsed.analyticalObjectives = parsed.analyticalObjectives.map((objItem, idx) => ({
    ...objItem,
    id: objItem.id || `obj-${idx + 1}`,
    relevantInputVariables: Array.isArray(objItem.relevantInputVariables)
      ? objItem.relevantInputVariables
      : [],
    feasibility:
      objItem.feasibility === 'High' ||
      objItem.feasibility === 'Moderate' ||
      objItem.feasibility === 'Limited'
        ? objItem.feasibility
        : 'Moderate',
  }));

  parsed.algorithmRecommendationsByObjective = parsed.algorithmRecommendationsByObjective.map(
    (group) => ({
      ...group,
      algorithms: [...(group.algorithms ?? [])]
        .sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99) || b.aiSuitabilityScore - a.aiSuitabilityScore)
        .map((algo, idx) => ({
          ...algo,
          rank: idx + 1,
          aiSuitabilityScore: Math.min(100, Math.max(1, Math.round(Number(algo.aiSuitabilityScore) || 70))),
          interpretability:
            algo.interpretability === 'High' ||
            algo.interpretability === 'Medium' ||
            algo.interpretability === 'Low'
              ? algo.interpretability
              : 'Medium',
          supportingDatasetCharacteristics: Array.isArray(algo.supportingDatasetCharacteristics)
            ? algo.supportingDatasetCharacteristics
            : [],
          advantages: Array.isArray(algo.advantages) ? algo.advantages : [],
          disadvantages: Array.isArray(algo.disadvantages) ? algo.disadvantages : [],
          preprocessingRequirements: Array.isArray(algo.preprocessingRequirements)
            ? algo.preprocessingRequirements
            : [],
          expectedBusinessApplications: Array.isArray(algo.expectedBusinessApplications)
            ? algo.expectedBusinessApplications
            : [],
        })),
    })
  );

  return parsed;
}

export async function analyzeDatasetWithGemini(
  profile: DatasetProfile,
  preferences?: Partial<AnalysisPreferences>
): Promise<{ analysis: AIAnalysisResult; modelUsed: string }> {
  const ai = createGeminiClient();
  const compactPayload = buildCompactProfilePayload(profile, preferences);

  const systemInstruction = `You are a Principal Data Scientist and Management Analytics Consultant advising MBA executives and analytics leaders.
Analyze the provided structured dataset profile (calculated locally from the user's real uploaded CSV/Excel file).

CRITICAL RULES:
1. Base EVERY observation strictly on the actual column names, row count, data types, distributions, correlations, quality metrics, and sample rows provided. Never invent columns or claim models were trained or evaluated on real holdout accuracy.
2. Clearly treat aiSuitabilityScore (1-100) as an AI-based suitability assessment grounded in dataset size, variable types, target structure, skewness/outliers, missingness, and business objective—NOT proven model accuracy.
3. For preprocessingRecommendations: recommend 4 to 5 concrete, high-impact techniques tailored to detected issues (missing values -> mean/median/mode/indicator imputation; duplicates -> deduplication; outliers -> IQR capping/log transform/robust scaling; skewed/unscaled numeric features -> standardization or normalization; categorical variables -> one-hot/target/ordinal encoding; dates -> cyclical/recency feature engineering; text -> TF-IDF/embeddings; high dimensionality -> feature selection; class imbalance -> SMOTE/class weights). Keep each field concise (1-2 sentences).
4. For analyticalObjectives: dynamically identify 2 to 3 genuine analytical objectives supported by THIS dataset (e.g., Classification, Regression, Customer Segmentation/Clustering, Time-Series Forecasting, Anomaly Detection, Exploratory Data Analysis, Association Mining, etc.). If no suitable supervised target variable exists, explicitly set hasTargetVariable=false, state "None (Unsupervised / Exploratory)" for possibleTargetVariable, and recommend unsupervised or exploratory objectives rather than forcing a prediction task.
5. For algorithmRecommendationsByObjective: for EACH identified analytical objective, rank 3 to 4 suitable algorithms dynamically chosen for this dataset (do NOT restrict to a fixed list—consider tree ensembles, linear/generalized linear models, SVMs, neural nets, clustering algorithms like K-Means/DBSCAN/Hierarchical/GMM, forecasting models like Prophet/ARIMA/SARIMAX/Exponential Smoothing, anomaly models like Isolation Forest/Local Outlier Factor, dimensionality reduction like PCA/UMAP, or statistical models as genuinely warranted). Explain specifically why rank #1 is preferred over lower-ranked alternatives using row count, feature types, missingness, outliers, and interpretability needs.
6. For statisticalTechniques: recommend 4 to 5 statistical methods genuinely appropriate to the column types present (e.g., Chi-Square only if >=2 categorical/boolean columns exist; Pearson/Spearman correlation only if >=2 numerical columns exist; Time-Series decomposition only if datetime columns exist; ANOVA/T-Test if categorical + numerical pairs exist).
7. For businessInsights: provide practical, executive-ready Business Decision Intelligence grounded in the dataset's actual domain and columns, plus 2 relevant industry applications. Explicitly distinguish potential outcomes from guaranteed results.`;

  const prompt = `Analyze this profiled dataset and return the complete structured JSON advisory report:\n\n${JSON.stringify(
    compactPayload
  )}`;

  const maxAttempts = 3;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: analysisResponseSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          seed: 42,
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AnalyzerError('Gemini returned an empty response.', 502, 'EMPTY_AI_RESPONSE');
      }

      const cleaned = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```$/i, '')
        .trim();

      const parsedJson = JSON.parse(cleaned);
      const analysis = sanitizeAnalysisResult(parsedJson);
      return { analysis, modelUsed: GEMINI_MODEL };
    } catch (err) {
      lastError = err;
      const errMsg = err instanceof Error ? err.message : String(err);

      // Map upstream Gemini HTTP/auth errors cleanly without retrying auth/404 errors
      if (/API_KEY_INVALID|PERMISSION_DENIED|403|401/i.test(errMsg)) {
        throw new AnalyzerError(
          'Gemini API rejected the configured key. Please verify GEMINI_API_KEY in Settings > Secrets.',
          403,
          'GEMINI_AUTH_ERROR'
        );
      }
      if (/NOT_FOUND|404/i.test(errMsg)) {
        throw new AnalyzerError(
          `Configured model "${GEMINI_MODEL}" was not found or is unsupported in this environment.`,
          404,
          'MODEL_NOT_FOUND'
        );
      }
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 1200 * attempt));
        continue;
      }
    }
  }

  let finalMsg =
    lastError instanceof AnalyzerError
      ? lastError.message
      : lastError instanceof Error
        ? lastError.message
        : 'Failed to generate AI analysis.';

  // Extract clean message if upstream error is JSON-formatted
  try {
    const maybeJson = JSON.parse(finalMsg) as { error?: { message?: string; code?: number } };
    if (maybeJson?.error?.message) {
      finalMsg = maybeJson.error.message;
    }
  } catch {
    // Keep original message string
  }

  if (lastError instanceof AnalyzerError) {
    throw lastError;
  }
  if (/UNAVAILABLE|503|high demand/i.test(finalMsg)) {
    throw new AnalyzerError(
      `Gemini AI is temporarily experiencing high demand (${finalMsg}). Please click Retry AI Analysis in a moment.`,
      503,
      'GEMINI_UNAVAILABLE'
    );
  }
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(finalMsg)) {
    throw new AnalyzerError(
      'Gemini API rate limit or quota exceeded. Please wait briefly and try again, or verify your billing quota in Settings > Secrets.',
      429,
      'RATE_LIMIT_EXCEEDED'
    );
  }
  throw new AnalyzerError(`AI analysis failed: ${finalMsg}`, 502, 'GEMINI_UPSTREAM_ERROR');
}
