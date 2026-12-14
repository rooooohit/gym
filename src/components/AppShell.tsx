import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  CalendarClock,
  CreditCard,
  Database,
  Dumbbell,
  ExternalLink,
  LogOut,
  Menu,
  UserCheck,
  UserPlus,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useGymData } from '../context/GymDataContext';
import { gymService } from '../services/gymService';
import type { UserRole } from '../types/gym';
import { BrandLogo } from './BrandLogo';

interface NavScreenItem {
  screenNum: number;
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  panel: string;
  roles: UserRole[];
}

// Exactly 10 authenticated core screens (plus Screen 1: Login)
const DASHBOARD_SCREENS: NavScreenItem[] = [
  // Owner Panel
  {
    screenNum: 10,
    label: 'Daily Report',
    to: '/app/daily-report',
    icon: BarChart3,
    panel: 'Owner Panel',
    roles: ['owner'],
  },
  {
    screenNum: 11,
    label: 'Missing Members',
    to: '/app/missing-members',
    icon: Activity,
    panel: 'Owner Panel',
    roles: ['owner'],
  },
  // Reception Panel
  {
    screenNum: 5,
    label: "Today's Attendance",
    to: '/app/todays-attendance',
    icon: UserCheck,
    panel: 'Reception Panel',
    roles: ['owner', 'receptionist'],
  },
  {
    screenNum: 6,
    label: 'Fee Entry',
    to: '/app/fee-entry',
    icon: CreditCard,
    panel: 'Reception Panel',
    roles: ['owner', 'receptionist'],
  },
  {
    screenNum: 7,
    label: 'Renewal List',
    to: '/app/renewal-list',
    icon: CalendarClock,
    panel: 'Reception Panel',
    roles: ['owner', 'receptionist'],
  },
  // Trainer Panel
  {
    screenNum: 8,
    label: 'My Members',
    to: '/app/my-members',
    icon: Users,
    panel: 'Trainer Panel',
    roles: ['owner', 'trainer'],
  },
  {
    screenNum: 9,
    label: 'Diet Plan',
    to: '/app/diet-plan',
    icon: Utensils,
    panel: 'Trainer Panel',
    roles: ['owner', 'trainer'],
  },
  // Member Panel
  {
    screenNum: 2,
    label: 'Online Joining',
    to: '/app/online-joining',
    icon: UserPlus,
    panel: 'Member Panel',
    roles: ['owner', 'receptionist', 'member'],
  },
  {
    screenNum: 4,
    label: 'Workout Plan',
    to: '/app/workout-plan',
    icon: Dumbbell,
    panel: 'Member Panel',
    roles: ['owner', 'member'],
  },
];

const ROLE_LABELS: Record<UserRole, { label: string; color: string }> = {
  owner: { label: 'Owner', color: 'bg-[#39FF14]/15 text-[#39FF14] border-[#39FF14]/40' },
  receptionist: { label: 'Receptionist', color: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40' },
  trainer: { label: 'Trainer', color: 'bg-purple-500/15 text-purple-300 border-purple-500/40' },
  member: { label: 'Member', color: 'bg-amber-500/15 text-amber-300 border-amber-500/40' },
};

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  screenNumber?: number;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { session, logout } = useAuth();
  const { dashboardData, publicData } = useGymData();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!session) return null;

  const role = session.user.role;
  const allowedScreens = DASHBOARD_SCREENS.filter((s) => s.roles.includes(role));
  const panels = Array.from(new Set(allowedScreens.map((s) => s.panel)));
  const gymName = dashboardData?.gymSettings?.gym_name || publicData?.gymSettings?.gym_name || 'IRON FORCE FITNESS CLUB';
  const roleBadge = ROLE_LABELS[role];

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0d0e13] border-r border-white/10">
      <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
        <Link to="/" className="hover:opacity-90 transition-opacity">
          <BrandLogo gymName={gymName} />
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 py-4 border-b border-white/10">
        <div className="rounded-xl bg-[#151720] p-3 border border-white/5">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-semibold text-white">{session.user.full_name}</span>
            <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${roleBadge.color}`}>
              {roleBadge.label}
            </span>
          </div>
          <p className="mt-1 truncate text-xs text-zinc-400">{session.user.email}</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {panels.map((panelName) => (
          <div key={panelName}>
            <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">
              {panelName}
            </p>
            <div className="space-y-1">
              {allowedScreens
                .filter((s) => s.panel === panelName)
                .map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                          isActive
                            ? 'bg-[#39FF14] text-black font-semibold shadow-[0_0_20px_rgba(57,255,20,0.28)]'
                            : 'text-zinc-300 hover:bg-white/5 hover:text-white'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <span className="flex items-center gap-3">
                          <Icon className={`h-4 w-4 ${isActive ? 'text-black' : 'text-[#39FF14]'}`} />
                          <span>{item.label}</span>
                        </span>
                      )}
                    </NavLink>
                  );
                })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-2">
        <div className="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2 text-[11px] text-zinc-400">
          <Database className="h-3.5 w-3.5 text-[#39FF14]" />
          <span>{gymService.isSupabaseMode() ? 'Supabase PostgreSQL Live' : 'Local SQLite Engine Active'}</span>
        </div>

        <Link
          to="/"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-white/5 hover:text-white transition"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          View Public Website
        </Link>

        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-500/10 border border-red-500/25 px-3 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20 transition cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#070709] text-white flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 sticky top-0 h-screen no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-black/75 backdrop-blur-xs" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 w-72 max-w-[85vw] h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-[#070709]/90 backdrop-blur-md border-b border-white/10 px-4 sm:px-6 lg:px-8 py-4 no-print">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden rounded-xl bg-[#151720] p-2.5 text-zinc-300 border border-white/10 hover:text-white"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                  {title}
                </h1>
                {subtitle && <p className="text-xs sm:text-sm text-zinc-400">{subtitle}</p>}
              </div>
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
