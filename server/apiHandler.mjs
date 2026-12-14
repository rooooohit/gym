import crypto from 'node:crypto';
import { getDb, hashPassword, verifyPassword } from './db.mjs';

const AUTH_SECRET = process.env.LOCAL_AUTH_SECRET || 'iron-force-kanpur-local-dev-secret-2026';

function signToken(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(
    JSON.stringify({ ...payload, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 }),
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(`${header}.${body}`).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (parsed.exp && parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function toLocalDateStr(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addMonthsStr(dateStr, months) {
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number);
  const idx = m - 1 + months;
  const ty = y + Math.floor(idx / 12);
  const nm = ((idx % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(ty, nm + 1, 0)).getUTCDate();
  return `${String(ty).padStart(4, '0')}-${String(nm + 1).padStart(2, '0')}-${String(Math.min(d, lastDay)).padStart(2, '0')}`;
}

function normalizePhoneDigits(val) {
  return String(val || '').replace(/\D/g, '').slice(-10);
}

function mapSettingsRow(row) {
  if (!row) return null;
  return {
    ...row,
    why_choose_us: JSON.parse(row.why_choose_us || '[]'),
    allow_expired_override_global: Boolean(row.allow_expired_override_global),
    whatsapp_api_enabled: Boolean(row.whatsapp_api_enabled),
  };
}

function mapPlanRow(row) {
  return {
    ...row,
    features: JSON.parse(row.features || '[]'),
    is_popular: Boolean(row.is_popular),
    is_active: Boolean(row.is_active),
  };
}

function mapProgramRow(row) {
  return {
    ...row,
    highlights: JSON.parse(row.highlights || '[]'),
  };
}

function mapMemberRow(row) {
  return {
    ...row,
    allow_attendance_override: Boolean(row.allow_attendance_override),
    is_demo: Boolean(row.is_demo),
  };
}

function mapTrainerRow(row) {
  return {
    ...row,
    is_active: Boolean(row.is_active),
    is_demo: Boolean(row.is_demo),
  };
}

function mapWorkoutRow(row) {
  return {
    ...row,
    weekly_schedule: JSON.parse(row.weekly_schedule || '[]'),
    is_demo: Boolean(row.is_demo),
  };
}

function mapDietRow(row) {
  return {
    ...row,
    meals: JSON.parse(row.meals || '[]'),
    is_demo: Boolean(row.is_demo),
  };
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 5_000_000) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

function getAuthSession(req, db) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const claims = verifyToken(token);
  if (!claims || !claims.userId) return null;
  const user = db
    .prepare('SELECT id, email, phone, full_name, role, avatar_url, is_active, created_at FROM users WHERE id = ? AND is_active = 1')
    .get(claims.userId);
  if (!user) return null;

  const memberRow = db.prepare('SELECT id FROM members WHERE user_id = ?').get(user.id);
  const trainerRow = db.prepare('SELECT id FROM trainers WHERE user_id = ?').get(user.id);
  const recRow = db.prepare('SELECT id FROM receptionists WHERE user_id = ?').get(user.id);

  return {
    token,
    user: { ...user, is_active: Boolean(user.is_active) },
    memberProfileId: memberRow?.id || null,
    trainerProfileId: trainerRow?.id || null,
    receptionistProfileId: recRow?.id || null,
  };
}

export async function handleApiRequest(req, res) {
  const urlObj = new URL(req.url, 'http://localhost');
  const pathname = urlObj.pathname;
  const method = req.method || 'GET';

  if (!pathname.startsWith('/api/')) return false;

  const db = getDb();

  try {
    // ------------------------------------------------------------------
    // PUBLIC WEBSITE BOOTSTRAP
    // ------------------------------------------------------------------
    if (method === 'GET' && pathname === '/api/public/bootstrap') {
      const gymSettings = mapSettingsRow(db.prepare('SELECT * FROM gym_settings WHERE id = ?').get('default'));
      const membershipPlans = db.prepare('SELECT * FROM membership_plans ORDER BY sort_order ASC').all().map(mapPlanRow);
      const trainers = db
        .prepare('SELECT id, name, photo_url, qualification, experience_years, specialization, bio, is_active, is_demo, sort_order FROM trainers WHERE is_active = 1 ORDER BY sort_order ASC')
        .all()
        .map(mapTrainerRow);
      const fitnessPrograms = db.prepare('SELECT * FROM fitness_programs ORDER BY sort_order ASC').all().map(mapProgramRow);
      const transformationStories = db
        .prepare('SELECT * FROM transformation_stories ORDER BY sort_order ASC')
        .all()
        .map((r) => ({ ...r, is_demo: Boolean(r.is_demo) }));
      const galleryItems = db.prepare('SELECT * FROM gallery_items ORDER BY sort_order ASC').all();
      const testimonials = db
        .prepare('SELECT * FROM testimonials ORDER BY sort_order ASC')
        .all()
        .map((r) => ({ ...r, is_demo: Boolean(r.is_demo) }));

      return sendJson(res, 200, {
        gymSettings,
        membershipPlans,
        trainers,
        fitnessPrograms,
        transformationStories,
        galleryItems,
        testimonials,
      });
    }

    // ------------------------------------------------------------------
    // PUBLIC CONTACT INQUIRY
    // ------------------------------------------------------------------
    if (method === 'POST' && pathname === '/api/public/contact') {
      const body = await parseBody(req);
      const { name, phone, email, interest, message } = body;
      if (!name || !phone || !message) {
        return sendJson(res, 400, { error: 'Name, phone, and message are required.' });
      }
      const id = `inq-${crypto.randomUUID().slice(0, 8)}`;
      const createdAt = new Date().toISOString();
      db.prepare(`
        INSERT INTO contact_inquiries (id, name, phone, email, interest, message, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 'new', ?)
      `).run(id, String(name).trim(), String(phone).trim(), String(email || '').trim(), String(interest || 'General Membership'), String(message).trim(), createdAt);

      return sendJson(res, 201, { id, status: 'new', created_at: createdAt });
    }

    // ------------------------------------------------------------------
    // PUBLIC ONLINE JOINING (SCREEN 2 & SECTION 11)
    // ------------------------------------------------------------------
    if (method === 'POST' && pathname === '/api/public/join') {
      const body = await parseBody(req);
      const {
        full_name,
        phone,
        email,
        age,
        gender,
        address,
        fitness_goal,
        plan_id,
        duration_months = 1,
        joining_date,
        payment_method = 'UPI',
        payment_status = 'completed',
        password,
      } = body;

      if (!full_name || !phone || !email || !plan_id) {
        return sendJson(res, 400, { error: 'Full name, phone, email, and membership plan are required.' });
      }

      const plan = db.prepare('SELECT * FROM membership_plans WHERE id = ? AND is_active = 1').get(plan_id);
      if (!plan) {
        return sendJson(res, 400, { error: 'Invalid or inactive membership plan selected.' });
      }

      const cleanEmail = String(email).trim().toLowerCase();
      const dur = Math.max(1, Number(duration_months) || 1);
      const joinDate = (joining_date || toLocalDateStr()).slice(0, 10);
      const expiryDate = addMonthsStr(joinDate, dur);
      const amount = plan.price_monthly * dur;

      const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM members').get();
      let seq = (countRow?.cnt || 0) + 1;
      let memberCode = `IFF-${new Date().getFullYear()}-${String(seq).padStart(4, '0')}`;
      while (db.prepare('SELECT id FROM members WHERE member_code = ?').get(memberCode)) {
        seq++;
        memberCode = `IFF-${new Date().getFullYear()}-${String(seq).padStart(4, '0')}`;
      }

      const memberId = `mem-${crypto.randomUUID().slice(0, 8)}`;
      const qrToken = `QR-${memberCode}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      const nowIso = new Date().toISOString();

      let userId = null;
      const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
      if (!existingUser) {
        userId = `usr-${crypto.randomUUID().slice(0, 8)}`;
        const pwd = password && String(password).length >= 6 ? String(password) : 'IronForce@2026';
        db.prepare(`
          INSERT INTO users (id, email, phone, full_name, role, password_hash, is_active, created_at)
          VALUES (?, ?, ?, ?, 'member', ?, 1, ?)
        `).run(userId, cleanEmail, String(phone).trim(), String(full_name).trim(), hashPassword(pwd), nowIso);
      } else {
        userId = existingUser.id;
      }

      const memberStatus = payment_status === 'completed' ? 'active' : 'pending';
      const memberPayStatus = payment_status === 'completed' ? 'paid' : 'pending';

      db.prepare(`
        INSERT INTO members (
          id, user_id, member_code, qr_token, full_name, phone, email, age, gender, address,
          fitness_goal, plan_id, trainer_id, joining_date, expiry_date, status, payment_status,
          allow_attendance_override, emergency_contact, is_demo, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, 0, '', 0, ?)
      `).run(
        memberId,
        userId,
        memberCode,
        qrToken,
        String(full_name).trim(),
        String(phone).trim(),
        cleanEmail,
        Number(age) || 25,
        gender || 'Male',
        String(address || 'Kanpur, Uttar Pradesh').trim(),
        String(fitness_goal || 'General Fitness & Strength').trim(),
        plan.id,
        joinDate,
        expiryDate,
        memberStatus,
        memberPayStatus,
        nowIso,
      );

      const paymentId = `pay-${crypto.randomUUID().slice(0, 8)}`;
      const receiptNumber = `RCP-${new Date().getFullYear()}-${String(Math.floor(10000 + Math.random() * 89999))}`;
      db.prepare(`
        INSERT INTO payments (
          id, receipt_number, member_id, plan_id, amount, payment_method, payment_date,
          duration_months, payment_type, payment_status, previous_expiry_date, new_expiry_date,
          recorded_by_user_id, recorded_by_name, notes, is_demo, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new_joining', ?, NULL, ?, NULL, 'Online Joining Portal', 'Online member registration', 0, ?)
      `).run(
        paymentId,
        receiptNumber,
        memberId,
        plan.id,
        amount,
        payment_method,
        joinDate,
        dur,
        payment_status === 'completed' ? 'completed' : 'pending',
        expiryDate,
        nowIso,
      );

      const createdMember = db
        .prepare(`
          SELECT m.*, p.name AS plan_name, p.price_monthly AS plan_price
          FROM members m
          JOIN membership_plans p ON p.id = m.plan_id
          WHERE m.id = ?
        `)
        .get(memberId);

      const createdPayment = db
        .prepare(`
          SELECT py.*, m.member_code, m.full_name AS member_name, m.phone AS member_phone, p.name AS plan_name
          FROM payments py
          JOIN members m ON m.id = py.member_id
          JOIN membership_plans p ON p.id = py.plan_id
          WHERE py.id = ?
        `)
        .get(paymentId);

      return sendJson(res, 201, {
        member: mapMemberRow(createdMember),
        payment: { ...createdPayment, is_demo: Boolean(createdPayment.is_demo) },
        defaultPasswordNote: password ? 'Use the password you chose' : 'IronForce@2026',
      });
    }

    // ------------------------------------------------------------------
    // AUTHENTICATION (SCREEN 1)
    // ------------------------------------------------------------------
    if (method === 'POST' && pathname === '/api/auth/login') {
      const body = await parseBody(req);
      const identifier = String(body.identifier || '').trim();
      const password = String(body.password || '');

      if (!identifier || !password) {
        return sendJson(res, 400, { error: 'Email/phone and password are required.' });
      }

      const lowerEmail = identifier.toLowerCase();
      const phoneDigits = normalizePhoneDigits(identifier);

      let user = db.prepare('SELECT * FROM users WHERE lower(email) = ? AND is_active = 1').get(lowerEmail);
      if (!user && phoneDigits.length === 10) {
        const allActive = db.prepare('SELECT * FROM users WHERE is_active = 1').all();
        user = allActive.find((u) => normalizePhoneDigits(u.phone) === phoneDigits);
      }

      if (!user || !verifyPassword(password, user.password_hash)) {
        return sendJson(res, 401, { error: 'Invalid credentials. Check your email/phone and password.' });
      }

      const memberRow = db.prepare('SELECT id FROM members WHERE user_id = ?').get(user.id);
      const trainerRow = db.prepare('SELECT id FROM trainers WHERE user_id = ?').get(user.id);
      const recRow = db.prepare('SELECT id FROM receptionists WHERE user_id = ?').get(user.id);

      const token = signToken({ userId: user.id, role: user.role });

      return sendJson(res, 200, {
        token,
        user: {
          id: user.id,
          email: user.email,
          phone: user.phone,
          full_name: user.full_name,
          role: user.role,
          avatar_url: user.avatar_url,
          is_active: Boolean(user.is_active),
          created_at: user.created_at,
        },
        memberProfileId: memberRow?.id || null,
        trainerProfileId: trainerRow?.id || null,
        receptionistProfileId: recRow?.id || null,
      });
    }

    if (method === 'POST' && pathname === '/api/auth/forgot-password') {
      const body = await parseBody(req);
      const identifier = String(body.identifier || '').trim().toLowerCase();
      const user = db.prepare('SELECT id, email, full_name FROM users WHERE lower(email) = ?').get(identifier);
      // Always respond safely without leaking sensitive data
      return sendJson(res, 200, {
        found: Boolean(user),
        message: user
          ? `Password reset verification link prepared for ${user.email}. In local dev mode, contact the Owner Desk or use your configured credentials.`
          : 'If an account matches that email, a password reset instruction has been logged.',
      });
    }

    // ------------------------------------------------------------------
    // AUTHENTICATED ROUTES BELOW
    // ------------------------------------------------------------------
    const session = getAuthSession(req, db);
    if (!session) {
      return sendJson(res, 401, { error: 'Authentication required. Please log in.' });
    }

    if (method === 'GET' && pathname === '/api/auth/me') {
      return sendJson(res, 200, session);
    }

    // ------------------------------------------------------------------
    // DASHBOARD BOOTSTRAP (ROLE-FILTERED RBAC)
    // ------------------------------------------------------------------
    if (method === 'GET' && pathname === '/api/dashboard/bootstrap') {
      const role = session.user.role;
      const { trainerProfileId, memberProfileId } = session;
      const gymSettings = mapSettingsRow(db.prepare('SELECT * FROM gym_settings WHERE id = ?').get('default'));
      const membershipPlans = db.prepare('SELECT * FROM membership_plans ORDER BY sort_order ASC').all().map(mapPlanRow);
      const trainers = db.prepare('SELECT * FROM trainers ORDER BY sort_order ASC').all().map(mapTrainerRow);

      let members = [];
      let attendance = [];
      let payments = [];
      let workoutPlans = [];
      let dietPlans = [];
      let receptionists = [];
      let renewalRecords = [];
      let inactiveFollowups = [];
      let inquiries = [];
      let fitnessPrograms = [];
      let transformationStories = [];
      let galleryItems = [];
      let testimonials = [];

      const memberQueryBase = `
        SELECT m.*, p.name AS plan_name, p.price_monthly AS plan_price, t.name AS trainer_name
        FROM members m
        JOIN membership_plans p ON p.id = m.plan_id
        LEFT JOIN trainers t ON t.id = m.trainer_id
      `;

      const attendanceQueryBase = `
        SELECT a.*, m.member_code, m.full_name AS member_name
        FROM attendance a
        JOIN members m ON m.id = a.member_id
      `;

      const paymentQueryBase = `
        SELECT py.*, m.member_code, m.full_name AS member_name, m.phone AS member_phone, p.name AS plan_name
        FROM payments py
        JOIN members m ON m.id = py.member_id
        JOIN membership_plans p ON p.id = py.plan_id
      `;

      if (role === 'owner') {
        members = db.prepare(`${memberQueryBase} ORDER BY m.created_at DESC`).all().map(mapMemberRow);
        attendance = db.prepare(`${attendanceQueryBase} ORDER BY a.check_in_at DESC`).all().map((r) => ({ ...r, override_used: Boolean(r.override_used), is_demo: Boolean(r.is_demo) }));
        payments = db.prepare(`${paymentQueryBase} ORDER BY py.payment_date DESC, py.created_at DESC`).all().map((r) => ({ ...r, is_demo: Boolean(r.is_demo) }));
        workoutPlans = db.prepare(`SELECT w.*, m.full_name AS member_name, t.name AS trainer_name FROM workout_plans w JOIN members m ON m.id = w.member_id JOIN trainers t ON t.id = w.trainer_id ORDER BY w.updated_at DESC`).all().map(mapWorkoutRow);
        dietPlans = db.prepare(`SELECT d.*, m.full_name AS member_name, t.name AS trainer_name FROM diet_plans d JOIN members m ON m.id = d.member_id JOIN trainers t ON t.id = d.trainer_id ORDER BY d.updated_at DESC`).all().map(mapDietRow);
        receptionists = db.prepare('SELECT * FROM receptionists ORDER BY created_at DESC').all().map((r) => ({ ...r, is_active: Boolean(r.is_active), is_demo: Boolean(r.is_demo) }));
        renewalRecords = db.prepare('SELECT * FROM renewal_records').all();
        inactiveFollowups = db.prepare('SELECT * FROM inactive_followups').all();
        inquiries = db.prepare('SELECT * FROM contact_inquiries ORDER BY created_at DESC').all();
        fitnessPrograms = db.prepare('SELECT * FROM fitness_programs ORDER BY sort_order ASC').all().map(mapProgramRow);
        transformationStories = db.prepare('SELECT * FROM transformation_stories ORDER BY sort_order ASC').all().map((r) => ({ ...r, is_demo: Boolean(r.is_demo) }));
        galleryItems = db.prepare('SELECT * FROM gallery_items ORDER BY sort_order ASC').all();
        testimonials = db.prepare('SELECT * FROM testimonials ORDER BY sort_order ASC').all().map((r) => ({ ...r, is_demo: Boolean(r.is_demo) }));
      } else if (role === 'receptionist') {
        members = db.prepare(`${memberQueryBase} ORDER BY m.created_at DESC`).all().map(mapMemberRow);
        attendance = db.prepare(`${attendanceQueryBase} ORDER BY a.check_in_at DESC`).all().map((r) => ({ ...r, override_used: Boolean(r.override_used), is_demo: Boolean(r.is_demo) }));
        payments = db.prepare(`${paymentQueryBase} ORDER BY py.payment_date DESC, py.created_at DESC`).all().map((r) => ({ ...r, is_demo: Boolean(r.is_demo) }));
        renewalRecords = db.prepare('SELECT * FROM renewal_records').all();
        inquiries = db.prepare('SELECT * FROM contact_inquiries ORDER BY created_at DESC').all();
      } else if (role === 'trainer') {
        members = db.prepare(`${memberQueryBase} WHERE m.trainer_id = ? ORDER BY m.full_name ASC`).all(trainerProfileId).map(mapMemberRow);
        attendance = db.prepare(`${attendanceQueryBase} WHERE m.trainer_id = ? ORDER BY a.check_in_at DESC`).all(trainerProfileId).map((r) => ({ ...r, override_used: Boolean(r.override_used), is_demo: Boolean(r.is_demo) }));
        workoutPlans = db.prepare(`SELECT w.*, m.full_name AS member_name, t.name AS trainer_name FROM workout_plans w JOIN members m ON m.id = w.member_id JOIN trainers t ON t.id = w.trainer_id WHERE w.trainer_id = ?`).all(trainerProfileId).map(mapWorkoutRow);
        dietPlans = db.prepare(`SELECT d.*, m.full_name AS member_name, t.name AS trainer_name FROM diet_plans d JOIN members m ON m.id = d.member_id JOIN trainers t ON t.id = d.trainer_id WHERE d.trainer_id = ?`).all(trainerProfileId).map(mapDietRow);
      } else if (role === 'member') {
        members = db.prepare(`${memberQueryBase} WHERE m.id = ?`).all(memberProfileId).map(mapMemberRow);
        attendance = db.prepare(`${attendanceQueryBase} WHERE a.member_id = ? ORDER BY a.check_in_at DESC`).all(memberProfileId).map((r) => ({ ...r, override_used: Boolean(r.override_used), is_demo: Boolean(r.is_demo) }));
        payments = db.prepare(`${paymentQueryBase} WHERE py.member_id = ? ORDER BY py.payment_date DESC`).all(memberProfileId).map((r) => ({ ...r, is_demo: Boolean(r.is_demo) }));
        workoutPlans = db.prepare(`SELECT w.*, m.full_name AS member_name, t.name AS trainer_name FROM workout_plans w JOIN members m ON m.id = w.member_id JOIN trainers t ON t.id = w.trainer_id WHERE w.member_id = ?`).all(memberProfileId).map(mapWorkoutRow);
        dietPlans = db.prepare(`SELECT d.*, m.full_name AS member_name, t.name AS trainer_name FROM diet_plans d JOIN members m ON m.id = d.member_id JOIN trainers t ON t.id = d.trainer_id WHERE d.member_id = ?`).all(memberProfileId).map(mapDietRow);
      }

      return sendJson(res, 200, {
        gymSettings,
        membershipPlans,
        trainers,
        receptionists,
        members,
        attendance,
        payments,
        workoutPlans,
        dietPlans,
        renewalRecords,
        inactiveFollowups,
        inquiries,
        fitnessPrograms,
        transformationStories,
        galleryItems,
        testimonials,
      });
    }

    // ------------------------------------------------------------------
    // ATTENDANCE CHECK-IN (SCREEN 3 & SCREEN 5)
    // ------------------------------------------------------------------
    if (method === 'POST' && pathname === '/api/attendance/checkin') {
      if (session.user.role === 'trainer') {
        return sendJson(res, 403, { error: 'Trainers cannot record desk or member check-ins.' });
      }
      const body = await parseBody(req);
      const { qr_payload, member_id, method: checkinMethod = 'qr', override_requested = false, notes = '' } = body;

      if (checkinMethod === 'manual' && !['owner', 'receptionist'].includes(session.user.role)) {
        return sendJson(res, 403, { error: 'Only Owner or Receptionist can enter manual attendance.' });
      }

      let targetMember = null;
      if (member_id) {
        targetMember = db.prepare('SELECT * FROM members WHERE id = ?').get(member_id);
      } else if (qr_payload) {
        const raw = String(qr_payload).trim();
        const extractedCode = raw.startsWith('IRONFORCE:MEMBER:') ? raw.split(':')[2] : raw;
        targetMember = db
          .prepare('SELECT * FROM members WHERE member_code = ? OR qr_token = ? OR id = ?')
          .get(extractedCode, raw, raw);
      }

      if (!targetMember) {
        return sendJson(res, 404, { error: 'Member QR code or Member ID not recognized.' });
      }

      if (session.user.role === 'member' && targetMember.id !== session.memberProfileId) {
        return sendJson(res, 403, { error: 'Members can only check in using their own Membership QR pass.' });
      }

      const settings = db.prepare('SELECT * FROM gym_settings WHERE id = ?').get('default');
      const today = toLocalDateStr();
      const isMembershipValid = targetMember.expiry_date >= today && targetMember.status === 'active';
      const canOverride =
        Boolean(settings?.allow_expired_override_global) ||
        Boolean(targetMember.allow_attendance_override) ||
        (Boolean(override_requested) && session.user.role === 'owner');

      if (!isMembershipValid && !canOverride) {
        return sendJson(res, 403, {
          error: `Check-in denied: ${targetMember.full_name}'s membership is ${targetMember.status.toUpperCase()} (expired ${targetMember.expiry_date}). Owner override or fee renewal required.`,
        });
      }

      const cooldownMins = Number(settings?.attendance_cooldown_minutes ?? 120);
      const latest = db
        .prepare('SELECT check_in_at FROM attendance WHERE member_id = ? ORDER BY check_in_at DESC LIMIT 1')
        .get(targetMember.id);

      if (latest && cooldownMins > 0) {
        const diffMins = (Date.now() - new Date(latest.check_in_at).getTime()) / (1000 * 60);
        if (diffMins < cooldownMins) {
          const remaining = Math.ceil(cooldownMins - diffMins);
          return sendJson(res, 409, {
            error: `Duplicate check-in blocked: ${targetMember.full_name} already checked in recently. Try again in ${remaining} min.`,
          });
        }
      }

      const attId = `att-${crypto.randomUUID().slice(0, 8)}`;
      const nowIso = new Date().toISOString();
      const overrideUsed = !isMembershipValid && canOverride ? 1 : 0;

      db.prepare(`
        INSERT INTO attendance (
          id, member_id, membership_status_at_checkin, check_in_at, check_in_date,
          method, verified_by_user_id, verified_by_name, override_used, notes, is_demo
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
      `).run(
        attId,
        targetMember.id,
        targetMember.status,
        nowIso,
        today,
        checkinMethod === 'manual' ? 'manual' : 'qr',
        session.user.id,
        session.user.full_name,
        overrideUsed,
        notes || (overrideUsed ? 'Owner restriction override' : checkinMethod === 'manual' ? 'Desk manual entry' : 'Verified QR Pass'),
      );

      // Auto-mark inactive followup as recovered when a returning member checks in
      db.prepare(`
        UPDATE inactive_followups
        SET recovery_status = 'recovered', updated_at = ?
        WHERE member_id = ? AND recovery_status IN ('uncontacted', 'contacted')
      `).run(nowIso, targetMember.id);

      const created = db
        .prepare(`
          SELECT a.*, m.member_code, m.full_name AS member_name
          FROM attendance a
          JOIN members m ON m.id = a.member_id
          WHERE a.id = ?
        `)
        .get(attId);

      return sendJson(res, 201, {
        record: { ...created, override_used: Boolean(created.override_used), is_demo: Boolean(created.is_demo) },
        member: mapMemberRow(targetMember),
      });
    }

    // ------------------------------------------------------------------
    // FEE ENTRY & RENEWAL PAYMENT (SCREEN 6 & SCREEN 7) - APPEND ONLY
    // ------------------------------------------------------------------
    if (method === 'POST' && pathname === '/api/payments') {
      if (!['owner', 'receptionist'].includes(session.user.role)) {
        return sendJson(res, 403, { error: 'Only Owner or Receptionist can record fee payments.' });
      }
      const body = await parseBody(req);
      const {
        member_id,
        plan_id,
        amount,
        payment_method,
        payment_date,
        duration_months = 1,
        payment_type = 'renewal',
        payment_status = 'completed',
        notes = '',
      } = body;

      const member = db.prepare('SELECT * FROM members WHERE id = ?').get(member_id);
      if (!member) return sendJson(res, 404, { error: 'Member not found.' });

      const plan = db.prepare('SELECT * FROM membership_plans WHERE id = ?').get(plan_id || member.plan_id);
      if (!plan) return sendJson(res, 404, { error: 'Membership plan not found.' });

      const pDate = String(payment_date || toLocalDateStr()).slice(0, 10);
      const dur = Math.max(1, Number(duration_months) || 1);
      const baseDate = member.expiry_date >= pDate ? member.expiry_date : pDate;
      const newExpiry = addMonthsStr(baseDate, dur);
      const payId = `pay-${crypto.randomUUID().slice(0, 8)}`;
      const receiptNo = `RCP-${new Date().getFullYear()}-${String(Math.floor(10000 + Math.random() * 89999))}`;
      const nowIso = new Date().toISOString();

      db.exec('BEGIN TRANSACTION;');
      try {
        db.prepare(`
          INSERT INTO payments (
            id, receipt_number, member_id, plan_id, amount, payment_method, payment_date,
            duration_months, payment_type, payment_status, previous_expiry_date, new_expiry_date,
            recorded_by_user_id, recorded_by_name, notes, is_demo, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
        `).run(
          payId,
          receiptNo,
          member.id,
          plan.id,
          Number(amount),
          payment_method || 'UPI',
          pDate,
          dur,
          payment_type,
          payment_status,
          member.expiry_date,
          newExpiry,
          session.user.id,
          session.user.full_name,
          notes,
          nowIso,
        );

        if (payment_status === 'completed') {
          db.prepare(`
            UPDATE members SET plan_id = ?, expiry_date = ?, status = 'active', payment_status = 'paid'
            WHERE id = ?
          `).run(plan.id, newExpiry, member.id);

          db.prepare(`
            INSERT INTO renewal_records (member_id, renewal_status, updated_at)
            VALUES (?, 'renewed', ?)
            ON CONFLICT(member_id) DO UPDATE SET renewal_status = 'renewed', updated_at = excluded.updated_at
          `).run(member.id, nowIso);
        }
        db.exec('COMMIT;');
      } catch (err) {
        db.exec('ROLLBACK;');
        throw err;
      }

      const paymentRow = db
        .prepare(`
          SELECT py.*, m.member_code, m.full_name AS member_name, m.phone AS member_phone, p.name AS plan_name
          FROM payments py
          JOIN members m ON m.id = py.member_id
          JOIN membership_plans p ON p.id = py.plan_id
          WHERE py.id = ?
        `)
        .get(payId);

      return sendJson(res, 201, {
        payment: { ...paymentRow, is_demo: Boolean(paymentRow.is_demo) },
        new_expiry_date: newExpiry,
      });
    }

    // ------------------------------------------------------------------
    // RENEWAL REMINDER TRACKING & HONEST WHATSAPP API CHECK (SCREEN 7)
    // ------------------------------------------------------------------
    if (method === 'POST' && pathname === '/api/renewals/remind') {
      if (!['owner', 'receptionist'].includes(session.user.role)) {
        return sendJson(res, 403, { error: 'Forbidden' });
      }
      const body = await parseBody(req);
      const { member_id, channel = 'whatsapp_web', message = '', notes = '' } = body;
      const nowIso = new Date().toISOString();

      if (channel === 'whatsapp_api') {
        const settings = db.prepare('SELECT * FROM gym_settings WHERE id = ?').get('default');
        if (!settings?.whatsapp_api_enabled || !settings?.whatsapp_api_endpoint) {
          return sendJson(res, 400, {
            sent: false,
            error: 'WhatsApp Business API is not configured in Owner Settings. Use "Open WhatsApp Web" to send the reminder manually.',
          });
        }
        // Only send if configured endpoint responds 2xx
        const member = db.prepare('SELECT phone, full_name FROM members WHERE id = ?').get(member_id);
        try {
          const resp = await fetch(settings.whatsapp_api_endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              phoneNumberId: settings.whatsapp_phone_number_id,
              to: member?.phone,
              message,
            }),
          });
          if (!resp.ok) {
            return sendJson(res, 502, {
              sent: false,
              error: `WhatsApp API returned HTTP ${resp.status}. Message was NOT sent.`,
            });
          }
        } catch (err) {
          return sendJson(res, 502, {
            sent: false,
            error: `WhatsApp API request failed (${err.message}). Message was NOT sent.`,
          });
        }
      }

      db.prepare(`
        INSERT INTO renewal_records (member_id, renewal_status, last_reminded_at, reminder_channel, notes, updated_at)
        VALUES (?, 'reminded', ?, ?, ?, ?)
        ON CONFLICT(member_id) DO UPDATE SET
          renewal_status = 'reminded',
          last_reminded_at = excluded.last_reminded_at,
          reminder_channel = excluded.reminder_channel,
          notes = COALESCE(NULLIF(excluded.notes, ''), renewal_records.notes),
          updated_at = excluded.updated_at
      `).run(member_id, nowIso, channel, notes, nowIso);

      return sendJson(res, 200, { sent: channel === 'whatsapp_api', recorded: true, last_reminded_at: nowIso });
    }

    // ------------------------------------------------------------------
    // TRAINER PANEL: WORKOUT & DIET PLANS (SCREEN 8 & SCREEN 9)
    // ------------------------------------------------------------------
    if (method === 'PUT' && pathname === '/api/trainer/workout-plan') {
      if (!['owner', 'trainer'].includes(session.user.role)) {
        return sendJson(res, 403, { error: 'Members and receptionists cannot modify trainer-assigned workout plans.' });
      }
      const body = await parseBody(req);
      const { id, member_id, title, category, fitness_goal, progress_notes, progress_percent, weekly_schedule } = body;
      const member = db.prepare('SELECT * FROM members WHERE id = ?').get(member_id);
      if (!member) return sendJson(res, 404, { error: 'Member not found.' });

      if (session.user.role === 'trainer' && member.trainer_id !== session.trainerProfileId) {
        return sendJson(res, 403, { error: 'Trainers can only modify plans for their own assigned members.' });
      }

      const trainerId = session.user.role === 'trainer' ? session.trainerProfileId : (member.trainer_id || 'trn-1');
      const nowIso = new Date().toISOString();
      const existing = id
        ? db.prepare('SELECT id FROM workout_plans WHERE id = ?').get(id)
        : db.prepare('SELECT id FROM workout_plans WHERE member_id = ?').get(member_id);

      const planId = existing?.id || `wp-${crypto.randomUUID().slice(0, 8)}`;
      if (existing) {
        db.prepare(`
          UPDATE workout_plans
          SET trainer_id = ?, title = ?, category = ?, fitness_goal = ?, progress_notes = ?, progress_percent = ?, weekly_schedule = ?, updated_at = ?
          WHERE id = ?
        `).run(trainerId, title, category, fitness_goal, progress_notes || '', Number(progress_percent) || 0, JSON.stringify(weekly_schedule || []), nowIso, planId);
      } else {
        db.prepare(`
          INSERT INTO workout_plans (id, member_id, trainer_id, title, category, fitness_goal, progress_notes, progress_percent, weekly_schedule, is_demo, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
        `).run(planId, member_id, trainerId, title, category, fitness_goal, progress_notes || '', Number(progress_percent) || 0, JSON.stringify(weekly_schedule || []), nowIso);
      }

      const saved = db.prepare('SELECT w.*, m.full_name AS member_name, t.name AS trainer_name FROM workout_plans w JOIN members m ON m.id = w.member_id JOIN trainers t ON t.id = w.trainer_id WHERE w.id = ?').get(planId);
      return sendJson(res, 200, { workoutPlan: mapWorkoutRow(saved) });
    }

    if (method === 'PUT' && pathname === '/api/trainer/diet-plan') {
      if (!['owner', 'trainer'].includes(session.user.role)) {
        return sendJson(res, 403, { error: 'Members and receptionists cannot modify trainer-assigned diet plans.' });
      }
      const body = await parseBody(req);
      const { id, member_id, title, daily_water_liters, nutrition_notes, meals } = body;
      const member = db.prepare('SELECT * FROM members WHERE id = ?').get(member_id);
      if (!member) return sendJson(res, 404, { error: 'Member not found.' });

      if (session.user.role === 'trainer' && member.trainer_id !== session.trainerProfileId) {
        return sendJson(res, 403, { error: 'Trainers can only manage diet plans for their own assigned members.' });
      }

      const trainerId = session.user.role === 'trainer' ? session.trainerProfileId : (member.trainer_id || 'trn-1');
      const nowIso = new Date().toISOString();
      const existing = id
        ? db.prepare('SELECT id FROM diet_plans WHERE id = ?').get(id)
        : db.prepare('SELECT id FROM diet_plans WHERE member_id = ?').get(member_id);

      const planId = existing?.id || `dp-${crypto.randomUUID().slice(0, 8)}`;
      if (existing) {
        db.prepare(`
          UPDATE diet_plans
          SET trainer_id = ?, title = ?, daily_water_liters = ?, nutrition_notes = ?, meals = ?, updated_at = ?
          WHERE id = ?
        `).run(trainerId, title, Number(daily_water_liters) || 4.0, nutrition_notes || '', JSON.stringify(meals || []), nowIso, planId);
      } else {
        db.prepare(`
          INSERT INTO diet_plans (id, member_id, trainer_id, title, daily_water_liters, nutrition_notes, meals, is_demo, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
        `).run(planId, member_id, trainerId, title, Number(daily_water_liters) || 4.0, nutrition_notes || '', JSON.stringify(meals || []), nowIso);
      }

      const saved = db.prepare('SELECT d.*, m.full_name AS member_name, t.name AS trainer_name FROM diet_plans d JOIN members m ON m.id = d.member_id JOIN trainers t ON t.id = d.trainer_id WHERE d.id = ?').get(planId);
      return sendJson(res, 200, { dietPlan: mapDietRow(saved) });
    }

    // ------------------------------------------------------------------
    // OWNER: MISSING MEMBERS FOLLOWUP (SCREEN 11)
    // ------------------------------------------------------------------
    if (method === 'PUT' && pathname === '/api/owner/missing-followup') {
      if (!['owner', 'receptionist'].includes(session.user.role)) {
        return sendJson(res, 403, { error: 'Forbidden' });
      }
      const body = await parseBody(req);
      const { member_id, recovery_status, notes = '' } = body;
      const nowIso = new Date().toISOString();
      const contactedAt = recovery_status === 'contacted' ? nowIso : null;

      db.prepare(`
        INSERT INTO inactive_followups (id, member_id, recovery_status, contacted_at, notes, updated_by, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(member_id) DO UPDATE SET
          recovery_status = excluded.recovery_status,
          contacted_at = COALESCE(excluded.contacted_at, inactive_followups.contacted_at),
          notes = excluded.notes,
          updated_by = excluded.updated_by,
          updated_at = excluded.updated_at
      `).run(`inf-${crypto.randomUUID().slice(0, 8)}`, member_id, recovery_status, contactedAt, notes, session.user.id, nowIso);

      const saved = db.prepare('SELECT * FROM inactive_followups WHERE member_id = ?').get(member_id);
      return sendJson(res, 200, { followup: saved });
    }

    // ------------------------------------------------------------------
    // OWNER MANAGEMENT SETTINGS & WEBSITE CMS (SECTION 23)
    // ------------------------------------------------------------------
    if (!['owner'].includes(session.user.role)) {
      return sendJson(res, 403, { error: 'Owner authorization required for this action.' });
    }

    if (method === 'PUT' && pathname === '/api/owner/settings') {
      const b = await parseBody(req);
      const nowIso = new Date().toISOString();
      db.prepare(`
        UPDATE gym_settings SET
          gym_name = ?, tagline = ?, business_category = ?, location = ?, full_address = ?,
          phone = ?, email = ?, mon_sat_hours = ?, sunday_hours = ?, instagram_handle = ?,
          whatsapp_number = ?, owner_name = ?, owner_bio = ?, hero_headline = ?, hero_subheadline = ?,
          about_intro = ?, mission = ?, vision = ?, why_choose_us = ?,
          stats_happy_members = ?, stats_expert_trainers = ?, stats_equipment_categories = ?, stats_years_experience = ?,
          attendance_cooldown_minutes = ?, allow_expired_override_global = ?,
          whatsapp_renewal_template = ?, whatsapp_missing_template = ?,
          whatsapp_api_enabled = ?, whatsapp_api_endpoint = ?, whatsapp_phone_number_id = ?,
          updated_at = ?
        WHERE id = 'default'
      `).run(
        b.gym_name, b.tagline, b.business_category, b.location, b.full_address,
        b.phone, b.email, b.mon_sat_hours, b.sunday_hours, b.instagram_handle,
        b.whatsapp_number, b.owner_name, b.owner_bio, b.hero_headline, b.hero_subheadline,
        b.about_intro, b.mission, b.vision, JSON.stringify(b.why_choose_us || []),
        b.stats_happy_members, b.stats_expert_trainers, b.stats_equipment_categories, b.stats_years_experience,
        Number(b.attendance_cooldown_minutes ?? 120), b.allow_expired_override_global ? 1 : 0,
        b.whatsapp_renewal_template, b.whatsapp_missing_template,
        b.whatsapp_api_enabled ? 1 : 0, b.whatsapp_api_endpoint || '', b.whatsapp_phone_number_id || '',
        nowIso,
      );
      return sendJson(res, 200, { gymSettings: mapSettingsRow(db.prepare('SELECT * FROM gym_settings WHERE id = ?').get('default')) });
    }

    if (method === 'PUT' && pathname.startsWith('/api/owner/members/')) {
      const memberId = pathname.split('/').pop();
      const b = await parseBody(req);
      db.prepare(`
        UPDATE members SET
          full_name = ?, phone = ?, email = ?, age = ?, gender = ?, address = ?,
          fitness_goal = ?, plan_id = ?, trainer_id = ?, status = ?, allow_attendance_override = ?
        WHERE id = ?
      `).run(
        b.full_name, b.phone, b.email, Number(b.age) || 25, b.gender, b.address,
        b.fitness_goal, b.plan_id, b.trainer_id || null, b.status, b.allow_attendance_override ? 1 : 0,
        memberId,
      );
      const updated = db.prepare(`
        SELECT m.*, p.name AS plan_name, p.price_monthly AS plan_price, t.name AS trainer_name
        FROM members m JOIN membership_plans p ON p.id = m.plan_id LEFT JOIN trainers t ON t.id = m.trainer_id
        WHERE m.id = ?
      `).get(memberId);
      return sendJson(res, 200, { member: mapMemberRow(updated) });
    }

    if (method === 'DELETE' && pathname.startsWith('/api/owner/members/')) {
      const memberId = pathname.split('/').pop();
      db.prepare('DELETE FROM members WHERE id = ?').run(memberId);
      return sendJson(res, 200, { deleted: true });
    }

    if (method === 'POST' && pathname === '/api/owner/trainers') {
      const b = await parseBody(req);
      const id = `trn-${crypto.randomUUID().slice(0, 8)}`;
      const userId = `usr-${crypto.randomUUID().slice(0, 8)}`;
      const nowIso = new Date().toISOString();
      db.prepare(`INSERT INTO users (id, email, phone, full_name, role, password_hash, is_active, created_at) VALUES (?, ?, ?, ?, 'trainer', ?, 1, ?)`)
        .run(userId, b.email.toLowerCase(), b.phone, b.name, hashPassword(b.password || 'IronForce@2026'), nowIso);
      db.prepare(`INSERT INTO trainers (id, user_id, name, email, phone, photo_url, qualification, experience_years, specialization, bio, is_active, is_demo, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, 99)`)
        .run(id, userId, b.name, b.email, b.phone, b.photo_url, b.qualification, Number(b.experience_years) || 2, b.specialization, b.bio);
      return sendJson(res, 201, { trainer: mapTrainerRow(db.prepare('SELECT * FROM trainers WHERE id = ?').get(id)) });
    }

    if (method === 'PUT' && pathname.startsWith('/api/owner/trainers/')) {
      const id = pathname.split('/').pop();
      const b = await parseBody(req);
      db.prepare(`UPDATE trainers SET name = ?, email = ?, phone = ?, photo_url = ?, qualification = ?, experience_years = ?, specialization = ?, bio = ?, is_active = ? WHERE id = ?`)
        .run(b.name, b.email, b.phone, b.photo_url, b.qualification, Number(b.experience_years) || 1, b.specialization, b.bio, b.is_active ? 1 : 0, id);
      return sendJson(res, 200, { trainer: mapTrainerRow(db.prepare('SELECT * FROM trainers WHERE id = ?').get(id)) });
    }

    if (method === 'POST' && pathname === '/api/owner/receptionists') {
      const b = await parseBody(req);
      const id = `rec-${crypto.randomUUID().slice(0, 8)}`;
      const userId = `usr-${crypto.randomUUID().slice(0, 8)}`;
      const nowIso = new Date().toISOString();
      db.prepare(`INSERT INTO users (id, email, phone, full_name, role, password_hash, is_active, created_at) VALUES (?, ?, ?, ?, 'receptionist', ?, 1, ?)`)
        .run(userId, b.email.toLowerCase(), b.phone, b.name, hashPassword(b.password || 'IronForce@2026'), nowIso);
      db.prepare(`INSERT INTO receptionists (id, user_id, name, email, phone, shift, is_active, is_demo, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, 0, ?)`)
        .run(id, userId, b.name, b.email, b.phone, b.shift, nowIso);
      const rec = db.prepare('SELECT * FROM receptionists WHERE id = ?').get(id);
      return sendJson(res, 201, { receptionist: { ...rec, is_active: Boolean(rec.is_active), is_demo: Boolean(rec.is_demo) } });
    }

    if (method === 'DELETE' && pathname.startsWith('/api/owner/receptionists/')) {
      const id = pathname.split('/').pop();
      db.prepare('DELETE FROM receptionists WHERE id = ?').run(id);
      return sendJson(res, 200, { deleted: true });
    }

    if (method === 'PUT' && pathname.startsWith('/api/owner/plans/')) {
      const id = pathname.split('/').pop();
      const b = await parseBody(req);
      db.prepare(`UPDATE membership_plans SET name = ?, price_monthly = ?, duration_months = ?, badge = ?, description = ?, features = ?, is_popular = ?, is_active = ? WHERE id = ?`)
        .run(b.name, Number(b.price_monthly), Number(b.duration_months) || 1, b.badge || '', b.description, JSON.stringify(b.features || []), b.is_popular ? 1 : 0, b.is_active ? 1 : 0, id);
      return sendJson(res, 200, { plan: mapPlanRow(db.prepare('SELECT * FROM membership_plans WHERE id = ?').get(id)) });
    }

    if (method === 'POST' && pathname === '/api/owner/transformations') {
      const b = await parseBody(req);
      const id = `trf-${crypto.randomUUID().slice(0, 8)}`;
      db.prepare(`INSERT INTO transformation_stories (id, member_name, achievement, duration, before_weight_kg, after_weight_kg, before_image_url, after_image_url, story, is_demo, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 99)`)
        .run(id, b.member_name, b.achievement, b.duration, b.before_weight_kg || '', b.after_weight_kg || '', b.before_image_url, b.after_image_url, b.story);
      const row = db.prepare('SELECT * FROM transformation_stories WHERE id = ?').get(id);
      return sendJson(res, 201, { transformation: { ...row, is_demo: Boolean(row.is_demo) } });
    }

    if (method === 'DELETE' && pathname.startsWith('/api/owner/transformations/')) {
      db.prepare('DELETE FROM transformation_stories WHERE id = ?').run(pathname.split('/').pop());
      return sendJson(res, 200, { deleted: true });
    }

    if (method === 'POST' && pathname === '/api/owner/gallery') {
      const b = await parseBody(req);
      const id = `gal-${crypto.randomUUID().slice(0, 8)}`;
      db.prepare(`INSERT INTO gallery_items (id, title, category, image_url, caption, sort_order) VALUES (?, ?, ?, ?, ?, 99)`)
        .run(id, b.title, b.category, b.image_url, b.caption || '');
      return sendJson(res, 201, { item: db.prepare('SELECT * FROM gallery_items WHERE id = ?').get(id) });
    }

    if (method === 'DELETE' && pathname.startsWith('/api/owner/gallery/')) {
      db.prepare('DELETE FROM gallery_items WHERE id = ?').run(pathname.split('/').pop());
      return sendJson(res, 200, { deleted: true });
    }

    if (method === 'POST' && pathname === '/api/owner/testimonials') {
      const b = await parseBody(req);
      const id = `tst-${crypto.randomUUID().slice(0, 8)}`;
      db.prepare(`INSERT INTO testimonials (id, member_name, photo_url, rating, review, transformation_summary, is_demo, sort_order) VALUES (?, ?, ?, ?, ?, ?, 0, 99)`)
        .run(id, b.member_name, b.photo_url, Number(b.rating) || 5, b.review, b.transformation_summary || '');
      const row = db.prepare('SELECT * FROM testimonials WHERE id = ?').get(id);
      return sendJson(res, 201, { testimonial: { ...row, is_demo: Boolean(row.is_demo) } });
    }

    if (method === 'PUT' && pathname.startsWith('/api/owner/testimonials/')) {
      const id = pathname.split('/').pop();
      const b = await parseBody(req);
      db.prepare(`UPDATE testimonials SET member_name = ?, photo_url = ?, rating = ?, review = ?, transformation_summary = ? WHERE id = ?`)
        .run(b.member_name, b.photo_url, Number(b.rating) || 5, b.review, b.transformation_summary || '', id);
      const row = db.prepare('SELECT * FROM testimonials WHERE id = ?').get(id);
      return sendJson(res, 200, { testimonial: { ...row, is_demo: Boolean(row.is_demo) } });
    }

    if (method === 'DELETE' && pathname.startsWith('/api/owner/testimonials/')) {
      db.prepare('DELETE FROM testimonials WHERE id = ?').run(pathname.split('/').pop());
      return sendJson(res, 200, { deleted: true });
    }

    if (method === 'PUT' && pathname.startsWith('/api/owner/inquiries/')) {
      const id = pathname.split('/').pop();
      const b = await parseBody(req);
      db.prepare('UPDATE contact_inquiries SET status = ? WHERE id = ?').run(b.status, id);
      return sendJson(res, 200, { inquiry: db.prepare('SELECT * FROM contact_inquiries WHERE id = ?').get(id) });
    }

    return sendJson(res, 404, { error: `API route not found: ${method} ${pathname}` });
  } catch (err) {
    console.error('[API Error]', err);
    return sendJson(res, 500, { error: err?.message || 'Internal server error' });
  }
}
