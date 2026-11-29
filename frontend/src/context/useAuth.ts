import { createContext, useContext } from 'react';
import type { AccountCreate, AccountResponse } from '../types/account';

export interface AuthContextValue {
  user: AccountResponse | null;
  isLoading: boolean;
  authError: string | null;
  retryAuth: () => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  register: (payload: AccountCreate) => Promise<void>;
  logout: () => Promise<void>;
  markTutorialSeen: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
