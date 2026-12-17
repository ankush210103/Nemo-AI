import { Goal } from '../models/Goal.js';
import * as records from '../services/finance/records.js';

export async function list(req, res) {
  res.json({ goals: await Goal.find({ user: req.userId }).sort({ completedAt: 1, createdAt: 1 }) });
}

export async function create(req, res) {
  res.status(201).json({ goal: await records.createGoal(req.userId, req.body) });
}

export async function update(req, res) {
  res.json(await records.updateGoal(req.userId, req.params.id, req.body));
}

export async function contribute(req, res) {
  res.json(await records.contributeToGoal(req.userId, req.params.id, req.body.amount));
}

export async function remove(req, res) {
  await records.deleteGoal(req.userId, req.params.id);
  res.status(204).end();
}
