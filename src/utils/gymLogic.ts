import type {
  AttendanceRecord,
  InactiveFollowup,
  MemberProfile,
  MembershipPlan,
  PaymentRecord,
  RecoveryStatus,
} from '../types/gym';

export function generateId(prefix: string): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') {
    return `${prefix}-${c.randomUUID().slice(0, 8)}`;
  }
  if (c && typeof c.getRandomValues === 'function') {
    const bytes = new Uint8Array(4);
    c.getRandomValues(bytes);
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${prefix}-${hex}`;
  }
  return `${prefix}-${Date.now().toString(36).slice(-4)}${Math.random().toString(36).slice(2, 6)}`;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function toLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateUTC(dateStr: string): Date {
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

export function formatDateDisplay(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const d = parseDateUTC(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatTimeDisplay(isoStr: string): string {
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return isoStr;
  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function addMonthsToDate(dateStr: string, months: number): string {
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number);
  const targetMonthIndex = (m - 1) + months;
  const targetYear = y + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
  const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, normalizedMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(d, lastDayOfTargetMonth);
  const yyyy = String(targetYear).padStart(4, '0');
  const mm = String(normalizedMonth + 1).padStart(2, '0');
  const dd = String(clampedDay).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Calculates the updated expiry date after a payment or renewal.
 * If the member is still active (currentExpiry >= paymentDate), extends from currentExpiry
 * so remaining paid days are never lost. Otherwise starts from paymentDate.
 */
export function calculateNewExpiryDate(
  currentExpiry: string | null | undefined,
  paymentDate: string,
  durationMonths: number,
): string {
  const baseDate =
    currentExpiry && currentExpiry.slice(0, 10) >= paymentDate.slice(0, 10)
      ? currentExpiry.slice(0, 10)
      : paymentDate.slice(0, 10);
  return addMonthsToDate(baseDate, Math.max(1, durationMonths));
}

export function diffCalendarDays(fromDateStr: string, toDateStr: string): number {
  const from = parseDateUTC(fromDateStr).getTime();
  const to = parseDateUTC(toDateStr).getTime();
  return Math.round((to - from) / (1000 * 60 * 60 * 24));
}

export function deriveMembershipStatus(
  expiryDate: string,
  storedStatus: MemberProfile['status'],
  todayStr: string = toLocalDateString(),
): MemberProfile['status'] {
  if (storedStatus === 'inactive') return 'inactive';
  if (storedStatus === 'pending') return 'pending';
  return expiryDate.slice(0, 10) >= todayStr ? 'active' : 'expired';
}

export type RenewalBucket =
  | 'expiring_today'
  | 'expiring_7'
  | 'expiring_15'
  | 'expired'
  | 'active';

export function classifyRenewalBucket(
  expiryDate: string,
  todayStr: string = toLocalDateString(),
): { bucket: RenewalBucket; daysRemaining: number } {
  const daysRemaining = diffCalendarDays(todayStr, expiryDate.slice(0, 10));
  if (daysRemaining < 0) return { bucket: 'expired', daysRemaining };
  if (daysRemaining === 0) return { bucket: 'expiring_today', daysRemaining };
  if (daysRemaining <= 7) return { bucket: 'expiring_7', daysRemaining };
  if (daysRemaining <= 15) return { bucket: 'expiring_15', daysRemaining };
  return { bucket: 'active', daysRemaining };
}

export interface MissingMemberEntry {
  member: MemberProfile;
  lastAttendanceDate: string;
  daysSinceLastVisit: number;
  bucket: '7d' | '15d' | '30d';
  recoveryStatus: RecoveryStatus;
  followupNotes: string;
  contactedAt?: string | null;
}

/**
 * Identifies inactive members who HAVE valid prior attendance history.
 * Newly registered members with 0 attendance logs are strictly excluded.
 */
export function detectMissingMembers(
  members: MemberProfile[],
  attendance: AttendanceRecord[],
  followups: InactiveFollowup[],
  todayStr: string = toLocalDateString(),
  minDays: number = 7,
): MissingMemberEntry[] {
  const latestVisitByMember = new Map<string, string>();
  for (const record of attendance) {
    const visitDate = record.check_in_date.slice(0, 10);
    const existing = latestVisitByMember.get(record.member_id);
    if (!existing || visitDate > existing) {
      latestVisitByMember.set(record.member_id, visitDate);
    }
  }

  const followupMap = new Map<string, InactiveFollowup>();
  for (const f of followups) {
    followupMap.set(f.member_id, f);
  }

  const results: MissingMemberEntry[] = [];

  for (const member of members) {
    const lastVisit = latestVisitByMember.get(member.id);
    // CRITICAL RULE: Skip members with zero attendance history
    if (!lastVisit) continue;

    const daysSinceLastVisit = diffCalendarDays(lastVisit, todayStr);
    if (daysSinceLastVisit < minDays) continue;

    const bucket: '7d' | '15d' | '30d' =
      daysSinceLastVisit >= 30 ? '30d' : daysSinceLastVisit >= 15 ? '15d' : '7d';

    const followup = followupMap.get(member.id);
    results.push({
      member,
      lastAttendanceDate: lastVisit,
      daysSinceLastVisit,
      bucket,
      recoveryStatus: followup?.recovery_status ?? 'uncontacted',
      followupNotes: followup?.notes ?? '',
      contactedAt: followup?.contacted_at ?? null,
    });
  }

  return results.sort((a, b) => b.daysSinceLastVisit - a.daysSinceLastVisit);
}

export function checkAttendanceCooldown(
  memberAttendance: AttendanceRecord[],
  nowIso: string,
  cooldownMinutes: number,
): { allowed: boolean; minutesRemaining: number; lastCheckInAt?: string } {
  if (cooldownMinutes <= 0 || memberAttendance.length === 0) {
    return { allowed: true, minutesRemaining: 0 };
  }
  const nowMs = new Date(nowIso).getTime();
  let latestMs = 0;
  let latestIso = '';
  for (const rec of memberAttendance) {
    const t = new Date(rec.check_in_at).getTime();
    if (t > latestMs) {
      latestMs = t;
      latestIso = rec.check_in_at;
    }
  }
  if (!latestMs) return { allowed: true, minutesRemaining: 0 };
  const diffMins = (nowMs - latestMs) / (1000 * 60);
  if (diffMins < cooldownMinutes) {
    return {
      allowed: false,
      minutesRemaining: Math.ceil(cooldownMinutes - diffMins),
      lastCheckInAt: latestIso,
    };
  }
  return { allowed: true, minutesRemaining: 0, lastCheckInAt: latestIso };
}

export function normalizeIndianPhoneForWa(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.startsWith('0') && digits.length === 11) return `91${digits.slice(1)}`;
  return digits;
}

export function interpolateTemplate(
  template: string,
  vars: Record<string, string | number>,
): string {
  let result = template;
  for (const [key, val] of Object.entries(vars)) {
    result = result.replaceAll(`[${key}]`, String(val));
  }
  return result;
}

export function buildWhatsAppWebUrl(
  phone: string,
  template: string,
  vars: Record<string, string | number>,
): string {
  const normalized = normalizeIndianPhoneForWa(phone);
  const message = interpolateTemplate(template, vars);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function parseQrPayload(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('IRONFORCE:MEMBER:')) {
    const parts = trimmed.split(':');
    return parts[2] || trimmed;
  }
  return trimmed;
}

export function buildQrPayload(memberCode: string, qrToken: string): string {
  return `IRONFORCE:MEMBER:${memberCode}:${qrToken}`;
}

export interface AnalyticsSnapshot {
  memberStats: {
    totalMembers: number;
    activeMembers: number;
    newMembersInRange: number;
    inactiveMembers: number;
    expiredMembers: number;
  };
  financialStats: {
    todaysRevenue: number;
    monthlyRevenue: number;
    rangeRevenue: number;
    totalFeeCollection: number;
    pendingPaymentsAmount: number;
    pendingPaymentsCount: number;
    renewalRevenue: number;
  };
  attendanceStats: {
    todaysAttendance: number;
    weeklyAttendance: number;
    monthlyAttendance: number;
    rangeAttendance: number;
  };
  monthlyRevenueChart: Array<{ month: string; revenue: number; renewals: number }>;
  membershipGrowthChart: Array<{ month: string; joined: number; totalCumulative: number }>;
  attendanceChart: Array<{ date: string; checkIns: number }>;
  planDistributionChart: Array<{ name: string; members: number; color: string }>;
}

export function computeAnalytics(
  members: MemberProfile[],
  payments: PaymentRecord[],
  attendance: AttendanceRecord[],
  plans: MembershipPlan[],
  rangeStart: string,
  rangeEnd: string,
  todayStr: string = toLocalDateString(),
): AnalyticsSnapshot {
  const currentMonthPrefix = todayStr.slice(0, 7);
  const weekStartStr = (() => {
    const d = parseDateUTC(todayStr);
    d.setUTCDate(d.getUTCDate() - 6);
    return d.toISOString().slice(0, 10);
  })();

  let activeMembers = 0;
  let expiredMembers = 0;
  let inactiveMembers = 0;
  let newMembersInRange = 0;

  // Missing >= 7 days with attendance history count as inactive behaviorally, plus explicit status
  const missing7 = detectMissingMembers(members, attendance, [], todayStr, 7);
  const missingIds = new Set(missing7.map((m) => m.member.id));

  for (const m of members) {
    const effectiveStatus = deriveMembershipStatus(m.expiry_date, m.status, todayStr);
    if (effectiveStatus === 'active') activeMembers++;
    else if (effectiveStatus === 'expired') expiredMembers++;
    if (effectiveStatus === 'inactive' || missingIds.has(m.id)) inactiveMembers++;
    const jDate = m.joining_date.slice(0, 10);
    if (jDate >= rangeStart && jDate <= rangeEnd) {
      newMembersInRange++;
    }
  }

  let todaysRevenue = 0;
  let monthlyRevenue = 0;
  let rangeRevenue = 0;
  let totalFeeCollection = 0;
  let pendingPaymentsAmount = 0;
  let pendingPaymentsCount = 0;
  let renewalRevenue = 0;

  for (const p of payments) {
    const pDate = p.payment_date.slice(0, 10);
    if (p.payment_status === 'completed') {
      totalFeeCollection += p.amount;
      if (pDate === todayStr) todaysRevenue += p.amount;
      if (pDate.startsWith(currentMonthPrefix)) monthlyRevenue += p.amount;
      if (pDate >= rangeStart && pDate <= rangeEnd) {
        rangeRevenue += p.amount;
        if (p.payment_type === 'renewal') renewalRevenue += p.amount;
      }
    } else if (p.payment_status === 'pending') {
      pendingPaymentsAmount += p.amount;
      pendingPaymentsCount++;
    }
  }

  let todaysAttendance = 0;
  let weeklyAttendance = 0;
  let monthlyAttendance = 0;
  let rangeAttendance = 0;

  for (const a of attendance) {
    const d = a.check_in_date.slice(0, 10);
    if (d === todayStr) todaysAttendance++;
    if (d >= weekStartStr && d <= todayStr) weeklyAttendance++;
    if (d.startsWith(currentMonthPrefix)) monthlyAttendance++;
    if (d >= rangeStart && d <= rangeEnd) rangeAttendance++;
  }

  // Build 6-month series ending in todayStr's month
  const monthKeys: string[] = [];
  const baseDate = parseDateUTC(todayStr);
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth() - i, 1));
    monthKeys.push(d.toISOString().slice(0, 7));
  }

  const monthlyRevenueChart = monthKeys.map((ym) => {
    const label = parseDateUTC(`${ym}-01`).toLocaleDateString('en-IN', {
      month: 'short',
      year: '2-digit',
      timeZone: 'UTC',
    });
    let rev = 0;
    let ren = 0;
    for (const p of payments) {
      if (p.payment_status === 'completed' && p.payment_date.startsWith(ym)) {
        rev += p.amount;
        if (p.payment_type === 'renewal') ren += p.amount;
      }
    }
    return { month: label, revenue: rev, renewals: ren };
  });

  const membershipGrowthChart = monthKeys.map((ym) => {
    const label = parseDateUTC(`${ym}-01`).toLocaleDateString('en-IN', {
      month: 'short',
      year: '2-digit',
      timeZone: 'UTC',
    });
    const joined = members.filter((m) => m.joining_date.startsWith(ym)).length;
    const totalCumulative = members.filter((m) => m.joining_date.slice(0, 7) <= ym).length;
    return { month: label, joined, totalCumulative };
  });

  // Attendance chart for up to last 14 days inside range (or last 10 days ending rangeEnd)
  const attendanceChart: Array<{ date: string; checkIns: number }> = [];
  const spanDays = Math.min(14, Math.max(6, diffCalendarDays(rangeStart, rangeEnd)));
  const endObj = parseDateUTC(rangeEnd);
  for (let i = spanDays; i >= 0; i--) {
    const d = new Date(endObj.getTime());
    d.setUTCDate(d.getUTCDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const shortLabel = d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      timeZone: 'UTC',
    });
    const count = attendance.filter((a) => a.check_in_date.slice(0, 10) === iso).length;
    attendanceChart.push({ date: shortLabel, checkIns: count });
  }

  const palette = ['#39FF14', '#00E5FF', '#A855F7', '#F59E0B'];
  const planDistributionChart = plans.map((plan, idx) => ({
    name: plan.name,
    members: members.filter((m) => m.plan_id === plan.id).length,
    color: palette[idx % palette.length],
  }));

  return {
    memberStats: {
      totalMembers: members.length,
      activeMembers,
      newMembersInRange,
      inactiveMembers,
      expiredMembers,
    },
    financialStats: {
      todaysRevenue,
      monthlyRevenue,
      rangeRevenue,
      totalFeeCollection,
      pendingPaymentsAmount,
      pendingPaymentsCount,
      renewalRevenue,
    },
    attendanceStats: {
      todaysAttendance,
      weeklyAttendance,
      monthlyAttendance,
      rangeAttendance,
    },
    monthlyRevenueChart,
    membershipGrowthChart,
    attendanceChart,
    planDistributionChart,
  };
}

export function exportToCsv(filename: string, rows: Record<string, string | number | boolean | null | undefined>[]): void {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const escape = (val: unknown) => {
    const s = val === null || val === undefined ? '' : String(val);
    return `"${s.replaceAll('"', '""')}"`;
  };
  const csv = [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
