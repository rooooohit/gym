import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Printer,
  Receipt,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useGymData } from '../context/GymDataContext';
import { gymService } from '../services/gymService';
import type { MemberProfile, PaymentMethod, PaymentRecord, PaymentStatus } from '../types/gym';
import {
  calculateNewExpiryDate,
  formatDateDisplay,
  formatINR,
  toLocalDateString,
} from '../utils/gymLogic';

export function Screen06FeeEntryPage() {
  const { dashboardData, refreshDashboard } = useGymData();
  const members = dashboardData?.members || [];
  const plans = (dashboardData?.membershipPlans || []).filter((p) => p.is_active);
  const payments = dashboardData?.payments || [];
  const gymSettings = dashboardData?.gymSettings;

  const [memberSearch, setMemberSearch] = useState('');
  const [selectedMember, setSelectedMember] = useState<MemberProfile | null>(null);

  const [planId, setPlanId] = useState('');
  const [durationMonths, setDurationMonths] = useState(1);
  const [amount, setAmount] = useState(999);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [paymentDate, setPaymentDate] = useState(toLocalDateString());
  const [paymentType, setPaymentType] = useState<'new_joining' | 'renewal' | 'balance'>('renewal');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('completed');
  const [notes, setNotes] = useState('');

  const [historySearch, setHistorySearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<PaymentRecord | null>(null);

  useEffect(() => {
    if (!selectedMember && members.length > 0) {
      setSelectedMember(members[0]);
    }
  }, [members, selectedMember]);

  useEffect(() => {
    if (selectedMember) {
      const mPlan = plans.find((p) => p.id === selectedMember.plan_id) || plans[0];
      if (mPlan) {
        setPlanId(mPlan.id);
        setAmount(mPlan.price_monthly * durationMonths);
      }
    }
  }, [selectedMember]);

  function handlePlanOrDurationChange(nextPlanId: string, nextDuration: number) {
    setPlanId(nextPlanId);
    setDurationMonths(nextDuration);
    const p = plans.find((pl) => pl.id === nextPlanId);
    if (p) setAmount(p.price_monthly * nextDuration);
  }

  const matchedMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return members.slice(0, 8);
    return members
      .filter(
        (m) =>
          m.full_name.toLowerCase().includes(q) ||
          m.phone.toLowerCase().includes(q) ||
          m.member_code.toLowerCase().includes(q),
      )
      .slice(0, 12);
  }, [members, memberSearch]);

  const filteredPayments = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return payments.filter(
      (p) =>
        !q ||
        p.member_name.toLowerCase().includes(q) ||
        p.member_phone.toLowerCase().includes(q) ||
        p.member_code.toLowerCase().includes(q) ||
        p.receipt_number.toLowerCase().includes(q),
    );
  }, [payments, historySearch]);

  const previewExpiry = selectedMember
    ? calculateNewExpiryDate(selectedMember.expiry_date, paymentDate, durationMonths)
    : calculateNewExpiryDate(null, paymentDate, durationMonths);

  async function handlePaymentSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedMember || !planId) return;
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      const res = await gymService.recordPayment({
        member_id: selectedMember.id,
        plan_id: planId,
        amount: Number(amount),
        payment_method: paymentMethod,
        payment_date: paymentDate,
        duration_months: durationMonths,
        payment_type: paymentType,
        payment_status: paymentStatus,
        notes,
      });
      setSuccessMsg(
        `Payment recorded (${res.payment.receipt_number}). Membership expiry updated to ${formatDateDisplay(
          res.new_expiry_date,
        )}.`,
      );
      setActiveReceipt(res.payment);
      setNotes('');
      await refreshDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to record payment');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell
      screenNumber={6}
      title="Fee Entry & Payment Ledger"
      subtitle="Append-only billing records • Automatically updates membership status, expiry dates & Owner revenue"
    >
      <div className="space-y-6">
        {successMsg && (
          <div className="rounded-2xl bg-[#39FF14]/10 border border-[#39FF14]/45 px-5 py-3.5 flex items-center justify-between gap-4 text-sm text-[#39FF14] no-print">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>{successMsg}</span>
            </div>
            {activeReceipt && (
              <button
                onClick={() => setActiveReceipt(activeReceipt)}
                className="rounded-full bg-[#39FF14] px-3.5 py-1 text-xs font-black text-black cursor-pointer"
              >
                Open Receipt
              </button>
            )}
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-6 no-print">
          {/* Left: Search Member */}
          <div className="lg:col-span-5 rounded-3xl bg-[#11131a] border border-white/10 p-5 space-y-4">
            <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
              <Search className="h-4 w-4 text-[#39FF14]" />
              1. Search Member by Name, Phone, or ID
            </h2>

            <div className="relative">
              <Search className="h-4 w-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Type name, +91 phone, or IFF-2026-..."
                className="w-full rounded-xl bg-[#090a0e] border border-white/15 pl-10 pr-4 py-2.5 text-sm text-white focus:border-[#39FF14] focus:outline-none"
              />
            </div>

            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {matchedMembers.map((m) => {
                const isSelected = selectedMember?.id === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMember(m)}
                    className={`w-full text-left rounded-2xl p-3.5 border transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#39FF14]/15 border-[#39FF14]'
                        : 'bg-[#0a0b0f] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-white">{m.full_name}</span>
                      <span className="font-mono text-[11px] text-[#39FF14]">{m.member_code}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-zinc-400 mt-1">
                      <span>{m.phone}</span>
                      <span>
                        {m.plan_name} • Exp {formatDateDisplay(m.expiry_date)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Fee Collection Form */}
          <div className="lg:col-span-7 rounded-3xl bg-[#11131a] border border-white/10 p-6 space-y-5">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-[#39FF14]" />
                  2. Record Fee Collection
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Every transaction creates a permanent receipt and never overwrites historical payments.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] text-[#39FF14] bg-[#39FF14]/10 border border-[#39FF14]/30 rounded-full px-3 py-1 font-semibold">
                <ShieldCheck className="h-3.5 w-3.5" /> Immutable Ledger
              </span>
            </div>

            {selectedMember ? (
              <form onSubmit={handlePaymentSubmit} className="space-y-4">
                {error && (
                  <div className="rounded-xl bg-red-500/10 border border-red-500/35 px-4 py-3 text-sm text-red-300">
                    {error}
                  </div>
                )}

                <div className="rounded-2xl bg-[#0a0b0f] border border-white/10 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="text-zinc-500 block">Member</span>
                    <span className="font-bold text-white">{selectedMember.full_name}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Member ID</span>
                    <span className="font-mono text-[#39FF14]">{selectedMember.member_code}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Current Expiry</span>
                    <span className="font-semibold text-white">{formatDateDisplay(selectedMember.expiry_date)}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">New Calculated Expiry</span>
                    <span className="font-bold text-[#39FF14]">{formatDateDisplay(previewExpiry)}</span>
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                      Membership Plan
                    </label>
                    <select
                      value={planId}
                      onChange={(e) => handlePlanOrDurationChange(e.target.value, durationMonths)}
                      className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                    >
                      {plans.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({formatINR(p.price_monthly)}/mo)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                      Duration (Months)
                    </label>
                    <select
                      value={durationMonths}
                      onChange={(e) => handlePlanOrDurationChange(planId, Number(e.target.value))}
                      className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                    >
                      <option value={1}>1 Month</option>
                      <option value={3}>3 Months</option>
                      <option value={6}>6 Months</option>
                      <option value={12}>12 Months</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                      Fee Amount (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={amount}
                      onChange={(e) => setAmount(Number(e.target.value))}
                      className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-sm font-bold text-[#39FF14] focus:border-[#39FF14] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                      Payment Method
                    </label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                      className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                    >
                      <option value="Cash">Cash</option>
                      <option value="UPI">UPI</option>
                      <option value="Card">Card</option>
                      <option value="Online">Online</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                      Payment Date
                    </label>
                    <input
                      type="date"
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                      Payment Type
                    </label>
                    <select
                      value={paymentType}
                      onChange={(e) => setPaymentType(e.target.value as 'new_joining' | 'renewal' | 'balance')}
                      className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                    >
                      <option value="renewal">Renewal</option>
                      <option value="new_joining">New Joining</option>
                      <option value="balance">Balance Settlement</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                      Payment Status
                    </label>
                    <select
                      value={paymentStatus}
                      onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                      className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                    >
                      <option value="completed">Completed (Paid)</option>
                      <option value="pending">Pending</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Transaction / Desk Notes
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. UPI ref ID or desk remark"
                    className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-4 py-2.5 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-full bg-[#39FF14] py-3.5 text-xs font-black uppercase tracking-wider text-black neon-glow-hover transition disabled:opacity-50 cursor-pointer"
                >
                  {submitting
                    ? 'Saving Payment & Generating Receipt...'
                    : `Save Fee Payment (${formatINR(amount)}) & Print Receipt`}
                </button>
              </form>
            ) : (
              <p className="text-sm text-zinc-400">Select a member from the left to enter fees.</p>
            )}
          </div>
        </div>

        {/* Payment History Table */}
        <div className="rounded-3xl bg-[#11131a] border border-white/10 overflow-hidden no-print">
          <div className="px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
            <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
              <Receipt className="h-4 w-4 text-[#39FF14]" />
              Immutable Payment History ({filteredPayments.length})
            </h3>
            <div className="relative w-full sm:w-72">
              <Search className="h-3.5 w-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search receipt #, name, phone..."
                className="w-full rounded-xl bg-[#090a0e] border border-white/15 pl-9 pr-3 py-2 text-xs text-white focus:border-[#39FF14] focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/5 text-[11px] uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Receipt No.</th>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">New Expiry</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredPayments.map((pay) => (
                  <tr key={pay.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-mono text-xs text-[#39FF14]">{pay.receipt_number}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-white">{pay.member_name}</p>
                      <p className="text-[11px] text-zinc-500">{pay.member_code} • {pay.member_phone}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-300">
                      {pay.plan_name} ({pay.duration_months}m)
                    </td>
                    <td className="px-4 py-3 font-bold text-white">{formatINR(pay.amount)}</td>
                    <td className="px-4 py-3 text-xs text-zinc-300">{pay.payment_method}</td>
                    <td className="px-4 py-3 text-xs text-zinc-300">{formatDateDisplay(pay.payment_date)}</td>
                    <td className="px-4 py-3 text-xs text-[#39FF14]">{formatDateDisplay(pay.new_expiry_date)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          pay.payment_status === 'completed'
                            ? 'bg-[#39FF14]/15 text-[#39FF14]'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {pay.payment_status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setActiveReceipt(pay)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-semibold text-zinc-200 hover:border-[#39FF14] hover:text-[#39FF14] cursor-pointer"
                      >
                        <Printer className="h-3.5 w-3.5" /> Receipt
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Printable Payment Receipt Modal */}
      {activeReceipt && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-lg w-full rounded-3xl bg-white text-zinc-900 p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-start justify-between border-b border-zinc-200 pb-4">
              <div>
                <h3 className="font-display text-xl font-black tracking-tight text-black">
                  {gymSettings?.gym_name || 'IRON FORCE FITNESS CLUB'}
                </h3>
                <p className="text-xs text-zinc-600">{gymSettings?.full_address}</p>
                <p className="text-xs text-zinc-600">
                  {gymSettings?.phone} • {gymSettings?.email}
                </p>
              </div>
              <button
                onClick={() => setActiveReceipt(null)}
                className="no-print rounded-full bg-zinc-100 p-1.5 text-zinc-700 hover:bg-zinc-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center justify-between bg-zinc-100 rounded-xl px-4 py-2.5 text-xs">
              <span className="font-bold uppercase tracking-wider text-zinc-700">Payment Receipt</span>
              <span className="font-mono font-bold text-black">{activeReceipt.receipt_number}</span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-[11px] uppercase text-zinc-500">Member Name</p>
                <p className="font-bold text-black">{activeReceipt.member_name}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-zinc-500">Member ID</p>
                <p className="font-mono font-semibold text-black">{activeReceipt.member_code}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-zinc-500">Membership Plan</p>
                <p className="font-semibold text-black">
                  {activeReceipt.plan_name} ({activeReceipt.duration_months} month{activeReceipt.duration_months > 1 ? 's' : ''})
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-zinc-500">Payment Method</p>
                <p className="font-semibold text-black">{activeReceipt.payment_method}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-zinc-500">Payment Date</p>
                <p className="font-semibold text-black">{formatDateDisplay(activeReceipt.payment_date)}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-zinc-500">New Expiry Date</p>
                <p className="font-bold text-emerald-700">{formatDateDisplay(activeReceipt.new_expiry_date)}</p>
              </div>
            </div>

            <div className="border-t border-b border-zinc-200 py-4 flex items-center justify-between">
              <div>
                <p className="text-xs uppercase font-bold text-zinc-500">Amount Paid ({activeReceipt.payment_status})</p>
                <p className="text-xs text-zinc-600">Collected by {activeReceipt.recorded_by_name || 'Reception Desk'}</p>
              </div>
              <p className="font-display text-3xl font-black text-black">
                {formatINR(activeReceipt.amount)}
              </p>
            </div>

            <div className="flex gap-3 no-print">
              <button
                onClick={() => window.print()}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-black py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-zinc-800 cursor-pointer"
              >
                <Printer className="h-4 w-4" /> Print / Save PDF Receipt
              </button>
              <button
                onClick={() => setActiveReceipt(null)}
                className="rounded-full border border-zinc-300 px-5 py-3 text-xs font-bold text-zinc-700 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
