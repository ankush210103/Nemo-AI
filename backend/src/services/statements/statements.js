import { Statement } from '../../models/Statement.js';
import { Transaction } from '../../models/Transaction.js';
import { HttpError, badRequest, notFound } from '../../utils/http.js';
import { EXPENSE_CATEGORIES, INCOME_SOURCES, normalizeCategory, round2 } from '../../utils/money.js';
import { getOrCreateProfile } from '../finance/records.js';
import { StatementError, parseStatementPdf, summarizeTransactions } from './parser.js';

/**
 * Creates a statement record and parses it in the background so the app can show live
 * "reading → categorising → ready" progress by polling.
 */
export async function startStatementProcessing(userId, { fileName, buffer }) {
  const statement = await Statement.create({ user: userId, fileName, fileSize: buffer.length });
  processStatement(statement._id, buffer).catch((err) => console.error('[statement]', err));
  return statement;
}

async function processStatement(statementId, buffer) {
  const statement = await Statement.findById(statementId);
  try {
    const parsed = await parseStatementPdf(buffer);
    Object.assign(statement, parsed, { status: 'ready', error: null });
  } catch (err) {
    statement.status = 'failed';
    statement.error =
      err instanceof StatementError || err instanceof HttpError
        ? err.message
        : 'Something went wrong while reading this statement. Please try again.';
  }
  await statement.save();
}

export async function getStatement(userId, id) {
  const statement = await Statement.findOne({ _id: id, user: userId });
  if (!statement) throw notFound('Statement not found.');
  const json = statement.toJSON();
  json.summary = statement.transactions.length ? summarizeTransactions(statement.transactions) : null;
  return json;
}

/**
 * Imports the reviewed transactions. With `applyToProfile`, monthly averages from the statement
 * fill the planned expenses (and income when none was entered), so users who upload a statement
 * can skip typing numbers.
 */
export async function importStatement(userId, id, { transactions, applyToProfile = true }) {
  const statement = await Statement.findOne({ _id: id, user: userId });
  if (!statement) throw notFound('Statement not found.');
  if (statement.status === 'imported') throw badRequest('This statement was already imported.');
  if (statement.status !== 'ready') throw badRequest('This statement is not ready to import.');

  const rows = (transactions ?? statement.transactions)
    .map((t) => {
      const type = t.type === 'income' ? 'income' : 'expense';
      const category =
        type === 'income' ? (INCOME_SOURCES.includes(t.category) ? t.category : 'other') : normalizeCategory(t.category);
      return {
        user: userId,
        type,
        category,
        amount: round2(Math.abs(Number(t.amount))),
        description: String(t.description ?? '').slice(0, 140),
        date: new Date(t.date),
        origin: 'statement',
        statement: statement._id,
      };
    })
    .filter((t) => t.amount > 0 && !Number.isNaN(t.date.getTime()));

  if (!rows.length) throw badRequest('There are no transactions to import.');
  await Transaction.insertMany(rows);

  const summary = summarizeTransactions(rows);
  if (applyToProfile) await applySummaryToProfile(userId, summary);

  statement.status = 'imported';
  await statement.save();
  return { imported: rows.length, summary };
}

async function applySummaryToProfile(userId, summary) {
  const profile = await getOrCreateProfile(userId);
  for (const { category, monthly } of summary.byCategory) {
    if (category === 'debt') {
      if (!profile.monthlyDebtPayment) profile.monthlyDebtPayment = monthly;
    } else if (EXPENSE_CATEGORIES.includes(category) && !profile.plannedExpenses[category]) {
      profile.plannedExpenses[category] = monthly;
    }
  }
  if (!profile.incomes.length && summary.monthlyIncome > 0) {
    profile.incomes.push({ label: 'Salary', source: 'salary', amount: summary.monthlyIncome, frequency: 'monthly', isPrimary: true });
  }
  profile.statementImported = true;
  await profile.save();
}

export async function listStatements(userId) {
  return Statement.find({ user: userId }).sort({ createdAt: -1 }).select('-transactions').limit(20);
}

export async function deleteStatement(userId, id) {
  const statement = await Statement.findOneAndDelete({ _id: id, user: userId });
  if (!statement) throw notFound('Statement not found.');
  await Transaction.deleteMany({ user: userId, statement: id });
}
