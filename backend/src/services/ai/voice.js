import { EXPENSE_CATEGORIES, INCOME_SOURCES, PAY_FREQUENCIES } from '../../utils/money.js';
import { generateJson } from './gemini.js';
import { VOICE_ONBOARDING_SYSTEM } from './prompts.js';

const audioPart = (audio) => ({ inlineData: { data: audio.data, mimeType: audio.mimeType || 'audio/mp4' } });

const profileFieldsSchema = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    ageRange: { type: 'string', enum: ['18-24', '25-34', '35-44', '45-54', '55+'] },
    employmentStatus: { type: 'string', enum: ['employed', 'self-employed', 'student', 'unemployed', 'retired'] },
    occupation: { type: 'string' },
    incomes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          source: { type: 'string', enum: INCOME_SOURCES },
          amount: { type: 'number' },
          frequency: { type: 'string', enum: PAY_FREQUENCIES },
        },
        required: ['amount'],
      },
    },
    plannedExpenses: {
      type: 'object',
      properties: Object.fromEntries(EXPENSE_CATEGORIES.filter((c) => c !== 'debt').map((c) => [c, { type: 'number' }])),
    },
    currentSavings: { type: 'number' },
    totalDebt: { type: 'number' },
    monthlyDebtPayment: { type: 'number' },
    otherCommitments: { type: 'number' },
    focusAreas: {
      type: 'array',
      items: {
        type: 'string',
        enum: ['build_savings', 'reduce_spending', 'manage_expenses', 'reduce_debt', 'major_purchase', 'financial_wellness'],
      },
    },
    challenges: {
      type: 'array',
      items: {
        type: 'string',
        enum: ['saving', 'overspending', 'paycheck_allocation', 'expense_tracking', 'no_plan'],
      },
    },
  },
};

const voiceSchema = {
  type: 'object',
  properties: {
    transcript: { type: 'string' },
    fields: profileFieldsSchema,
    reply: { type: 'string' },
    stepComplete: { type: 'boolean' },
  },
  required: ['transcript', 'fields', 'reply', 'stepComplete'],
};

/** Turns one spoken (or typed) onboarding answer into structured profile fields. */
export async function interpretOnboardingAnswer({ step, audio, text, known }) {
  const parts = [
    {
      text: `Current step: ${step}\nAlready known: ${JSON.stringify(known ?? {})}\n${
        text ? `User said: "${text}"` : 'The user’s answer is in the attached audio.'
      }`,
    },
  ];
  if (audio) parts.push(audioPart(audio));
  const result = await generateJson({ system: VOICE_ONBOARDING_SYSTEM, parts, schema: voiceSchema, temperature: 0.1 });
  if (text && !result.transcript) result.transcript = text;
  return result;
}

/** Plain speech-to-text, used by the chat mic button. */
export async function transcribe(audio) {
  const result = await generateJson({
    system: 'Transcribe the user’s speech exactly. Return an empty string if there is no speech.',
    parts: [{ text: 'Transcribe this audio.' }, audioPart(audio)],
    schema: { type: 'object', properties: { transcript: { type: 'string' } }, required: ['transcript'] },
    temperature: 0,
  });
  return result.transcript?.trim() ?? '';
}
