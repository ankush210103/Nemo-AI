import { GoogleGenAI } from '@google/genai';
import { env } from '../../config/env.js';
import { HttpError } from '../../utils/http.js';

let client = null;

function getClient() {
  if (!env.geminiApiKey) throw new HttpError(503, 'Nemo’s AI is not configured yet (missing GEMINI_API_KEY).');
  client ??= new GoogleGenAI({ apiKey: env.geminiApiKey });
  return client;
}

/** Calls generateContent and converts SDK/network failures into a friendly HttpError. */
export async function generate(request) {
  try {
    return await getClient().models.generateContent({ model: env.geminiModel, ...request });
  } catch (err) {
    if (err instanceof HttpError) throw err;
    console.error('[gemini]', err?.status ?? '', err?.message ?? err);
    const status = Number(err?.status);
    if (status === 429) throw new HttpError(429, 'Nemo is a little busy right now. Try again in a moment.');
    if (status === 400 && /api key/i.test(err?.message ?? '')) {
      throw new HttpError(503, 'Nemo’s AI key is invalid. Check GEMINI_API_KEY.');
    }
    throw new HttpError(502, 'Nemo couldn’t think that through just now. Please try again.');
  }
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
