import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  gymService,
  type DashboardBootstrapData,
  type PublicBootstrapData,
} from '../services/gymService';
import { useAuth } from './AuthContext';

interface GymDataContextValue {
  publicData: PublicBootstrapData | null;
  dashboardData: DashboardBootstrapData | null;
  loadingPublic: boolean;
  loadingDashboard: boolean;
  error: string | null;
  refreshPublic: () => Promise<void>;
  refreshDashboard: () => Promise<void>;
  refreshAll: () => Promise<void>;
}

const GymDataContext = createContext<GymDataContextValue | null>(null);

export function GymDataProvider({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  const [publicData, setPublicData] = useState<PublicBootstrapData | null>(null);
  const [dashboardData, setDashboardData] = useState<DashboardBootstrapData | null>(null);
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshPublic = useCallback(async () => {
    setLoadingPublic(true);
    try {
      const data = await gymService.fetchPublicBootstrap();
      setPublicData(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load public gym data');
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  const refreshDashboard = useCallback(async () => {
    if (!session) {
      setDashboardData(null);
      return;
    }
    setLoadingDashboard(true);
    try {
      const data = await gymService.fetchDashboardBootstrap();
      setDashboardData(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data');
    } finally {
      setLoadingDashboard(false);
    }
  }, [session]);

  const refreshAll = useCallback(async () => {
    await Promise.all([refreshPublic(), refreshDashboard()]);
  }, [refreshPublic, refreshDashboard]);

  useEffect(() => {
    refreshPublic();
  }, [refreshPublic]);

  useEffect(() => {
    if (session) {
      refreshDashboard();
    } else {
      setDashboardData(null);
    }
  }, [session, refreshDashboard]);

  return (
    <GymDataContext.Provider
      value={{
        publicData,
        dashboardData,
        loadingPublic,
        loadingDashboard,
        error,
        refreshPublic,
        refreshDashboard,
        refreshAll,
      }}
    >
      {children}
    </GymDataContext.Provider>
  );
}

export function useGymData() {
  const ctx = useContext(GymDataContext);
  if (!ctx) throw new Error('useGymData must be used inside GymDataProvider');
  return ctx;
}
