import mongoose from 'mongoose';

/** In-app inbox entry. Also delivered as a push notification when the user has a push token. */
const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    kind: {
      type: String,
      enum: ['spending_alert', 'budget_reminder', 'goal_reminder', 'monthly_summary', 'goal_reached'],
      required: true,
    },
    title: { type: String, required: true },
    body: { type: String, required: true },
    /** App route to open when tapped, e.g. "/budget". */
    route: { type: String, default: '/' },
    /** De-duplication key so the same alert is not sent twice in a month. */
    dedupeKey: { type: String, default: null },
    read: { type: Boolean, default: false },
  },
  { timestamps: true },
);

notificationSchema.index({ user: 1, dedupeKey: 1 }, { unique: true, partialFilterExpression: { dedupeKey: { $type: 'string' } } });

notificationSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export const Notification = mongoose.model('Notification', notificationSchema);
