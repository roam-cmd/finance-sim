import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ApiError, setUnauthorizedHandler } from '../api/client';
import { authApi } from '../api/endpoints';
import type { AccountCreate, AccountResponse } from '../types/account';
import { clearLastGameId, setHasSeenTutorial } from '../utils/storage';
import { AuthContext } from './useAuth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AccountResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearLastGameId();
      setUser(null);
      setAuthError(null);
    });
    return () => {
      setUnauthorizedHandler(null);
    };
  }, []);

  const loadSession = useCallback(async () => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const account = await authApi.getMe();
      setUser(account);
      setAuthError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setUser(null);
        setAuthError(null);
      } else if (err instanceof ApiError && err.status === 429) {
        setAuthError(
          'Too many refreshes in a short time. Please wait a few seconds and retry.',
        );
      } else {
        setAuthError('Unable to reach the server to verify your session.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  const login = useCallback(async (username: string, password: string) => {
    await authApi.login(username, password);
    const account = await authApi.getMe({ skipAuthRefresh: true });
    setUser(account);
    setAuthError(null);
  }, []);

  const register = useCallback(
    async (payload: AccountCreate) => {
      clearLastGameId();
      await authApi.register(payload);
      await login(payload.username, payload.password);
    },
    [login],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      clearLastGameId();
      setUser(null);
      setAuthError(null);
    }
  }, []);

  const markTutorialSeen = useCallback(async () => {
    const updated = await authApi.markTutorialSeen();
    setUser(updated);
    setHasSeenTutorial();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        authError,
        retryAuth: loadSession,
        login,
        register,
        logout,
        markTutorialSeen,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
