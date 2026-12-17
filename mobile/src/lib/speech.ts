import * as Speech from 'expo-speech';

/** Speaks text in a friendly voice. Resolves when finished or stopped. */
export function speak(text: string, opts: { onStart?: () => void } = {}) {
  return new Promise<void>((resolve) => {
    Speech.stop();
    Speech.speak(text.replace(/[*_#`]/g, ''), {
      language: 'en-IN',
      pitch: 1.12,
      rate: 1.0,
      onStart: opts.onStart,
      onDone: () => resolve(),
      onStopped: () => resolve(),
      onError: () => resolve(),
    });
  });
}

export const stopSpeaking = () => Speech.stop();
