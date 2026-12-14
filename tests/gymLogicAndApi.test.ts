import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { EventEmitter } from 'node:events';

const tempDbPath = path.join(os.tmpdir(), `ironforce-test-${Date.now()}.db`);
process.env.LOCAL_DB_PATH = tempDbPath;

import {
  addMonthsToDate,
  calculateNewExpiryDate,
  checkAttendanceCooldown,
  classifyRenewalBucket,
  computeAnalytics,
  detectMissingMembers,
  generateId,
} from '../src/utils/gymLogic';
import type { AttendanceRecord, MemberProfile, MembershipPlan, PaymentRecord } from '../src/types/gym';

let handleApiRequest: (req: never, res: never) => Promise<boolean | void>;

beforeAll(async () => {
  const mod = await import('../server/apiHandler.mjs');
  handleApiRequest = mod.handleApiRequest;
});

function invokeApi(
  method: string,
  url: string,
  body?: unknown,
  token?: string,
): Promise<{ status: number; json: Record<string, unknown> }> {
  return new Promise((resolve, reject) => {
    const req = new EventEmitter() as EventEmitter & {
      method: string;
      url: string;
      headers: Record<string, string>;
    };
    req.method = method;
    req.url = url;
    req.headers = {};
    if (token) req.headers.authorization = `Bearer ${token}`;

    const chunks: string[] = [];
    const res = {
      statusCode: 200,
      headers: {} as Record<string, string>,
      setHeader(k: string, v: string) {
        this.headers[k] = v;
      },
      end(data?: string) {
        if (data) chunks.push(data);
        try {
          resolve({
            status: this.statusCode,
            json: JSON.parse(chunks.join('') || '{}'),
          });
        } catch (err) {
          reject(err);
        }
      },
    };

    handleApiRequest(req as never, res as never).catch(reject);
    process.nextTick(() => {
      if (body !== undefined) {
        req.emit('data', Buffer.from(JSON.stringify(body)));
      }
      req.emit('end');
    });
  });
}

afterAll(() => {
  for (const suffix of ['', '-wal', '-shm']) {
    const p = `${tempDbPath}${suffix}`;
    if (fs.existsSync(p)) {
      try {
        fs.unlinkSync(p);
      } catch {
        // ignore Windows file handle lock during teardown
      }
    }
  }
});

describe('Gym Business Logic Utilities', () => {
  it('calculates expiry extensions cleanly without losing active days', () => {
    expect(calculateNewExpiryDate('2026-12-10', '2026-11-30', 1)).toBe('2027-01-10');
    expect(calculateNewExpiryDate('2026-11-15', '2026-11-30', 3)).toBe('2027-02-28');
    expect(addMonthsToDate('2026-01-31', 1)).toBe('2026-02-28');
  });

  it('classifies renewal buckets accurately relative to today', () => {
    expect(classifyRenewalBucket('2026-11-30', '2026-11-30').bucket).toBe('expiring_today');
    expect(classifyRenewalBucket('2026-12-05', '2026-11-30').bucket).toBe('expiring_7');
    expect(classifyRenewalBucket('2026-12-12', '2026-11-30').bucket).toBe('expiring_15');
    expect(classifyRenewalBucket('2026-11-28', '2026-11-30').bucket).toBe('expired');
    expect(classifyRenewalBucket('2026-12-25', '2026-11-30').bucket).toBe('active');
  });

  it('prevents duplicate check-ins within configurable cooldown', () => {
    const logs = [
      {
        id: 'att-1',
        member_id: 'mem-1',
        member_code: 'IFF-2026-0001',
        member_name: 'Rohan',
        membership_status_at_checkin: 'active',
        check_in_at: '2026-11-30T08:00:00.000Z',
        check_in_date: '2026-11-30',
        method: 'qr',
        override_used: false,
        is_demo: false,
      },
    ] satisfies AttendanceRecord[];

    const tooSoon = checkAttendanceCooldown(logs, '2026-11-30T08:45:00.000Z', 120);
    expect(tooSoon.allowed).toBe(false);
    expect(tooSoon.minutesRemaining).toBe(75);

    const allowedAfter = checkAttendanceCooldown(logs, '2026-11-30T10:05:00.000Z', 120);
    expect(allowedAfter.allowed).toBe(true);
  });

  it('excludes newly registered members with zero attendance from Missing Members', () => {
    const members = [
      {
        id: 'mem-new',
        member_code: 'IFF-2026-0099',
        qr_token: 'QR-1',
        full_name: 'New Member Zero Visits',
        phone: '+91 90000 00001',
        email: 'new@example.in',
        age: 25,
        gender: 'Male',
        address: 'Kanpur',
        fitness_goal: 'Fitness',
        plan_id: 'plan-pro',
        joining_date: '2026-11-01',
        expiry_date: '2026-12-30',
        status: 'active',
        payment_status: 'paid',
        allow_attendance_override: false,
        is_demo: false,
        created_at: '2026-11-01T00:00:00.000Z',
      },
      {
        id: 'mem-absent',
        member_code: 'IFF-2026-0050',
        qr_token: 'QR-2',
        full_name: 'Absent Member With History',
        phone: '+91 90000 00002',
        email: 'absent@example.in',
        age: 29,
        gender: 'Female',
        address: 'Kanpur',
        fitness_goal: 'Fat Loss',
        plan_id: 'plan-pro',
        joining_date: '2026-10-01',
        expiry_date: '2026-12-30',
        status: 'active',
        payment_status: 'paid',
        allow_attendance_override: false,
        is_demo: false,
        created_at: '2026-10-01T00:00:00.000Z',
      },
    ] satisfies MemberProfile[];

    const attendance = [
      {
        id: 'att-hist',
        member_id: 'mem-absent',
        member_code: 'IFF-2026-0050',
        member_name: 'Absent Member With History',
        membership_status_at_checkin: 'active',
        check_in_at: '2026-11-10T07:00:00.000Z',
        check_in_date: '2026-11-10',
        method: 'qr',
        override_used: false,
        is_demo: false,
      },
    ] satisfies AttendanceRecord[];

    const missing = detectMissingMembers(members, attendance, [], '2026-11-30', 7);
    expect(missing).toHaveLength(1);
    expect(missing[0].member.id).toBe('mem-absent');
    expect(missing[0].daysSinceLastVisit).toBe(20);
    expect(missing[0].bucket).toBe('15d');
  });

  it('computes real analytics from database records', () => {
    const plans: MembershipPlan[] = [
      { id: 'plan-basic', slug: 'basic', name: 'BASIC PLAN', price_monthly: 999, duration_months: 1, description: '', features: [], is_popular: false, is_active: true, sort_order: 1 },
    ];
    const members: MemberProfile[] = [
      { id: 'm1', member_code: 'IFF-1', qr_token: 'q1', full_name: 'A', phone: '1', email: 'a@x.in', age: 25, gender: 'Male', address: 'Kanpur', fitness_goal: 'Fit', plan_id: 'plan-basic', joining_date: '2026-11-30', expiry_date: '2026-12-30', status: 'active', payment_status: 'paid', allow_attendance_override: false, is_demo: false, created_at: '2026-11-30' },
    ];
    const payments: PaymentRecord[] = [
      { id: 'p1', receipt_number: 'RCP-1', member_id: 'm1', member_code: 'IFF-1', member_name: 'A', member_phone: '1', plan_id: 'plan-basic', plan_name: 'BASIC PLAN', amount: 999, payment_method: 'UPI', payment_date: '2026-11-30', duration_months: 1, payment_type: 'new_joining', payment_status: 'completed', new_expiry_date: '2026-12-30', is_demo: false, created_at: '2026-11-30' },
    ];
    const snap = computeAnalytics(members, payments, [], plans, '2026-11-01', '2026-11-30', '2026-11-30');
    expect(snap.financialStats.todaysRevenue).toBe(999);
    expect(snap.memberStats.activeMembers).toBe(1);
  });

  it('generates prefixed IDs even when crypto.randomUUID is unavailable in insecure HTTP contexts', () => {
    const original = globalThis.crypto.randomUUID;
    Object.defineProperty(globalThis.crypto, 'randomUUID', { value: undefined, configurable: true });
    try {
      const id = generateId('inq');
      expect(id).toMatch(/^inq-[a-z0-9]{8}$/);
    } finally {
      Object.defineProperty(globalThis.crypto, 'randomUUID', { value: original, configurable: true });
    }
  });
});

describe('Full-Stack SQLite API, Joining Integration & Role-Based Access Control', () => {
  it('connects Public Website, Online Joining, Check-In Cooldown, WhatsApp honesty & RBAC end-to-end', async () => {
    const pub = await invokeApi('GET', '/api/public/bootstrap');
    expect(pub.status).toBe(200);
    expect((pub.json.membershipPlans as unknown[]).length).toBe(3);
    expect((pub.json.trainers as unknown[]).length).toBe(4);
    expect((pub.json.fitnessPrograms as unknown[]).length).toBe(8);
    expect((pub.json.transformationStories as unknown[]).length).toBe(8);
    expect((pub.json.testimonials as unknown[]).length).toBe(6);

    // Public online joining creates member + QR + payment immediately visible to Owner & Reception
    const joined = await invokeApi('POST', '/api/public/join', {
      full_name: 'Karanveer Singh',
      phone: '+91 98111 22334',
      email: 'karanveer.kanpur@example.in',
      age: 27,
      gender: 'Male',
      address: 'Civil Lines, Kanpur',
      fitness_goal: 'Muscle Building',
      plan_id: 'plan-pro',
      duration_months: 3,
      joining_date: '2026-11-30',
      payment_method: 'UPI',
      payment_status: 'completed',
    });
    expect(joined.status).toBe(201);
    const joinedMember = joined.json.member as MemberProfile;
    expect(joinedMember.member_code).toMatch(/^IFF-\d{4}-\d{4}$/);
    expect((joined.json.payment as PaymentRecord).amount).toBe(4497);

    // Owner login sees newly joined member immediately
    const ownerLogin = await invokeApi('POST', '/api/auth/login', {
      identifier: 'owner@ironforcefitness.in',
      password: 'IronForce@2026',
    });
    expect(ownerLogin.status).toBe(200);
    const ownerToken = String(ownerLogin.json.token);

    const ownerDash = await invokeApi('GET', '/api/dashboard/bootstrap', undefined, ownerToken);
    expect(ownerDash.status).toBe(200);
    const ownerMembers = ownerDash.json.members as MemberProfile[];
    expect(ownerMembers.some((m) => m.id === joinedMember.id)).toBe(true);

    // Trainer login sees ONLY assigned members & cannot record payments
    const trainerLogin = await invokeApi('POST', '/api/auth/login', {
      identifier: 'arjun.trainer@ironforcefitness.in',
      password: 'IronForce@2026',
    });
    expect(trainerLogin.status).toBe(200);
    const trainerToken = String(trainerLogin.json.token);

    const trainerDash = await invokeApi('GET', '/api/dashboard/bootstrap', undefined, trainerToken);
    const trainerMembers = trainerDash.json.members as MemberProfile[];
    expect(trainerMembers.every((m) => m.trainer_id === 'trn-1')).toBe(true);

    const forbiddenPay = await invokeApi('POST', '/api/payments', { member_id: 'mem-001', amount: 999 }, trainerToken);
    expect(forbiddenPay.status).toBe(403);

    // Member login cannot edit workout plans & duplicate QR check-in is blocked
    const memberLogin = await invokeApi('POST', '/api/auth/login', {
      identifier: 'karanveer.kanpur@example.in',
      password: 'IronForce@2026',
    });
    expect(memberLogin.status).toBe(200);
    const memberToken = String(memberLogin.json.token);

    const memberEditWorkout = await invokeApi(
      'PUT',
      '/api/trainer/workout-plan',
      { member_id: joinedMember.id, title: 'Hacked', category: 'X', fitness_goal: 'Y', weekly_schedule: [] },
      memberToken,
    );
    expect(memberEditWorkout.status).toBe(403);

    const firstCheckin = await invokeApi(
      'POST',
      '/api/attendance/checkin',
      { qr_payload: joinedMember.member_code, method: 'qr' },
      memberToken,
    );
    expect(firstCheckin.status).toBe(201);

    const dupCheckin = await invokeApi(
      'POST',
      '/api/attendance/checkin',
      { qr_payload: joinedMember.member_code, method: 'qr' },
      memberToken,
    );
    expect(dupCheckin.status).toBe(409);

    // Reception login records payment & honest WhatsApp API failure when unconfigured
    const recLogin = await invokeApi('POST', '/api/auth/login', {
      identifier: 'reception@ironforcefitness.in',
      password: 'IronForce@2026',
    });
    expect(recLogin.status).toBe(200);
    const recToken = String(recLogin.json.token);

    const recPay = await invokeApi(
      'POST',
      '/api/payments',
      {
        member_id: joinedMember.id,
        plan_id: 'plan-premium',
        amount: 2499,
        payment_method: 'UPI',
        payment_date: '2026-11-30',
        duration_months: 1,
        payment_type: 'renewal',
        payment_status: 'completed',
      },
      recToken,
    );
    expect(recPay.status).toBe(201);

    const waUnconfigured = await invokeApi(
      'POST',
      '/api/renewals/remind',
      { member_id: joinedMember.id, channel: 'whatsapp_api', message: 'Test' },
      recToken,
    );
    expect(waUnconfigured.status).toBe(400);
    expect(waUnconfigured.json.sent).toBe(false);
  }, 15000);
});
