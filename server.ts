import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import express from 'express';
import { GoogleGenAI } from '@google/genai';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import {
  getCharacterVoiceConfig,
  preparePersianForTts,
} from './src/server/persianDiacritics.ts';

const PORT = Number(process.env.PORT || 3000);
const TTS_PRIMARY_MODEL = 'gemini-3.8-flash-lite-tts';
const TTS_FALLBACK_MODEL = 'gemini-3.8-flash-tts';
const TTS_MODEL = TTS_PRIMARY_MODEL;
const VOICES_DIR = path.resolve(process.cwd(), 'public/assets/voices');
const CACHE_DIR = path.join(VOICES_DIR, 'gemini-cache');
const NEURAL_CACHE_DIR = path.join(VOICES_DIR, 'neural-cache');

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey = '';
let geminiQuotaCooldownUntil = 0;
let lastGeminiError: string | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

async function sleep(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

function getEdgeNeuralVoiceConfig(character: string, slow: boolean) {
  const baseRate = slow ? -18 : -4;
  switch (character) {
    case 'jessie':
      return { voice: 'fa-IR-DilaraNeural', rate: `${baseRate + 2}%`, pitch: '+4Hz' };
    case 'alien':
      return { voice: 'fa-IR-DilaraNeural', rate: `${baseRate}%`, pitch: '+10Hz' };
    case 'buzz':
      return { voice: 'fa-IR-FaridNeural', rate: `${baseRate}%`, pitch: '-2Hz' };
    case 'rex':
      return { voice: 'fa-IR-FaridNeural', rate: `${baseRate - 2}%`, pitch: '+4Hz' };
    case 'slinky':
      return { voice: 'fa-IR-FaridNeural', rate: `${baseRate - 3}%`, pitch: '-3Hz' };
    case 'woody':
    default:
      return { voice: 'fa-IR-FaridNeural', rate: `${baseRate}%`, pitch: '+1Hz' };
  }
}

async function synthesizeWithEdgeNeural(
  text: string,
  character: string,
  slow: boolean,
): Promise<Buffer> {
  const { voice, rate, pitch } = getEdgeNeuralVoiceConfig(character, slow);
  const tts = new MsEdgeTTS();
  try {
    await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(text, { rate, pitch });
    const chunks: Buffer[] = [];
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Edge neural TTS timeout')), 7000);
      audioStream.on('data', (chunk: Buffer) => chunks.push(Buffer.from(chunk)));
      audioStream.on('end', () => {
        clearTimeout(timeout);
        resolve();
      });
      audioStream.on('error', (err: Error) => {
        clearTimeout(timeout);
        reject(err);
      });
    });
    const out = Buffer.concat(chunks);
    if (out.length <= 44) {
      throw new Error('Edge neural TTS returned empty buffer');
    }
    return out;
  } finally {
    try {
      tts.close();
    } catch {
      // Ignore close errors
    }
  }
}

async function synthesizeWithModel(
  ai: GoogleGenAI,
  model: string,
  text: string,
  voiceName: string,
  style: string,
): Promise<Buffer> {
  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        role: 'user',
        parts: [
          {
            text,
            speechMetadata: {
              style,
            },
          } as Record<string, unknown>,
        ],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) {
    throw new Error(`Gemini TTS (${model}) returned an empty audio payload.`);
  }
  // Unary Gemini 3.8 TTS returns a complete audio/wav RIFF file (24kHz mono 16-bit)
  return Buffer.from(base64Audio, 'base64');
}

async function synthesizeWithGeminiRetry(
  ai: GoogleGenAI,
  text: string,
  voiceName: string,
  style: string,
): Promise<Buffer> {
  // Try primary flash-lite-tts first; on 429/5xx fail over once to flagship flash-tts (separate quota pool)
  const attempts: Array<{ model: string; delayAfterMs: number }> = [
    { model: TTS_PRIMARY_MODEL, delayAfterMs: 180 },
    { model: TTS_FALLBACK_MODEL, delayAfterMs: 0 },
  ];

  let lastError: unknown;
  let quotaExhaustedCount = 0;

  for (let i = 0; i < attempts.length; i++) {
    const { model, delayAfterMs } = attempts[i];
    try {
      return await synthesizeWithModel(ai, model, text, voiceName, style);
    } catch (err) {
      lastError = err;
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status)
          : 500;
      const msg = err instanceof Error ? err.message : String(err);
      lastGeminiError = `[${model}] HTTP ${status}: ${msg.slice(0, 240)}`;
      if (status === 429 && (msg.includes('GenerateRequestsPerDay') || msg.includes('RESOURCE_EXHAUSTED'))) {
        quotaExhaustedCount++;
      }
      const retryable = status === 429 || status >= 500;
      if (!retryable || i === attempts.length - 1) {
        if (quotaExhaustedCount >= attempts.length) {
          // Daily Free Tier quota exhausted on both models — pause live Gemini retries for 5 min so fallback is 0ms!
          geminiQuotaCooldownUntil = Date.now() + 5 * 60_000;
        }
        throw err;
      }
      if (delayAfterMs > 0) {
        await sleep(delayAfterMs);
      }
    }
  }
  throw lastError;
}

const inFlightTts = new Map<string, Promise<{ buffer: Buffer; contentType: string; source: string }>>();
let activeGeminiCalls = 0;
const MAX_CONCURRENT_GEMINI = 2;
const waitQueue: Array<() => void> = [];

async function runWithConcurrencyLimit<T>(fn: () => Promise<T>): Promise<T> {
  if (activeGeminiCalls >= MAX_CONCURRENT_GEMINI) {
    await new Promise<void>((resolve) => waitQueue.push(resolve));
  }
  activeGeminiCalls++;
  try {
    return await fn();
  } finally {
    activeGeminiCalls--;
    const next = waitQueue.shift();
    if (next) next();
  }
}

function sanitizeClipId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().replace(/^\/+/, '').replace(/\.mp3$/i, '').replace(/^woody_guide_/, 'guide_');
  if (!/^(?:items\/)?[a-z0-9_-]+$/i.test(cleaned)) return null;
  return cleaned;
}

async function readLocalClipMp3(clipId: string | null): Promise<Buffer | null> {
  if (!clipId) return null;
  const clipPath = path.join(VOICES_DIR, `${clipId}.mp3`);
  try {
    const data = await fs.readFile(clipPath);
    return data.length > 44 ? data : null;
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/tts/status', (_req, res) => {
    res.json({
      geminiConfigured: true,
      model: TTS_MODEL,
      geminiQuotaActive: Date.now() >= geminiQuotaCooldownUntil && Boolean(getGeminiClient()),
      lastGeminiError,
    });
  });

  app.post('/api/tts', async (req, res) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const character = typeof req.body?.character === 'string' ? req.body.character : 'narrator';
    const slow = Boolean(req.body?.slow);
    const cacheOnly = Boolean(req.body?.cacheOnly);
    const clipId = sanitizeClipId(req.body?.clipId);
    const styleOverride =
      typeof req.body?.styleOverride === 'string' ? req.body.styleOverride.trim().slice(0, 320) : '';

    if (!rawText || rawText.length > 900) {
      res.status(400).json({ error: 'INVALID_TEXT' });
      return;
    }

    const preparedText = preparePersianForTts(rawText);
    const voiceCfg = getCharacterVoiceConfig(character, slow);
    const voiceName = voiceCfg.voiceName;
    const style = styleOverride || voiceCfg.style;
    const cacheHash = crypto
      .createHash('sha256')
      .update(`${TTS_MODEL}|${voiceName}|${style}|${preparedText}`)
      .digest('hex')
      .slice(0, 28);
    const cachePath = path.join(CACHE_DIR, `${cacheHash}.wav`);
    const neuralCachePath = path.join(NEURAL_CACHE_DIR, `${cacheHash}.mp3`);

    // 1. Instant disk cache hit if Gemini already synthesized this exact warm human WAV (~2ms!)
    try {
      const existing = await fs.readFile(cachePath);
      if (existing.length > 44) {
        res.setHeader('Content-Type', 'audio/wav');
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        res.setHeader('X-TTS-Source', 'gemini-cache');
        res.send(existing);
        return;
      }
    } catch {
      // Cache miss — continue
    }

    const geminiAvailable = Boolean(getGeminiClient()) && Date.now() >= geminiQuotaCooldownUntil;

    // 2. For background preloads (cacheOnly=true), NEVER burn live API quota — serve local disk fallback if ready, else 204
    if (cacheOnly) {
      const localMp3 = await readLocalClipMp3(clipId);
      if (localMp3) {
        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.setHeader('X-TTS-Source', 'local-neural');
        res.send(localMp3);
        return;
      }
      try {
        const cachedNeural = await fs.readFile(neuralCachePath);
        if (cachedNeural.length > 44) {
          res.setHeader('Content-Type', 'audio/mpeg');
          res.setHeader('Cache-Control', 'public, max-age=86400');
          res.setHeader('X-TTS-Source', 'neural-cache');
          res.send(cachedNeural);
          return;
        }
      } catch {
        // Not cached on disk yet
      }
      res.status(204).end();
      return;
    }

    // 3. Synthesize (Gemini 3.8 primary when quota active -> instant local/Edge neural Persian fallback on 429!)
    try {
      let pending = inFlightTts.get(cacheHash);
      if (!pending) {
        const created = runWithConcurrencyLimit(async () => {
          try {
            // Tier 2: Try genuine warm human Gemini 3.8 TTS if API key & quota are active
            const ai = geminiAvailable ? getGeminiClient() : null;
            if (ai) {
              try {
                const wav = await synthesizeWithGeminiRetry(ai, preparedText, voiceName, style);
                await fs.mkdir(CACHE_DIR, { recursive: true }).catch(() => {});
                await fs.writeFile(cachePath, wav).catch(() => {});
                return { buffer: wav, contentType: 'audio/wav', source: 'gemini-live' };
              } catch {
                // Fall through immediately to Tier 3 neural Persian fallback so audio is NEVER silent!
              }
            }

            // Tier 3A: Pre-recorded 48kHz neural Persian MP3 clip on disk (~2ms!)
            const localMp3 = await readLocalClipMp3(clipId);
            if (localMp3) {
              return { buffer: localMp3, contentType: 'audio/mpeg', source: 'local-neural' };
            }

            // Tier 3B: Previously cached Edge neural Persian MP3 for dynamic sentences (~2ms!)
            try {
              const cachedNeural = await fs.readFile(neuralCachePath);
              if (cachedNeural.length > 44) {
                return { buffer: cachedNeural, contentType: 'audio/mpeg', source: 'neural-cache' };
              }
            } catch {
              // Cache miss — synthesize fresh neural Persian MP3
            }

            // Tier 3C: Live Edge Neural Persian (fa-IR-FaridNeural / fa-IR-DilaraNeural) for dynamic words/dictation
            const mp3 = await synthesizeWithEdgeNeural(rawText, character, slow);
            await fs.mkdir(NEURAL_CACHE_DIR, { recursive: true }).catch(() => {});
            await fs.writeFile(neuralCachePath, mp3).catch(() => {});
            return { buffer: mp3, contentType: 'audio/mpeg', source: 'edge-neural-live' };
          } finally {
            if (inFlightTts.get(cacheHash) === created) {
              inFlightTts.delete(cacheHash);
            }
          }
        });
        inFlightTts.set(cacheHash, created);
        pending = created;
      }

      const result = await pending;
      res.setHeader('Content-Type', result.contentType);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.setHeader('X-TTS-Source', result.source);
      res.send(result.buffer);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'TTS request failed';
      res.status(502).json({
        error: 'TTS_ERROR',
        message,
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Toy Box Night server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
