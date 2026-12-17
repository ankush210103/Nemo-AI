import mongoose from 'mongoose';
import { EXPENSE_CATEGORIES, INCOME_SOURCES } from '../utils/money.js';

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['income', 'expense'], required: true },
    amount: { type: Number, min: 0, required: true },
    /** Expense category, or income source when type is "income". */
    category: { type: String, enum: [...EXPENSE_CATEGORIES, ...INCOME_SOURCES], required: true },
    description: { type: String, trim: true, maxlength: 140, default: '' },
    date: { type: Date, required: true, default: Date.now },
    /** Where the record came from: typed by the user, imported from a statement, or added by Nemo. */
    origin: { type: String, enum: ['manual', 'statement', 'nemo'], default: 'manual' },
    statement: { type: mongoose.Schema.Types.ObjectId, ref: 'Statement', default: null },
  },
  { timestamps: true },
);

transactionSchema.index({ user: 1, date: -1 });

transactionSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export const Transaction = mongoose.model('Transaction', transactionSchema);
