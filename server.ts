import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '32kb' }));

  const configuredApiKey =
    process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
      ? process.env.GEMINI_API_KEY
      : null;
  const geminiClient = configuredApiKey
    ? new GoogleGenAI({
        apiKey: configuredApiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      })
    : null;

  // Lightweight per-IP rate guard for the dialogue proxy route
  const dialogueRateBuckets = new Map<string, number[]>();
  const RATE_WINDOW_MS = 60_000;
  const RATE_MAX_REQUESTS = 60;

  // Server-side Gemini NPC conversation route (keeps API key strictly on server)
  app.post('/api/npc-dialogue', async (req, res) => {
    const ip = req.ip || req.socket.remoteAddress || 'local';
    const now = Date.now();
    const bucket = (dialogueRateBuckets.get(ip) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
    if (bucket.length >= RATE_MAX_REQUESTS) {
      return res.status(429).json({
        reply: '',
        source: 'local_fallback',
        providerStatus: 'unavailable',
      });
    }
    bucket.push(now);
    dialogueRateBuckets.set(ip, bucket);
    if (dialogueRateBuckets.size > 500) {
      const oldestKey = dialogueRateBuckets.keys().next().value;
      if (oldestKey) dialogueRateBuckets.delete(oldestKey);
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const cleanStr = (v: unknown, fallback: string, maxLen = 120): string =>
      typeof v === 'string' && v.trim()
        ? v.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen)
        : fallback;

    const speaker = cleanStr(body.speaker, 'Celeste Morgan', 64);
    const occupation = cleanStr(body.occupation, 'Resident', 64);
    const settlement = cleanStr(body.settlement, 'Vice Bay', 64);
    const topic = cleanStr(body.topic, 'Vice Bay', 48);
    const playerMessage = cleanStr(body.playerMessage, '', 280);
    const personalityStyle = cleanStr(body.personalityStyle, 'thoughtful', 32);
    const emotionLabel = cleanStr(body.emotionLabel, 'calm', 32);
    const recognitionLabel = cleanStr(body.recognitionLabel, 'Acquaintance', 40);
    const relationshipSummary = cleanStr(body.relationshipSummary, '', 140);
    const activity = cleanStr(body.activity, 'walking around', 48);
    const weather = cleanStr(body.weather, 'clear', 24);
    const intent = cleanStr(body.intent, 'general_chat', 32);

    const memorySummaries = Array.isArray(body.memorySummaries)
      ? body.memorySummaries
          .filter((m): m is string => typeof m === 'string' && m.trim().length > 0)
          .map((m) => m.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 120))
          .slice(0, 3)
      : [];

    const historyLines = Array.isArray(body.history)
      ? body.history
          .filter(
            (h): h is { role: string; text: string } =>
              Boolean(h) && typeof h === 'object' && typeof (h as { text?: unknown }).text === 'string'
          )
          .slice(-4)
          .map(
            (h) =>
              `${h.role === 'player' ? 'Phoenix' : speaker}: ${h.text
                .replace(/[\r\n\t]+/g, ' ')
                .trim()
                .slice(0, 180)}`
          )
      : [];

    if (!geminiClient) {
      return res.json({
        reply: '',
        source: 'local_fallback',
        providerStatus: 'awaiting_configuration',
        intent,
        emotionHint: emotionLabel,
      });
    }

    let timeoutHandle: ReturnType<typeof setTimeout> | null = null;
    try {
      const systemInstruction = [
        `You are ${speaker}, a ${occupation} living in ${settlement} inside the open-world game PROJECT URBANVERSE.`,
        `Speak to Phoenix Carter in a natural ${personalityStyle} style with a ${emotionLabel} mood.`,
        `Relationship recognition: ${recognitionLabel}.`,
        relationshipSummary ? `Relationship context: ${relationshipSummary}` : '',
        `Current activity: ${activity.replace(/_/g, ' ')}. Current weather: ${weather.replace(/_/g, ' ')}.`,
        memorySummaries.length > 0 ? `Recent memories: ${memorySummaries.join('; ')}` : '',
        `Reply in 1 or 2 concise, grounded in-character sentences (under 36 words total). Never mention being an AI or API.`,
      ]
        .filter(Boolean)
        .join(' ');

      const promptInput = [
        historyLines.length > 0 ? `Recent conversation:\n${historyLines.join('\n')}` : '',
        playerMessage
          ? `Phoenix says: "${playerMessage}"`
          : `Topic: ${topic}. Greet Phoenix briefly in character.`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const interactionPromise = geminiClient.interactions.create({
        model: 'gemini-3.5-flash-lite',
        store: false,
        system_instruction: systemInstruction,
        input: promptInput,
      });

      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutHandle = setTimeout(() => reject(new Error('timeout')), 7000);
      });

      const interaction = await Promise.race([interactionPromise, timeoutPromise]);
      const text =
        typeof (interaction as { output_text?: unknown }).output_text === 'string'
          ? (interaction as { output_text: string }).output_text.trim()
          : '';

      if (!text) {
        return res.json({
          reply: '',
          source: 'local_fallback',
          providerStatus: 'fallback_empty',
          intent,
          emotionHint: emotionLabel,
        });
      }

      return res.json({
        reply: text.slice(0, 320),
        source: 'gemini_server',
        providerStatus: 'functional',
        intent,
        emotionHint: emotionLabel,
      });
    } catch {
      return res.json({
        reply: '',
        source: 'local_fallback',
        providerStatus: 'fallback_error',
        intent,
        emotionHint: emotionLabel,
      });
    } finally {
      if (timeoutHandle) clearTimeout(timeoutHandle);
    }
  });

  // Serve .cube 3D LUT assets cleanly as text/plain before Vite SPA fallback
  const lutsPath = path.resolve(process.cwd(), 'public', 'luts');
  app.use(
    '/luts',
    express.static(lutsPath, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.cube')) {
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        }
      },
    })
  );

  // Serve MIT-licensed Microsoft Rocketbox GLBs, textures, manifest & mo-cap clip buffer
  const peopleModelsPath = path.resolve(process.cwd(), 'public', 'assets', 'models', 'people');
  app.use(
    '/assets/models/people',
    express.static(peopleModelsPath, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.glb')) {
          res.setHeader('Content-Type', 'model/gltf-binary');
        } else if (filePath.endsWith('.bin')) {
          res.setHeader('Content-Type', 'application/octet-stream');
        } else if (filePath.endsWith('.json')) {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
        } else if (filePath.endsWith('.jpg') || filePath.endsWith('.jpeg')) {
          res.setHeader('Content-Type', 'image/jpeg');
        } else if (filePath.endsWith('.png')) {
          res.setHeader('Content-Type', 'image/png');
        } else if (filePath.endsWith('.txt')) {
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        }
      },
    })
  );

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PROJECT URBANVERSE server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
