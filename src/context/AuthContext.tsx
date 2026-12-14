import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { AuthSession, UserRole } from '../types/gym';
import { gymService } from '../services/gymService';

interface AuthContextValue {
  session: AuthSession | null;
  loading: boolean;
  login: (identifier: string, password: string, rememberMe: boolean) => Promise<AuthSession>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function getDefaultRouteForRole(role: UserRole): string {
  switch (role) {
    case 'owner':
      return '/app/daily-report';
    case 'receptionist':
      return '/app/todays-attendance';
    case 'trainer':
      return '/app/my-members';
    case 'member':
      return '/app/workout-plan';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const current = await gymService.getCurrentSession();
      setSession(current);
    } catch {
      setSession(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = useCallback(async (identifier: string, password: string, rememberMe: boolean) => {
    const nextSession = await gymService.login(identifier, password, rememberMe);
    setSession(nextSession);
    return nextSession;
  }, []);

  const logout = useCallback(async () => {
    await gymService.logout();
    setSession(null);
  }, []);

  return (
    <AuthContext.Provider value={{ session, loading, login, logout, refreshSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
