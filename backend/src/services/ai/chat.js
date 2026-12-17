import { Conversation } from '../../models/Conversation.js';
import { User } from '../../models/User.js';
import { notFound } from '../../utils/http.js';
import { buildSnapshot } from '../finance/snapshot.js';
import { generate } from './gemini.js';
import { MOODS, chatSystemPrompt } from './prompts.js';
import { executeTool, toolDeclarations } from './tools.js';

const MAX_TOOL_ROUNDS = 5;
const HISTORY_LIMIT = 24;

/**
 * Sends a user message to Nemo inside a conversation (creating one if needed),
 * runs any tool calls Nemo makes, persists both turns, and returns Nemo's reply.
 */
export async function sendMessage(userId, { conversationId, text }) {
  const conversation = conversationId
    ? await Conversation.findOne({ _id: conversationId, user: userId })
    : new Conversation({ user: userId, title: titleFrom(text) });
  if (!conversation) throw notFound('Conversation not found.');

  const [user, snapshot, recent] = await Promise.all([
    User.findById(userId).select('name memory'),
    buildSnapshot(userId),
    Conversation.find({ user: userId, _id: { $ne: conversation._id } })
      .sort({ updatedAt: -1 })
      .limit(5)
      .select('title updatedAt'),
  ]);

  const system = chatSystemPrompt({
    userName: user.name.split(' ')[0],
    snapshot,
    memory: user.memory,
    recentTopics: recent.map((c) => `${c.title} (${c.updatedAt.toISOString().slice(0, 10)})`),
    today: new Date().toISOString().slice(0, 10),
  });

  const contents = [
    ...conversation.messages.slice(-HISTORY_LIMIT).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.text }],
    })),
    { role: 'user', parts: [{ text }] },
  ];

  const { reply, actions } = await runAgentLoop(userId, system, contents);

  conversation.messages.push({ role: 'user', text });
  conversation.messages.push({ role: 'assistant', ...reply, actions });
  await conversation.save();

  const changedData = actions.some((a) => a.type !== 'memory');
  return {
    conversation: { id: conversation._id, title: conversation.title },
    message: conversation.messages.at(-1).toJSON(),
    changedData,
  };
}

async function runAgentLoop(userId, systemInstruction, contents) {
  const actions = [];
  for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
    const response = await generate({
      contents,
      config: {
        systemInstruction,
        temperature: 0.5,
        tools: [{ functionDeclarations: toolDeclarations }],
        toolConfig: { functionCallingConfig: { mode: 'ANY' } },
      },
    });

    const calls = response.functionCalls ?? [];
    if (!calls.length) {
      // Model answered in plain text despite ANY mode — accept it.
      return { reply: normalizeReply({ message: response.text }), actions };
    }

    const final = calls.find((c) => c.name === 'reply_to_user');
    const work = calls.filter((c) => c.name !== 'reply_to_user');

    if (!work.length && final) return { reply: normalizeReply(final.args), actions };

    // Keep the model's turn verbatim (it carries thought signatures), then answer each call.
    contents.push(response.candidates[0].content);
    const responses = [];
    for (const call of work) {
      try {
        const { result, action } = await executeTool(userId, call.name, call.args ?? {});
        if (action) actions.push(action);
        responses.push({ functionResponse: { id: call.id, name: call.name, response: { output: result } } });
      } catch (err) {
        responses.push({ functionResponse: { id: call.id, name: call.name, response: { error: err.message } } });
      }
    }
    if (final) {
      responses.push({ functionResponse: { id: final.id, name: final.name, response: { output: 'delivered' } } });
      return { reply: normalizeReply(final.args), actions };
    }
    contents.push({ role: 'user', parts: responses });
  }
  return {
    reply: normalizeReply({ message: 'I got a bit tangled there. Could you ask that once more, maybe a little simpler?', mood: 'thinking' }),
    actions,
  };
}

function normalizeReply(args = {}) {
  return {
    text: String(args.message ?? '').trim() || 'Hmm, I lost my train of thought. Could you say that again?',
    mood: MOODS.includes(args.mood) ? args.mood : 'happy',
    suggestions: Array.isArray(args.suggestions) ? args.suggestions.slice(0, 3).map(String) : [],
  };
}

function titleFrom(text) {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > 42 ? `${clean.slice(0, 40)}…` : clean || 'New chat';
}
