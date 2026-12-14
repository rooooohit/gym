export type UserRole = 'owner' | 'receptionist' | 'trainer' | 'member';

export type MembershipStatus = 'active' | 'expired' | 'inactive' | 'pending';
export type PaymentMethod = 'Cash' | 'UPI' | 'Card' | 'Online';
export type PaymentStatus = 'completed' | 'pending' | 'failed';
export type Gender = 'Male' | 'Female' | 'Other';
export type RecoveryStatus = 'uncontacted' | 'contacted' | 'recovered' | 'dropped';
export type RenewalStatus = 'pending' | 'reminded' | 'renewed';

export interface GymSettings {
  id: string;
  gym_name: string;
  tagline: string;
  business_category: string;
  location: string;
  full_address: string;
  phone: string;
  email: string;
  mon_sat_hours: string;
  sunday_hours: string;
  instagram_handle: string;
  whatsapp_number: string;
  google_maps_embed_url: string;
  owner_name: string;
  owner_bio: string;
  hero_headline: string;
  hero_subheadline: string;
  about_intro: string;
  mission: string;
  vision: string;
  why_choose_us: string[];
  stats_happy_members: string;
  stats_expert_trainers: string;
  stats_equipment_categories: string;
  stats_years_experience: string;
  attendance_cooldown_minutes: number;
  allow_expired_override_global: boolean;
  whatsapp_renewal_template: string;
  whatsapp_missing_template: string;
  whatsapp_api_enabled: boolean;
  whatsapp_api_endpoint: string;
  whatsapp_phone_number_id: string;
  updated_at: string;
}

export interface MembershipPlan {
  id: string;
  slug: string;
  name: string;
  price_monthly: number;
  duration_months: number;
  badge?: string;
  description: string;
  features: string[];
  is_popular: boolean;
  is_active: boolean;
  sort_order: number;
}

export interface UserProfile {
  id: string;
  email: string;
  phone: string;
  full_name: string;
  role: UserRole;
  avatar_url?: string;
  is_active: boolean;
  created_at: string;
}

export interface TrainerProfile {
  id: string;
  user_id?: string | null;
  name: string;
  email: string;
  phone: string;
  photo_url: string;
  qualification: string;
  experience_years: number;
  specialization: string;
  bio: string;
  is_active: boolean;
  is_demo: boolean;
  sort_order: number;
}

export interface ReceptionistProfile {
  id: string;
  user_id?: string | null;
  name: string;
  email: string;
  phone: string;
  shift: string;
  is_active: boolean;
  is_demo: boolean;
  created_at: string;
}

export interface MemberProfile {
  id: string;
  user_id?: string | null;
  member_code: string;
  qr_token: string;
  full_name: string;
  phone: string;
  email: string;
  age: number;
  gender: Gender;
  address: string;
  fitness_goal: string;
  plan_id: string;
  plan_name?: string;
  plan_price?: number;
  trainer_id?: string | null;
  trainer_name?: string | null;
  joining_date: string; // YYYY-MM-DD
  expiry_date: string;  // YYYY-MM-DD
  status: MembershipStatus;
  payment_status: 'paid' | 'pending' | 'partial';
  allow_attendance_override: boolean;
  emergency_contact?: string;
  is_demo: boolean;
  created_at: string;
}

export interface AttendanceRecord {
  id: string;
  member_id: string;
  member_code: string;
  member_name: string;
  membership_status_at_checkin: MembershipStatus;
  check_in_at: string; // ISO timestamp
  check_in_date: string; // YYYY-MM-DD
  method: 'qr' | 'manual';
  verified_by_user_id?: string | null;
  verified_by_name?: string | null;
  override_used: boolean;
  notes?: string;
  is_demo: boolean;
}

export interface PaymentRecord {
  id: string;
  receipt_number: string;
  member_id: string;
  member_code: string;
  member_name: string;
  member_phone: string;
  plan_id: string;
  plan_name: string;
  amount: number;
  payment_method: PaymentMethod;
  payment_date: string; // YYYY-MM-DD
  duration_months: number;
  payment_type: 'new_joining' | 'renewal' | 'balance';
  payment_status: PaymentStatus;
  previous_expiry_date?: string | null;
  new_expiry_date: string;
  recorded_by_user_id?: string | null;
  recorded_by_name?: string | null;
  notes?: string;
  is_demo: boolean;
  created_at: string;
}

export interface WorkoutExercise {
  name: string;
  sets: string;
  reps: string;
  rest: string;
  instructions: string;
}

export interface WorkoutDaySchedule {
  day: string;
  focus: string;
  exercises: WorkoutExercise[];
}

export interface WorkoutPlan {
  id: string;
  member_id: string;
  member_name?: string;
  trainer_id: string;
  trainer_name?: string;
  title: string;
  category: string;
  fitness_goal: string;
  progress_notes: string;
  progress_percent: number;
  weekly_schedule: WorkoutDaySchedule[];
  is_demo: boolean;
  updated_at: string;
}

export interface DietMealItem {
  food_item: string;
  quantity: string;
  calories?: string;
}

export interface DietMealSlot {
  slot: 'Breakfast' | 'Morning Snacks' | 'Lunch' | 'Evening Snacks' | 'Dinner';
  timing: string;
  items: DietMealItem[];
}

export interface DietPlan {
  id: string;
  member_id: string;
  member_name?: string;
  trainer_id: string;
  trainer_name?: string;
  title: string;
  daily_water_liters: number;
  nutrition_notes: string;
  meals: DietMealSlot[];
  is_demo: boolean;
  updated_at: string;
}

export interface RenewalTracking {
  member_id: string;
  renewal_status: RenewalStatus;
  last_reminded_at?: string | null;
  reminder_channel?: 'whatsapp_web' | 'whatsapp_api' | 'manual' | null;
  notes?: string;
}

export interface InactiveFollowup {
  id: string;
  member_id: string;
  recovery_status: RecoveryStatus;
  contacted_at?: string | null;
  notes: string;
  updated_by?: string | null;
  updated_at: string;
}

export interface FitnessProgram {
  id: string;
  slug: string;
  title: string;
  short_description: string;
  full_description: string;
  image_url: string;
  intensity: string;
  duration_per_session: string;
  recommended_plan_slug: string;
  highlights: string[];
  sort_order: number;
}

export interface TransformationStory {
  id: string;
  member_name: string;
  achievement: string;
  duration: string;
  before_weight_kg?: string;
  after_weight_kg?: string;
  before_image_url: string;
  after_image_url: string;
  story: string;
  is_demo: boolean;
  sort_order: number;
}

export interface GalleryItem {
  id: string;
  title: string;
  category:
    | 'Gym Interior'
    | 'Weight Training'
    | 'Cardio Section'
    | 'Equipment'
    | 'Workout Sessions'
    | 'Trainers';
  image_url: string;
  caption: string;
  sort_order: number;
}

export interface TestimonialItem {
  id: string;
  member_name: string;
  photo_url: string;
  rating: number;
  review: string;
  transformation_summary: string;
  is_demo: boolean;
  sort_order: number;
}

export interface ContactInquiry {
  id: string;
  name: string;
  phone: string;
  email: string;
  interest: string;
  message: string;
  status: 'new' | 'contacted' | 'converted';
  created_at: string;
}

export interface AuthSession {
  token: string;
  user: UserProfile;
  memberProfileId?: string | null;
  trainerProfileId?: string | null;
  receptionistProfileId?: string | null;
}
