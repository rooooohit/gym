-- ============================================================================
-- IRON FORCE FITNESS CLUB - PostgreSQL / Supabase Initial Schema
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Gym Settings & Website Brand Content
create table if not exists public.gym_settings (
  id text primary key default 'default',
  gym_name text not null default 'IRON FORCE FITNESS CLUB',
  tagline text not null default 'BUILD YOUR BODY. BUILD YOUR CONFIDENCE.',
  business_category text not null default 'Premium Fitness & Gym Center',
  location text not null default 'Civil Lines, Kanpur, Uttar Pradesh, India',
  full_address text not null default '14/118, Mall Road, Near Moti Jheel, Civil Lines, Kanpur, Uttar Pradesh 208001',
  phone text not null default '+91 98765 43210',
  email text not null default 'ironforcefitness@gmail.com',
  mon_sat_hours text not null default '5:00 AM – 10:00 PM',
  sunday_hours text not null default '6:00 AM – 12:00 PM',
  instagram_handle text not null default '@ironforcefitness',
  whatsapp_number text not null default '919876543210',
  google_maps_embed_url text not null default 'https://maps.google.com/maps?q=Civil%20Lines%2C%20Kanpur%2C%20Uttar%20Pradesh%20208001&t=&z=14&ie=UTF8&iwloc=&output=embed',
  owner_name text not null default 'Vikramaditya Singhania',
  owner_bio text not null default 'Founder & Managing Director at Iron Force Fitness Club. ACE Certified Sports Conditioning Specialist with 12+ years building Kanpur''s premier strength and transformation hub.',
  hero_headline text not null default 'TRANSFORM YOUR BODY. TRANSFORM YOUR LIFE.',
  hero_subheadline text not null default 'Kanpur''s premier strength, conditioning, and transformation sanctuary in Civil Lines. Train with certified coaches, precision equipment, and data-backed programming.',
  about_intro text not null default 'Founded in the heart of Civil Lines, Kanpur, Iron Force Fitness Club unites Olympic-grade strength hardware, high-energy functional zones, and personalized nutrition under one roof.',
  mission text not null default 'To empower every member in Kanpur to build resilient physical strength, metabolic health, and unshakable daily discipline through world-class coaching.',
  vision text not null default 'To set the gold standard for Indian fitness clubs where every workout, meal plan, and attendance milestone is seamlessly tracked for lifelong results.',
  why_choose_us jsonb not null default '["Competition-grade Olympic racks & calibrated plates", "Certified Indian transformation & strength specialists", "QR-powered smart check-ins & personalized workout/diet portal", "Dedicated recovery, hydration & progress tracking ecosystem"]'::jsonb,
  stats_happy_members text not null default '500+',
  stats_expert_trainers text not null default '4+',
  stats_equipment_categories text not null default '20+',
  stats_years_experience text not null default '5+',
  attendance_cooldown_minutes integer not null default 120,
  allow_expired_override_global boolean not null default false,
  whatsapp_renewal_template text not null default 'Hello [Member Name], your gym membership at Iron Force Fitness Club is expiring soon. Renew your membership to continue your fitness journey!',
  whatsapp_missing_template text not null default 'Hello [Member Name], we missed seeing you at Iron Force Fitness Club! It has been [Days] days since your last session. Come back strong today — our coaches are ready to support you!',
  whatsapp_api_enabled boolean not null default false,
  whatsapp_api_endpoint text not null default '',
  whatsapp_phone_number_id text not null default '',
  updated_at timestamptz not null default now()
);

-- 2. User Profiles (linked 1:1 to auth.users)
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  phone text not null default '',
  full_name text not null,
  role text not null check (role in ('owner', 'receptionist', 'trainer', 'member')),
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Membership Plans
create table if not exists public.membership_plans (
  id text primary key,
  slug text unique not null,
  name text not null,
  price_monthly integer not null check (price_monthly > 0),
  duration_months integer not null default 1 check (duration_months > 0),
  badge text,
  description text not null default '',
  features jsonb not null default '[]'::jsonb,
  is_popular boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0
);

-- 4. Trainers
create table if not exists public.trainers (
  id text primary key,
  user_id uuid references public.user_profiles(id) on delete set null,
  name text not null,
  email text not null,
  phone text not null,
  photo_url text not null,
  qualification text not null,
  experience_years integer not null default 1,
  specialization text not null,
  bio text not null,
  is_active boolean not null default true,
  is_demo boolean not null default true,
  sort_order integer not null default 0
);

-- 5. Receptionists
create table if not exists public.receptionists (
  id text primary key,
  user_id uuid references public.user_profiles(id) on delete set null,
  name text not null,
  email text not null,
  phone text not null,
  shift text not null default 'Morning (5:00 AM – 1:30 PM)',
  is_active boolean not null default true,
  is_demo boolean not null default true,
  created_at timestamptz not null default now()
);

-- 6. Members
create table if not exists public.members (
  id text primary key,
  user_id uuid references public.user_profiles(id) on delete set null,
  member_code text unique not null,
  qr_token text unique not null,
  full_name text not null,
  phone text not null,
  email text not null,
  age integer not null check (age >= 14 and age <= 100),
  gender text not null check (gender in ('Male', 'Female', 'Other')),
  address text not null,
  fitness_goal text not null default 'General Fitness & Strength',
  plan_id text not null references public.membership_plans(id),
  trainer_id text references public.trainers(id) on delete set null,
  joining_date date not null,
  expiry_date date not null,
  status text not null check (status in ('active', 'expired', 'inactive', 'pending')) default 'active',
  payment_status text not null check (payment_status in ('paid', 'pending', 'partial')) default 'paid',
  allow_attendance_override boolean not null default false,
  emergency_contact text,
  is_demo boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_members_user on public.members(user_id);
create index if not exists idx_members_plan on public.members(plan_id);
create index if not exists idx_members_trainer on public.members(trainer_id);
create index if not exists idx_members_expiry on public.members(expiry_date);
create index if not exists idx_members_phone on public.members(phone);

create index if not exists idx_trainers_user on public.trainers(user_id);
create index if not exists idx_receptionists_user on public.receptionists(user_id);

-- 7. Immutable Payments Ledger
create table if not exists public.payments (
  id text primary key,
  receipt_number text unique not null,
  member_id text not null references public.members(id) on delete cascade,
  plan_id text not null references public.membership_plans(id),
  amount integer not null check (amount >= 0),
  payment_method text not null check (payment_method in ('Cash', 'UPI', 'Card', 'Online')),
  payment_date date not null,
  duration_months integer not null default 1,
  payment_type text not null check (payment_type in ('new_joining', 'renewal', 'balance')) default 'new_joining',
  payment_status text not null check (payment_status in ('completed', 'pending', 'failed')) default 'completed',
  previous_expiry_date date,
  new_expiry_date date not null,
  recorded_by_user_id uuid references public.user_profiles(id) on delete set null,
  recorded_by_name text,
  notes text,
  is_demo boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_payments_member on public.payments(member_id);
create index if not exists idx_payments_plan on public.payments(plan_id);
create index if not exists idx_payments_recorded_by on public.payments(recorded_by_user_id);
create index if not exists idx_payments_date on public.payments(payment_date);

-- 8. Attendance Logs
create table if not exists public.attendance (
  id text primary key,
  member_id text not null references public.members(id) on delete cascade,
  membership_status_at_checkin text not null check (membership_status_at_checkin in ('active', 'expired', 'inactive', 'pending')),
  check_in_at timestamptz not null default now(),
  check_in_date date not null default current_date,
  method text not null check (method in ('qr', 'manual')) default 'qr',
  verified_by_user_id uuid references public.user_profiles(id) on delete set null,
  verified_by_name text,
  override_used boolean not null default false,
  notes text,
  is_demo boolean not null default true
);

create index if not exists idx_attendance_member_date on public.attendance(member_id, check_in_date desc);
create index if not exists idx_attendance_verified_by on public.attendance(verified_by_user_id);
create index if not exists idx_attendance_date on public.attendance(check_in_date desc);

-- 9. Workout Plans
create table if not exists public.workout_plans (
  id text primary key,
  member_id text not null references public.members(id) on delete cascade,
  trainer_id text not null references public.trainers(id) on delete cascade,
  title text not null,
  category text not null,
  fitness_goal text not null,
  progress_notes text not null default '',
  progress_percent integer not null default 0 check (progress_percent >= 0 and progress_percent <= 100),
  weekly_schedule jsonb not null default '[]'::jsonb,
  is_demo boolean not null default true,
  updated_at timestamptz not null default now()
);

create index if not exists idx_workout_member on public.workout_plans(member_id);
create index if not exists idx_workout_trainer on public.workout_plans(trainer_id);

-- 10. Diet Plans
create table if not exists public.diet_plans (
  id text primary key,
  member_id text not null references public.members(id) on delete cascade,
  trainer_id text not null references public.trainers(id) on delete cascade,
  title text not null,
  daily_water_liters numeric(3,1) not null default 4.0,
  nutrition_notes text not null default '',
  meals jsonb not null default '[]'::jsonb,
  is_demo boolean not null default true,
  updated_at timestamptz not null default now()
);

create index if not exists idx_diet_member on public.diet_plans(member_id);
create index if not exists idx_diet_trainer on public.diet_plans(trainer_id);

-- 11. Renewal Tracking
create table if not exists public.renewal_records (
  member_id text primary key references public.members(id) on delete cascade,
  renewal_status text not null check (renewal_status in ('pending', 'reminded', 'renewed')) default 'pending',
  last_reminded_at timestamptz,
  reminder_channel text check (reminder_channel in ('whatsapp_web', 'whatsapp_api', 'manual')),
  notes text default '',
  updated_at timestamptz not null default now()
);

-- 12. Inactive Member Followups
create table if not exists public.inactive_followups (
  id text primary key,
  member_id text unique not null references public.members(id) on delete cascade,
  recovery_status text not null check (recovery_status in ('uncontacted', 'contacted', 'recovered', 'dropped')) default 'uncontacted',
  contacted_at timestamptz,
  notes text not null default '',
  updated_by uuid references public.user_profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_inactive_followups_updated_by on public.inactive_followups(updated_by);

-- 13. Public Website Content Tables
create table if not exists public.fitness_programs (
  id text primary key,
  slug text unique not null,
  title text not null,
  short_description text not null,
  full_description text not null,
  image_url text not null,
  intensity text not null,
  duration_per_session text not null,
  recommended_plan_slug text not null,
  highlights jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0
);

create table if not exists public.transformation_stories (
  id text primary key,
  member_name text not null,
  achievement text not null,
  duration text not null,
  before_weight_kg text,
  after_weight_kg text,
  before_image_url text not null,
  after_image_url text not null,
  story text not null,
  is_demo boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists public.gallery_items (
  id text primary key,
  title text not null,
  category text not null,
  image_url text not null,
  caption text not null default '',
  sort_order integer not null default 0
);

create table if not exists public.testimonials (
  id text primary key,
  member_name text not null,
  photo_url text not null,
  rating integer not null check (rating >= 1 and rating <= 5),
  review text not null,
  transformation_summary text not null,
  is_demo boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists public.contact_inquiries (
  id text primary key,
  name text not null,
  phone text not null,
  email text not null,
  interest text not null default 'General Membership',
  message text not null,
  status text not null check (status in ('new', 'contacted', 'converted')) default 'new',
  created_at timestamptz not null default now()
);
