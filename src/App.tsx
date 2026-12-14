import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, getDefaultRouteForRole, useAuth } from './context/AuthContext';
import { GymDataProvider } from './context/GymDataContext';
import type { UserRole } from './types/gym';
import { PublicWebsitePage } from './pages/PublicWebsitePage';
import { Screen01LoginPage } from './pages/Screen01LoginPage';
import { Screen02OnlineJoiningPage } from './pages/Screen02OnlineJoiningPage';
import { Screen04WorkoutPlanPage } from './pages/Screen04WorkoutPlanPage';
import { Screen05TodaysAttendancePage } from './pages/Screen05TodaysAttendancePage';
import { Screen06FeeEntryPage } from './pages/Screen06FeeEntryPage';
import { Screen07RenewalListPage } from './pages/Screen07RenewalListPage';
import { Screen08MyMembersPage } from './pages/Screen08MyMembersPage';
import { Screen09DietPlanPage } from './pages/Screen09DietPlanPage';
import { Screen10DailyReportPage } from './pages/Screen10DailyReportPage';
import { Screen11MissingMembersPage } from './pages/Screen11MissingMembersPage';

function RequireRole({
  allowed,
  children,
}: {
  allowed: UserRole[];
  children: React.ReactNode;
}) {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070709] flex items-center justify-center">
        <div className="h-10 w-10 rounded-full border-2 border-[#39FF14] border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (!allowed.includes(session.user.role)) {
    return <Navigate to={getDefaultRouteForRole(session.user.role)} replace />;
  }

  return <>{children}</>;
}

function PortalIndexRedirect() {
  const { session, loading } = useAuth();
  if (loading) return null;
  if (!session) return <Navigate to="/login" replace />;
  return <Navigate to={getDefaultRouteForRole(session.user.role)} replace />;
}

export function App() {
  return (
    <AuthProvider>
      <GymDataProvider>
        <BrowserRouter>
          <Routes>
            {/* Part 1: Public Gym Business Website + Public Online Joining */}
            <Route path="/" element={<PublicWebsitePage />} />
            <Route path="/join" element={<Screen02OnlineJoiningPage embeddedInPortal={false} />} />

            {/* Part 2: Screen 1 - Login */}
            <Route path="/login" element={<Screen01LoginPage />} />
            <Route path="/app" element={<PortalIndexRedirect />} />

            {/* Member Panel (Screens 2, 3, 4) */}
            <Route
              path="/app/online-joining"
              element={
                <RequireRole allowed={['owner', 'receptionist', 'member']}>
                  <Screen02OnlineJoiningPage embeddedInPortal />
                </RequireRole>
              }
            />
            <Route path="/app/qr-attendance" element={<PortalIndexRedirect />} />
            <Route
              path="/app/workout-plan"
              element={
                <RequireRole allowed={['owner', 'member']}>
                  <Screen04WorkoutPlanPage />
                </RequireRole>
              }
            />

            {/* Reception Panel (Screens 5, 6, 7) */}
            <Route
              path="/app/todays-attendance"
              element={
                <RequireRole allowed={['owner', 'receptionist']}>
                  <Screen05TodaysAttendancePage />
                </RequireRole>
              }
            />
            <Route
              path="/app/fee-entry"
              element={
                <RequireRole allowed={['owner', 'receptionist']}>
                  <Screen06FeeEntryPage />
                </RequireRole>
              }
            />
            <Route
              path="/app/renewal-list"
              element={
                <RequireRole allowed={['owner', 'receptionist']}>
                  <Screen07RenewalListPage />
                </RequireRole>
              }
            />

            {/* Trainer Panel (Screens 8, 9) */}
            <Route
              path="/app/my-members"
              element={
                <RequireRole allowed={['owner', 'trainer']}>
                  <Screen08MyMembersPage />
                </RequireRole>
              }
            />
            <Route
              path="/app/diet-plan"
              element={
                <RequireRole allowed={['owner', 'trainer']}>
                  <Screen09DietPlanPage />
                </RequireRole>
              }
            />

            {/* Owner Panel (Screens 10, 11) */}
            <Route
              path="/app/daily-report"
              element={
                <RequireRole allowed={['owner']}>
                  <Screen10DailyReportPage />
                </RequireRole>
              }
            />
            <Route
              path="/app/missing-members"
              element={
                <RequireRole allowed={['owner']}>
                  <Screen11MissingMembersPage />
                </RequireRole>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </GymDataProvider>
    </AuthProvider>
  );
}

export default App;
