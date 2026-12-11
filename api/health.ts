import type { IncomingMessage, ServerResponse } from 'node:http';
import { GEMINI_MODEL, isGeminiKeyConfigured } from '../server/geminiAnalyzer.ts';

interface VercelRes extends ServerResponse {
  status: (code: number) => VercelRes;
  json: (data: unknown) => void;
}

export default function handler(_req: IncomingMessage, res: VercelRes) {
  res.status(200).json({
    status: 'ok',
    geminiConfigured: isGeminiKeyConfigured(),
    model: GEMINI_MODEL,
    timestamp: new Date().toISOString(),
  });
}
