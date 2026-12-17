import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Small key/value store for secrets such as the session token.
 * Uses the device keychain/keystore on iOS and Android; falls back to localStorage on web,
 * where expo-secure-store is not available.
 */
const isWeb = Platform.OS === 'web';

export const secureStorage = {
  get: async (key: string): Promise<string | null> =>
    isWeb ? globalThis.localStorage?.getItem(key) ?? null : SecureStore.getItemAsync(key),
  set: async (key: string, value: string): Promise<void> => {
    if (isWeb) globalThis.localStorage?.setItem(key, value);
    else await SecureStore.setItemAsync(key, value);
  },
  remove: async (key: string): Promise<void> => {
    if (isWeb) globalThis.localStorage?.removeItem(key);
    else await SecureStore.deleteItemAsync(key);
  },
};
