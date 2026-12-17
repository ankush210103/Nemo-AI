import mongoose from 'mongoose';

const extractedSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  description: { type: String, default: '' },
  amount: { type: Number, min: 0, required: true },
  type: { type: String, enum: ['income', 'expense'], required: true },
  category: { type: String, default: 'other' },
});

const statementSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    fileName: { type: String, required: true },
    fileSize: { type: Number, default: 0 },
    status: { type: String, enum: ['processing', 'ready', 'failed', 'imported'], default: 'processing' },
    error: { type: String, default: null },
    bankName: { type: String, default: null },
    periodStart: { type: Date, default: null },
    periodEnd: { type: Date, default: null },
    transactions: { type: [extractedSchema], default: [] },
  },
  { timestamps: true },
);

statementSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    ret.transactions = ret.transactions?.map(({ _id, ...t }) => ({ id: _id, ...t }));
    return ret;
  },
});

export const Statement = mongoose.model('Statement', statementSchema);
