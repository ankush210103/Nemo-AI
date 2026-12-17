import mongoose from 'mongoose';

const goalSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    emoji: { type: String, default: '🎯' },
    targetAmount: { type: Number, min: 1, required: true },
    savedAmount: { type: Number, min: 0, default: 0 },
    deadline: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

goalSchema.virtual('progress').get(function progress() {
  return this.targetAmount ? Math.min(1, this.savedAmount / this.targetAmount) : 0;
});

goalSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export const Goal = mongoose.model('Goal', goalSchema);
