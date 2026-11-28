import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { setUnauthorizedHandler } from '../api/client';
import { authApi } from '../api/endpoints';
import type { AccountCreate, AccountResponse } from '../types/account';
import { setHasSeenTutorial } from '../utils/storage';
import { AuthContext } from './useAuth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AccountResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
    });
    return () => {
      setUnauthorizedHandler(null);
    };
  }, []);

  useEffect(() => {
    let active = true;

    authApi
      .getMe()
      .then((account) => {
        if (active) setUser(account);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    await authApi.login(username, password);
    const account = await authApi.getMe({ skipAuthRefresh: true });
    setUser(account);
  }, []);

  const register = useCallback(
    async (payload: AccountCreate) => {
      await authApi.register(payload);
      await login(payload.username, payload.password);
    },
    [login],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
    }
  }, []);

  const markTutorialSeen = useCallback(async () => {
    const updated = await authApi.markTutorialSeen();
    setUser(updated);
    setHasSeenTutorial();
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, isLoading, login, register, logout, markTutorialSeen }}
    >
      {children}
    </AuthContext.Provider>
  );
}
