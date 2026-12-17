import mongoose from 'mongoose';

const notificationPrefsSchema = new mongoose.Schema(
  {
    budgetReminders: { type: Boolean, default: true },
    goalReminders: { type: Boolean, default: true },
    spendingAlerts: { type: Boolean, default: true },
    monthlySummary: { type: Boolean, default: true },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    onboardingCompleted: { type: Boolean, default: false },
    pushToken: { type: String, default: null },
    notificationPrefs: { type: notificationPrefsSchema, default: () => ({}) },
    /** Short facts Nemo remembers across conversations (e.g. "prefers short answers"). */
    memory: { type: [String], default: [] },
  },
  { timestamps: true },
);

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    delete ret.passwordHash;
    return ret;
  },
});

export const User = mongoose.model('User', userSchema);
