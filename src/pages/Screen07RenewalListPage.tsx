import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  MessageCircle,
  Search,
  Send,
  X,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useGymData } from '../context/GymDataContext';
import { gymService } from '../services/gymService';
import type { MemberProfile, PaymentMethod } from '../types/gym';
import {
  buildWhatsAppWebUrl,
  calculateNewExpiryDate,
  classifyRenewalBucket,
  formatDateDisplay,
  formatINR,
  interpolateTemplate,
  toLocalDateString,
  type RenewalBucket,
} from '../utils/gymLogic';

type TabKey = 'expiring_today' | 'expiring_7' | 'expiring_15' | 'expired';

export function Screen07RenewalListPage() {
  const { dashboardData, refreshDashboard } = useGymData();
  const members = dashboardData?.members || [];
  const plans = (dashboardData?.membershipPlans || []).filter((p) => p.is_active);
  const renewalRecords = dashboardData?.renewalRecords || [];
  const settings = dashboardData?.gymSettings;

  const today = toLocalDateString();
  const [activeTab, setActiveTab] = useState<TabKey>('expiring_7');
  const [searchQuery, setSearchQuery] = useState('');
  const [planFilter, setPlanFilter] = useState('all');

  const [renewTarget, setRenewTarget] = useState<MemberProfile | null>(null);
  const [renewPlanId, setRenewPlanId] = useState('');
  const [renewDuration, setRenewDuration] = useState(1);
  const [renewAmount, setRenewAmount] = useState(999);
  const [renewMethod, setRenewMethod] = useState<PaymentMethod>('UPI');
  const [renewLoading, setRenewLoading] = useState(false);

  const [waModalMember, setWaModalMember] = useState<MemberProfile | null>(null);
  const [waMessage, setWaMessage] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const renewalMap = useMemo(() => {
    const map = new Map(renewalRecords.map((r) => [r.member_id, r]));
    return map;
  }, [renewalRecords]);

  const categorized = useMemo(() => {
    const buckets: Record<RenewalBucket, Array<{ member: MemberProfile; daysRemaining: number }>> = {
      expiring_today: [],
      expiring_7: [],
      expiring_15: [],
      expired: [],
      active: [],
    };
    for (const m of members) {
      const { bucket, daysRemaining } = classifyRenewalBucket(m.expiry_date, today);
      buckets[bucket].push({ member: m, daysRemaining });
    }
    return buckets;
  }, [members, today]);

  const visibleList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categorized[activeTab]
      .filter(({ member }) => {
        const matchesQuery =
          !q ||
          member.full_name.toLowerCase().includes(q) ||
          member.phone.toLowerCase().includes(q) ||
          member.member_code.toLowerCase().includes(q);
        const matchesPlan = planFilter === 'all' || member.plan_id === planFilter;
        return matchesQuery && matchesPlan;
      })
      .sort((a, b) => a.daysRemaining - b.daysRemaining);
  }, [categorized, activeTab, searchQuery, planFilter]);

  function openQuickRenew(member: MemberProfile) {
    const plan = plans.find((p) => p.id === member.plan_id) || plans[0];
    setRenewTarget(member);
    setRenewPlanId(plan?.id || '');
    setRenewDuration(1);
    setRenewAmount(plan?.price_monthly || 999);
    setRenewMethod('UPI');
  }

  function openWhatsAppModal(member: MemberProfile) {
    const tpl =
      settings?.whatsapp_renewal_template ||
      'Hello [Member Name], your gym membership at Iron Force Fitness Club is expiring soon. Renew your membership to continue your fitness journey!';
    const filled = interpolateTemplate(tpl, {
      'Member Name': member.full_name,
      Plan: member.plan_name || '',
      'Expiry Date': formatDateDisplay(member.expiry_date),
      'Gym Name': settings?.gym_name || 'Iron Force Fitness Club',
    });
    setWaModalMember(member);
    setWaMessage(filled);
  }

  async function handleQuickRenewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!renewTarget || !renewPlanId) return;
    setRenewLoading(true);
    setFeedback(null);
    try {
      const res = await gymService.recordPayment({
        member_id: renewTarget.id,
        plan_id: renewPlanId,
        amount: renewAmount,
        payment_method: renewMethod,
        payment_date: today,
        duration_months: renewDuration,
        payment_type: 'renewal',
        payment_status: 'completed',
        notes: 'Quick Renewal from Screen 7',
      });
      setFeedback({
        type: 'success',
        text: `${renewTarget.full_name} renewed! New expiry: ${formatDateDisplay(res.new_expiry_date)} (Receipt ${res.payment.receipt_number}).`,
      });
      setRenewTarget(null);
      await refreshDashboard();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Renewal payment failed',
      });
    } finally {
      setRenewLoading(false);
    }
  }

  async function handleWhatsAppWebOpen(member: MemberProfile, customMsg: string) {
    const url = buildWhatsAppWebUrl(member.phone, customMsg, {});
    window.open(url, '_blank', 'noopener,noreferrer');
    try {
      await gymService.sendRenewalReminder({
        member_id: member.id,
        channel: 'whatsapp_web',
        message: customMsg,
        notes: 'Opened WhatsApp Web draft',
      });
      setFeedback({
        type: 'success',
        text: `Opened WhatsApp Web draft for ${member.full_name} and marked status as Reminded (send manually in WhatsApp).`,
      });
      setWaModalMember(null);
      await refreshDashboard();
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Unable to log reminder' });
    }
  }

  async function handleWhatsAppApiSend(member: MemberProfile, customMsg: string) {
    setFeedback(null);
    try {
      await gymService.sendRenewalReminder({
        member_id: member.id,
        channel: 'whatsapp_api',
        message: customMsg,
      });
      setFeedback({
        type: 'success',
        text: `WhatsApp Business API message delivered to ${member.full_name}.`,
      });
      setWaModalMember(null);
      await refreshDashboard();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'WhatsApp API send failed',
      });
    }
  }

  const tabs: Array<{ key: TabKey; label: string; count: number; accent: string }> = [
    { key: 'expiring_today', label: 'Expiring Today', count: categorized.expiring_today.length, accent: 'text-amber-300' },
    { key: 'expiring_7', label: 'Within 7 Days', count: categorized.expiring_7.length, accent: 'text-[#39FF14]' },
    { key: 'expiring_15', label: 'Within 15 Days', count: categorized.expiring_15.length, accent: 'text-cyan-300' },
    { key: 'expired', label: 'Expired Memberships', count: categorized.expired.length, accent: 'text-red-400' },
  ];

  return (
    <AppShell
      screenNumber={7}
      title="Membership Renewal List"
      subtitle="Automatic expiry tracking, 1-click renewal payments & WhatsApp reminder templates"
    >
      <div className="space-y-6">
        {feedback && (
          <div
            className={`rounded-2xl border px-5 py-3.5 flex items-center gap-3 text-sm ${
              feedback.type === 'success'
                ? 'bg-[#39FF14]/10 border-[#39FF14]/45 text-[#39FF14]'
                : 'bg-red-500/10 border-red-500/40 text-red-300'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-5 w-5 shrink-0" />
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* 4 Category Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`text-left rounded-2xl p-5 border transition cursor-pointer ${
                  active
                    ? 'bg-[#171c15] border-[#39FF14] shadow-[0_0_24px_rgba(57,255,20,0.14)]'
                    : 'bg-[#11131a] border-white/10 hover:border-white/25'
                }`}
              >
                <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">{tab.label}</p>
                <p className={`font-display text-3xl font-black mt-1 ${tab.accent}`}>{tab.count}</p>
                <p className="text-[11px] text-zinc-500 mt-1">Click to manage queue</p>
              </button>
            );
          })}
        </div>

        {/* Search & Plan Filters */}
        <div className="rounded-2xl bg-[#11131a] border border-white/10 p-4 flex flex-wrap items-center gap-4">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="h-4 w-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search member name, phone, or ID..."
              className="w-full rounded-xl bg-[#090a0e] border border-white/15 pl-10 pr-4 py-2.5 text-sm text-white focus:border-[#39FF14] focus:outline-none"
            />
          </div>

          <select
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            className="rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-sm text-white focus:border-[#39FF14] focus:outline-none"
          >
            <option value="all">All Plans</option>
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {/* Renewal Table */}
        <div className="rounded-3xl bg-[#11131a] border border-white/10 overflow-hidden">
          <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[#39FF14]" />
              {tabs.find((t) => t.key === activeTab)?.label} ({visibleList.length})
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/5 text-[11px] uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-5 py-3">Member Name</th>
                  <th className="px-5 py-3">Phone Number</th>
                  <th className="px-5 py-3">Membership Plan</th>
                  <th className="px-5 py-3">Expiry Date</th>
                  <th className="px-5 py-3">Days Remaining</th>
                  <th className="px-5 py-3">Renewal Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {visibleList.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-zinc-500">
                      No memberships in this category matching your filters.
                    </td>
                  </tr>
                ) : (
                  visibleList.map(({ member, daysRemaining }) => {
                    const track = renewalMap.get(member.id);
                    const renStatus = track?.renewal_status || 'pending';
                    return (
                      <tr key={member.id} className="hover:bg-white/[0.02]">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-white">{member.full_name}</p>
                          <p className="font-mono text-[11px] text-zinc-500">{member.member_code}</p>
                        </td>
                        <td className="px-5 py-3.5 text-zinc-300">{member.phone}</td>
                        <td className="px-5 py-3.5 text-zinc-200">{member.plan_name}</td>
                        <td className="px-5 py-3.5 text-zinc-300">{formatDateDisplay(member.expiry_date)}</td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              daysRemaining < 0
                                ? 'bg-red-500/20 text-red-300'
                                : daysRemaining === 0
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-[#39FF14]/15 text-[#39FF14]'
                            }`}
                          >
                            {daysRemaining < 0
                              ? `${Math.abs(daysRemaining)}d overdue`
                              : daysRemaining === 0
                                ? 'Expires Today'
                                : `${daysRemaining} days left`}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                              renStatus === 'renewed'
                                ? 'bg-[#39FF14]/15 text-[#39FF14]'
                                : renStatus === 'reminded'
                                  ? 'bg-cyan-500/20 text-cyan-300'
                                  : 'bg-white/10 text-zinc-300'
                            }`}
                          >
                            {renStatus}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                          <button
                            onClick={() => openWhatsAppModal(member)}
                            className="inline-flex items-center gap-1 rounded-full bg-[#25D366]/15 border border-[#25D366]/40 px-3 py-1.5 text-xs font-bold text-[#25D366] hover:bg-[#25D366]/25 cursor-pointer"
                          >
                            <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Reminder
                          </button>
                          <button
                            onClick={() => openQuickRenew(member)}
                            className="inline-flex items-center gap-1 rounded-full bg-[#39FF14] px-3.5 py-1.5 text-xs font-black text-black hover:opacity-90 cursor-pointer"
                          >
                            <CreditCard className="h-3.5 w-3.5" /> Quick Renew
                          </button>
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

      {/* Quick Renewal Payment Modal */}
      {renewTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-3xl bg-[#12141c] border border-white/15 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">Record Renewal Payment</h3>
              <button onClick={() => setRenewTarget(null)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="rounded-xl bg-[#090a0e] p-3 text-xs space-y-1">
              <p className="font-bold text-white">{renewTarget.full_name} ({renewTarget.member_code})</p>
              <p className="text-zinc-400">
                Current Expiry: {formatDateDisplay(renewTarget.expiry_date)} → New Expiry:{' '}
                <span className="text-[#39FF14] font-bold">
                  {formatDateDisplay(calculateNewExpiryDate(renewTarget.expiry_date, today, renewDuration))}
                </span>
              </p>
            </div>

            <form onSubmit={handleQuickRenewSubmit} className="space-y-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Plan</label>
                <select
                  value={renewPlanId}
                  onChange={(e) => {
                    const p = plans.find((pl) => pl.id === e.target.value);
                    setRenewPlanId(e.target.value);
                    if (p) setRenewAmount(p.price_monthly * renewDuration);
                  }}
                  className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-sm text-white"
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({formatINR(p.price_monthly)}/mo)
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Duration</label>
                  <select
                    value={renewDuration}
                    onChange={(e) => {
                      const d = Number(e.target.value);
                      const p = plans.find((pl) => pl.id === renewPlanId);
                      setRenewDuration(d);
                      if (p) setRenewAmount(p.price_monthly * d);
                    }}
                    className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-sm text-white"
                  >
                    <option value={1}>1 Month</option>
                    <option value={3}>3 Months</option>
                    <option value={6}>6 Months</option>
                    <option value={12}>12 Months</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Method</label>
                  <select
                    value={renewMethod}
                    onChange={(e) => setRenewMethod(e.target.value as PaymentMethod)}
                    className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-sm text-white"
                  >
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash</option>
                    <option value="Card">Card</option>
                    <option value="Online">Online</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Amount (₹)</label>
                <input
                  type="number"
                  value={renewAmount}
                  onChange={(e) => setRenewAmount(Number(e.target.value))}
                  className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-sm font-bold text-[#39FF14]"
                />
              </div>
              <button
                type="submit"
                disabled={renewLoading}
                className="w-full rounded-full bg-[#39FF14] py-3 text-xs font-black uppercase text-black cursor-pointer disabled:opacity-50"
              >
                {renewLoading ? 'Processing...' : `Confirm Renewal (${formatINR(renewAmount)})`}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* WhatsApp Reminder Template Modal */}
      {waModalMember && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-lg w-full rounded-3xl bg-[#12141c] border border-white/15 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <MessageCircle className="h-5 w-5 text-[#25D366]" />
                WhatsApp Renewal Reminder
              </h3>
              <button onClick={() => setWaModalMember(null)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-zinc-400">
              Recipient: <span className="text-white font-semibold">{waModalMember.full_name}</span> ({waModalMember.phone})
            </p>

            <textarea
              rows={4}
              value={waMessage}
              onChange={(e) => setWaMessage(e.target.value)}
              className="w-full rounded-xl bg-[#090a0e] border border-white/15 p-3 text-sm text-white focus:border-[#25D366] focus:outline-none"
            />

            <div className="rounded-xl bg-white/5 p-3 text-[11px] text-zinc-400">
              {settings?.whatsapp_api_enabled
                ? 'WhatsApp Business Cloud API endpoint is enabled in Owner Settings.'
                : 'WhatsApp Business API is currently not configured. Opening WhatsApp Web lets you review & send directly without faking automated delivery.'}
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => handleWhatsAppWebOpen(waModalMember, waMessage)}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] py-2.5 px-4 text-xs font-black uppercase text-black cursor-pointer"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Open WhatsApp Web
              </button>
              {settings?.whatsapp_api_enabled && (
                <button
                  type="button"
                  onClick={() => handleWhatsAppApiSend(waModalMember, waMessage)}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#39FF14] py-2.5 px-4 text-xs font-black uppercase text-black cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" /> Send via WhatsApp API
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
