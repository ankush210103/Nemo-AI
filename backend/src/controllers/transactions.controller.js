import mongoose from 'mongoose';
import { Transaction } from '../models/Transaction.js';
import * as records from '../services/finance/records.js';
import { round2 } from '../utils/money.js';

export async function list(req, res) {
  const { from, to, type, category, limit } = req.valid;
  const filter = { user: req.userId };
  if (from || to) filter.date = { ...(from && { $gte: from }), ...(to && { $lte: to }) };
  if (type) filter.type = type;
  if (category) filter.category = category;
  const transactions = await Transaction.find(filter).sort({ date: -1, createdAt: -1 }).limit(limit);
  res.json({ transactions });
}

/** Totals by category for a period — powers the "by category / by period" view. */
export async function breakdown(req, res) {
  const { from, to } = req.valid;
  const match = { user: new mongoose.Types.ObjectId(req.userId) };
  if (from || to) match.date = { ...(from && { $gte: from }), ...(to && { $lte: to }) };
  const rows = await Transaction.aggregate([
    { $match: match },
    { $group: { _id: { type: '$type', category: '$category' }, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    { $sort: { total: -1 } },
  ]);
  const income = rows.filter((r) => r._id.type === 'income');
  const expenses = rows.filter((r) => r._id.type === 'expense');
  res.json({
    totalIncome: round2(income.reduce((a, r) => a + r.total, 0)),
    totalExpenses: round2(expenses.reduce((a, r) => a + r.total, 0)),
    categories: expenses.map((r) => ({ category: r._id.category, total: round2(r.total), count: r.count })),
    incomeSources: income.map((r) => ({ category: r._id.category, total: round2(r.total), count: r.count })),
  });
}

export async function create(req, res) {
  const { transaction, alerts } = await records.createTransaction(req.userId, req.body);
  res.status(201).json({ transaction, alerts });
}

export async function update(req, res) {
  const { transaction, alerts } = await records.updateTransaction(req.userId, req.params.id, req.body);
  res.json({ transaction, alerts });
}

export async function remove(req, res) {
  await records.deleteTransaction(req.userId, req.params.id);
  res.status(204).end();
}
