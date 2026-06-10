import { createContext, useCallback, useEffect, useContext, useMemo, useState, type ReactNode } from 'react';
import type { AuthResponse, User } from '@/types';
import { authApi } from '@/api/authApi';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isReady: boolean;
  login: (auth: AuthResponse) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    authApi
      .me()
      .then(({ user: nextUser }) => {
        setUser(nextUser);
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => {
        setIsReady(true);
      });

    const handleAuthExpired = () => {
      setUser(null);
      setIsReady(true);
    };
    window.addEventListener('domo:auth-expired', handleAuthExpired);
    return () => window.removeEventListener('domo:auth-expired', handleAuthExpired);
  }, []);

  const login = useCallback((auth: AuthResponse) => {
    setUser(auth.user);
    setIsReady(true);
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setIsReady(true);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, isAuthenticated: !!user, isReady, login, logout }),
    [user, isReady, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
