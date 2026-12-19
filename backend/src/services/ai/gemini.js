import { GoogleGenAI } from '@google/genai';
import { env } from '../../config/env.js';
import { HttpError } from '../../utils/http.js';

let client = null;

const MAX_ATTEMPTS = 3;
/** The primary model gets a shorter leash so an overloaded model fails over quickly. */
const PRIMARY_TIMEOUT_MS = 12_000;
const FALLBACK_TIMEOUT_MS = 45_000;
/** Overloaded / transient server errors worth retrying. */
const RETRYABLE = new Set([429, 500, 502, 503, 504]);
/** After the primary model fails, skip it for a while (circuit breaker) so requests stay fast. */
const PRIMARY_COOLDOWN_MS = 30 * 60_000;
let primaryDownUntil = 0;

function getClient() {
  if (!env.geminiApiKey) throw new HttpError(503, 'Nemo’s AI is not configured yet (missing GEMINI_API_KEY).');
  client ??= new GoogleGenAI({ apiKey: env.geminiApiKey });
  return client;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Calls generateContent with a timeout and retries transient failures (e.g. 503 "model overloaded").
 * After the first failure it switches to GEMINI_FALLBACK_MODEL (when configured) for the remaining attempts,
 * and keeps using the fallback for a cooldown period before trying the primary model again.
 * Converts final failures into a friendly HttpError.
 */
export async function generate(request) {
  const ai = getClient();
  let lastError;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const primaryDown = Date.now() < primaryDownUntil;
    const useFallback = Boolean(env.geminiFallbackModel) && (attempt > 1 || primaryDown);
    const model = useFallback ? env.geminiFallbackModel : env.geminiModel;
    const timeout = useFallback || !env.geminiFallbackModel ? FALLBACK_TIMEOUT_MS : PRIMARY_TIMEOUT_MS;
    try {
      return await ai.models.generateContent({
        model,
        ...request,
        config: { ...request.config, abortSignal: AbortSignal.timeout(timeout) },
      });
    } catch (err) {
      lastError = err;
      const status = Number(err?.status);
      const timedOut = err?.name === 'TimeoutError' || err?.name === 'AbortError';
      if (!useFallback && (RETRYABLE.has(status) || timedOut)) primaryDownUntil = Date.now() + PRIMARY_COOLDOWN_MS;
      console.warn(`[gemini] attempt ${attempt}/${MAX_ATTEMPTS} on ${model} failed:`, status || err?.name, err?.message?.slice(0, 160));
      if (!(RETRYABLE.has(status) || timedOut) || attempt === MAX_ATTEMPTS) break;
      await sleep(400 * attempt + Math.random() * 300);
    }
  }
  throw toHttpError(lastError);
}

function toHttpError(err) {
  if (err instanceof HttpError) return err;
  const status = Number(err?.status);
  if (status === 429) return new HttpError(429, 'Nemo is a little busy right now. Try again in a moment.');
  if (status === 503) return new HttpError(503, 'Nemo’s AI is very busy right now. Please try again in a minute.');
  if ((status === 400 || status === 403) && /api key|permission/i.test(err?.message ?? '')) {
    return new HttpError(503, 'Nemo’s AI key is invalid. Check GEMINI_API_KEY.');
  }
  if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
    return new HttpError(504, 'Nemo took too long to think. Please try again.');
  }
  return new HttpError(502, 'Nemo couldn’t think that through just now. Please try again.');
}

/** One-shot structured call: returns parsed JSON matching `schema`. */
export async function generateJson({ system, parts, schema, temperature = 0.2 }) {
  const response = await generate({
    contents: [{ role: 'user', parts }],
    config: {
      systemInstruction: system,
      responseMimeType: 'application/json',
      responseJsonSchema: schema,
      temperature,
    },
  });
  try {
    return JSON.parse(response.text ?? '');
  } catch {
    throw new HttpError(502, 'Nemo got a garbled answer back. Please try again.');
  }
}
