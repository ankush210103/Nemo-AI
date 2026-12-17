import * as Haptics from 'expo-haptics';

/** Thin wrapper so haptics never throw (e.g. on web or unsupported devices). */
const safe = (fn: () => Promise<void>) => () => {
  fn().catch(() => {});
};

export const haptic = {
  tap: safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  press: safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  select: safe(() => Haptics.selectionAsync()),
  success: safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  error: safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
