import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { QRCodeSVG } from 'qrcode.react';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  Printer,
  QrCode,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useGymData } from '../context/GymDataContext';
import { gymService, type OnlineJoiningResult } from '../services/gymService';
import {
  addMonthsToDate,
  buildQrPayload,
  formatDateDisplay,
  formatINR,
  toLocalDateString,
} from '../utils/gymLogic';
import { AppShell } from '../components/AppShell';
import { BrandLogo } from '../components/BrandLogo';

const joiningSchema = z.object({
  full_name: z.string().min(2, 'Enter full name'),
  phone: z.string().min(10, 'Enter a valid Indian phone number'),
  email: z.string().email('Enter a valid email address'),
  age: z.coerce.number().min(14, 'Minimum age is 14').max(90, 'Enter valid age'),
  gender: z.enum(['Male', 'Female', 'Other']),
  address: z.string().min(4, 'Enter residential address in Kanpur'),
  fitness_goal: z.string().min(2, 'Select or enter fitness goal'),
  plan_id: z.string().min(1, 'Select a membership plan'),
  duration_months: z.coerce.number().min(1).max(24),
  joining_date: z.string().min(10),
  payment_method: z.enum(['UPI', 'Card', 'Online', 'Cash']),
  payment_status: z.enum(['completed', 'pending']),
  password: z.string().optional(),
});

type JoiningFormValues = z.infer<typeof joiningSchema>;

export function Screen02OnlineJoiningPage({ embeddedInPortal = false }: { embeddedInPortal?: boolean }) {
  const { session } = useAuth();
  const { publicData, dashboardData, refreshPublic, refreshDashboard } = useGymData();
  const [searchParams] = useSearchParams();

  const plans = (dashboardData?.membershipPlans || publicData?.membershipPlans || []).filter(
    (p) => p.is_active,
  );
  const gymSettings = dashboardData?.gymSettings || publicData?.gymSettings;

  const initialPlanId = searchParams.get('plan') || plans[1]?.id || plans[0]?.id || 'plan-pro';

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<JoiningFormValues>({
    resolver: zodResolver(joiningSchema),
    defaultValues: {
      full_name: '',
      phone: '',
      email: '',
      age: 24,
      gender: 'Male',
      address: '',
      fitness_goal: 'Muscle Building & Strength',
      plan_id: initialPlanId,
      duration_months: 1,
      joining_date: toLocalDateString(),
      payment_method: 'UPI',
      payment_status: 'completed',
      password: '',
    },
  });

  useEffect(() => {
    const qp = searchParams.get('plan');
    if (qp && plans.some((p) => p.id === qp)) {
      setValue('plan_id', qp);
    } else if (!watch('plan_id') && plans[0]) {
      setValue('plan_id', plans[0].id);
    }
  }, [searchParams, plans, setValue, watch]);

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<OnlineJoiningResult | null>(null);

  const selectedPlanId = watch('plan_id');
  const durationMonths = Number(watch('duration_months')) || 1;
  const joiningDate = watch('joining_date') || toLocalDateString();

  const selectedPlan = useMemo(
    () => plans.find((p) => p.id === selectedPlanId) || plans[0],
    [plans, selectedPlanId],
  );

  const calculatedExpiry = addMonthsToDate(joiningDate, durationMonths);
  const totalAmount = (selectedPlan?.price_monthly || 0) * durationMonths;

  async function onSubmit(values: JoiningFormValues) {
    setSubmitError(null);
    try {
      const result = await gymService.submitOnlineJoining(values);
      setConfirmation(result);
      await refreshPublic();
      if (session) await refreshDashboard();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to complete registration');
    }
  }

  async function downloadQrPass(memberCode: string, qrToken: string) {
    const payload = buildQrPayload(memberCode, qrToken);
    const dataUrl = await QRCode.toDataURL(payload, { width: 512, margin: 2 });
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${memberCode}-QR-Pass.png`;
    a.click();
  }

  const loggedInMember =
    session?.user.role === 'member'
      ? dashboardData?.members.find((m) => m.id === session.memberProfileId)
      : null;

  const content = (
    <div className="space-y-6">
      {!embeddedInPortal && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5 no-print">
          <div className="flex items-center gap-4">
            <Link to="/" className="hover:opacity-90">
              <BrandLogo gymName={gymSettings?.gym_name} />
            </Link>
            <span className="hidden sm:inline-flex rounded-full bg-[#39FF14]/15 border border-[#39FF14]/35 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#39FF14]">
              Online Joining Portal
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-zinc-300 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Website
            </Link>
            <Link
              to="/login"
              className="rounded-full bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-[#39FF14] hover:text-black transition"
            >
              Member Login
            </Link>
          </div>
        </div>
      )}

      {/* If a Member is viewing Screen 2 inside portal, show their current active membership card */}
      {embeddedInPortal && loggedInMember && !confirmation && (
        <div className="rounded-2xl bg-[#11131a] border border-[#39FF14]/35 p-5 grid sm:grid-cols-5 gap-4 items-center">
          <div className="sm:col-span-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-zinc-400">Member Name</p>
              <p className="font-bold text-white mt-0.5">{loggedInMember.full_name}</p>
              <p className="text-xs text-[#39FF14] font-mono">{loggedInMember.member_code}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-zinc-400">Membership Plan</p>
              <p className="font-bold text-white mt-0.5">{loggedInMember.plan_name}</p>
              <p className="text-xs text-zinc-400 capitalize">Payment: {loggedInMember.payment_status}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-zinc-400">Joining Date</p>
              <p className="font-bold text-white mt-0.5">{formatDateDisplay(loggedInMember.joining_date)}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-zinc-400">Expiry Date</p>
              <p className="font-bold text-[#39FF14] mt-0.5">{formatDateDisplay(loggedInMember.expiry_date)}</p>
            </div>
          </div>
          <div className="flex justify-end">
            <div className="bg-white p-2 rounded-xl">
              <QRCodeSVG value={buildQrPayload(loggedInMember.member_code, loggedInMember.qr_token)} size={72} />
            </div>
          </div>
        </div>
      )}

      {confirmation ? (
        <div className="max-w-3xl mx-auto rounded-3xl bg-[#11131a] border border-[#39FF14]/50 p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-2xl bg-[#39FF14] text-black flex items-center justify-center">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#39FF14]">
                  Registration Confirmed
                </p>
                <h2 className="font-display text-2xl font-black text-white">
                  Welcome to {gymSettings?.gym_name || 'IRON FORCE FITNESS CLUB'}!
                </h2>
              </div>
            </div>
            <span className="rounded-full bg-[#39FF14]/15 border border-[#39FF14]/40 px-3 py-1 text-xs font-mono font-bold text-[#39FF14]">
              {confirmation.member.member_code}
            </span>
          </div>

          <div className="grid md:grid-cols-12 gap-6 items-center rounded-2xl bg-[#0a0b0f] border border-white/10 p-6">
            <div className="md:col-span-7 grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-zinc-500">Member Name</p>
                <p className="font-bold text-white mt-0.5">{confirmation.member.full_name}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-zinc-500">Membership Plan</p>
                <p className="font-bold text-[#39FF14] mt-0.5">{confirmation.member.plan_name}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-zinc-500">Payment Status</p>
                <p className="font-bold text-white uppercase mt-0.5">
                  {confirmation.member.payment_status} ({formatINR(confirmation.payment.amount)})
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-zinc-500">Receipt No.</p>
                <p className="font-mono text-xs text-zinc-300 mt-1">{confirmation.payment.receipt_number}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-zinc-500">Joining Date</p>
                <p className="font-semibold text-white mt-0.5">{formatDateDisplay(confirmation.member.joining_date)}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-zinc-500">Expiry Date</p>
                <p className="font-semibold text-[#39FF14] mt-0.5">{formatDateDisplay(confirmation.member.expiry_date)}</p>
              </div>
            </div>

            <div className="md:col-span-5 flex flex-col items-center justify-center border-t md:border-t-0 md:border-l border-white/10 pt-5 md:pt-0 md:pl-5">
              <div className="bg-white p-3 rounded-2xl shadow-lg">
                <QRCodeSVG
                  value={buildQrPayload(confirmation.member.member_code, confirmation.member.qr_token)}
                  size={144}
                />
              </div>
              <p className="mt-2 text-[11px] font-mono text-zinc-400">
                Scan at Gym Entry • {confirmation.member.member_code}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#161923] border border-white/10 p-4 text-xs text-zinc-300 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-bold text-white">Portal Login Ready:</span> Sign in with{' '}
              <span className="text-[#39FF14] font-mono">{confirmation.member.email}</span> (or phone) • Password:{' '}
              <span className="font-mono text-white">{confirmation.defaultPasswordNote}</span>. Your profile is now live in Reception &amp; Owner Dashboards!
            </div>
          </div>

          <div className="flex flex-wrap gap-3 no-print">
            <button
              onClick={() => downloadQrPass(confirmation.member.member_code, confirmation.member.qr_token)}
              className="inline-flex items-center gap-2 rounded-full bg-[#39FF14] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-black cursor-pointer"
            >
              <Download className="h-4 w-4" /> Download QR Pass
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-bold text-white hover:border-[#39FF14] cursor-pointer"
            >
              <Printer className="h-4 w-4" /> Print Confirmation
            </button>
            <button
              onClick={() => setConfirmation(null)}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
            >
              Register Another Member
            </button>
            {!session && (
              <Link
                to="/login"
                className="ml-auto inline-flex items-center gap-2 rounded-full bg-white text-black px-5 py-2.5 text-xs font-black uppercase tracking-wider"
              >
                Go to Member Login →
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Form Column */}
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="lg:col-span-8 rounded-3xl bg-[#111218] border border-white/10 p-6 sm:p-8 space-y-6"
          >
            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              <UserPlus className="h-6 w-6 text-[#39FF14]" />
              <div>
                <h2 className="font-display text-xl font-black text-white">
                  New Member Registration &amp; Instant QR Pass
                </h2>
                <p className="text-xs text-zinc-400">
                  Complete your profile to generate your unique Member ID and active membership.
                </p>
              </div>
            </div>

            {submitError && (
              <div className="rounded-xl bg-red-500/10 border border-red-500/35 px-4 py-3 text-sm text-red-300">
                {submitError}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Full Name *
                </label>
                <input
                  {...register('full_name')}
                  placeholder="e.g. Aarav Singhania"
                  className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-4 py-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                />
                {errors.full_name && <p className="mt-1 text-xs text-red-400">{errors.full_name.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Mobile Number *
                </label>
                <input
                  {...register('phone')}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-4 py-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                />
                {errors.phone && <p className="mt-1 text-xs text-red-400">{errors.phone.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Email Address *
                </label>
                <input
                  {...register('email')}
                  type="email"
                  placeholder="member@example.in"
                  className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-4 py-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                />
                {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Age *
                  </label>
                  <input
                    {...register('age')}
                    type="number"
                    className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-4 py-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                  />
                  {errors.age && <p className="mt-1 text-xs text-red-400">{errors.age.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Gender *
                  </label>
                  <select
                    {...register('gender')}
                    className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Address (Kanpur / City) *
                </label>
                <input
                  {...register('address')}
                  placeholder="Civil Lines, Kanpur, Uttar Pradesh"
                  className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-4 py-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                />
                {errors.address && <p className="mt-1 text-xs text-red-400">{errors.address.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Primary Fitness Goal *
                </label>
                <select
                  {...register('fitness_goal')}
                  className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-4 py-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                >
                  <option value="Muscle Building & Strength">Muscle Building &amp; Strength</option>
                  <option value="Fat Loss & Conditioning">Fat Loss &amp; Conditioning</option>
                  <option value="Powerlifting & Performance">Powerlifting &amp; Performance</option>
                  <option value="General Fitness & Mobility">General Fitness &amp; Mobility</option>
                </select>
              </div>
            </div>

            <div className="border-t border-white/10 pt-5 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#39FF14]">
                Membership Plan &amp; Payment Details
              </h3>

              <div className="grid sm:grid-cols-3 gap-3">
                {plans.map((plan) => {
                  const active = selectedPlanId === plan.id;
                  return (
                    <button
                      type="button"
                      key={plan.id}
                      onClick={() => setValue('plan_id', plan.id)}
                      className={`text-left rounded-2xl p-4 border transition cursor-pointer ${
                        active
                          ? 'bg-[#39FF14]/15 border-[#39FF14]'
                          : 'bg-[#0b0c10] border-white/10 hover:border-white/30'
                      }`}
                    >
                      <p className="text-xs font-black uppercase text-white">{plan.name}</p>
                      <p className="font-display text-xl font-black text-[#39FF14] mt-1">
                        {formatINR(plan.price_monthly)}
                        <span className="text-[11px] font-normal text-zinc-400">/mo</span>
                      </p>
                      <p className="text-[11px] text-zinc-400 mt-1 line-clamp-2">{plan.features.slice(0, 2).join(' • ')}</p>
                    </button>
                  );
                })}
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Duration
                  </label>
                  <select
                    {...register('duration_months')}
                    className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                  >
                    <option value={1}>1 Month</option>
                    <option value={3}>3 Months (Quarterly)</option>
                    <option value={6}>6 Months (Half-Yearly)</option>
                    <option value={12}>12 Months (Annual)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Joining Date
                  </label>
                  <input
                    {...register('joining_date')}
                    type="date"
                    className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Payment Method
                  </label>
                  <select
                    {...register('payment_method')}
                    className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                  >
                    <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                    <option value="Card">Debit / Credit Card</option>
                    <option value="Online">Online NetBanking</option>
                    <option value="Cash">Cash at Reception</option>
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Payment Settlement
                  </label>
                  <select
                    {...register('payment_status')}
                    className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                  >
                    <option value="completed">Paid Now (Activate Immediately)</option>
                    <option value="pending">Pay at Gym Reception Desk (Pending)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Set Portal Password (Optional)
                  </label>
                  <input
                    {...register('password')}
                    type="password"
                    placeholder="Defaults to IronForce@2026"
                    className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-4 py-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-full bg-[#39FF14] py-4 text-xs font-black uppercase tracking-wider text-black neon-glow-hover transition disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting
                ? 'Creating Profile & QR Pass...'
                : `Complete Joining • ${formatINR(totalAmount)}`}
            </button>
          </form>

          {/* Live Summary Card */}
          <div className="lg:col-span-4 rounded-3xl bg-[#11131a] border border-white/10 p-6 space-y-5 sticky top-24">
            <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-[#39FF14]" />
              Membership Summary
            </h3>

            <div className="space-y-3 text-sm border-y border-white/10 py-4">
              <div className="flex justify-between">
                <span className="text-zinc-400">Selected Plan</span>
                <span className="font-bold text-white">{selectedPlan?.name || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Monthly Rate</span>
                <span className="font-semibold text-white">
                  {formatINR(selectedPlan?.price_monthly || 0)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Duration</span>
                <span className="font-semibold text-white">{durationMonths} Month(s)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Joining Date</span>
                <span className="font-semibold text-white">{formatDateDisplay(joiningDate)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Auto-Calculated Expiry</span>
                <span className="font-bold text-[#39FF14]">{formatDateDisplay(calculatedExpiry)}</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Total Payable
              </span>
              <span className="font-display text-3xl font-black text-[#39FF14]">
                {formatINR(totalAmount)}
              </span>
            </div>

            <div className="rounded-2xl bg-[#0a0b0f] border border-white/10 p-4 space-y-2 text-xs text-zinc-400">
              <div className="flex items-center gap-2 text-white font-semibold">
                <QrCode className="h-4 w-4 text-[#39FF14]" /> Automatic Deliverables:
              </div>
              <p className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 text-[#39FF14]" /> Unique Member ID (`IFF-2026-XXXX`)
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-[#39FF14]" /> Scannable QR Attendance Pass
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (embeddedInPortal) {
    return (
      <AppShell
        screenNumber={2}
        title="Online Joining & Registration"
        subtitle="Create new member profiles, auto-calculate expiry dates, and issue QR passes"
      >
        {content}
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen bg-[#070709] text-white py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">{content}</div>
    </div>
  );
}
