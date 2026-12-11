import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  AnalyzerError,
  analyzeDatasetWithGemini,
} from '../server/geminiAnalyzer.ts';
import type { AnalysisPreferences, DatasetProfile } from '../src/types/analytics.ts';

interface VercelReq extends IncomingMessage {
  body?: unknown;
  method?: string;
}

interface VercelRes extends ServerResponse {
  status: (code: number) => VercelRes;
  json: (data: unknown) => void;
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' });
    return;
  }

  try {
    const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as {
      profile?: DatasetProfile;
      preferences?: Partial<AnalysisPreferences>;
    };

    if (!body?.profile || !Array.isArray(body.profile.columns) || body.profile.columns.length === 0) {
      res.status(400).json({
        error: 'Invalid request payload: a profiled dataset with at least one column is required.',
        code: 'INVALID_PROFILE',
      });
      return;
    }

    const result = await analyzeDatasetWithGemini(body.profile, body.preferences);
    res.status(200).json(result);
  } catch (err) {
    if (err instanceof AnalyzerError) {
      res.status(err.statusCode).json({ error: err.message, code: err.code });
      return;
    }
    const message = err instanceof Error ? err.message : 'Unexpected error during analysis.';
    res.status(500).json({ error: message, code: 'INTERNAL_SERVER_ERROR' });
  }
}
