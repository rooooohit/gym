import type {
  AttendanceRecord,
  AuthSession,
  ContactInquiry,
  DietPlan,
  FitnessProgram,
  GalleryItem,
  GymSettings,
  InactiveFollowup,
  MemberProfile,
  MembershipPlan,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  ReceptionistProfile,
  RecoveryStatus,
  RenewalTracking,
  TestimonialItem,
  TrainerProfile,
  TransformationStory,
  WorkoutPlan,
} from '../types/gym';
import { generateId, toLocalDateString } from '../utils/gymLogic';
import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';

const TOKEN_STORAGE_KEY = 'ironforce_auth_token';
const REMEMBER_STORAGE_KEY = 'ironforce_remember_me';

export interface PublicBootstrapData {
  gymSettings: GymSettings;
  membershipPlans: MembershipPlan[];
  trainers: TrainerProfile[];
  fitnessPrograms: FitnessProgram[];
  transformationStories: TransformationStory[];
  galleryItems: GalleryItem[];
  testimonials: TestimonialItem[];
}

export interface DashboardBootstrapData {
  gymSettings: GymSettings;
  membershipPlans: MembershipPlan[];
  trainers: TrainerProfile[];
  receptionists: ReceptionistProfile[];
  members: MemberProfile[];
  attendance: AttendanceRecord[];
  payments: PaymentRecord[];
  workoutPlans: WorkoutPlan[];
  dietPlans: DietPlan[];
  renewalRecords: RenewalTracking[];
  inactiveFollowups: InactiveFollowup[];
  inquiries: ContactInquiry[];
  fitnessPrograms: FitnessProgram[];
  transformationStories: TransformationStory[];
  galleryItems: GalleryItem[];
  testimonials: TestimonialItem[];
}

export interface OnlineJoiningInput {
  full_name: string;
  phone: string;
  email: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  address: string;
  fitness_goal: string;
  plan_id: string;
  duration_months: number;
  joining_date: string;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  password?: string;
}

export interface OnlineJoiningResult {
  member: MemberProfile;
  payment: PaymentRecord;
  defaultPasswordNote: string;
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY) || sessionStorage.getItem(TOKEN_STORAGE_KEY);
}

export function storeToken(token: string, rememberMe: boolean): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  if (rememberMe) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    localStorage.setItem(REMEMBER_STORAGE_KEY, '1');
  } else {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    localStorage.removeItem(REMEMBER_STORAGE_KEY);
  }
}

export function clearStoredToken(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const gymService = {
  isSupabaseMode(): boolean {
    return isSupabaseConfigured;
  },

  async fetchPublicBootstrap(): Promise<PublicBootstrapData> {
    const sb = getSupabaseClient();
    if (!sb) {
      return apiFetch<PublicBootstrapData>('/api/public/bootstrap');
    }

    const [
      settingsRes,
      plansRes,
      trainersRes,
      programsRes,
      transformsRes,
      galleryRes,
      testimonialsRes,
    ] = await Promise.all([
      sb.from('gym_settings').select('*').eq('id', 'default').single(),
      sb.from('membership_plans').select('*').order('sort_order', { ascending: true }),
      sb.from('trainers').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
      sb.from('fitness_programs').select('*').order('sort_order', { ascending: true }),
      sb.from('transformation_stories').select('*').order('sort_order', { ascending: true }),
      sb.from('gallery_items').select('*').order('sort_order', { ascending: true }),
      sb.from('testimonials').select('*').order('sort_order', { ascending: true }),
    ]);

    if (settingsRes.error) throw settingsRes.error;
    return {
      gymSettings: settingsRes.data as GymSettings,
      membershipPlans: (plansRes.data || []) as MembershipPlan[],
      trainers: (trainersRes.data || []) as TrainerProfile[],
      fitnessPrograms: (programsRes.data || []) as FitnessProgram[],
      transformationStories: (transformsRes.data || []) as TransformationStory[],
      galleryItems: (galleryRes.data || []) as GalleryItem[],
      testimonials: (testimonialsRes.data || []) as TestimonialItem[],
    };
  },

  async submitContactInquiry(payload: {
    name: string;
    phone: string;
    email: string;
    interest: string;
    message: string;
  }): Promise<{ id: string }> {
    const sb = getSupabaseClient();
    if (!sb) {
      return apiFetch('/api/public/contact', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    const id = generateId('inq');
    const { error } = await sb.from('contact_inquiries').insert({ id, ...payload });
    if (error) throw error;
    return { id };
  },

  async submitOnlineJoining(payload: OnlineJoiningInput): Promise<OnlineJoiningResult> {
    const sb = getSupabaseClient();
    if (!sb) {
      return apiFetch<OnlineJoiningResult>('/api/public/join', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }

    const { data, error } = await sb.functions.invoke('public-join', {
      body: payload,
    });
    if (error) throw new Error(error.message || 'Online joining failed');
    if (data?.error) throw new Error(String(data.error));
    return data as OnlineJoiningResult;
  },

  async login(identifier: string, password: string, rememberMe: boolean): Promise<AuthSession> {
    const sb = getSupabaseClient();
    if (!sb) {
      const session = await apiFetch<AuthSession>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      });
      storeToken(session.token, rememberMe);
      return session;
    }

    const { data, error } = await sb.auth.signInWithPassword({ email: identifier, password });
    if (error || !data.user || !data.session) {
      throw new Error(error?.message || 'Invalid credentials');
    }
    const { data: profile, error: profErr } = await sb
      .from('user_profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();
    if (profErr || !profile) throw new Error('User role profile not found');

    const [memRes, trnRes, recRes] = await Promise.all([
      sb.from('members').select('id').eq('user_id', data.user.id).maybeSingle(),
      sb.from('trainers').select('id').eq('user_id', data.user.id).maybeSingle(),
      sb.from('receptionists').select('id').eq('user_id', data.user.id).maybeSingle(),
    ]);

    return {
      token: data.session.access_token,
      user: profile,
      memberProfileId: memRes.data?.id ?? null,
      trainerProfileId: trnRes.data?.id ?? null,
      receptionistProfileId: recRes.data?.id ?? null,
    };
  },

  async getCurrentSession(): Promise<AuthSession | null> {
    const sb = getSupabaseClient();
    if (!sb) {
      const token = getStoredToken();
      if (!token) return null;
      try {
        return await apiFetch<AuthSession>('/api/auth/me');
      } catch {
        clearStoredToken();
        return null;
      }
    }

    const { data } = await sb.auth.getSession();
    if (!data.session?.user) return null;
    const { data: profile } = await sb
      .from('user_profiles')
      .select('*')
      .eq('id', data.session.user.id)
      .single();
    if (!profile) return null;
    const [memRes, trnRes, recRes] = await Promise.all([
      sb.from('members').select('id').eq('user_id', data.session.user.id).maybeSingle(),
      sb.from('trainers').select('id').eq('user_id', data.session.user.id).maybeSingle(),
      sb.from('receptionists').select('id').eq('user_id', data.session.user.id).maybeSingle(),
    ]);
    return {
      token: data.session.access_token,
      user: profile,
      memberProfileId: memRes.data?.id ?? null,
      trainerProfileId: trnRes.data?.id ?? null,
      receptionistProfileId: recRes.data?.id ?? null,
    };
  },

  async logout(): Promise<void> {
    const sb = getSupabaseClient();
    if (sb) {
      await sb.auth.signOut();
    }
    clearStoredToken();
  },

  async forgotPassword(identifier: string): Promise<{ message: string }> {
    const sb = getSupabaseClient();
    if (!sb) {
      return apiFetch<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ identifier }),
      });
    }
    const { error } = await sb.auth.resetPasswordForEmail(identifier);
    if (error) throw error;
    return { message: `Password reset email sent to ${identifier}.` };
  },

  async fetchDashboardBootstrap(): Promise<DashboardBootstrapData> {
    const sb = getSupabaseClient();
    if (!sb) {
      return apiFetch<DashboardBootstrapData>('/api/dashboard/bootstrap');
    }

    const [
      settingsRes,
      plansRes,
      trainersRes,
      recRes,
      membersRes,
      attRes,
      payRes,
      wpRes,
      dpRes,
      renRes,
      infRes,
      inqRes,
      progRes,
      trfRes,
      galRes,
      tstRes,
    ] = await Promise.all([
      sb.from('gym_settings').select('*').eq('id', 'default').single(),
      sb.from('membership_plans').select('*').order('sort_order'),
      sb.from('trainers').select('*').order('sort_order'),
      sb.from('receptionists').select('*'),
      sb.from('members').select('*, membership_plans(name, price_monthly), trainers(name)'),
      sb.from('attendance').select('*, members(member_code, full_name)').order('check_in_at', { ascending: false }),
      sb.from('payments').select('*, members(member_code, full_name, phone), membership_plans(name)').order('payment_date', { ascending: false }),
      sb.from('workout_plans').select('*, members(full_name), trainers(name)'),
      sb.from('diet_plans').select('*, members(full_name), trainers(name)'),
      sb.from('renewal_records').select('*'),
      sb.from('inactive_followups').select('*'),
      sb.from('contact_inquiries').select('*').order('created_at', { ascending: false }),
      sb.from('fitness_programs').select('*').order('sort_order'),
      sb.from('transformation_stories').select('*').order('sort_order'),
      sb.from('gallery_items').select('*').order('sort_order'),
      sb.from('testimonials').select('*').order('sort_order'),
    ]);

    const members = (membersRes.data || []).map((m: Record<string, unknown>) => ({
      ...m,
      plan_name: (m.membership_plans as { name?: string } | null)?.name,
      plan_price: (m.membership_plans as { price_monthly?: number } | null)?.price_monthly,
      trainer_name: (m.trainers as { name?: string } | null)?.name ?? null,
    })) as MemberProfile[];

    const attendance = (attRes.data || []).map((a: Record<string, unknown>) => ({
      ...a,
      member_code: (a.members as { member_code?: string } | null)?.member_code || '',
      member_name: (a.members as { full_name?: string } | null)?.full_name || '',
    })) as AttendanceRecord[];

    const payments = (payRes.data || []).map((p: Record<string, unknown>) => ({
      ...p,
      member_code: (p.members as { member_code?: string } | null)?.member_code || '',
      member_name: (p.members as { full_name?: string } | null)?.full_name || '',
      member_phone: (p.members as { phone?: string } | null)?.phone || '',
      plan_name: (p.membership_plans as { name?: string } | null)?.name || '',
    })) as PaymentRecord[];

    const workoutPlans = (wpRes.data || []).map((w: Record<string, unknown>) => ({
      ...w,
      member_name: (w.members as { full_name?: string } | null)?.full_name || '',
      trainer_name: (w.trainers as { name?: string } | null)?.name || '',
    })) as WorkoutPlan[];

    const dietPlans = (dpRes.data || []).map((d: Record<string, unknown>) => ({
      ...d,
      member_name: (d.members as { full_name?: string } | null)?.full_name || '',
      trainer_name: (d.trainers as { name?: string } | null)?.name || '',
    })) as DietPlan[];

    return {
      gymSettings: settingsRes.data as GymSettings,
      membershipPlans: (plansRes.data || []) as MembershipPlan[],
      trainers: (trainersRes.data || []) as TrainerProfile[],
      receptionists: (recRes.data || []) as ReceptionistProfile[],
      members,
      attendance,
      payments,
      workoutPlans,
      dietPlans,
      renewalRecords: (renRes.data || []) as RenewalTracking[],
      inactiveFollowups: (infRes.data || []) as InactiveFollowup[],
      inquiries: (inqRes.data || []) as ContactInquiry[],
      fitnessPrograms: (progRes.data || []) as FitnessProgram[],
      transformationStories: (trfRes.data || []) as TransformationStory[],
      galleryItems: (galRes.data || []) as GalleryItem[],
      testimonials: (tstRes.data || []) as TestimonialItem[],
    };
  },

  async recordCheckIn(payload: {
    qr_payload?: string;
    member_id?: string;
    method?: 'qr' | 'manual';
    override_requested?: boolean;
    notes?: string;
  }): Promise<{ record: AttendanceRecord; member: MemberProfile }> {
    const sb = getSupabaseClient();
    if (!sb) {
      return apiFetch('/api/attendance/checkin', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }

    const code = payload.qr_payload?.startsWith('IRONFORCE:MEMBER:')
      ? payload.qr_payload.split(':')[2]
      : payload.qr_payload;
    let query = sb.from('members').select('*');
    if (payload.member_id) query = query.eq('id', payload.member_id);
    else query = query.or(`member_code.eq.${code},qr_token.eq.${payload.qr_payload}`);

    const { data: member, error: mErr } = await query.single();
    if (mErr || !member) throw new Error('Member not found');

    const today = toLocalDateString();
    const { data: settings } = await sb.from('gym_settings').select('*').eq('id', 'default').single();
    const isValid = member.expiry_date >= today && member.status === 'active';
    const canOverride =
      settings?.allow_expired_override_global || member.allow_attendance_override || payload.override_requested;
    if (!isValid && !canOverride) {
      throw new Error(`Membership is ${member.status.toUpperCase()} (expired ${member.expiry_date}).`);
    }

    const cooldownMins = Number(settings?.attendance_cooldown_minutes ?? 120);
    if (cooldownMins > 0) {
      const { data: latestAtt } = await sb
        .from('attendance')
        .select('check_in_at')
        .eq('member_id', member.id)
        .order('check_in_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (latestAtt?.check_in_at) {
        const diffMins = (Date.now() - new Date(latestAtt.check_in_at).getTime()) / (1000 * 60);
        if (diffMins < cooldownMins) {
          const remaining = Math.ceil(cooldownMins - diffMins);
          throw new Error(
            `Duplicate check-in blocked: ${member.full_name} already checked in recently. Try again in ${remaining} min.`,
          );
        }
      }
    }

    const id = generateId('att');
    const nowIso = new Date().toISOString();
    const { error: insErr } = await sb.from('attendance').insert({
      id,
      member_id: member.id,
      membership_status_at_checkin: member.status,
      check_in_at: nowIso,
      check_in_date: today,
      method: payload.method || 'qr',
      override_used: !isValid && Boolean(canOverride),
      notes: payload.notes || 'QR Check-in',
      is_demo: false,
    });
    if (insErr) throw insErr;

    await sb
      .from('inactive_followups')
      .update({ recovery_status: 'recovered', updated_at: nowIso })
      .eq('member_id', member.id)
      .in('recovery_status', ['uncontacted', 'contacted']);

    return {
      record: {
        id,
        member_id: member.id,
        member_code: member.member_code,
        member_name: member.full_name,
        membership_status_at_checkin: member.status,
        check_in_at: nowIso,
        check_in_date: today,
        method: payload.method || 'qr',
        override_used: !isValid && Boolean(canOverride),
        notes: payload.notes || 'QR Check-in',
        is_demo: false,
      },
      member: member as MemberProfile,
    };
  },

  async recordPayment(payload: {
    member_id: string;
    plan_id: string;
    amount: number;
    payment_method: PaymentMethod;
    payment_date: string;
    duration_months: number;
    payment_type: 'new_joining' | 'renewal' | 'balance';
    payment_status: PaymentStatus;
    notes?: string;
  }): Promise<{ payment: PaymentRecord; new_expiry_date: string }> {
    const sb = getSupabaseClient();
    if (!sb) {
      return apiFetch('/api/payments', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }

    const { data, error } = await sb.rpc('record_member_payment', {
      p_member_id: payload.member_id,
      p_plan_id: payload.plan_id,
      p_amount: payload.amount,
      p_payment_method: payload.payment_method,
      p_payment_date: payload.payment_date,
      p_duration_months: payload.duration_months,
      p_payment_type: payload.payment_type,
      p_payment_status: payload.payment_status,
      p_notes: payload.notes || '',
    });
    if (error) throw error;
    const res = data as { payment_id: string; new_expiry_date: string };
    const { data: payRow } = await sb
      .from('payments')
      .select('*, members(member_code, full_name, phone), membership_plans(name)')
      .eq('id', res.payment_id)
      .single();
    return {
      payment: {
        ...payRow,
        member_code: payRow.members?.member_code || '',
        member_name: payRow.members?.full_name || '',
        member_phone: payRow.members?.phone || '',
        plan_name: payRow.membership_plans?.name || '',
      } as PaymentRecord,
      new_expiry_date: res.new_expiry_date,
    };
  },

  async sendRenewalReminder(payload: {
    member_id: string;
    channel: 'whatsapp_web' | 'whatsapp_api' | 'manual';
    message?: string;
    notes?: string;
  }): Promise<{ sent: boolean; recorded: boolean; last_reminded_at: string }> {
    const sb = getSupabaseClient();
    if (!sb) {
      return apiFetch('/api/renewals/remind', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    if (payload.channel === 'whatsapp_api') {
      throw new Error('WhatsApp Cloud API requires server webhook configuration. Use WhatsApp Web link instead.');
    }
    const nowIso = new Date().toISOString();
    const { error } = await sb.from('renewal_records').upsert({
      member_id: payload.member_id,
      renewal_status: 'reminded',
      last_reminded_at: nowIso,
      reminder_channel: payload.channel,
      notes: payload.notes || '',
      updated_at: nowIso,
    });
    if (error) throw error;
    return { sent: false, recorded: true, last_reminded_at: nowIso };
  },

  async saveWorkoutPlan(payload: Partial<WorkoutPlan> & { member_id: string }): Promise<{ workoutPlan: WorkoutPlan }> {
    const sb = getSupabaseClient();
    if (!sb) {
      return apiFetch('/api/trainer/workout-plan', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    }
    const id = payload.id || generateId('wp');
    const { data, error } = await sb
      .from('workout_plans')
      .upsert({
        id,
        member_id: payload.member_id,
        trainer_id: payload.trainer_id,
        title: payload.title,
        category: payload.category,
        fitness_goal: payload.fitness_goal,
        progress_notes: payload.progress_notes || '',
        progress_percent: payload.progress_percent ?? 0,
        weekly_schedule: payload.weekly_schedule || [],
        is_demo: false,
        updated_at: new Date().toISOString(),
      })
      .select('*, members(full_name), trainers(name)')
      .single();
    if (error) throw error;
    return {
      workoutPlan: {
        ...data,
        member_name: data.members?.full_name || '',
        trainer_name: data.trainers?.name || '',
      } as WorkoutPlan,
    };
  },

  async saveDietPlan(payload: Partial<DietPlan> & { member_id: string }): Promise<{ dietPlan: DietPlan }> {
    const sb = getSupabaseClient();
    if (!sb) {
      return apiFetch('/api/trainer/diet-plan', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    }
    const id = payload.id || generateId('dp');
    const { data, error } = await sb
      .from('diet_plans')
      .upsert({
        id,
        member_id: payload.member_id,
        trainer_id: payload.trainer_id,
        title: payload.title,
        daily_water_liters: payload.daily_water_liters ?? 4.0,
        nutrition_notes: payload.nutrition_notes || '',
        meals: payload.meals || [],
        is_demo: false,
        updated_at: new Date().toISOString(),
      })
      .select('*, members(full_name), trainers(name)')
      .single();
    if (error) throw error;
    return {
      dietPlan: {
        ...data,
        member_name: data.members?.full_name || '',
        trainer_name: data.trainers?.name || '',
      } as DietPlan,
    };
  },

  async updateMissingFollowup(payload: {
    member_id: string;
    recovery_status: RecoveryStatus;
    notes: string;
  }): Promise<{ followup: InactiveFollowup }> {
    const sb = getSupabaseClient();
    if (!sb) {
      return apiFetch('/api/owner/missing-followup', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    }
    const nowIso = new Date().toISOString();
    const { data, error } = await sb
      .from('inactive_followups')
      .upsert(
        {
          id: generateId('inf'),
          member_id: payload.member_id,
          recovery_status: payload.recovery_status,
          contacted_at: payload.recovery_status === 'contacted' ? nowIso : null,
          notes: payload.notes,
          updated_at: nowIso,
        },
        { onConflict: 'member_id' },
      )
      .select()
      .single();
    if (error) throw error;
    return { followup: data as InactiveFollowup };
  },

  async updateGymSettings(settings: GymSettings): Promise<{ gymSettings: GymSettings }> {
    const sb = getSupabaseClient();
    if (!sb) {
      return apiFetch('/api/owner/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      });
    }
    const { data, error } = await sb
      .from('gym_settings')
      .update({ ...settings, updated_at: new Date().toISOString() })
      .eq('id', 'default')
      .select()
      .single();
    if (error) throw error;
    return { gymSettings: data as GymSettings };
  },

  async updateMember(memberId: string, payload: Partial<MemberProfile>): Promise<{ member: MemberProfile }> {
    const sb = getSupabaseClient();
    if (!sb) {
      return apiFetch(`/api/owner/members/${memberId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    }
    const cleanPatch = {
      full_name: payload.full_name,
      phone: payload.phone,
      email: payload.email,
      age: payload.age,
      gender: payload.gender,
      address: payload.address,
      fitness_goal: payload.fitness_goal,
      plan_id: payload.plan_id,
      trainer_id: payload.trainer_id ?? null,
      status: payload.status,
      allow_attendance_override: payload.allow_attendance_override,
    };
    const { data, error } = await sb
      .from('members')
      .update(cleanPatch)
      .eq('id', memberId)
      .select('*, membership_plans(name, price_monthly), trainers(name)')
      .single();
    if (error) throw error;
    return {
      member: {
        ...data,
        plan_name: data.membership_plans?.name,
        plan_price: data.membership_plans?.price_monthly,
        trainer_name: data.trainers?.name ?? null,
      } as MemberProfile,
    };
  },

  async deleteMember(memberId: string): Promise<void> {
    const sb = getSupabaseClient();
    if (!sb) {
      await apiFetch(`/api/owner/members/${memberId}`, { method: 'DELETE' });
      return;
    }
    const { error } = await sb.from('members').delete().eq('id', memberId);
    if (error) throw error;
  },

  async createTrainer(payload: Partial<TrainerProfile> & { password?: string }): Promise<{ trainer: TrainerProfile }> {
    const sb = getSupabaseClient();
    if (!sb) {
      return apiFetch('/api/owner/trainers', { method: 'POST', body: JSON.stringify(payload) });
    }
    let userId: string | null = null;
    if (payload.email) {
      const { data: userRes } = await sb.functions.invoke('manage-users', {
        body: {
          email: payload.email,
          password: payload.password || 'IronForce@2026',
          full_name: payload.name,
          phone: payload.phone || '',
          role: 'trainer',
        },
      });
      userId = userRes?.user_id ?? null;
    }
    const id = generateId('trn');
    const { password: _pwd, ...trainerFields } = payload;
    const { data, error } = await sb
      .from('trainers')
      .insert({ id, user_id: userId, ...trainerFields, is_demo: false })
      .select()
      .single();
    if (error) throw error;
    return { trainer: data as TrainerProfile };
  },

  async updateTrainer(id: string, payload: Partial<TrainerProfile>): Promise<{ trainer: TrainerProfile }> {
    const sb = getSupabaseClient();
    if (!sb) {
      return apiFetch(`/api/owner/trainers/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    }
    const { data, error } = await sb.from('trainers').update(payload).eq('id', id).select().single();
    if (error) throw error;
    return { trainer: data as TrainerProfile };
  },

  async createReceptionist(payload: Partial<ReceptionistProfile> & { password?: string }): Promise<{ receptionist: ReceptionistProfile }> {
    const sb = getSupabaseClient();
    if (!sb) {
      return apiFetch('/api/owner/receptionists', { method: 'POST', body: JSON.stringify(payload) });
    }
    let userId: string | null = null;
    if (payload.email) {
      const { data: userRes } = await sb.functions.invoke('manage-users', {
        body: {
          email: payload.email,
          password: payload.password || 'IronForce@2026',
          full_name: payload.name,
          phone: payload.phone || '',
          role: 'receptionist',
        },
      });
      userId = userRes?.user_id ?? null;
    }
    const id = generateId('rec');
    const { password: _pwd, ...recFields } = payload;
    const { data, error } = await sb
      .from('receptionists')
      .insert({ id, user_id: userId, ...recFields, is_demo: false })
      .select()
      .single();
    if (error) throw error;
    return { receptionist: data as ReceptionistProfile };
  },

  async deleteReceptionist(id: string): Promise<void> {
    const sb = getSupabaseClient();
    if (!sb) {
      await apiFetch(`/api/owner/receptionists/${id}`, { method: 'DELETE' });
      return;
    }
    const { error } = await sb.from('receptionists').delete().eq('id', id);
    if (error) throw error;
  },

  async updatePlan(id: string, payload: Partial<MembershipPlan>): Promise<{ plan: MembershipPlan }> {
    const sb = getSupabaseClient();
    if (!sb) {
      return apiFetch(`/api/owner/plans/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    }
    const { data, error } = await sb.from('membership_plans').update(payload).eq('id', id).select().single();
    if (error) throw error;
    return { plan: data as MembershipPlan };
  },

  async createTransformation(payload: Omit<TransformationStory, 'id' | 'is_demo' | 'sort_order'>): Promise<{ transformation: TransformationStory }> {
    const sb = getSupabaseClient();
    if (!sb) {
      return apiFetch('/api/owner/transformations', { method: 'POST', body: JSON.stringify(payload) });
    }
    const id = generateId('trf');
    const { data, error } = await sb.from('transformation_stories').insert({ id, ...payload, is_demo: false, sort_order: 99 }).select().single();
    if (error) throw error;
    return { transformation: data as TransformationStory };
  },

  async deleteTransformation(id: string): Promise<void> {
    const sb = getSupabaseClient();
    if (!sb) {
      await apiFetch(`/api/owner/transformations/${id}`, { method: 'DELETE' });
      return;
    }
    const { error } = await sb.from('transformation_stories').delete().eq('id', id);
    if (error) throw error;
  },

  async createGalleryItem(payload: Omit<GalleryItem, 'id' | 'sort_order'>): Promise<{ item: GalleryItem }> {
    const sb = getSupabaseClient();
    if (!sb) {
      return apiFetch('/api/owner/gallery', { method: 'POST', body: JSON.stringify(payload) });
    }
    const id = generateId('gal');
    const { data, error } = await sb.from('gallery_items').insert({ id, ...payload, sort_order: 99 }).select().single();
    if (error) throw error;
    return { item: data as GalleryItem };
  },

  async deleteGalleryItem(id: string): Promise<void> {
    const sb = getSupabaseClient();
    if (!sb) {
      await apiFetch(`/api/owner/gallery/${id}`, { method: 'DELETE' });
      return;
    }
    const { error } = await sb.from('gallery_items').delete().eq('id', id);
    if (error) throw error;
  },

  async createTestimonial(payload: Omit<TestimonialItem, 'id' | 'is_demo' | 'sort_order'>): Promise<{ testimonial: TestimonialItem }> {
    const sb = getSupabaseClient();
    if (!sb) {
      return apiFetch('/api/owner/testimonials', { method: 'POST', body: JSON.stringify(payload) });
    }
    const id = generateId('tst');
    const { data, error } = await sb.from('testimonials').insert({ id, ...payload, is_demo: false, sort_order: 99 }).select().single();
    if (error) throw error;
    return { testimonial: data as TestimonialItem };
  },

  async deleteTestimonial(id: string): Promise<void> {
    const sb = getSupabaseClient();
    if (!sb) {
      await apiFetch(`/api/owner/testimonials/${id}`, { method: 'DELETE' });
      return;
    }
    const { error } = await sb.from('testimonials').delete().eq('id', id);
    if (error) throw error;
  },

  async updateInquiryStatus(id: string, status: ContactInquiry['status']): Promise<void> {
    const sb = getSupabaseClient();
    if (!sb) {
      await apiFetch(`/api/owner/inquiries/${id}`, { method: 'PUT', body: JSON.stringify({ status }) });
      return;
    }
    const { error } = await sb.from('contact_inquiries').update({ status }).eq('id', id);
    if (error) throw error;
  },
};
