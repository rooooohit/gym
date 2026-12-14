import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  BarChart3,
  Calendar,
  IndianRupee,
  Mail,
  Settings,
  Users,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { OwnerSettingsSection, type SettingsTab } from '../components/OwnerSettingsSection';
import { useGymData } from '../context/GymDataContext';
import {
  computeAnalytics,
  formatINR,
  parseDateUTC,
  toLocalDateString,
} from '../utils/gymLogic';

type DatePreset = 'today' | 'last_7' | 'last_30' | 'this_month' | 'custom';

export function Screen10DailyReportPage() {
  const { dashboardData } = useGymData();

  const members = dashboardData?.members || [];
  const payments = dashboardData?.payments || [];
  const attendance = dashboardData?.attendance || [];
  const plans = dashboardData?.membershipPlans || [];
  const inquiries = dashboardData?.inquiries || [];
  const newInquiriesCount = inquiries.filter((i) => i.status === 'new').length;

  const today = toLocalDateString();
  const [viewMode, setViewMode] = useState<'analytics' | 'settings'>('analytics');
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('members_staff');
  const [preset, setPreset] = useState<DatePreset>('this_month');
  const [customStart, setCustomStart] = useState(today.slice(0, 8) + '01');
  const [customEnd, setCustomEnd] = useState(today);

  const { rangeStart, rangeEnd } = useMemo(() => {
    const t = parseDateUTC(today);
    if (preset === 'today') return { rangeStart: today, rangeEnd: today };
    if (preset === 'last_7') {
      const s = new Date(t.getTime());
      s.setUTCDate(s.getUTCDate() - 6);
      return { rangeStart: s.toISOString().slice(0, 10), rangeEnd: today };
    }
    if (preset === 'last_30') {
      const s = new Date(t.getTime());
      s.setUTCDate(s.getUTCDate() - 29);
      return { rangeStart: s.toISOString().slice(0, 10), rangeEnd: today };
    }
    if (preset === 'this_month') {
      return { rangeStart: `${today.slice(0, 7)}-01`, rangeEnd: today };
    }
    return {
      rangeStart: customStart <= customEnd ? customStart : customEnd,
      rangeEnd: customEnd >= customStart ? customEnd : customStart,
    };
  }, [preset, customStart, customEnd, today]);

  const analytics = useMemo(
    () => computeAnalytics(members, payments, attendance, plans, rangeStart, rangeEnd, today),
    [members, payments, attendance, plans, rangeStart, rangeEnd, today],
  );

  return (
    <AppShell
      screenNumber={10}
      title="Owner Daily Report & Business Analytics"
      subtitle="100% live database metrics, revenue trends & full gym management controls"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setSettingsTab('inquiries');
              setViewMode('settings');
            }}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition cursor-pointer ${
              newInquiriesCount > 0
                ? 'border-[#39FF14]/60 bg-[#39FF14]/15 text-[#39FF14]'
                : 'border-white/15 bg-white/5 text-zinc-200 hover:border-[#39FF14]'
            }`}
          >
            <Mail className="h-3.5 w-3.5" />
            Trial Visits &amp; Inquiries ({inquiries.length})
            {newInquiriesCount > 0 && (
              <span className="rounded-full bg-[#39FF14] px-1.5 py-0.5 text-[10px] font-black text-black">
                {newInquiriesCount} NEW
              </span>
            )}
          </button>
          <div className="flex rounded-full bg-[#14161f] border border-white/10 p-1">
            <button
              onClick={() => setViewMode('analytics')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition cursor-pointer ${
                viewMode === 'analytics' ? 'bg-[#39FF14] text-black' : 'text-zinc-300 hover:text-white'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" /> Business Analytics
            </button>
            <button
              onClick={() => {
                setSettingsTab('members_staff');
                setViewMode('settings');
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition cursor-pointer ${
                viewMode === 'settings' ? 'bg-[#39FF14] text-black' : 'text-zinc-300 hover:text-white'
              }`}
            >
              <Settings className="h-3.5 w-3.5" /> Owner Settings &amp; CMS
            </button>
          </div>
        </div>
      }
    >
      {viewMode === 'settings' ? (
        <OwnerSettingsSection initialSubTab={settingsTab} />
      ) : (
        <div className="space-y-6">
          {newInquiriesCount > 0 && (
            <div className="rounded-2xl bg-[#39FF14]/10 border border-[#39FF14]/40 px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-[#39FF14] font-semibold">
                <Mail className="h-4 w-4 shrink-0" />
                <span>
                  You have <strong>{newInquiriesCount}</strong> new Free Trial Visit / Website Inquiry request(s) awaiting callback.
                </span>
              </div>
              <button
                onClick={() => {
                  setSettingsTab('inquiries');
                  setViewMode('settings');
                }}
                className="rounded-full bg-[#39FF14] px-4 py-1.5 text-[11px] font-black uppercase text-black cursor-pointer"
              >
                View Inquiries →
              </button>
            </div>
          )}
          {/* Date Filter Bar */}
          <div className="rounded-2xl bg-[#11131a] border border-white/10 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Calendar className="h-4 w-4 text-[#39FF14]" />
              {(
                [
                  ['today', 'Today'],
                  ['last_7', 'Last 7 Days'],
                  ['last_30', 'Last 30 Days'],
                  ['this_month', 'This Month'],
                  ['custom', 'Custom Date Range'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setPreset(key)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                    preset === key
                      ? 'bg-[#39FF14] text-black'
                      : 'bg-white/5 text-zinc-300 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {preset === 'custom' && (
              <div className="flex items-center gap-2 text-xs">
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="rounded-xl bg-[#090a0e] border border-white/15 px-3 py-1.5 text-white"
                />
                <span className="text-zinc-500">to</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="rounded-xl bg-[#090a0e] border border-white/15 px-3 py-1.5 text-white"
                />
              </div>
            )}
          </div>

          {/* 1. MEMBER STATISTICS */}
          <div className="space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-[#39FF14] flex items-center gap-2">
              <Users className="h-4 w-4" /> Member Statistics
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {[
                { label: 'Total Members', value: analytics.memberStats.totalMembers, color: 'text-white' },
                { label: 'Active Members', value: analytics.memberStats.activeMembers, color: 'text-[#39FF14]' },
                { label: 'New Members (Range)', value: analytics.memberStats.newMembersInRange, color: 'text-cyan-300' },
                { label: 'Inactive Members', value: analytics.memberStats.inactiveMembers, color: 'text-amber-300' },
                { label: 'Expired Members', value: analytics.memberStats.expiredMembers, color: 'text-red-400' },
              ].map((s) => (
                <div key={s.label} className="rounded-2xl bg-[#11131a] border border-white/10 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">{s.label}</p>
                  <p className={`font-display text-3xl font-black mt-1 ${s.color}`}>{s.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 2. FINANCIAL STATISTICS */}
          <div className="space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-[#39FF14] flex items-center gap-2">
              <IndianRupee className="h-4 w-4" /> Financial Statistics
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {[
                { label: "Today's Revenue", value: formatINR(analytics.financialStats.todaysRevenue), color: 'text-[#39FF14]' },
                { label: 'Monthly Revenue', value: formatINR(analytics.financialStats.monthlyRevenue), color: 'text-white' },
                { label: 'Total Fee Collection', value: formatINR(analytics.financialStats.totalFeeCollection), color: 'text-cyan-300' },
                {
                  label: `Pending Payments (${analytics.financialStats.pendingPaymentsCount})`,
                  value: formatINR(analytics.financialStats.pendingPaymentsAmount),
                  color: 'text-amber-300',
                },
                { label: 'Renewal Revenue (Range)', value: formatINR(analytics.financialStats.renewalRevenue), color: 'text-purple-300' },
              ].map((s) => (
                <div key={s.label} className="rounded-2xl bg-[#11131a] border border-white/10 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">{s.label}</p>
                  <p className={`font-display text-2xl font-black mt-1 ${s.color}`}>{s.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 3. ATTENDANCE STATISTICS */}
          <div className="space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-[#39FF14] flex items-center gap-2">
              <Activity className="h-4 w-4" /> Attendance Statistics
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { label: "Today's Attendance", value: analytics.attendanceStats.todaysAttendance },
                { label: 'Weekly Attendance (Last 7 Days)', value: analytics.attendanceStats.weeklyAttendance },
                { label: 'Monthly Attendance (This Month)', value: analytics.attendanceStats.monthlyAttendance },
              ].map((s) => (
                <div key={s.label} className="rounded-2xl bg-[#11131a] border border-white/10 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">{s.label}</p>
                  <p className="font-display text-3xl font-black text-white mt-1">{s.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 4 INTERACTIVE CHARTS */}
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Monthly Revenue Chart */}
            <div className="rounded-3xl bg-[#11131a] border border-white/10 p-6 space-y-4">
              <h3 className="font-display text-base font-bold text-white">Monthly Revenue Chart (₹)</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.monthlyRevenueChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#222533" />
                    <XAxis dataKey="month" stroke="#9ca3af" fontSize={12} />
                    <YAxis stroke="#9ca3af" fontSize={12} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#11131a', borderColor: '#2e3344', borderRadius: 12 }}
                      formatter={(val: number) => formatINR(val)}
                    />
                    <Legend />
                    <Bar dataKey="revenue" name="Total Revenue" fill="#39FF14" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="renewals" name="Renewal Revenue" fill="#00E5FF" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Membership Growth Chart */}
            <div className="rounded-3xl bg-[#11131a] border border-white/10 p-6 space-y-4">
              <h3 className="font-display text-base font-bold text-white">Membership Growth Chart</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.membershipGrowthChart}>
                    <defs>
                      <linearGradient id="growthGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#39FF14" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#39FF14" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#222533" />
                    <XAxis dataKey="month" stroke="#9ca3af" fontSize={12} />
                    <YAxis stroke="#9ca3af" fontSize={12} />
                    <Tooltip contentStyle={{ backgroundColor: '#11131a', borderColor: '#2e3344', borderRadius: 12 }} />
                    <Legend />
                    <Area type="monotone" dataKey="totalCumulative" name="Cumulative Members" stroke="#39FF14" fill="url(#growthGrad)" strokeWidth={2.5} />
                    <Area type="monotone" dataKey="joined" name="Monthly Joins" stroke="#A855F7" fill="transparent" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Attendance Chart */}
            <div className="rounded-3xl bg-[#11131a] border border-white/10 p-6 space-y-4">
              <h3 className="font-display text-base font-bold text-white">Daily Attendance Chart</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.attendanceChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#222533" />
                    <XAxis dataKey="date" stroke="#9ca3af" fontSize={11} />
                    <YAxis stroke="#9ca3af" fontSize={12} allowDecimals={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#11131a', borderColor: '#2e3344', borderRadius: 12 }} />
                    <Bar dataKey="checkIns" name="Check-Ins" fill="#00E5FF" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Membership Plan Distribution */}
            <div className="rounded-3xl bg-[#11131a] border border-white/10 p-6 space-y-4">
              <h3 className="font-display text-base font-bold text-white">Membership Plan Distribution</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.planDistributionChart}
                      dataKey="members"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={96}
                      paddingAngle={4}
                    >
                      {analytics.planDistributionChart.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#11131a', borderColor: '#2e3344', borderRadius: 12 }} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
