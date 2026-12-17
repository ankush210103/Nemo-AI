import { Goal } from '../../models/Goal.js';
import { Profile } from '../../models/Profile.js';
import { Transaction } from '../../models/Transaction.js';
import { notFound } from '../../utils/http.js';
import { checkSpendingAlerts } from '../notifications/alerts.js';
import { notify } from '../notifications/notify.js';

/**
 * Data-changing operations shared by the REST controllers and Nemo's tools,
 * so a change made in chat behaves exactly like one made in the UI.
 */

export async function getOrCreateProfile(userId) {
  return (await Profile.findOne({ user: userId })) ?? Profile.create({ user: userId });
}

export async function createTransaction(userId, data, origin = 'manual') {
  const tx = await Transaction.create({ ...data, user: userId, origin });
  const alerts = tx.type === 'expense' ? await checkSpendingAlerts(userId) : [];
  return { transaction: tx, alerts };
}

export async function updateTransaction(userId, id, patch) {
  const tx = await Transaction.findOneAndUpdate({ _id: id, user: userId }, patch, { returnDocument: 'after', runValidators: true });
  if (!tx) throw notFound('Transaction not found.');
  const alerts = tx.type === 'expense' ? await checkSpendingAlerts(userId) : [];
  return { transaction: tx, alerts };
}

export async function deleteTransaction(userId, id) {
  const tx = await Transaction.findOneAndDelete({ _id: id, user: userId });
  if (!tx) throw notFound('Transaction not found.');
}

export async function setPrimaryIncome(userId, { amount, frequency = 'monthly', source = 'salary', label }) {
  const profile = await getOrCreateProfile(userId);
  const primary = profile.incomes.find((i) => i.isPrimary) ?? profile.incomes[0];
  if (primary) Object.assign(primary, { amount, frequency, source, label: label ?? primary.label, isPrimary: true });
  else profile.incomes.push({ amount, frequency, source, label: label ?? 'Salary', isPrimary: true });
  await profile.save();
  return profile;
}

export async function setBudget(userId, { category, amount }) {
  const profile = await getOrCreateProfile(userId);
  if (!category || category === 'total') profile.budget.monthlyLimit = amount;
  else if (amount > 0) profile.budget.categoryLimits.set(category, amount);
  else profile.budget.categoryLimits.delete(category);
  await profile.save();
  await checkSpendingAlerts(userId);
  return profile;
}

export async function createGoal(userId, data) {
  return Goal.create({ ...data, user: userId });
}

export async function updateGoal(userId, id, patch) {
  const goal = await Goal.findOne({ _id: id, user: userId });
  if (!goal) throw notFound('Goal not found.');
  Object.assign(goal, patch);
  return finalizeGoal(userId, goal);
}

export async function contributeToGoal(userId, id, amount) {
  const goal = await Goal.findOne({ _id: id, user: userId });
  if (!goal) throw notFound('Goal not found.');
  goal.savedAmount = Math.max(0, goal.savedAmount + amount);
  return finalizeGoal(userId, goal);
}

/** Saves the goal and celebrates the first time it reaches its target. */
async function finalizeGoal(userId, goal) {
  const justCompleted = !goal.completedAt && goal.savedAmount >= goal.targetAmount;
  if (justCompleted) goal.completedAt = new Date();
  if (goal.savedAmount < goal.targetAmount) goal.completedAt = null;
  await goal.save();
  if (justCompleted) {
    await notify(userId, {
      kind: 'goal_reached',
      title: `${goal.emoji} Goal reached: ${goal.name}!`,
      body: 'You did it. Nemo is doing a little happy dance.',
      route: '/plan',
      dedupeKey: `goal-done:${goal._id}`,
    });
  }
  return { goal, justCompleted };
}

export async function deleteGoal(userId, id) {
  const goal = await Goal.findOneAndDelete({ _id: id, user: userId });
  if (!goal) throw notFound('Goal not found.');
}
