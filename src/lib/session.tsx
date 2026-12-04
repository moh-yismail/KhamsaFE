'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { client } from './client';
import type { AuthResponse, Business, User } from './types';

const TOKEN_KEY = 'khamsa_token';

interface SessionValue {
  user: User | null;
  businesses: Business[];
  token: string | null;
  loading: boolean;
  hasBusiness: boolean;
  signIn: (phone: string, code: string) => Promise<AuthResponse>;
  signOut: () => void;
  refresh: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (activeToken: string) => {
    try {
      const me = await client.me(activeToken);
      setToken(activeToken);
      setUser(me.user);
      setBusinesses(me.businesses);
    } catch {
      if (typeof window !== 'undefined') window.localStorage.removeItem(TOKEN_KEY);
      setToken(null);
      setUser(null);
      setBusinesses([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? window.localStorage.getItem(TOKEN_KEY) : null;
    if (stored) void load(stored);
    else setLoading(false);
  }, [load]);

  const signIn = useCallback(async (phone: string, code: string) => {
    const result = await client.verifyOtp(phone, code);
    window.localStorage.setItem(TOKEN_KEY, result.token);
    setToken(result.token);
    setUser(result.user);
    setBusinesses(result.businesses);
    return result;
  }, []);

  const signOut = useCallback(() => {
    window.localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setBusinesses([]);
  }, []);

  const refresh = useCallback(async () => {
    const active = token ?? window.localStorage.getItem(TOKEN_KEY);
    if (!active) return;
    const me = await client.me(active);
    setToken(active);
    setUser(me.user);
    setBusinesses(me.businesses);
  }, [token]);

  const value = useMemo<SessionValue>(
    () => ({
      user,
      businesses,
      token,
      loading,
      hasBusiness: businesses.length > 0,
      signIn,
      signOut,
      refresh,
    }),
    [user, businesses, token, loading, signIn, signOut, refresh],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSession must be used inside SessionProvider');
  return context;
}
