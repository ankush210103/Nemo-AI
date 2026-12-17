import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
  type RecordingOptions,
} from 'expo-audio';
import { File } from 'expo-file-system';
import { useCallback, useState } from 'react';
import { haptic } from '@/lib/haptics';

const OPTIONS: RecordingOptions = {
  ...RecordingPresets.HIGH_QUALITY,
  // Mono, speech-friendly bitrate keeps uploads small.
  numberOfChannels: 1,
  bitRate: 64000,
  sampleRate: 22050,
  isMeteringEnabled: true,
};

export interface Recording {
  data: string; // base64
  mimeType: string;
  durationMs: number;
}

/**
 * Records a short voice clip and returns it as base64 for Nemo to understand.
 * Exposes a 0..1 `level` from the mic meter to drive the listening animation.
 */
export function useVoiceRecorder() {
  const recorder = useAudioRecorder(OPTIONS);
  const state = useAudioRecorderState(recorder, 120);
  const [error, setError] = useState<string | null>(null);

  const start = useCallback(async () => {
    setError(null);
    const perm = await AudioModule.requestRecordingPermissionsAsync();
    if (!perm.granted) {
      setError('Microphone access is off. You can enable it in Settings, or type instead.');
      return false;
    }
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
    haptic.press();
    return true;
  }, [recorder]);

  const stop = useCallback(async (): Promise<Recording | null> => {
    const durationMs = state.durationMillis;
    await recorder.stop();
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false });
    haptic.tap();
    const uri = recorder.uri;
    if (!uri) return null;
    if (durationMs < 600) {
      setError('That was a bit short — hold on a moment longer while you speak.');
      return null;
    }
    const data = await new File(uri).base64();
    return { data, mimeType: 'audio/mp4', durationMs };
  }, [recorder, state.durationMillis]);

  // Metering is in dBFS (≈ -60 silent … 0 loud). Map to 0..1.
  const level = state.metering != null ? Math.max(0, Math.min(1, (state.metering + 55) / 50)) : 0;

  return { start, stop, isRecording: state.isRecording, durationMs: state.durationMillis, level, error, setError };
}
