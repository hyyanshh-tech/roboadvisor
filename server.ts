import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AnalyzerError,
  GEMINI_MODEL,
  analyzeDatasetWithGemini,
  isGeminiKeyConfigured,
} from './server/geminiAnalyzer.ts';
import type { AnalysisPreferences, DatasetProfile } from './src/types/analytics.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    geminiConfigured: isGeminiKeyConfigured(),
    model: GEMINI_MODEL,
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/analyze', async (req, res) => {
  try {
    const body = req.body as {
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
    res.json(result);
  } catch (err) {
    if (err instanceof AnalyzerError) {
      res.status(err.statusCode).json({ error: err.message, code: err.code });
      return;
    }
    const message = err instanceof Error ? err.message : 'Unexpected server error during analysis.';
    res.status(500).json({ error: message, code: 'INTERNAL_SERVER_ERROR' });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Analytics Advisor server running on http://localhost:${PORT}`);
  });
}

startServer();
