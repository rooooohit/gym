import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ExternalLink,
  Info,
  MessageCircle,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useGymData } from '../context/GymDataContext';
import { gymService } from '../services/gymService';
import type { RecoveryStatus } from '../types/gym';
import {
  buildWhatsAppWebUrl,
  detectMissingMembers,
  formatDateDisplay,
  interpolateTemplate,
  toLocalDateString,
  type MissingMemberEntry,
} from '../utils/gymLogic';

type InactivityFilter = 'all_7' | '7_14' | '15_29' | '30_plus';

export function Screen11MissingMembersPage() {
  const { dashboardData, refreshDashboard } = useGymData();

  const members = dashboardData?.members || [];
  const attendance = dashboardData?.attendance || [];
  const followups = dashboardData?.inactiveFollowups || [];
  const settings = dashboardData?.gymSettings;

  const today = toLocalDateString();
  const [inactivityFilter, setInactivityFilter] = useState<InactivityFilter>('all_7');
  const [statusFilter, setStatusFilter] = useState<'all' | RecoveryStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [editingEntry, setEditingEntry] = useState<MissingMemberEntry | null>(null);
  const [notesInput, setNotesInput] = useState('');
  const [statusInput, setStatusInput] = useState<RecoveryStatus>('contacted');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const allMissing = useMemo(
    () => detectMissingMembers(members, attendance, followups, today, 7),
    [members, attendance, followups, today],
  );

  // Count members with 0 attendance excluded by design
  const zeroAttendanceCount = useMemo(() => {
    const visitedIds = new Set(attendance.map((a) => a.member_id));
    return members.filter((m) => !visitedIds.has(m.id)).length;
  }, [members, attendance]);

  const counts = useMemo(
    () => ({
      all_7: allMissing.length,
      '7_14': allMissing.filter((e) => e.daysSinceLastVisit >= 7 && e.daysSinceLastVisit < 15).length,
      '15_29': allMissing.filter((e) => e.daysSinceLastVisit >= 15 && e.daysSinceLastVisit < 30).length,
      '30_plus': allMissing.filter((e) => e.daysSinceLastVisit >= 30).length,
    }),
    [allMissing],
  );

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allMissing.filter((entry) => {
      if (inactivityFilter === '7_14' && (entry.daysSinceLastVisit < 7 || entry.daysSinceLastVisit >= 15)) {
        return false;
      }
      if (inactivityFilter === '15_29' && (entry.daysSinceLastVisit < 15 || entry.daysSinceLastVisit >= 30)) {
        return false;
      }
      if (inactivityFilter === '30_plus' && entry.daysSinceLastVisit < 30) {
        return false;
      }
      if (statusFilter !== 'all' && entry.recoveryStatus !== statusFilter) {
        return false;
      }
      if (
        q &&
        !entry.member.full_name.toLowerCase().includes(q) &&
        !entry.member.member_code.toLowerCase().includes(q) &&
        !entry.member.phone.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allMissing, inactivityFilter, statusFilter, searchQuery]);

  function openFollowupModal(entry: MissingMemberEntry) {
    setEditingEntry(entry);
    setNotesInput(entry.followupNotes);
    setStatusInput(entry.recoveryStatus === 'uncontacted' ? 'contacted' : entry.recoveryStatus);
  }

  async function handleSaveFollowup(e: React.FormEvent) {
    e.preventDefault();
    if (!editingEntry) return;
    setSaving(true);
    try {
      await gymService.updateMissingFollowup({
        member_id: editingEntry.member.id,
        recovery_status: statusInput,
        notes: notesInput,
      });
      setFeedback(`Updated follow-up status (${statusInput}) for ${editingEntry.member.full_name}.`);
      setEditingEntry(null);
      await refreshDashboard();
    } finally {
      setSaving(false);
    }
  }

  async function handleWhatsAppFollowup(entry: MissingMemberEntry) {
    const tpl =
      settings?.whatsapp_missing_template ||
      'Hello [Member Name], we missed seeing you at Iron Force Fitness Club! It has been [Days] days since your last visit.';
    const msg = interpolateTemplate(tpl, {
      'Member Name': entry.member.full_name,
      Days: entry.daysSinceLastVisit,
      'Gym Name': settings?.gym_name || 'Iron Force Fitness Club',
    });
    const url = buildWhatsAppWebUrl(entry.member.phone, msg, {});
    window.open(url, '_blank', 'noopener,noreferrer');
    await gymService.updateMissingFollowup({
      member_id: entry.member.id,
      recovery_status: 'contacted',
      notes: entry.followupNotes || `Opened WhatsApp follow-up after ${entry.daysSinceLastVisit} days absent`,
    });
    setFeedback(`Opened WhatsApp Web draft for ${entry.member.full_name} & logged status as Contacted.`);
    await refreshDashboard();
  }

  return (
    <AppShell
      screenNumber={11}
      title="Missing & Inactive Member Tracking"
      subtitle="Intelligent absence detection across 7, 15, and 30+ day horizons with recovery tracking"
    >
      <div className="space-y-6">
        {feedback && (
          <div className="rounded-2xl bg-[#39FF14]/10 border border-[#39FF14]/45 px-5 py-3.5 flex items-center gap-2 text-sm text-[#39FF14]">
            <CheckCircle2 className="h-5 w-5" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Safeguard Notice */}
        <div className="rounded-2xl bg-[#11131a] border border-cyan-500/30 px-5 py-3.5 flex items-start gap-3 text-xs text-cyan-200">
          <Info className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
          <span>
            <strong>Smart History Filter Active:</strong> Only members with valid prior attendance history are tracked here.{' '}
            <strong>{zeroAttendanceCount}</strong> newly registered member(s) with zero check-ins are automatically excluded so they are never flagged as missing prematurely.
          </span>
        </div>

        {/* Duration Buckets */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { key: 'all_7', label: 'All Inactive (7+ Days)', count: counts.all_7, accent: 'text-[#39FF14]' },
            { key: '7_14', label: '7 – 14 Days Absent', count: counts['7_14'], accent: 'text-amber-300' },
            { key: '15_29', label: '15 – 29 Days Absent', count: counts['15_29'], accent: 'text-orange-400' },
            { key: '30_plus', label: '30+ Days Absent', count: counts['30_plus'], accent: 'text-red-400' },
          ].map((b) => (
            <button
              key={b.key}
              onClick={() => setInactivityFilter(b.key as InactivityFilter)}
              className={`text-left rounded-2xl p-5 border transition cursor-pointer ${
                inactivityFilter === b.key
                  ? 'bg-[#171c15] border-[#39FF14]'
                  : 'bg-[#11131a] border-white/10 hover:border-white/25'
              }`}
            >
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">{b.label}</p>
              <p className={`font-display text-3xl font-black mt-1 ${b.accent}`}>{b.count}</p>
            </button>
          ))}
        </div>

        {/* Search & Recovery Filter */}
        <div className="rounded-2xl bg-[#11131a] border border-white/10 p-4 flex flex-wrap items-center gap-4">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="h-4 w-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search inactive member by name, ID, phone..."
              className="w-full rounded-xl bg-[#090a0e] border border-white/15 pl-10 pr-4 py-2.5 text-sm text-white focus:border-[#39FF14] focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | RecoveryStatus)}
            className="rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-sm text-white focus:border-[#39FF14] focus:outline-none"
          >
            <option value="all">All Recovery Statuses</option>
            <option value="uncontacted">Uncontacted</option>
            <option value="contacted">Contacted</option>
            <option value="recovered">Recovered</option>
            <option value="dropped">Dropped</option>
          </select>
        </div>

        {/* Missing Members Table */}
        <div className="rounded-3xl bg-[#11131a] border border-white/10 overflow-hidden">
          <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#39FF14]" />
              Inactive Members Queue ({filteredList.length})
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/5 text-[11px] uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Member Name</th>
                  <th className="px-4 py-3">Member ID</th>
                  <th className="px-4 py-3">Phone Number</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Last Attendance</th>
                  <th className="px-4 py-3">Days Absent</th>
                  <th className="px-4 py-3">Membership Expiry</th>
                  <th className="px-4 py-3">Recovery Status</th>
                  <th className="px-4 py-3 text-right">Follow-Up</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredList.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-10 text-center text-zinc-500">
                      No inactive members match this filter.
                    </td>
                  </tr>
                ) : (
                  filteredList.map((entry) => (
                    <tr key={entry.member.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3.5 font-semibold text-white">{entry.member.full_name}</td>
                      <td className="px-4 py-3.5 font-mono text-xs text-[#39FF14]">{entry.member.member_code}</td>
                      <td className="px-4 py-3.5 text-zinc-300">{entry.member.phone}</td>
                      <td className="px-4 py-3.5 text-xs text-zinc-300">{entry.member.plan_name}</td>
                      <td className="px-4 py-3.5 text-xs text-zinc-300">
                        {formatDateDisplay(entry.lastAttendanceDate)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            entry.daysSinceLastVisit >= 30
                              ? 'bg-red-500/20 text-red-300'
                              : entry.daysSinceLastVisit >= 15
                                ? 'bg-orange-500/20 text-orange-300'
                                : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {entry.daysSinceLastVisit} days
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-zinc-300">
                        {formatDateDisplay(entry.member.expiry_date)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            entry.recoveryStatus === 'recovered'
                              ? 'bg-[#39FF14]/15 text-[#39FF14]'
                              : entry.recoveryStatus === 'contacted'
                                ? 'bg-cyan-500/20 text-cyan-300'
                                : entry.recoveryStatus === 'dropped'
                                  ? 'bg-red-500/20 text-red-300'
                                  : 'bg-white/10 text-zinc-300'
                          }`}
                        >
                          {entry.recoveryStatus}
                        </span>
                        {entry.followupNotes && (
                          <p className="text-[10px] text-zinc-500 mt-1 max-w-[160px] truncate">
                            {entry.followupNotes}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-2">
                        <button
                          onClick={() => handleWhatsAppFollowup(entry)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#25D366]/15 border border-[#25D366]/40 px-3 py-1.5 text-xs font-bold text-[#25D366] hover:bg-[#25D366]/25 cursor-pointer"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          WhatsApp
                          <ExternalLink className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => openFollowupModal(entry)}
                          className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-white hover:border-[#39FF14] cursor-pointer"
                        >
                          <UserCheck className="h-3.5 w-3.5 text-[#39FF14]" /> Notes / Status
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Followup Notes & Recovery Modal */}
      {editingEntry && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-3xl bg-[#12141c] border border-white/15 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">
                Follow-Up Log — {editingEntry.member.full_name}
              </h3>
              <button onClick={() => setEditingEntry(null)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-zinc-400">
              Absent for <strong className="text-amber-300">{editingEntry.daysSinceLastVisit} days</strong> (Last visit:{' '}
              {formatDateDisplay(editingEntry.lastAttendanceDate)})
            </p>
            <form onSubmit={handleSaveFollowup} className="space-y-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Recovery Status</label>
                <select
                  value={statusInput}
                  onChange={(e) => setStatusInput(e.target.value as RecoveryStatus)}
                  className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-sm text-white"
                >
                  <option value="uncontacted">Uncontacted</option>
                  <option value="contacted">Mark as Contacted</option>
                  <option value="recovered">Recovered (Returned)</option>
                  <option value="dropped">Dropped</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Follow-Up Notes</label>
                <textarea
                  rows={3}
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  placeholder="Call outcome, travel schedule, injury note, or callback date..."
                  className="w-full rounded-xl bg-[#090a0e] border border-white/15 p-3 text-sm text-white"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-full bg-[#39FF14] py-3 text-xs font-black uppercase text-black cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Follow-Up Record'}
              </button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
