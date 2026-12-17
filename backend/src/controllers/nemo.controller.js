import mongoose from 'mongoose';
import { Conversation } from '../models/Conversation.js';
import { sendMessage } from '../services/ai/chat.js';
import { interpretOnboardingAnswer, transcribe } from '../services/ai/voice.js';
import { notFound } from '../utils/http.js';

export async function chat(req, res) {
  res.json(await sendMessage(req.userId, req.body));
}

export async function listConversations(req, res) {
  const conversations = await Conversation.aggregate([
    { $match: { user: new mongoose.Types.ObjectId(req.userId) } },
    { $sort: { updatedAt: -1 } },
    {
      $project: {
        id: '$_id',
        _id: 0,
        title: 1,
        updatedAt: 1,
        messageCount: { $size: '$messages' },
        preview: { $let: { vars: { last: { $arrayElemAt: ['$messages', -1] } }, in: '$$last.text' } },
        mood: { $let: { vars: { last: { $arrayElemAt: ['$messages', -1] } }, in: '$$last.mood' } },
      },
    },
  ]);
  res.json({ conversations });
}

export async function getConversation(req, res) {
  const conversation = await Conversation.findOne({ _id: req.params.id, user: req.userId });
  if (!conversation) throw notFound('Conversation not found.');
  res.json({ conversation });
}

export async function deleteConversation(req, res) {
  const result = await Conversation.deleteOne({ _id: req.params.id, user: req.userId });
  if (!result.deletedCount) throw notFound('Conversation not found.');
  res.status(204).end();
}

export async function deleteAllConversations(req, res) {
  await Conversation.deleteMany({ user: req.userId });
  res.status(204).end();
}

export async function voiceOnboarding(req, res) {
  res.json(await interpretOnboardingAnswer(req.body));
}

export async function transcribeAudio(req, res) {
  res.json({ transcript: await transcribe(req.body.audio) });
}
