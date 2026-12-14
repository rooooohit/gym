import type {
  AttendanceRecord,
  DietPlan,
  FitnessProgram,
  GalleryItem,
  GymSettings,
  InactiveFollowup,
  MemberProfile,
  MembershipPlan,
  PaymentRecord,
  ReceptionistProfile,
  RenewalTracking,
  TestimonialItem,
  TrainerProfile,
  TransformationStory,
  WorkoutPlan,
} from '../types/gym';
import { addMonthsToDate, toLocalDateString } from '../utils/gymLogic';
import { GYM_MEDIA } from './fitnessMedia';

function daysOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toLocalDateString(d);
}

function isoAtDaysAgo(daysAgo: number, hour: number, minute: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export interface DemoAccountCredential {
  role: 'owner' | 'receptionist' | 'trainer' | 'member';
  label: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  note: string;
}

// Demo credentials shown ONLY in the Login screen Demo Access helper for instant evaluation
export const DEMO_ACCOUNTS: DemoAccountCredential[] = [
  {
    role: 'owner',
    label: 'Owner (Admin)',
    name: 'Vikramaditya Singhania',
    email: 'owner@ironforcefitness.in',
    phone: '+91 98765 43210',
    password: 'IronForce@2026',
    note: 'Full analytics, missing members & CMS settings',
  },
  {
    role: 'receptionist',
    label: 'Receptionist',
    name: 'Priya Shukla',
    email: 'reception@ironforcefitness.in',
    phone: '+91 98390 11220',
    password: 'IronForce@2026',
    note: "Today's attendance, fee entry & renewals",
  },
  {
    role: 'trainer',
    label: 'Trainer',
    name: 'Arjun Rathore',
    email: 'arjun.trainer@ironforcefitness.in',
    phone: '+91 99190 44551',
    password: 'IronForce@2026',
    note: 'Assigned members, workouts & diet builder',
  },
  {
    role: 'member',
    label: 'Member',
    name: 'Rohan Malhotra',
    email: 'rohan.malhotra@example.in',
    phone: '+91 98391 77001',
    password: 'IronForce@2026',
    note: 'Online joining, workout & diet view',
  },
];

export function buildInitialSeedData() {
  const today = toLocalDateString();

  const gymSettings: GymSettings = {
    id: 'default',
    gym_name: 'IRON FORCE FITNESS CLUB',
    tagline: 'BUILD YOUR BODY. BUILD YOUR CONFIDENCE.',
    business_category: 'Premium Fitness & Gym Center',
    location: 'Civil Lines, Kanpur, Uttar Pradesh, India',
    full_address: '14/118, Mall Road, Near Moti Jheel, Civil Lines, Kanpur, Uttar Pradesh 208001',
    phone: '+91 98765 43210',
    email: 'ironforcefitness@gmail.com',
    mon_sat_hours: '5:00 AM – 10:00 PM',
    sunday_hours: '6:00 AM – 12:00 PM',
    instagram_handle: '@ironforcefitness',
    whatsapp_number: '919876543210',
    google_maps_embed_url:
      'https://maps.google.com/maps?q=Civil%20Lines%2C%20Kanpur%2C%20Uttar%20Pradesh%20208001&t=&z=14&ie=UTF8&iwloc=&output=embed',
    owner_name: 'Vikramaditya Singhania',
    owner_bio:
      'Founder & Managing Director at Iron Force Fitness Club, Civil Lines, Kanpur. ACE Certified Conditioning Coach with 12+ years building disciplined strength & body transformation athletes across Uttar Pradesh.',
    hero_headline: 'TRANSFORM YOUR BODY. TRANSFORM YOUR LIFE.',
    hero_subheadline:
      "Kanpur's premier strength, functional conditioning, and body transformation destination in Civil Lines. Competition-grade racks, certified coaches, and smart QR member tracking.",
    about_intro:
      'Built in the heart of Civil Lines, Kanpur, Iron Force Fitness Club combines 12,000 sq. ft. of dark luxury training floor, biomechanically engineered strength equipment, dedicated cardio zones, and result-driven Indian nutrition coaching.',
    mission:
      'To deliver measurable strength, fat-loss, and athletic longevity to every member in Kanpur through structured programming, authentic coaching, and relentless accountability.',
    vision:
      'To be Uttar Pradesh’s benchmark fitness ecosystem where training, nutrition, attendance, and member care operate seamlessly as one.',
    why_choose_us: [
      'Competition-grade Olympic power racks, calibrated plates & Hammer Strength machines',
      '4+ certified Indian transformation, powerlifting & nutrition specialists',
      'Instant QR attendance check-in, digital workout splits & custom Indian diet plans',
      'Hygienic steam & locker suites, open 5:00 AM – 10:00 PM Mon–Sat in Civil Lines',
    ],
    stats_happy_members: '500+',
    stats_expert_trainers: '4+',
    stats_equipment_categories: '20+',
    stats_years_experience: '5+',
    attendance_cooldown_minutes: 120,
    allow_expired_override_global: false,
    whatsapp_renewal_template:
      'Hello [Member Name], your gym membership at Iron Force Fitness Club is expiring soon. Renew your membership to continue your fitness journey!',
    whatsapp_missing_template:
      'Hello [Member Name], we missed seeing you at Iron Force Fitness Club! It has been [Days] days since your last check-in. Come back strong — your trainer is ready for you!',
    whatsapp_api_enabled: false,
    whatsapp_api_endpoint: '',
    whatsapp_phone_number_id: '',
    updated_at: new Date().toISOString(),
  };

  const membershipPlans: MembershipPlan[] = [
    {
      id: 'plan-basic',
      slug: 'basic',
      name: 'BASIC PLAN',
      price_monthly: 999,
      duration_months: 1,
      badge: 'STARTER',
      description: 'Essential floor access for beginners building a steady strength & fitness routine.',
      features: [
        'Gym Access',
        'Basic Equipment',
        'General Workout Guidance',
        'QR Smart Attendance Pass',
        'Locker Room & Shower Access',
      ],
      is_popular: false,
      is_active: true,
      sort_order: 1,
    },
    {
      id: 'plan-pro',
      slug: 'pro',
      name: 'PRO PLAN',
      price_monthly: 1499,
      duration_months: 1,
      badge: 'MOST POPULAR',
      description: 'Complete strength, cardio & structured personal workout programming.',
      features: [
        'Full Gym Access',
        'Personal Workout Plan',
        'Cardio & Strength Training',
        'Trainer Assistance',
        'Cross-Training Zone Access',
      ],
      is_popular: true,
      is_active: true,
      sort_order: 2,
    },
    {
      id: 'plan-premium',
      slug: 'premium',
      name: 'PREMIUM PLAN',
      price_monthly: 2499,
      duration_months: 1,
      badge: 'ELITE TRANSFORMATION',
      description: '1-on-1 dedicated coach, bespoke Indian meal planning & weekly body tracking.',
      features: [
        'All Pro Features',
        'Personal Trainer',
        'Custom Diet Plan',
        'Fitness Progress Tracking',
        'Priority Support',
      ],
      is_popular: false,
      is_active: true,
      sort_order: 3,
    },
  ];

  const trainers: TrainerProfile[] = [
    {
      id: 'trn-1',
      user_id: 'usr-trn-1',
      name: 'Arjun Rathore',
      email: 'arjun.trainer@ironforcefitness.in',
      phone: '+91 99190 44551',
      photo_url: GYM_MEDIA.trainer1,
      qualification: 'ACE Certified Personal Trainer, K11 Master Coach',
      experience_years: 8,
      specialization: 'Strength Training & Hypertrophy',
      bio: 'Former state-level classic physique athlete specializing in progressive overload splits, posture correction, and lean muscle recomp.',
      is_active: true,
      is_demo: true,
      sort_order: 1,
    },
    {
      id: 'trn-2',
      user_id: 'usr-trn-2',
      name: 'Ananya Verma',
      email: 'ananya.trainer@ironforcefitness.in',
      phone: '+91 99190 44552',
      photo_url: GYM_MEDIA.trainer2,
      qualification: 'ISSA Certified Fitness Coach, CrossFit L1',
      experience_years: 6,
      specialization: 'Weight Loss & HIIT Conditioning',
      bio: 'Specializes in sustainable fat-loss transformations for working professionals and women’s strength conditioning in Kanpur.',
      is_active: true,
      is_demo: true,
      sort_order: 2,
    },
    {
      id: 'trn-3',
      user_id: 'usr-trn-3',
      name: 'Kabir Chauhan',
      email: 'kabir.trainer@ironforcefitness.in',
      phone: '+91 99190 44553',
      photo_url: GYM_MEDIA.trainer3,
      qualification: 'NSCA CSCS, Diploma in Sports Nutrition',
      experience_years: 9,
      specialization: 'Powerlifting & Indian Sports Nutrition',
      bio: 'Coaches compound lifting mechanics (squat, bench, deadlift) paired with practical vegetarian and non-vegetarian Indian macro diets.',
      is_active: true,
      is_demo: true,
      sort_order: 3,
    },
    {
      id: 'trn-4',
      user_id: 'usr-trn-4',
      name: 'Meera Nair',
      email: 'meera.trainer@ironforcefitness.in',
      phone: '+91 99190 44554',
      photo_url: GYM_MEDIA.trainer4,
      qualification: 'ACSM Certified Exercise Physiologist, RYT-500',
      experience_years: 7,
      specialization: 'Functional Fitness & Mobility Rehab',
      bio: 'Blends kettlebell athletics, core stability, and joint-friendly athletic conditioning for injury-free peak performance.',
      is_active: true,
      is_demo: true,
      sort_order: 4,
    },
  ];

  const receptionists: ReceptionistProfile[] = [
    {
      id: 'rec-1',
      user_id: 'usr-rec-1',
      name: 'Priya Shukla',
      email: 'reception@ironforcefitness.in',
      phone: '+91 98390 11220',
      shift: 'Morning (5:00 AM – 1:30 PM)',
      is_active: true,
      is_demo: true,
      created_at: isoAtDaysAgo(300, 9, 0),
    },
    {
      id: 'rec-2',
      user_id: 'usr-rec-2',
      name: 'Aman Mishra',
      email: 'aman.desk@ironforcefitness.in',
      phone: '+91 98390 11221',
      shift: 'Evening (1:30 PM – 10:00 PM)',
      is_active: true,
      is_demo: true,
      created_at: isoAtDaysAgo(180, 14, 0),
    },
  ];

  // 50 realistic fictional Indian gym members across Kanpur neighborhoods
  const memberSeeds: Array<{
    name: string;
    gender: 'Male' | 'Female';
    age: number;
    locality: string;
    planId: string;
    trainerId: string | null;
    goal: string;
    joinOffset: number;
    expiryOffset: number;
    status?: 'active' | 'expired' | 'inactive' | 'pending';
    paymentStatus?: 'paid' | 'pending' | 'partial';
    lastVisitDaysAgo: number | null; // null = newly joined, 0 attendance!
    visitCount?: number;
  }> = [
    // Cohort A: Active members checking in TODAY / very recently (1-15)
    { name: 'Rohan Malhotra', gender: 'Male', age: 26, locality: 'Civil Lines, Kanpur', planId: 'plan-premium', trainerId: 'trn-1', goal: 'Lean Muscle Gain & 6-Pack Core', joinOffset: -95, expiryOffset: 55, lastVisitDaysAgo: 0, visitCount: 3 },
    { name: 'Aditi Tiwari', gender: 'Female', age: 24, locality: 'Swaroop Nagar, Kanpur', planId: 'plan-pro', trainerId: 'trn-2', goal: 'Fat Loss & Stamina', joinOffset: -60, expiryOffset: 30, lastVisitDaysAgo: 0, visitCount: 2 },
    { name: 'Siddharth Gupta', gender: 'Male', age: 29, locality: 'Arya Nagar, Kanpur', planId: 'plan-premium', trainerId: 'trn-3', goal: 'Powerlifting Total 500kg', joinOffset: -120, expiryOffset: 60, lastVisitDaysAgo: 0, visitCount: 3 },
    { name: 'Neha Bajpai', gender: 'Female', age: 27, locality: 'Tilak Nagar, Kanpur', planId: 'plan-premium', trainerId: 'trn-4', goal: 'Toning & Core Strength', joinOffset: -45, expiryOffset: 45, lastVisitDaysAgo: 0, visitCount: 2 },
    { name: 'Karan Dixit', gender: 'Male', age: 22, locality: 'Kakadeo, Kanpur', planId: 'plan-basic', trainerId: 'trn-1', goal: 'Beginner Strength', joinOffset: -20, expiryOffset: 10, lastVisitDaysAgo: 0, visitCount: 2 },
    { name: 'Pranav Trivedi', gender: 'Male', age: 31, locality: 'Govind Nagar, Kanpur', planId: 'plan-pro', trainerId: 'trn-1', goal: 'Muscle Hypertrophy', joinOffset: -75, expiryOffset: 15, lastVisitDaysAgo: 0, visitCount: 2 },
    { name: 'Ishita Kapoor', gender: 'Female', age: 25, locality: 'Civil Lines, Kanpur', planId: 'plan-premium', trainerId: 'trn-2', goal: 'Weight Loss (-10 kg)', joinOffset: -50, expiryOffset: 40, lastVisitDaysAgo: 0, visitCount: 2 },
    { name: 'Aryan Saxena', gender: 'Male', age: 23, locality: 'Gumti No. 5, Kanpur', planId: 'plan-pro', trainerId: 'trn-3', goal: 'Athletic Conditioning', joinOffset: -40, expiryOffset: 20, lastVisitDaysAgo: 1, visitCount: 2 },
    { name: 'Ritika Srivastava', gender: 'Female', age: 28, locality: 'Harsh Nagar, Kanpur', planId: 'plan-basic', trainerId: 'trn-2', goal: 'Daily Fitness & Cardio', joinOffset: -25, expiryOffset: 35, lastVisitDaysAgo: 1, visitCount: 2 },
    { name: 'Devansh Joshi', gender: 'Male', age: 34, locality: 'Saket Nagar, Kanpur', planId: 'plan-premium', trainerId: 'trn-1', goal: 'Body Recomposition', joinOffset: -110, expiryOffset: 70, lastVisitDaysAgo: 2, visitCount: 2 },
    { name: 'Shreya Pandey', gender: 'Female', age: 26, locality: 'Kidwai Nagar, Kanpur', planId: 'plan-pro', trainerId: 'trn-4', goal: 'Mobility & Posture', joinOffset: -65, expiryOffset: 25, lastVisitDaysAgo: 2, visitCount: 1 },
    { name: 'Harshvardhan Dubey', gender: 'Male', age: 27, locality: 'Civil Lines, Kanpur', planId: 'plan-premium', trainerId: 'trn-3', goal: 'Strength & Deadlifts', joinOffset: -85, expiryOffset: 95, lastVisitDaysAgo: 3, visitCount: 2 },
    { name: 'Muskan Awasthi', gender: 'Female', age: 23, locality: 'Lajpat Nagar, Kanpur', planId: 'plan-pro', trainerId: 'trn-2', goal: 'Inch Loss & HIIT', joinOffset: -35, expiryOffset: 25, lastVisitDaysAgo: 3, visitCount: 1 },
    { name: 'Yashwant Rajput', gender: 'Male', age: 30, locality: 'Panki, Kanpur', planId: 'plan-basic', trainerId: 'trn-4', goal: 'General Fitness', joinOffset: -18, expiryOffset: 12, lastVisitDaysAgo: 4, visitCount: 1 },
    { name: 'Tanvi Khare', gender: 'Female', age: 29, locality: 'Swaroop Nagar, Kanpur', planId: 'plan-premium', trainerId: 'trn-4', goal: 'Post-Pregnancy Core Recovery', joinOffset: -90, expiryOffset: 90, lastVisitDaysAgo: 4, visitCount: 1 },

    // Cohort B: Expiring TODAY (0 days) & Within 7 Days (1-7 days) (16-24)
    { name: 'Ankit Sharma', gender: 'Male', age: 25, locality: 'Kakadeo, Kanpur', planId: 'plan-pro', trainerId: 'trn-1', goal: 'Chest & Arms Hypertrophy', joinOffset: -30, expiryOffset: 0, lastVisitDaysAgo: 1, visitCount: 1 },
    { name: 'Pooja Chaturvedi', gender: 'Female', age: 32, locality: 'Civil Lines, Kanpur', planId: 'plan-premium', trainerId: 'trn-2', goal: 'Weight Loss & Diet', joinOffset: -30, expiryOffset: 0, lastVisitDaysAgo: 2, visitCount: 1 },
    { name: 'Gaurav Agnihotri', gender: 'Male', age: 28, locality: 'Barra, Kanpur', planId: 'plan-basic', trainerId: 'trn-3', goal: 'Strength Basics', joinOffset: -28, expiryOffset: 2, lastVisitDaysAgo: 3, visitCount: 1 },
    { name: 'Nandini Tripathi', gender: 'Female', age: 24, locality: 'Arya Nagar, Kanpur', planId: 'plan-pro', trainerId: 'trn-2', goal: 'Cardio & Toning', joinOffset: -27, expiryOffset: 3, lastVisitDaysAgo: 2, visitCount: 1 },
    { name: 'Vivek Nigam', gender: 'Male', age: 35, locality: 'Govind Nagar, Kanpur', planId: 'plan-premium', trainerId: 'trn-1', goal: 'Fat Loss & Cholesterol Control', joinOffset: -85, expiryOffset: 5, lastVisitDaysAgo: 1, visitCount: 1 },
    { name: 'Rashi Katiyar', gender: 'Female', age: 27, locality: 'Kalyanpur, Kanpur', planId: 'plan-basic', trainerId: 'trn-4', goal: 'Flexibility & Endurance', joinOffset: -24, expiryOffset: 6, lastVisitDaysAgo: 5, visitCount: 1 },
    { name: 'Mayank Bhadoria', gender: 'Male', age: 26, locality: 'Shastri Nagar, Kanpur', planId: 'plan-pro', trainerId: 'trn-3', goal: 'Strength & Conditioning', joinOffset: -53, expiryOffset: 7, lastVisitDaysAgo: 2, visitCount: 1 },

    // Cohort C: Expiring Within 8–15 Days (23-28)
    { name: 'Deepak Kesarwani', gender: 'Male', age: 33, locality: 'Birhana Road, Kanpur', planId: 'plan-pro', trainerId: 'trn-1', goal: 'Upper Body Mass', joinOffset: -51, expiryOffset: 9, lastVisitDaysAgo: 3, visitCount: 1 },
    { name: 'Sakshi Sengar', gender: 'Female', age: 22, locality: 'Civil Lines, Kanpur', planId: 'plan-premium', trainerId: 'trn-2', goal: 'Athletic Tone', joinOffset: -80, expiryOffset: 10, lastVisitDaysAgo: 1, visitCount: 1 },
    { name: 'Nikhil Dwivedi', gender: 'Male', age: 29, locality: 'Jajmau, Kanpur', planId: 'plan-basic', trainerId: 'trn-3', goal: 'General Fitness', joinOffset: -19, expiryOffset: 11, lastVisitDaysAgo: 4, visitCount: 1 },
    { name: 'Meenakshi Yadav', gender: 'Female', age: 31, locality: 'Kidwai Nagar, Kanpur', planId: 'plan-pro', trainerId: 'trn-4', goal: 'Weight Management', joinOffset: -47, expiryOffset: 13, lastVisitDaysAgo: 5, visitCount: 1 },
    { name: 'Rajat Chauhan', gender: 'Male', age: 24, locality: 'Ashok Nagar, Kanpur', planId: 'plan-premium', trainerId: 'trn-1', goal: 'Bodybuilding Prep', joinOffset: -76, expiryOffset: 14, lastVisitDaysAgo: 2, visitCount: 1 },

    // Cohort D: Expired Memberships (28-33)
    { name: 'Saurabh Tandon', gender: 'Male', age: 36, locality: 'Swaroop Nagar, Kanpur', planId: 'plan-pro', trainerId: 'trn-3', goal: 'Core & Back Rehab', joinOffset: -65, expiryOffset: -5, status: 'expired', lastVisitDaysAgo: 8, visitCount: 1 },
    { name: 'Kavita Mehrotra', gender: 'Female', age: 30, locality: 'Tilak Nagar, Kanpur', planId: 'plan-basic', trainerId: 'trn-2', goal: 'Weight Loss', joinOffset: -42, expiryOffset: -12, status: 'expired', lastVisitDaysAgo: 16, visitCount: 1 },
    { name: 'Abhinav Bajpai', gender: 'Male', age: 25, locality: 'Kakadeo, Kanpur', planId: 'plan-premium', trainerId: 'trn-1', goal: 'Lean Bulking', joinOffset: -102, expiryOffset: -10, status: 'expired', lastVisitDaysAgo: 12, visitCount: 1 },
    { name: 'Pallavi Garg', gender: 'Female', age: 28, locality: 'Civil Lines, Kanpur', planId: 'plan-pro', trainerId: 'trn-4', goal: 'Functional Strength', joinOffset: -70, expiryOffset: -3, status: 'expired', lastVisitDaysAgo: 6, visitCount: 1 },
    { name: 'Tushar Seth', gender: 'Male', age: 32, locality: 'Mall Road, Kanpur', planId: 'plan-basic', trainerId: null, goal: 'Cardio Fitness', joinOffset: -95, expiryOffset: -25, status: 'expired', lastVisitDaysAgo: 32, visitCount: 1 },

    // Cohort E: Active/Paid Members who are MISSING 7+ / 15+ / 30+ Days WITH valid attendance history (33-44)
    { name: 'Shubham Rastogi', gender: 'Male', age: 27, locality: 'Harsh Nagar, Kanpur', planId: 'plan-pro', trainerId: 'trn-1', goal: 'Shoulder & Back Growth', joinOffset: -45, expiryOffset: 45, lastVisitDaysAgo: 9, visitCount: 1 },
    { name: 'Divya Kulshrestha', gender: 'Female', age: 26, locality: 'Swaroop Nagar, Kanpur', planId: 'plan-premium', trainerId: 'trn-2', goal: 'Weight Loss (-8 kg)', joinOffset: -55, expiryOffset: 35, lastVisitDaysAgo: 11, visitCount: 1 },
    { name: 'Prateek Johri', gender: 'Male', age: 30, locality: 'Civil Lines, Kanpur', planId: 'plan-basic', trainerId: 'trn-3', goal: 'Strength & Stamina', joinOffset: -40, expiryOffset: 20, lastVisitDaysAgo: 14, visitCount: 1 },
    { name: 'Nidhi Agarwal', gender: 'Female', age: 29, locality: 'Arya Nagar, Kanpur', planId: 'plan-pro', trainerId: 'trn-4', goal: 'Core & Flexibility', joinOffset: -65, expiryOffset: 25, lastVisitDaysAgo: 17, visitCount: 1 },
    { name: 'Rishabh Khanna', gender: 'Male', age: 28, locality: 'Tilak Nagar, Kanpur', planId: 'plan-premium', trainerId: 'trn-1', goal: 'Muscle Mass', joinOffset: -75, expiryOffset: 45, lastVisitDaysAgo: 21, visitCount: 1 },
    { name: 'Swati Bhargava', gender: 'Female', age: 34, locality: 'Saket Nagar, Kanpur', planId: 'plan-basic', trainerId: 'trn-2', goal: 'Fat Burn', joinOffset: -50, expiryOffset: 40, lastVisitDaysAgo: 24, visitCount: 1 },
    { name: 'Kunal Chhabra', gender: 'Male', age: 31, locality: 'Gumti No. 5, Kanpur', planId: 'plan-pro', trainerId: 'trn-3', goal: 'Strength Conditioning', joinOffset: -80, expiryOffset: 40, lastVisitDaysAgo: 31, visitCount: 1 },
    { name: 'Aishwarya Dubey', gender: 'Female', age: 25, locality: 'Civil Lines, Kanpur', planId: 'plan-premium', trainerId: 'trn-4', goal: 'Athletic Conditioning', joinOffset: -90, expiryOffset: 90, lastVisitDaysAgo: 35, visitCount: 1 },
    { name: 'Mohit Ahuja', gender: 'Male', age: 37, locality: 'Swaroop Nagar, Kanpur', planId: 'plan-pro', trainerId: 'trn-1', goal: 'Heart Health & Fat Loss', joinOffset: -115, expiryOffset: 65, lastVisitDaysAgo: 40, visitCount: 1 },
    { name: 'Garima Mishra', gender: 'Female', age: 27, locality: 'Govind Nagar, Kanpur', planId: 'plan-basic', trainerId: 'trn-2', goal: 'Toning & Stamina', joinOffset: -70, expiryOffset: 20, lastVisitDaysAgo: 18, visitCount: 1 },
    { name: 'Varun Khatri', gender: 'Male', age: 24, locality: 'Kakadeo, Kanpur', planId: 'plan-pro', trainerId: 'trn-3', goal: 'Weight Gain & Strength', joinOffset: -60, expiryOffset: 30, lastVisitDaysAgo: 10, visitCount: 1 },
    { name: 'Sonal Chawla', gender: 'Female', age: 30, locality: 'Lajpat Nagar, Kanpur', planId: 'plan-premium', trainerId: 'trn-4', goal: 'Pilates-Strength Hybrid', joinOffset: -85, expiryOffset: 35, lastVisitDaysAgo: 27, visitCount: 1 },

    // Cohort F: Brand-New Registered Members with ZERO attendance history yet (45-50)
    // IMPORTANT: Must NEVER appear in Screen 11 Missing Members!
    { name: 'Aarav Pratap Singh', gender: 'Male', age: 21, locality: 'Civil Lines, Kanpur', planId: 'plan-premium', trainerId: 'trn-1', goal: 'Lean Muscle Gain', joinOffset: -12, expiryOffset: 78, lastVisitDaysAgo: null },
    { name: 'Diya Malhotra', gender: 'Female', age: 23, locality: 'Swaroop Nagar, Kanpur', planId: 'plan-pro', trainerId: 'trn-2', goal: 'Weight Loss & Strength', joinOffset: -10, expiryOffset: 20, lastVisitDaysAgo: null },
    { name: 'Harshil Verma', gender: 'Male', age: 26, locality: 'Kalyanpur, Kanpur', planId: 'plan-basic', trainerId: null, goal: 'Beginner Fitness', joinOffset: -8, expiryOffset: 22, lastVisitDaysAgo: null },
    { name: 'kritika Chauhan', gender: 'Female', age: 25, locality: 'Arya Nagar, Kanpur', planId: 'plan-pro', trainerId: 'trn-4', goal: 'Mobility & Core', joinOffset: -3, expiryOffset: 27, lastVisitDaysAgo: null },
    { name: 'Vanshika Tiwari', gender: 'Female', age: 22, locality: 'Tilak Nagar, Kanpur', planId: 'plan-premium', trainerId: 'trn-2', goal: 'Fat Loss Transformation', joinOffset: -1, expiryOffset: 89, paymentStatus: 'pending', lastVisitDaysAgo: null },
    { name: 'Ujjwal Srivastava', gender: 'Male', age: 28, locality: 'Kidwai Nagar, Kanpur', planId: 'plan-pro', trainerId: 'trn-3', goal: 'Strength & Conditioning', joinOffset: 0, expiryOffset: 30, paymentStatus: 'pending', lastVisitDaysAgo: null },
  ];

  const planLookup = new Map(membershipPlans.map((p) => [p.id, p]));
  const trainerLookup = new Map(trainers.map((t) => [t.id, t]));

  const members: MemberProfile[] = memberSeeds.map((seed, idx) => {
    const num = idx + 1;
    const code = `IFF-2026-${String(num).padStart(4, '0')}`;
    const id = `mem-${String(num).padStart(3, '0')}`;
    const plan = planLookup.get(seed.planId)!;
    const trainer = seed.trainerId ? trainerLookup.get(seed.trainerId) : null;
    const joiningDate = daysOffset(seed.joinOffset);
    const expiryDate = daysOffset(seed.expiryOffset);
    const effectiveStatus = seed.status ?? (expiryDate >= today ? 'active' : 'expired');
    const cleanName = seed.name.replace(/\b\w/g, (c) => c.toUpperCase());
    const emailSlug = cleanName.toLowerCase().replace(/\s+/g, '.');
    return {
      id,
      user_id: idx === 0 ? 'usr-mem-1' : null,
      member_code: code,
      qr_token: `QR-${code}-KANPUR`,
      full_name: cleanName,
      phone: idx === 0 ? '+91 98391 77001' : `+91 9839${String(100000 + num * 137).slice(0, 6)}`,
      email: idx === 0 ? 'rohan.malhotra@example.in' : `${emailSlug}@example.in`,
      age: seed.age,
      gender: seed.gender,
      address: seed.locality,
      fitness_goal: seed.goal,
      plan_id: plan.id,
      plan_name: plan.name,
      plan_price: plan.price_monthly,
      trainer_id: trainer?.id ?? null,
      trainer_name: trainer?.name ?? null,
      joining_date: joiningDate,
      expiry_date: expiryDate,
      status: effectiveStatus,
      payment_status: seed.paymentStatus ?? 'paid',
      allow_attendance_override: false,
      emergency_contact: `+91 94150 ${String(10000 + num * 17).slice(0, 5)}`,
      is_demo: true,
      created_at: isoAtDaysAgo(Math.max(0, -seed.joinOffset), 10, 15),
    };
  });

  // 35+ sample attendance records spanning today, past week, and inactive gaps
  const attendance: AttendanceRecord[] = [];
  let attSeq = 1;
  memberSeeds.forEach((seed, idx) => {
    if (seed.lastVisitDaysAgo === null) return;
    const m = members[idx];
    const count = seed.visitCount ?? 1;
    for (let c = 0; c < count; c++) {
      const daysAgo = seed.lastVisitDaysAgo + c * 2;
      const hour = c === 0 && seed.lastVisitDaysAgo === 0 ? 6 + (idx % 12) : 7 + (idx % 11);
      const minute = (idx * 11 + c * 7) % 55;
      attendance.push({
        id: `att-${String(attSeq++).padStart(3, '0')}`,
        member_id: m.id,
        member_code: m.member_code,
        member_name: m.full_name,
        membership_status_at_checkin: m.status,
        check_in_at: isoAtDaysAgo(daysAgo, hour, minute),
        check_in_date: daysOffset(-daysAgo),
        method: idx % 5 === 0 ? 'manual' : 'qr',
        verified_by_name: idx % 5 === 0 ? 'Priya Shukla' : 'QR Smart Gate',
        override_used: false,
        notes: idx % 5 === 0 ? 'Desk assisted check-in' : 'Verified QR Pass',
        is_demo: true,
      });
    }
  });

  // 24 sample payment records spanning today, this month, past 5 months, renewals & pending
  const paymentMethods: Array<'Cash' | 'UPI' | 'Card' | 'Online'> = ['UPI', 'Cash', 'Card', 'Online'];
  const payments: PaymentRecord[] = [];
  for (let i = 0; i < 24; i++) {
    const member = members[i % members.length];
    const plan = planLookup.get(member.plan_id)!;
    const durationMonths = i % 4 === 0 ? 3 : 1;
    const daysAgo =
      i < 3 ? 0 : i < 8 ? i : i < 14 ? i * 2 : 30 * ((i % 5) + 1);
    const pDate = daysOffset(-daysAgo);
    const isPending = member.payment_status === 'pending' && i >= 22;
    const pType = i % 3 === 1 ? 'renewal' : 'new_joining';
    payments.push({
      id: `pay-${String(i + 1).padStart(3, '0')}`,
      receipt_number: `RCP-2026-${String(1001 + i)}`,
      member_id: member.id,
      member_code: member.member_code,
      member_name: member.full_name,
      member_phone: member.phone,
      plan_id: plan.id,
      plan_name: plan.name,
      amount: plan.price_monthly * durationMonths,
      payment_method: paymentMethods[i % paymentMethods.length],
      payment_date: pDate,
      duration_months: durationMonths,
      payment_type: pType,
      payment_status: isPending ? 'pending' : 'completed',
      previous_expiry_date: pType === 'renewal' ? daysOffset(-daysAgo) : null,
      new_expiry_date: addMonthsToDate(pDate, durationMonths),
      recorded_by_name: i % 2 === 0 ? 'Priya Shukla' : 'Aman Mishra',
      notes: pType === 'renewal' ? 'Membership renewal' : 'Joining fee payment',
      is_demo: true,
      created_at: isoAtDaysAgo(daysAgo, 11, 20),
    });
  }

  // 10 realistic workout plans assigned to members
  const workoutTemplates = [
    {
      title: 'Push / Pull / Legs Hypertrophy Split',
      category: 'Muscle Building',
      goal: 'Lean Muscle Gain & Strength',
      notes: 'Increase barbell compound lifts by 2.5 kg every 2 weeks while maintaining crisp form.',
      progress: 72,
      days: [
        {
          day: 'Monday & Thursday',
          focus: 'Push (Chest, Shoulders, Triceps)',
          exercises: [
            { name: 'Barbell Bench Press', sets: '4', reps: '8-10', rest: '90s', instructions: 'Retract scapulae, lower bar to mid-chest with 2s eccentric.' },
            { name: 'Incline Dumbbell Press', sets: '3', reps: '10-12', rest: '75s', instructions: '30-degree bench angle, full stretch at bottom.' },
            { name: 'Overhead Dumbbell Shoulder Press', sets: '3', reps: '10', rest: '75s', instructions: 'Brace core tightly, avoid lower back arch.' },
            { name: 'Rope Triceps Pushdown', sets: '3', reps: '12-15', rest: '60s', instructions: 'Lock elbows at sides and flare rope at bottom.' },
          ],
        },
        {
          day: 'Tuesday & Friday',
          focus: 'Pull (Back, Rear Delts, Biceps)',
          exercises: [
            { name: 'Weighted Pull-Ups / Lat Pulldown', sets: '4', reps: '8-10', rest: '90s', instructions: 'Drive elbows toward hips, pause at chest.' },
            { name: 'Chest-Supported T-Bar Row', sets: '3', reps: '10-12', rest: '75s', instructions: 'Squeeze mid-back for 1 second each rep.' },
            { name: 'Face Pulls', sets: '3', reps: '15', rest: '60s', instructions: 'Pull toward forehead with external rotation.' },
            { name: 'EZ-Bar Bicep Curls', sets: '3', reps: '10-12', rest: '60s', instructions: 'Controlled eccentric, zero torso swing.' },
          ],
        },
        {
          day: 'Wednesday & Saturday',
          focus: 'Legs & Core Conditioning',
          exercises: [
            { name: 'Barbell Back Squat', sets: '4', reps: '6-8', rest: '120s', instructions: 'Break at hips and knees together, hit parallel depth.' },
            { name: 'Romanian Deadlift', sets: '3', reps: '10', rest: '90s', instructions: 'Hinge hips backward, keep bar close to shins.' },
            { name: 'Walking Dumbbell Lunges', sets: '3', reps: '12/leg', rest: '75s', instructions: 'Keep upright torso and drive through front heel.' },
            { name: 'Hanging Leg Raises', sets: '3', reps: '15', rest: '60s', instructions: 'Posterior pelvic tilt at top without swinging.' },
          ],
        },
      ],
    },
    {
      title: 'Metabolic Fat-Loss & HIIT Circuit',
      category: 'Weight Loss',
      goal: 'Sustainable Fat Loss & Conditioning',
      notes: 'Target 8,500+ daily steps alongside 4 weekly strength + metabolic conditioning circuits.',
      progress: 64,
      days: [
        {
          day: 'Monday & Thursday',
          focus: 'Full Body Resistance + Battle Ropes',
          exercises: [
            { name: 'Goblet Squat', sets: '4', reps: '12-15', rest: '45s', instructions: 'Keep chest proud and elbows inside knees.' },
            { name: 'Dumbbell Push Press', sets: '3', reps: '12', rest: '45s', instructions: 'Use slight leg dip to drive dumbbells overhead.' },
            { name: 'Battle Rope Alternating Waves', sets: '4', reps: '30 sec', rest: '30s', instructions: 'Stay in athletic half-squat, maintain steady wave tempo.' },
            { name: 'Mountain Climbers', sets: '3', reps: '40 sec', rest: '30s', instructions: 'Keep hips level and drive knees rapidly.' },
          ],
        },
        {
          day: 'Tuesday & Friday',
          focus: 'Lower Body & Assault Bike Intervals',
          exercises: [
            { name: 'Kettlebell Swings', sets: '4', reps: '15', rest: '45s', instructions: 'Explosive hip snap, arms act only as ropes.' },
            { name: 'Step-Ups with Dumbbells', sets: '3', reps: '12/leg', rest: '45s', instructions: 'Control descent without pushing off back foot.' },
            { name: 'Assault Bike Sprint Intervals', sets: '6', reps: '20s hard / 40s easy', rest: '0s', instructions: 'Push and pull handles aggressively during sprint phase.' },
          ],
        },
      ],
    },
    {
      title: 'Powerlifting Peak Strength Block',
      category: 'Strength Training',
      goal: 'Compound Barbell Strength',
      notes: 'Focus on RPE 7.5–8.5 on primary lifts; log barbell loads each session.',
      progress: 81,
      days: [
        {
          day: 'Monday & Thursday',
          focus: 'Squat & Bench Force Production',
          exercises: [
            { name: 'Competition Barbell Squat', sets: '5', reps: '5', rest: '150s', instructions: 'Big diaphragmatic brace before every descent.' },
            { name: 'Paused Bench Press', sets: '4', reps: '5', rest: '120s', instructions: '1-second dead pause on chest before pressing.' },
            { name: 'Bulgarian Split Squat', sets: '3', reps: '8/leg', rest: '90s', instructions: 'Full knee flexion with controlled tempo.' },
          ],
        },
        {
          day: 'Wednesday & Saturday',
          focus: 'Deadlift & Posterior Chain',
          exercises: [
            { name: 'Conventional Barbell Deadlift', sets: '4', reps: '4', rest: '180s', instructions: 'Pull slack out of the bar before initiating leg drive.' },
            { name: 'Barbell Pendlay Row', sets: '4', reps: '8', rest: '90s', instructions: 'Explode bar from floor to lower sternum.' },
            { name: 'Weighted Plank Hold', sets: '3', reps: '45 sec', rest: '60s', instructions: 'Squeeze glutes and brace abs hard.' },
          ],
        },
      ],
    },
  ];

  const workoutPlans: WorkoutPlan[] = members.slice(0, 10).map((m, i) => {
    const tpl = workoutTemplates[i % workoutTemplates.length];
    const trainerId = m.trainer_id ?? trainers[i % trainers.length].id;
    const trainer = trainerLookup.get(trainerId)!;
    return {
      id: `wp-${String(i + 1).padStart(3, '0')}`,
      member_id: m.id,
      member_name: m.full_name,
      trainer_id: trainer.id,
      trainer_name: trainer.name,
      title: tpl.title,
      category: tpl.category,
      fitness_goal: m.fitness_goal || tpl.goal,
      progress_notes: tpl.notes,
      progress_percent: tpl.progress,
      weekly_schedule: tpl.days,
      is_demo: true,
      updated_at: isoAtDaysAgo(i + 1, 16, 0),
    };
  });

  // 10 realistic Indian Diet Plans assigned to members
  const dietPlans: DietPlan[] = members.slice(0, 10).map((m, i) => {
    const isFatLoss = m.fitness_goal.toLowerCase().includes('loss') || m.fitness_goal.toLowerCase().includes('fat');
    const trainerId = m.trainer_id ?? trainers[i % trainers.length].id;
    const trainer = trainerLookup.get(trainerId)!;
    return {
      id: `dp-${String(i + 1).padStart(3, '0')}`,
      member_id: m.id,
      member_name: m.full_name,
      trainer_id: trainer.id,
      trainer_name: trainer.name,
      title: isFatLoss ? 'High-Protein Calorie Deficit (Indian Plan)' : 'Lean Muscle Recomp (Indian Macro Plan)',
      daily_water_liters: isFatLoss ? 4.0 : 4.5,
      nutrition_notes: isFatLoss
        ? 'Prioritize 1.8g protein/kg bodyweight. Keep cooking oil under 15ml/day and avoid sugary chai/beverages.'
        : 'Hit steady complex carbs pre-workout and high-leucine protein within 60 mins post-training.',
      meals: [
        {
          slot: 'Breakfast',
          timing: '7:30 AM',
          items: isFatLoss
            ? [
                { food_item: 'Moong Dal Chilla with Paneer Filling', quantity: '2 chillas + 60g paneer', calories: '340 kcal' },
                { food_item: 'Boiled Egg Whites / Black Coffee', quantity: '3 whites + 1 cup', calories: '60 kcal' },
              ]
            : [
                { food_item: 'Masala Oats with Whey Protein & Chia', quantity: '70g oats + 1 scoop whey', calories: '460 kcal' },
                { food_item: 'Whole Eggs + Brown Bread Toast', quantity: '3 eggs + 2 slices', calories: '320 kcal' },
              ],
        },
        {
          slot: 'Morning Snacks',
          timing: '11:00 AM',
          items: [
            { food_item: 'Roasted Makhana / Sprouts Chaat', quantity: '1 bowl (40g)', calories: '160 kcal' },
            { food_item: 'Soaked Almonds & Walnuts', quantity: '6 almonds + 2 walnuts', calories: '110 kcal' },
          ],
        },
        {
          slot: 'Lunch',
          timing: '1:30 PM',
          items: isFatLoss
            ? [
                { food_item: 'Grilled Chicken Breast / Low-Fat Paneer Bhurji', quantity: '150g', calories: '280 kcal' },
                { food_item: 'Multigrain Roti + Yellow Dal + Cucumber Salad', quantity: '2 rotis + 1 bowl dal', calories: '340 kcal' },
              ]
            : [
                { food_item: 'Chicken Breast / Soya & Paneer Curry', quantity: '180g', calories: '340 kcal' },
                { food_item: 'Steamed Basmati Rice + Rajma/Dal + Curd', quantity: '200g cooked rice + 150g curd', calories: '450 kcal' },
              ],
        },
        {
          slot: 'Evening Snacks',
          timing: '5:30 PM (Pre-Workout)',
          items: [
            { food_item: 'Banana + Peanut Butter / Black Coffee', quantity: '1 medium banana + 1 tbsp PB', calories: '210 kcal' },
            { food_item: 'Roasted Chana', quantity: '35g', calories: '125 kcal' },
          ],
        },
        {
          slot: 'Dinner',
          timing: '8:45 PM',
          items: [
            { food_item: 'Tandoori Paneer / Fish Tikka / Tofu Stir-Fry', quantity: '150g', calories: '290 kcal' },
            { food_item: 'Sauteed Broccoli, Bell Peppers & Clear Soup', quantity: '1 large bowl', calories: '140 kcal' },
          ],
        },
      ],
      is_demo: true,
      updated_at: isoAtDaysAgo(i + 1, 17, 30),
    };
  });

  // Renewal records & Inactive follow-ups
  const renewalRecords: RenewalTracking[] = [];
  const inactiveFollowups: InactiveFollowup[] = [
    {
      id: 'inf-1',
      member_id: members[33].id,
      recovery_status: 'contacted',
      contacted_at: isoAtDaysAgo(1, 15, 0),
      notes: 'Called on phone; member had office travel in Lucknow, returning Monday.',
      updated_at: isoAtDaysAgo(1, 15, 0),
    },
    {
      id: 'inf-2',
      member_id: members[38].id,
      recovery_status: 'uncontacted',
      notes: '',
      updated_at: isoAtDaysAgo(0, 10, 0),
    },
  ];

  // 8 Fitness Programs (Section 4)
  const fitnessPrograms: FitnessProgram[] = [
    {
      id: 'prog-1',
      slug: 'weight-training',
      title: 'Weight Training',
      short_description: 'Structured progressive resistance training with calibrated dumbbells, cables, and selectorized machines.',
      full_description: 'Master movement patterns, build dense lean muscle, and boost resting metabolic rate with periodized weight training guided by our Kanpur floor coaches.',
      image_url: GYM_MEDIA.weightTraining,
      intensity: 'Beginner to Pro',
      duration_per_session: '60 mins',
      recommended_plan_slug: 'basic',
      highlights: ['Calibrated dumbbells up to 60 kg', 'Isolated cable & plate-loaded stations', 'Posture & tempo supervision'],
      sort_order: 1,
    },
    {
      id: 'prog-2',
      slug: 'strength-training',
      title: 'Strength Training',
      short_description: 'Barbell squat, bench, deadlift, and overhead press progressions built for raw force and bone density.',
      full_description: 'Engineered around Olympic power racks and competition barbells to take your absolute strength numbers higher safely with RPE tracking.',
      image_url: GYM_MEDIA.strengthTraining,
      intensity: 'Intermediate to Advanced',
      duration_per_session: '75 mins',
      recommended_plan_slug: 'pro',
      highlights: ['Competition Olympic power racks', 'Compound lift form audits', 'Weekly overload tracking'],
      sort_order: 2,
    },
    {
      id: 'prog-3',
      slug: 'cardio-training',
      title: 'Cardio Training',
      short_description: 'Heart-rate zone conditioning on curved treadmills, rowers, ski-ergs, and spin bikes.',
      full_description: 'Build unstoppable cardiovascular stamina and aerobic capacity using both steady-state Zone 2 conditioning and explosive interval blocks.',
      image_url: GYM_MEDIA.cardioTraining,
      intensity: 'All Levels',
      duration_per_session: '45 mins',
      recommended_plan_slug: 'basic',
      highlights: ['Commercial curved treadmills & bikes', 'Heart-rate recovery protocols', 'Zero-impact elliptical options'],
      sort_order: 3,
    },
    {
      id: 'prog-4',
      slug: 'weight-loss',
      title: 'Weight Loss',
      short_description: 'High-burn metabolic circuits combined with practical Indian calorie-deficit nutrition.',
      full_description: 'Burn stubborn body fat while preserving hard-earned lean muscle through science-backed HIIT workouts and weekly body composition check-ins.',
      image_url: GYM_MEDIA.weightLoss,
      intensity: 'Moderate to High',
      duration_per_session: '60 mins',
      recommended_plan_slug: 'premium',
      highlights: ['High-output fat burn circuits', 'Customized Indian home-food diet plan', 'Weekly inch & weight tracking'],
      sort_order: 4,
    },
    {
      id: 'prog-5',
      slug: 'muscle-building',
      title: 'Muscle Building',
      short_description: 'Hypertrophy splits engineered for balanced aesthetics, symmetry, and protein synthesis.',
      full_description: 'Push-Pull-Legs and Upper-Lower hypertrophy blocks designed with optimal training volume, mechanical tension, and recovery macros.',
      image_url: GYM_MEDIA.muscleBuilding,
      intensity: 'Intermediate to Advanced',
      duration_per_session: '70 mins',
      recommended_plan_slug: 'pro',
      highlights: ['Volume-periodized hypertrophy splits', 'Mind-muscle connection coaching', 'Surplus macro targets'],
      sort_order: 5,
    },
    {
      id: 'prog-6',
      slug: 'personal-training',
      title: 'Personal Training',
      short_description: 'Dedicated 1-on-1 coaching with custom workout programming, diet sheets, and daily accountability.',
      full_description: 'Get undivided attention from an ACE/ISSA certified Iron Force coach who adapts every rep, meal, and recovery day to your exact lifestyle.',
      image_url: GYM_MEDIA.personalTraining,
      intensity: '100% Personalized',
      duration_per_session: '60 mins',
      recommended_plan_slug: 'premium',
      highlights: ['Dedicated personal trainer', 'Custom workout & Indian diet chart', 'Priority WhatsApp & gym support'],
      sort_order: 6,
    },
    {
      id: 'prog-7',
      slug: 'cross-training',
      title: 'Cross Training',
      short_description: 'High-energy athletic turf sessions with battle ropes, sled pushes, box jumps, and kettlebells.',
      full_description: 'Break plateaus with varied, multi-planar conditioning workouts that develop explosiveness, grip endurance, and athletic agility.',
      image_url: GYM_MEDIA.crossTraining,
      intensity: 'High Intensity',
      duration_per_session: '50 mins',
      recommended_plan_slug: 'pro',
      highlights: ['25-meter indoor athletic sled turf', 'Battle ropes, slam balls & plyo boxes', 'Small-group competitive energy'],
      sort_order: 7,
    },
    {
      id: 'prog-8',
      slug: 'functional-fitness',
      title: 'Functional Fitness',
      short_description: 'Real-world core stability, joint mobility, and injury-prevention movement training.',
      full_description: 'Enhance everyday strength, spinal stability, and pain-free range of motion using kettlebells, TRX suspension, and mobility flows.',
      image_url: GYM_MEDIA.functionalFitness,
      intensity: 'All Levels',
      duration_per_session: '50 mins',
      recommended_plan_slug: 'pro',
      highlights: ['Core & rotational power work', 'Desk-posture & shoulder rehab', 'TRX & kettlebell mastery'],
      sort_order: 8,
    },
  ];

  // 8 Fictional Transformation Gallery Entries (Section 7 & 27)
  const transformationStories: TransformationStory[] = [
    {
      id: 'trf-1',
      member_name: 'Rohan Malhotra (Sample)',
      achievement: '-16 kg Fat Loss & Lean Abs',
      duration: '5 Months',
      before_weight_kg: '92 kg',
      after_weight_kg: '76 kg',
      before_image_url: GYM_MEDIA.barbellDark,
      after_image_url: GYM_MEDIA.trainer1,
      story: 'Joined Iron Force in Civil Lines with high stress and zero routine. Coach Arjun structured a 5-day split and clean Indian macro diet that dropped 16 kg sustainably.',
      is_demo: true,
      sort_order: 1,
    },
    {
      id: 'trf-2',
      member_name: 'Aditi Tiwari (Sample)',
      achievement: '-12 kg & Core Toning',
      duration: '4 Months',
      before_weight_kg: '74 kg',
      after_weight_kg: '62 kg',
      before_image_url: GYM_MEDIA.weightLoss,
      after_image_url: GYM_MEDIA.trainer2,
      story: 'Switched from endless crash dieting to strength training + HIIT under Coach Ananya. Gained energy, dropped 4 dress sizes, and ran her first 10K.',
      is_demo: true,
      sort_order: 2,
    },
    {
      id: 'trf-3',
      member_name: 'Siddharth Gupta (Sample)',
      achievement: '+9 kg Lean Muscle Mass',
      duration: '6 Months',
      before_weight_kg: '63 kg',
      after_weight_kg: '72 kg',
      before_image_url: GYM_MEDIA.dumbbellRack,
      after_image_url: GYM_MEDIA.muscleBuilding,
      story: 'Hardgainer who struggled to add size for years. Progressive barbell training with Kabir Chauhan doubled his squat and built visible shoulder & back thickness.',
      is_demo: true,
      sort_order: 3,
    },
    {
      id: 'trf-4',
      member_name: 'Neha Bajpai (Sample)',
      achievement: '-10 kg Post-Wedding Recomp',
      duration: '16 Weeks',
      before_weight_kg: '69 kg',
      after_weight_kg: '59 kg',
      before_image_url: GYM_MEDIA.functionalFitness,
      after_image_url: GYM_MEDIA.trainer4,
      story: 'Consistent 6 AM workouts and vegetarian high-protein meal prep helped Neha drop 10 kg while fixing lower-back stiffness.',
      is_demo: true,
      sort_order: 4,
    },
    {
      id: 'trf-5',
      member_name: 'Vivek Nigam (Sample)',
      achievement: '-19 kg Metabolic Reset',
      duration: '7 Months',
      before_weight_kg: '104 kg',
      after_weight_kg: '85 kg',
      before_image_url: GYM_MEDIA.cardioTraining,
      after_image_url: GYM_MEDIA.heavyLift,
      story: 'Reversed borderline blood pressure and shed 19 kg through brisk Zone-2 cardio, guided weight training, and disciplined dinner timing.',
      is_demo: true,
      sort_order: 5,
    },
    {
      id: 'trf-6',
      member_name: 'Ishita Kapoor (Sample)',
      achievement: '-8.5 kg & Athletic Strength',
      duration: '12 Weeks',
      before_weight_kg: '66.5 kg',
      after_weight_kg: '58 kg',
      before_image_url: GYM_MEDIA.personalTraining,
      after_image_url: GYM_MEDIA.athletePortrait,
      story: 'Consistent QR check-ins 5 days a week and personal training turned Ishita into one of the strongest women in the morning batch.',
      is_demo: true,
      sort_order: 6,
    },
    {
      id: 'trf-7',
      member_name: 'Pranav Trivedi (Sample)',
      achievement: '-14 kg & +40 kg Deadlift',
      duration: '5 Months',
      before_weight_kg: '90 kg',
      after_weight_kg: '76 kg',
      before_image_url: GYM_MEDIA.crossTraining,
      after_image_url: GYM_MEDIA.strengthTraining,
      story: 'Cut waist circumference by 5 inches while hitting a 160 kg deadlift PR in front of the Kanpur Saturday crew.',
      is_demo: true,
      sort_order: 7,
    },
    {
      id: 'trf-8',
      member_name: 'Sakshi Sengar (Sample)',
      achievement: '+5 kg Lean Tone & Stamina',
      duration: '4 Months',
      before_weight_kg: '49 kg',
      after_weight_kg: '54 kg',
      before_image_url: GYM_MEDIA.weightTraining,
      after_image_url: GYM_MEDIA.trainer2,
      story: 'Built athletic posture, strong glutes and shoulders, and zero fatigue throughout her 10-hour workday.',
      is_demo: true,
      sort_order: 8,
    },
  ];

  // Gallery Items (Section 8)
  const galleryItems: GalleryItem[] = [
    {
      id: 'gal-1',
      title: 'Main Obsidian Training Floor',
      category: 'Gym Interior',
      image_url: GYM_MEDIA.aboutBg,
      caption: '12,000 sq. ft. climate-controlled floor in Civil Lines, Kanpur',
      sort_order: 1,
    },
    {
      id: 'gal-2',
      title: 'Free Weight & Dumbbell Bay',
      category: 'Weight Training',
      image_url: GYM_MEDIA.dumbbellRack,
      caption: 'Full urethane dumbbell run from 2.5 kg to 60 kg',
      sort_order: 2,
    },
    {
      id: 'gal-3',
      title: 'Olympic Barbell & Power Zone',
      category: 'Equipment',
      image_url: GYM_MEDIA.barbellDark,
      caption: 'Calibrated plates and heavy-duty squat stations',
      sort_order: 3,
    },
    {
      id: 'gal-4',
      title: 'Dedicated Cardio Deck',
      category: 'Cardio Section',
      image_url: GYM_MEDIA.cardioTraining,
      caption: 'Commercial treadmills, rowers & assault bikes',
      sort_order: 4,
    },
    {
      id: 'gal-5',
      title: 'Evening Strength Session',
      category: 'Workout Sessions',
      image_url: GYM_MEDIA.heavyLift,
      caption: 'High-energy compound lifting atmosphere every evening',
      sort_order: 5,
    },
    {
      id: 'gal-6',
      title: '1-on-1 Form Coaching',
      category: 'Trainers',
      image_url: GYM_MEDIA.personalTraining,
      caption: 'Certified Iron Force coaches spotting every heavy set',
      sort_order: 6,
    },
    {
      id: 'gal-7',
      title: 'Functional & Battle Rope Turf',
      category: 'Workout Sessions',
      image_url: GYM_MEDIA.crossTraining,
      caption: 'Dedicated conditioning lane for sleds, ropes & kettlebells',
      sort_order: 7,
    },
    {
      id: 'gal-8',
      title: 'Strength Conditioning Arena',
      category: 'Equipment',
      image_url: GYM_MEDIA.strengthTraining,
      caption: 'Biomechanically smooth plate-loaded resistance machines',
      sort_order: 8,
    },
  ];

  // 6 Testimonials (Section 9 & 27)
  const testimonials: TestimonialItem[] = [
    {
      id: 'tst-1',
      member_name: 'Rohan Malhotra',
      photo_url: GYM_MEDIA.trainer1,
      rating: 5,
      review: 'Hands down the cleanest, best-equipped gym in Civil Lines, Kanpur. The QR check-in takes 2 seconds and having my workout & Indian diet plan inside my login changed my consistency completely.',
      transformation_summary: 'Lost 16 kg in 5 Months • Premium Plan',
      is_demo: true,
      sort_order: 1,
    },
    {
      id: 'tst-2',
      member_name: 'Aditi Tiwari',
      photo_url: GYM_MEDIA.trainer2,
      rating: 5,
      review: 'As a woman training early mornings at 6 AM, the environment at Iron Force feels super respectful, energetic, and motivating. Coach Ananya helped me drop 12 kg without starving.',
      transformation_summary: 'Lost 12 kg in 4 Months • Pro Plan',
      is_demo: true,
      sort_order: 2,
    },
    {
      id: 'tst-3',
      member_name: 'Siddharth Gupta',
      photo_url: GYM_MEDIA.trainer3,
      rating: 5,
      review: 'The calibrated barbells, chalk-friendly deadlift platform, and Kabir sir’s powerlifting programming took my deadlift from 110 kg to 185 kg.',
      transformation_summary: '+9 kg Muscle Gain • Premium Plan',
      is_demo: true,
      sort_order: 3,
    },
    {
      id: 'tst-4',
      member_name: 'Neha Bajpai',
      photo_url: GYM_MEDIA.trainer4,
      rating: 5,
      review: 'What sets Iron Force apart is accountability—even if you miss a week, the coaches actually check in on you. Best investment in my health in Kanpur.',
      transformation_summary: 'Lost 10 kg in 16 Weeks • Premium Plan',
      is_demo: true,
      sort_order: 4,
    },
    {
      id: 'tst-5',
      member_name: 'Vivek Nigam',
      photo_url: GYM_MEDIA.athletePortrait,
      rating: 5,
      review: 'At 35, I thought losing 19 kg was impossible with my business schedule. The evening trainers and custom home-cooked diet plan made it effortless.',
      transformation_summary: 'Lost 19 kg in 7 Months • Premium Plan',
      is_demo: true,
      sort_order: 5,
    },
    {
      id: 'tst-6',
      member_name: 'Harshvardhan Dubey',
      photo_url: GYM_MEDIA.heavyLift,
      rating: 5,
      review: 'Zero waiting for squat racks, crisp dark aesthetic, awesome music, and helpful reception staff. Easily the most premium fitness club in Uttar Pradesh.',
      transformation_summary: 'Active 1+ Year • Pro & Premium Member',
      is_demo: true,
      sort_order: 6,
    },
  ];

  return {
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
    fitnessPrograms,
    transformationStories,
    galleryItems,
    testimonials,
  };
}
