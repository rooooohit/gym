import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Mail,
  MessageCircle,
  Search,
  ShieldAlert,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { useGymData } from '../context/GymDataContext';
import { gymService } from '../services/gymService';
import {
  buildWhatsAppWebUrl,
  deriveMembershipStatus,
  formatDateDisplay,
  formatTimeDisplay,
  toLocalDateString,
} from '../utils/gymLogic';

export function Screen05TodaysAttendancePage() {
  const { session } = useAuth();
  const { dashboardData, refreshDashboard } = useGymData();

  const members = dashboardData?.members || [];
  const attendance = dashboardData?.attendance || [];
  const inquiries = dashboardData?.inquiries || [];
  const newInquiriesCount = inquiries.filter((i) => i.status === 'new').length;

  const today = toLocalDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [searchQuery, setSearchQuery] = useState('');
  const [inquiriesOpen, setInquiriesOpen] = useState(false);

  // Manual attendance entry state
  const [manualOpen, setManualOpen] = useState(false);
  const [manualMemberId, setManualMemberId] = useState('');
  const [manualAuthNote, setManualAuthNote] = useState('Front desk verification');
  const [manualOverride, setManualOverride] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isOwner = session?.user.role === 'owner';

  const filteredAttendance = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return attendance.filter((a) => {
      const isManual = a.method === 'manual';
      const dateMatch = !selectedDate || a.check_in_date.slice(0, 10) === selectedDate;
      const queryMatch =
        !q ||
        a.member_name.toLowerCase().includes(q) ||
        a.member_code.toLowerCase().includes(q);
      return isManual && dateMatch && queryMatch;
    });
  }, [attendance, selectedDate, searchQuery]);

  const todaysTotal = useMemo(
    () =>
      attendance.filter(
        (a) => a.method === 'manual' && a.check_in_date.slice(0, 10) === today,
      ).length,
    [attendance, today],
  );

  const manualCountOnSelected = filteredAttendance.length;

  async function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!manualMemberId) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await gymService.recordCheckIn({
        member_id: manualMemberId,
        method: 'manual',
        override_requested: isOwner && manualOverride,
        notes: `${manualAuthNote.trim() || 'Manual entry'} (Authorized by ${session?.user.full_name})`,
      });
      setFeedback({
        type: 'success',
        text: `Manual attendance recorded for ${res.member.full_name} (${res.member.member_code}).`,
      });
      setManualOpen(false);
      setManualMemberId('');
      await refreshDashboard();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to record manual check-in',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell
      screenNumber={5}
      title="Today's Attendance"
      subtitle="Manual attendance register, date filters, and authorized front-desk entry"
      actions={
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setInquiriesOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-white hover:border-[#39FF14] transition cursor-pointer"
          >
            <Mail className="h-3.5 w-3.5 text-[#39FF14]" />
            Trial Visits &amp; Inquiries ({inquiries.length})
            {newInquiriesCount > 0 && (
              <span className="rounded-full bg-[#39FF14] px-1.5 py-0.5 text-[10px] font-black text-black">
                {newInquiriesCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setManualOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#39FF14] px-4 py-2 text-xs font-black uppercase text-black cursor-pointer"
          >
            <UserPlus className="h-3.5 w-3.5" /> Manual Attendance Entry
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {feedback && (
          <div
            className={`rounded-2xl border px-5 py-3.5 flex items-center gap-3 text-sm ${
              feedback.type === 'success'
                ? 'bg-[#39FF14]/10 border-[#39FF14]/40 text-[#39FF14]'
                : 'bg-red-500/10 border-red-500/40 text-red-300'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-5 w-5 shrink-0" />
            ) : (
              <AlertTriangle className="h-5 w-5 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Metrics Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-[#11131a] border border-white/10 p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Total Manual Check-Ins Today
            </p>
            <p className="font-display text-3xl font-black text-[#39FF14] mt-1">{todaysTotal}</p>
            <p className="text-[11px] text-zinc-500 mt-1">{formatDateDisplay(today)}</p>
          </div>
          <div className="rounded-2xl bg-[#11131a] border border-white/10 p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Manual Desk Entries ({selectedDate === today ? 'Today' : formatDateDisplay(selectedDate)})
            </p>
            <p className="font-display text-3xl font-black text-cyan-300 mt-1">{manualCountOnSelected}</p>
            <p className="text-[11px] text-zinc-500 mt-1">Authorized front-desk logs</p>
          </div>
        </div>

        {/* Filters */}
        <div className="rounded-2xl bg-[#11131a] border border-white/10 p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="h-4 w-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search member by name or Member ID (e.g. IFF-2026-0001)..."
              className="w-full rounded-xl bg-[#090a0e] border border-white/15 pl-10 pr-4 py-2.5 text-sm text-white focus:border-[#39FF14] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 text-[#39FF14]" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2 text-sm text-white focus:border-[#39FF14] focus:outline-none"
            />
            {selectedDate !== today && (
              <button
                onClick={() => setSelectedDate(today)}
                className="rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-[#39FF14] cursor-pointer"
              >
                Today
              </button>
            )}
          </div>
        </div>

        {/* Attendance Table */}
        <div className="rounded-3xl bg-[#11131a] border border-white/10 overflow-hidden">
          <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-[#39FF14]" />
              Attendance Register — {formatDateDisplay(selectedDate)}
            </h2>
            <span className="text-xs text-zinc-400">{filteredAttendance.length} members</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/5 text-[11px] uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-5 py-3">Member Name</th>
                  <th className="px-5 py-3">Member ID</th>
                  <th className="px-5 py-3">Check-In Time</th>
                  <th className="px-5 py-3">Membership Status</th>
                  <th className="px-5 py-3">Method</th>
                  <th className="px-5 py-3">Verified By / Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredAttendance.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-zinc-500">
                      No attendance records found for {formatDateDisplay(selectedDate)}.
                    </td>
                  </tr>
                ) : (
                  filteredAttendance.map((row) => {
                    const member = members.find((m) => m.id === row.member_id);
                    const currentStatus = member
                      ? deriveMembershipStatus(member.expiry_date, member.status, today)
                      : row.membership_status_at_checkin;
                    return (
                      <tr key={row.id} className="hover:bg-white/[0.02]">
                        <td className="px-5 py-3.5 font-semibold text-white">{row.member_name}</td>
                        <td className="px-5 py-3.5 font-mono text-xs text-[#39FF14]">{row.member_code}</td>
                        <td className="px-5 py-3.5 text-zinc-300">{formatTimeDisplay(row.check_in_at)}</td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                              currentStatus === 'active'
                                ? 'bg-[#39FF14]/15 text-[#39FF14]'
                                : 'bg-red-500/20 text-red-300'
                            }`}
                          >
                            {currentStatus}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-xs uppercase text-zinc-300">{row.method}</td>
                        <td className="px-5 py-3.5 text-xs text-zinc-400">
                          {row.verified_by_name ? `${row.verified_by_name} • ` : ''}
                          {row.notes}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Trial Visits & Website Inquiries Modal */}
      {inquiriesOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-2xl w-full max-h-[85vh] overflow-y-auto rounded-3xl bg-[#12141c] border border-white/15 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  Free Trial Visits &amp; Website Inquiries ({inquiries.length})
                </h3>
                <p className="text-xs text-zinc-400">Submitted from the public Contact &amp; Trial Visit form</p>
              </div>
              <button onClick={() => setInquiriesOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            {inquiries.length === 0 ? (
              <p className="text-sm text-zinc-400 py-6 text-center">No website inquiries or trial visit bookings yet.</p>
            ) : (
              <div className="space-y-3">
                {inquiries.map((inq) => (
                  <div key={inq.id} className="rounded-2xl bg-[#0a0b0f] border border-white/10 p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
                    <div className="space-y-1">
                      <p className="font-bold text-sm text-white">{inq.name} • {inq.phone}</p>
                      <p className="text-[#39FF14] font-semibold">
                        {inq.interest} {inq.email ? `• ${inq.email}` : ''} • {formatDateDisplay(inq.created_at)}
                      </p>
                      <p className="text-zinc-300">{inq.message}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={buildWhatsAppWebUrl(
                          inq.phone,
                          'Hello [Name], thank you for booking your [Interest] at Iron Force Fitness Club, Civil Lines, Kanpur!',
                          { Name: inq.name, Interest: inq.interest },
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-[#25D366]/15 border border-[#25D366]/40 px-3 py-1.5 font-bold text-[#25D366]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                      </a>
                      <select
                        value={inq.status}
                        onChange={async (e) => {
                          await gymService.updateInquiryStatus(inq.id, e.target.value as 'new' | 'contacted' | 'converted');
                          await refreshDashboard();
                        }}
                        className="rounded-xl bg-[#141720] border border-white/15 px-3 py-2 text-white"
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="converted">Converted</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Manual Attendance Modal */}
      {manualOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-lg w-full rounded-3xl bg-[#12141c] border border-white/15 p-6 space-y-4">
            <h3 className="font-display text-xl font-bold text-white">Manual Attendance Entry</h3>
            <p className="text-xs text-zinc-400">
              Authorized entry by <span className="text-white font-semibold">{session?.user.full_name}</span>. Cooldown and membership validity checks still apply.
            </p>
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Select Member *
                </label>
                <select
                  required
                  value={manualMemberId}
                  onChange={(e) => setManualMemberId(e.target.value)}
                  className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                >
                  <option value="">-- Choose Member --</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.full_name} ({m.member_code}) • {m.status.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Authorization Reason / Note *
                </label>
                <input
                  required
                  value={manualAuthNote}
                  onChange={(e) => setManualAuthNote(e.target.value)}
                  placeholder="e.g. Member forgot phone; verified ID at desk"
                  className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-4 py-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                />
              </div>

              {isOwner && (
                <label className="inline-flex items-center gap-2 text-xs text-amber-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={manualOverride}
                    onChange={(e) => setManualOverride(e.target.checked)}
                    className="accent-amber-400"
                  />
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Apply Owner Expired Membership Override
                </label>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 rounded-full bg-[#39FF14] py-3 text-xs font-black uppercase text-black cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Recording...' : 'Record Check-In'}
                </button>
                <button
                  type="button"
                  onClick={() => setManualOpen(false)}
                  className="rounded-full border border-white/15 px-5 py-3 text-xs font-bold text-zinc-300 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
