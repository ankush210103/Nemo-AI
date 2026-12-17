import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, setAuthToken, setUnauthorizedHandler } from './api';
import type { User } from './types';

const TOKEN_KEY = 'nemo.token';

interface AuthState {
  status: 'loading' | 'signedOut' | 'signedIn';
  user: User | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: (u: User) => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AuthState['status']>('loading');
  const [user, setUser] = useState<User | null>(null);

  const startSession = useCallback(async (token: string, u: User) => {
    setAuthToken(token);
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    setUser(u);
    setStatus('signedIn');
  }, []);

  const signOut = useCallback(async () => {
    setAuthToken(null);
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    queryClient.clear();
    setUser(null);
    setStatus('signedOut');
  }, [queryClient]);

  // Restore a saved session on launch.
  useEffect(() => {
    setUnauthorizedHandler(() => void signOut());
    (async () => {
      const token = await SecureStore.getItemAsync(TOKEN_KEY);
      if (!token) return setStatus('signedOut');
      setAuthToken(token);
      try {
        const { user: me } = await api.me();
        setUser(me);
        setStatus('signedIn');
      } catch (err) {
        // Offline or server asleep: stay signed out only if the token was rejected.
        if ((err as { status?: number }).status === 401) await signOut();
        else setStatus('signedOut');
      }
    })();
  }, [signOut]);

  const value = useMemo<AuthState>(
    () => ({
      status,
      user,
      setUser,
      signOut,
      signIn: async (email, password) => {
        const res = await api.login({ email, password });
        await startSession(res.token, res.user);
      },
      signUp: async (name, email, password) => {
        const res = await api.signup({ name, email, password });
        await startSession(res.token, res.user);
      },
      refreshUser: async () => {
        const { user: me } = await api.me();
        setUser(me);
      },
    }),
    [status, user, signOut, startSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
