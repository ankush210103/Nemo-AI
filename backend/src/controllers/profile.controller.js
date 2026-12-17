import { User } from '../models/User.js';
import { checkAffordability } from '../services/finance/afford.js';
import { getOrCreateProfile, setBudget } from '../services/finance/records.js';
import { buildSnapshot } from '../services/finance/snapshot.js';

export async function getProfile(req, res) {
  res.json({ profile: await getOrCreateProfile(req.userId) });
}

export async function patchProfile(req, res) {
  const profile = await getOrCreateProfile(req.userId);
  const { plannedExpenses, incomes, ...rest } = req.body;
  Object.assign(profile, rest);
  if (plannedExpenses) {
    for (const [k, v] of Object.entries(plannedExpenses)) if (v !== undefined) profile.plannedExpenses[k] = v;
  }
  if (incomes) {
    // Guarantee exactly one primary income.
    const list = incomes.map((i, idx) => ({ ...i, isPrimary: incomes.some((x) => x.isPrimary) ? Boolean(i.isPrimary) : idx === 0 }));
    profile.incomes = list;
  }
  await profile.save();
  res.json({ profile });
}

export async function completeOnboarding(req, res) {
  await User.updateOne({ _id: req.userId }, { onboardingCompleted: true });
  res.json({ ok: true });
}

export async function patchBudget(req, res) {
  const { monthlyLimit, categoryLimits } = req.body;
  let profile = await getOrCreateProfile(req.userId);
  if (monthlyLimit !== undefined) profile = await setBudget(req.userId, { category: 'total', amount: monthlyLimit });
  if (categoryLimits) {
    for (const [category, amount] of Object.entries(categoryLimits)) {
      profile = await setBudget(req.userId, { category, amount });
    }
  }
  res.json({ profile });
}

export async function getSnapshot(req, res) {
  res.json({ snapshot: await buildSnapshot(req.userId) });
}

export async function afford(req, res) {
  const snapshot = await buildSnapshot(req.userId);
  res.json({ result: checkAffordability(snapshot, req.body.amount), currency: snapshot.currency });
}
