import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const DB_PATH = process.env.LOCAL_DB_PATH || path.resolve(process.cwd(), 'data', 'ironforce.db');

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function toLocalDateStr(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function daysOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toLocalDateStr(d);
}

function isoAtDaysAgo(daysAgo, hour, minute) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function addMonthsStr(dateStr, months) {
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number);
  const idx = m - 1 + months;
  const ty = y + Math.floor(idx / 12);
  const nm = ((idx % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(ty, nm + 1, 0)).getUTCDate();
  return `${String(ty).padStart(4, '0')}-${String(nm + 1).padStart(2, '0')}-${String(Math.min(d, lastDay)).padStart(2, '0')}`;
}

let dbInstance = null;

export function getDb() {
  if (dbInstance) return dbInstance;

  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  createTables(db);
  seedDatabaseIfEmpty(db);

  dbInstance = db;
  return db;
}

function createTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS gym_settings (
      id TEXT PRIMARY KEY,
      gym_name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      business_category TEXT NOT NULL,
      location TEXT NOT NULL,
      full_address TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      mon_sat_hours TEXT NOT NULL,
      sunday_hours TEXT NOT NULL,
      instagram_handle TEXT NOT NULL,
      whatsapp_number TEXT NOT NULL,
      google_maps_embed_url TEXT NOT NULL,
      owner_name TEXT NOT NULL,
      owner_bio TEXT NOT NULL,
      hero_headline TEXT NOT NULL,
      hero_subheadline TEXT NOT NULL,
      about_intro TEXT NOT NULL,
      mission TEXT NOT NULL,
      vision TEXT NOT NULL,
      why_choose_us TEXT NOT NULL,
      stats_happy_members TEXT NOT NULL,
      stats_expert_trainers TEXT NOT NULL,
      stats_equipment_categories TEXT NOT NULL,
      stats_years_experience TEXT NOT NULL,
      attendance_cooldown_minutes INTEGER NOT NULL DEFAULT 120,
      allow_expired_override_global INTEGER NOT NULL DEFAULT 0,
      whatsapp_renewal_template TEXT NOT NULL,
      whatsapp_missing_template TEXT NOT NULL,
      whatsapp_api_enabled INTEGER NOT NULL DEFAULT 0,
      whatsapp_api_endpoint TEXT NOT NULL DEFAULT '',
      whatsapp_phone_number_id TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      phone TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('owner', 'receptionist', 'trainer', 'member')),
      password_hash TEXT NOT NULL,
      avatar_url TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS membership_plans (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      price_monthly INTEGER NOT NULL,
      duration_months INTEGER NOT NULL DEFAULT 1,
      badge TEXT,
      description TEXT NOT NULL,
      features TEXT NOT NULL,
      is_popular INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS trainers (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      photo_url TEXT NOT NULL,
      qualification TEXT NOT NULL,
      experience_years INTEGER NOT NULL,
      specialization TEXT NOT NULL,
      bio TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      is_demo INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS receptionists (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      shift TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      is_demo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS members (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      member_code TEXT UNIQUE NOT NULL,
      qr_token TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      age INTEGER NOT NULL,
      gender TEXT NOT NULL,
      address TEXT NOT NULL,
      fitness_goal TEXT NOT NULL,
      plan_id TEXT NOT NULL REFERENCES membership_plans(id),
      trainer_id TEXT REFERENCES trainers(id) ON DELETE SET NULL,
      joining_date TEXT NOT NULL,
      expiry_date TEXT NOT NULL,
      status TEXT NOT NULL,
      payment_status TEXT NOT NULL,
      allow_attendance_override INTEGER NOT NULL DEFAULT 0,
      emergency_contact TEXT,
      is_demo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      receipt_number TEXT UNIQUE NOT NULL,
      member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      plan_id TEXT NOT NULL REFERENCES membership_plans(id),
      amount INTEGER NOT NULL,
      payment_method TEXT NOT NULL,
      payment_date TEXT NOT NULL,
      duration_months INTEGER NOT NULL DEFAULT 1,
      payment_type TEXT NOT NULL,
      payment_status TEXT NOT NULL,
      previous_expiry_date TEXT,
      new_expiry_date TEXT NOT NULL,
      recorded_by_user_id TEXT,
      recorded_by_name TEXT,
      notes TEXT,
      is_demo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id TEXT PRIMARY KEY,
      member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      membership_status_at_checkin TEXT NOT NULL,
      check_in_at TEXT NOT NULL,
      check_in_date TEXT NOT NULL,
      method TEXT NOT NULL,
      verified_by_user_id TEXT,
      verified_by_name TEXT,
      override_used INTEGER NOT NULL DEFAULT 0,
      notes TEXT,
      is_demo INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS workout_plans (
      id TEXT PRIMARY KEY,
      member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      trainer_id TEXT NOT NULL REFERENCES trainers(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      fitness_goal TEXT NOT NULL,
      progress_notes TEXT NOT NULL,
      progress_percent INTEGER NOT NULL DEFAULT 0,
      weekly_schedule TEXT NOT NULL,
      is_demo INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS diet_plans (
      id TEXT PRIMARY KEY,
      member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      trainer_id TEXT NOT NULL REFERENCES trainers(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      daily_water_liters REAL NOT NULL DEFAULT 4.0,
      nutrition_notes TEXT NOT NULL,
      meals TEXT NOT NULL,
      is_demo INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS renewal_records (
      member_id TEXT PRIMARY KEY REFERENCES members(id) ON DELETE CASCADE,
      renewal_status TEXT NOT NULL DEFAULT 'pending',
      last_reminded_at TEXT,
      reminder_channel TEXT,
      notes TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inactive_followups (
      id TEXT PRIMARY KEY,
      member_id TEXT UNIQUE NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      recovery_status TEXT NOT NULL DEFAULT 'uncontacted',
      contacted_at TEXT,
      notes TEXT NOT NULL DEFAULT '',
      updated_by TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS fitness_programs (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      short_description TEXT NOT NULL,
      full_description TEXT NOT NULL,
      image_url TEXT NOT NULL,
      intensity TEXT NOT NULL,
      duration_per_session TEXT NOT NULL,
      recommended_plan_slug TEXT NOT NULL,
      highlights TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS transformation_stories (
      id TEXT PRIMARY KEY,
      member_name TEXT NOT NULL,
      achievement TEXT NOT NULL,
      duration TEXT NOT NULL,
      before_weight_kg TEXT,
      after_weight_kg TEXT,
      before_image_url TEXT NOT NULL,
      after_image_url TEXT NOT NULL,
      story TEXT NOT NULL,
      is_demo INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS gallery_items (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      image_url TEXT NOT NULL,
      caption TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS testimonials (
      id TEXT PRIMARY KEY,
      member_name TEXT NOT NULL,
      photo_url TEXT NOT NULL,
      rating INTEGER NOT NULL,
      review TEXT NOT NULL,
      transformation_summary TEXT NOT NULL,
      is_demo INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS contact_inquiries (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      interest TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL
    );
  `);
}

function seedDatabaseIfEmpty(db) {
  const existing = db.prepare('SELECT COUNT(*) AS cnt FROM membership_plans').get();
  if (existing && existing.cnt > 0) return;

  const today = toLocalDateStr();
  const nowIso = new Date().toISOString();
  const defaultPasswordHash = hashPassword('IronForce@2026');

  db.exec('BEGIN TRANSACTION;');
  try {
    // 1. Gym Settings
    db.prepare(`
      INSERT INTO gym_settings (
        id, gym_name, tagline, business_category, location, full_address, phone, email,
        mon_sat_hours, sunday_hours, instagram_handle, whatsapp_number, google_maps_embed_url,
        owner_name, owner_bio, hero_headline, hero_subheadline, about_intro, mission, vision,
        why_choose_us, stats_happy_members, stats_expert_trainers, stats_equipment_categories,
        stats_years_experience, attendance_cooldown_minutes, allow_expired_override_global,
        whatsapp_renewal_template, whatsapp_missing_template, whatsapp_api_enabled,
        whatsapp_api_endpoint, whatsapp_phone_number_id, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'default',
      'IRON FORCE FITNESS CLUB',
      'BUILD YOUR BODY. BUILD YOUR CONFIDENCE.',
      'Premium Fitness & Gym Center',
      'Civil Lines, Kanpur, Uttar Pradesh, India',
      '14/118, Mall Road, Near Moti Jheel, Civil Lines, Kanpur, Uttar Pradesh 208001',
      '+91 98765 43210',
      'ironforcefitness@gmail.com',
      '5:00 AM – 10:00 PM',
      '6:00 AM – 12:00 PM',
      '@ironforcefitness',
      '919876543210',
      'https://maps.google.com/maps?q=Civil%20Lines%2C%20Kanpur%2C%20Uttar%20Pradesh%20208001&t=&z=14&ie=UTF8&iwloc=&output=embed',
      'Vikramaditya Singhania',
      "Founder & Managing Director at Iron Force Fitness Club, Civil Lines, Kanpur. ACE Certified Conditioning Coach with 12+ years building disciplined strength & body transformation athletes across Uttar Pradesh.",
      'TRANSFORM YOUR BODY. TRANSFORM YOUR LIFE.',
      "Kanpur's premier strength, functional conditioning, and body transformation destination in Civil Lines. Competition-grade racks, certified coaches, and smart QR member tracking.",
      'Built in the heart of Civil Lines, Kanpur, Iron Force Fitness Club combines 12,000 sq. ft. of dark luxury training floor, biomechanically engineered strength equipment, dedicated cardio zones, and result-driven Indian nutrition coaching.',
      'To deliver measurable strength, fat-loss, and athletic longevity to every member in Kanpur through structured programming, authentic coaching, and relentless accountability.',
      'To be Uttar Pradesh’s benchmark fitness ecosystem where training, nutrition, attendance, and member care operate seamlessly as one.',
      JSON.stringify([
        'Competition-grade Olympic power racks, calibrated plates & Hammer Strength machines',
        '4+ certified Indian transformation, powerlifting & nutrition specialists',
        'Instant QR attendance check-in, digital workout splits & custom Indian diet plans',
        'Hygienic steam & locker suites, open 5:00 AM – 10:00 PM Mon–Sat in Civil Lines',
      ]),
      '500+',
      '4+',
      '20+',
      '5+',
      120,
      0,
      'Hello [Member Name], your gym membership at Iron Force Fitness Club is expiring soon. Renew your membership to continue your fitness journey!',
      'Hello [Member Name], we missed seeing you at Iron Force Fitness Club! It has been [Days] days since your last check-in. Come back strong — your trainer is ready for you!',
      0,
      '',
      '',
      nowIso,
    );

    // 2. Membership Plans
    const insertPlan = db.prepare(`
      INSERT INTO membership_plans (id, slug, name, price_monthly, duration_months, badge, description, features, is_popular, is_active, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertPlan.run('plan-basic', 'basic', 'BASIC PLAN', 999, 1, 'STARTER', 'Essential floor access for beginners building a steady strength & fitness routine.', JSON.stringify(['Gym Access', 'Basic Equipment', 'General Workout Guidance', 'QR Smart Attendance Pass', 'Locker Room & Shower Access']), 0, 1, 1);
    insertPlan.run('plan-pro', 'pro', 'PRO PLAN', 1499, 1, 'MOST POPULAR', 'Complete strength, cardio & structured personal workout programming.', JSON.stringify(['Full Gym Access', 'Personal Workout Plan', 'Cardio & Strength Training', 'Trainer Assistance', 'Cross-Training Zone Access']), 1, 1, 2);
    insertPlan.run('plan-premium', 'premium', 'PREMIUM PLAN', 2499, 1, 'ELITE TRANSFORMATION', '1-on-1 dedicated coach, bespoke Indian meal planning & weekly body tracking.', JSON.stringify(['All Pro Features', 'Personal Trainer', 'Custom Diet Plan', 'Fitness Progress Tracking', 'Priority Support']), 0, 1, 3);

    // 3. Core Staff Auth Users
    const insertUser = db.prepare(`
      INSERT INTO users (id, email, phone, full_name, role, password_hash, is_active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 1, ?)
    `);
    insertUser.run('usr-owner-1', 'owner@ironforcefitness.in', '+91 98765 43210', 'Vikramaditya Singhania', 'owner', defaultPasswordHash, nowIso);
    insertUser.run('usr-rec-1', 'reception@ironforcefitness.in', '+91 98390 11220', 'Priya Shukla', 'receptionist', defaultPasswordHash, nowIso);
    insertUser.run('usr-rec-2', 'aman.desk@ironforcefitness.in', '+91 98390 11221', 'Aman Mishra', 'receptionist', defaultPasswordHash, nowIso);
    insertUser.run('usr-trn-1', 'arjun.trainer@ironforcefitness.in', '+91 99190 44551', 'Arjun Rathore', 'trainer', defaultPasswordHash, nowIso);
    insertUser.run('usr-trn-2', 'ananya.trainer@ironforcefitness.in', '+91 99190 44552', 'Ananya Verma', 'trainer', defaultPasswordHash, nowIso);
    insertUser.run('usr-trn-3', 'kabir.trainer@ironforcefitness.in', '+91 99190 44553', 'Kabir Chauhan', 'trainer', defaultPasswordHash, nowIso);
    insertUser.run('usr-trn-4', 'meera.trainer@ironforcefitness.in', '+91 99190 44554', 'Meera Nair', 'trainer', defaultPasswordHash, nowIso);

    // 4. 4 Trainers
    const insertTrainer = db.prepare(`
      INSERT INTO trainers (id, user_id, name, email, phone, photo_url, qualification, experience_years, specialization, bio, is_active, is_demo, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?)
    `);
    insertTrainer.run('trn-1', 'usr-trn-1', 'Arjun Rathore', 'arjun.trainer@ironforcefitness.in', '+91 99190 44551', 'https://images.unsplash.com/photo-1567013127542-490d757e51fc?auto=format&fit=crop&w=900&q=80', 'ACE Certified Personal Trainer, K11 Master Coach', 8, 'Strength Training & Hypertrophy', 'Former state-level classic physique athlete specializing in progressive overload splits, posture correction, and lean muscle recomp.', 1);
    insertTrainer.run('trn-2', 'usr-trn-2', 'Ananya Verma', 'ananya.trainer@ironforcefitness.in', '+91 99190 44552', 'https://images.unsplash.com/photo-1594381898411-846e7d193883?auto=format&fit=crop&w=900&q=80', 'ISSA Certified Fitness Coach, CrossFit L1', 6, 'Weight Loss & HIIT Conditioning', 'Specializes in sustainable fat-loss transformations for working professionals and women’s strength conditioning in Kanpur.', 2);
    insertTrainer.run('trn-3', 'usr-trn-3', 'Kabir Chauhan', 'kabir.trainer@ironforcefitness.in', '+91 99190 44553', 'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=900&q=80', 'NSCA CSCS, Diploma in Sports Nutrition', 9, 'Powerlifting & Indian Sports Nutrition', 'Coaches compound lifting mechanics paired with practical vegetarian and non-vegetarian Indian macro diets.', 3);
    insertTrainer.run('trn-4', 'usr-trn-4', 'Meera Nair', 'meera.trainer@ironforcefitness.in', '+91 99190 44554', 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=900&q=80', 'ACSM Certified Exercise Physiologist, RYT-500', 7, 'Functional Fitness & Mobility Rehab', 'Blends kettlebell athletics, core stability, and joint-friendly athletic conditioning for injury-free peak performance.', 4);

    // 5. 2 Receptionists
    const insertRec = db.prepare(`
      INSERT INTO receptionists (id, user_id, name, email, phone, shift, is_active, is_demo, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 1, 1, ?)
    `);
    insertRec.run('rec-1', 'usr-rec-1', 'Priya Shukla', 'reception@ironforcefitness.in', '+91 98390 11220', 'Morning (5:00 AM – 1:30 PM)', nowIso);
    insertRec.run('rec-2', 'usr-rec-2', 'Aman Mishra', 'aman.desk@ironforcefitness.in', '+91 98390 11221', 'Evening (1:30 PM – 10:00 PM)', nowIso);

    // 6. 50 Fictional Indian Members + Attendance + Payments + Workout + Diet Plans
    const memberDefs = [
      ['Rohan Malhotra','Male',26,'Civil Lines, Kanpur','plan-premium','trn-1','Lean Muscle Gain & 6-Pack Core',-95,55,null,null,0,3],
      ['Aditi Tiwari','Female',24,'Swaroop Nagar, Kanpur','plan-pro','trn-2','Fat Loss & Stamina',-60,30,null,null,0,2],
      ['Siddharth Gupta','Male',29,'Arya Nagar, Kanpur','plan-premium','trn-3','Powerlifting Total 500kg',-120,60,null,null,0,3],
      ['Neha Bajpai','Female',27,'Tilak Nagar, Kanpur','plan-premium','trn-4','Toning & Core Strength',-45,45,null,null,0,2],
      ['Karan Dixit','Male',22,'Kakadeo, Kanpur','plan-basic','trn-1','Beginner Strength',-20,10,null,null,0,2],
      ['Pranav Trivedi','Male',31,'Govind Nagar, Kanpur','plan-pro','trn-1','Muscle Hypertrophy',-75,15,null,null,0,2],
      ['Ishita Kapoor','Female',25,'Civil Lines, Kanpur','plan-premium','trn-2','Weight Loss (-10 kg)',-50,40,null,null,0,2],
      ['Aryan Saxena','Male',23,'Gumti No. 5, Kanpur','plan-pro','trn-3','Athletic Conditioning',-40,20,null,null,1,2],
      ['Ritika Srivastava','Female',28,'Harsh Nagar, Kanpur','plan-basic','trn-2','Daily Fitness & Cardio',-25,35,null,null,1,2],
      ['Devansh Joshi','Male',34,'Saket Nagar, Kanpur','plan-premium','trn-1','Body Recomposition',-110,70,null,null,2,2],
      ['Shreya Pandey','Female',26,'Kidwai Nagar, Kanpur','plan-pro','trn-4','Mobility & Posture',-65,25,null,null,2,1],
      ['Harshvardhan Dubey','Male',27,'Civil Lines, Kanpur','plan-premium','trn-3','Strength & Deadlifts',-85,95,null,null,3,2],
      ['Muskan Awasthi','Female',23,'Lajpat Nagar, Kanpur','plan-pro','trn-2','Inch Loss & HIIT',-35,25,null,null,3,1],
      ['Yashwant Rajput','Male',30,'Panki, Kanpur','plan-basic','trn-4','General Fitness',-18,12,null,null,4,1],
      ['Tanvi Khare','Female',29,'Swaroop Nagar, Kanpur','plan-premium','trn-4','Post-Pregnancy Core Recovery',-90,90,null,null,4,1],

      ['Ankit Sharma','Male',25,'Kakadeo, Kanpur','plan-pro','trn-1','Chest & Arms Hypertrophy',-30,0,null,null,1,1],
      ['Pooja Chaturvedi','Female',32,'Civil Lines, Kanpur','plan-premium','trn-2','Weight Loss & Diet',-30,0,null,null,2,1],
      ['Gaurav Agnihotri','Male',28,'Barra, Kanpur','plan-basic','trn-3','Strength Basics',-28,2,null,null,3,1],
      ['Nandini Tripathi','Female',24,'Arya Nagar, Kanpur','plan-pro','trn-2','Cardio & Toning',-27,3,null,null,2,1],
      ['Vivek Nigam','Male',35,'Govind Nagar, Kanpur','plan-premium','trn-1','Fat Loss & Cholesterol Control',-85,5,null,null,1,1],
      ['Rashi Katiyar','Female',27,'Kalyanpur, Kanpur','plan-basic','trn-4','Flexibility & Endurance',-24,6,null,null,5,1],
      ['Mayank Bhadoria','Male',26,'Shastri Nagar, Kanpur','plan-pro','trn-3','Strength & Conditioning',-53,7,null,null,2,1],

      ['Deepak Kesarwani','Male',33,'Birhana Road, Kanpur','plan-pro','trn-1','Upper Body Mass',-51,9,null,null,3,1],
      ['Sakshi Sengar','Female',22,'Civil Lines, Kanpur','plan-premium','trn-2','Athletic Tone',-80,10,null,null,1,1],
      ['Nikhil Dwivedi','Male',29,'Jajmau, Kanpur','plan-basic','trn-3','General Fitness',-19,11,null,null,4,1],
      ['Meenakshi Yadav','Female',31,'Kidwai Nagar, Kanpur','plan-pro','trn-4','Weight Management',-47,13,null,null,5,1],
      ['Rajat Chauhan','Male',24,'Ashok Nagar, Kanpur','plan-premium','trn-1','Bodybuilding Prep',-76,14,null,null,2,1],

      ['Saurabh Tandon','Male',36,'Swaroop Nagar, Kanpur','plan-pro','trn-3','Core & Back Rehab',-65,-5,'expired',null,8,1],
      ['Kavita Mehrotra','Female',30,'Tilak Nagar, Kanpur','plan-basic','trn-2','Weight Loss',-42,-12,'expired',null,16,1],
      ['Abhinav Bajpai','Male',25,'Kakadeo, Kanpur','plan-premium','trn-1','Lean Bulking',-102,-10,'expired',null,12,1],
      ['Pallavi Garg','Female',28,'Civil Lines, Kanpur','plan-pro','trn-4','Functional Strength',-70,-3,'expired',null,6,1],
      ['Tushar Seth','Male',32,'Mall Road, Kanpur','plan-basic',null,'Cardio Fitness',-95,-25,'expired',null,32,1],

      ['Shubham Rastogi','Male',27,'Harsh Nagar, Kanpur','plan-pro','trn-1','Shoulder & Back Growth',-45,45,null,null,9,1],
      ['Divya Kulshrestha','Female',26,'Swaroop Nagar, Kanpur','plan-premium','trn-2','Weight Loss (-8 kg)',-55,35,null,null,11,1],
      ['Prateek Johri','Male',30,'Civil Lines, Kanpur','plan-basic','trn-3','Strength & Stamina',-40,20,null,null,14,1],
      ['Nidhi Agarwal','Female',29,'Arya Nagar, Kanpur','plan-pro','trn-4','Core & Flexibility',-65,25,null,null,17,1],
      ['Rishabh Khanna','Male',28,'Tilak Nagar, Kanpur','plan-premium','trn-1','Muscle Mass',-75,45,null,null,21,1],
      ['Swati Bhargava','Female',34,'Saket Nagar, Kanpur','plan-basic','trn-2','Fat Burn',-50,40,null,null,24,1],
      ['Kunal Chhabra','Male',31,'Gumti No. 5, Kanpur','plan-pro','trn-3','Strength Conditioning',-80,40,null,null,31,1],
      ['Aishwarya Dubey','Female',25,'Civil Lines, Kanpur','plan-premium','trn-4','Athletic Conditioning',-90,90,null,null,35,1],
      ['Mohit Ahuja','Male',37,'Swaroop Nagar, Kanpur','plan-pro','trn-1','Heart Health & Fat Loss',-115,65,null,null,40,1],
      ['Garima Mishra','Female',27,'Govind Nagar, Kanpur','plan-basic','trn-2','Toning & Stamina',-70,20,null,null,18,1],
      ['Varun Khatri','Male',24,'Kakadeo, Kanpur','plan-pro','trn-3','Weight Gain & Strength',-60,30,null,null,10,1],
      ['Sonal Chawla','Female',30,'Lajpat Nagar, Kanpur','plan-premium','trn-4','Pilates-Strength Hybrid',-85,35,null,null,27,1],

      ['Aarav Pratap Singh','Male',21,'Civil Lines, Kanpur','plan-premium','trn-1','Lean Muscle Gain',-12,78,null,null,null,0],
      ['Diya Malhotra','Female',23,'Swaroop Nagar, Kanpur','plan-pro','trn-2','Weight Loss & Strength',-10,20,null,null,null,0],
      ['Harshil Verma','Male',26,'Kalyanpur, Kanpur','plan-basic',null,'Beginner Fitness',-8,22,null,null,null,0],
      ['Kritika Chauhan','Female',25,'Arya Nagar, Kanpur','plan-pro','trn-4','Mobility & Core',-3,27,null,null,null,0],
      ['Vanshika Tiwari','Female',22,'Tilak Nagar, Kanpur','plan-premium','trn-2','Fat Loss Transformation',-1,89,'pending','pending',null,0],
      ['Ujjwal Srivastava','Male',28,'Kidwai Nagar, Kanpur','plan-pro','trn-3','Strength & Conditioning',0,30,'pending','pending',null,0],
    ];

    const insertMember = db.prepare(`
      INSERT INTO members (
        id, user_id, member_code, qr_token, full_name, phone, email, age, gender, address,
        fitness_goal, plan_id, trainer_id, joining_date, expiry_date, status, payment_status,
        allow_attendance_override, emergency_contact, is_demo, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 1, ?)
    `);

    const insertAttendance = db.prepare(`
      INSERT INTO attendance (
        id, member_id, membership_status_at_checkin, check_in_at, check_in_date, method,
        verified_by_user_id, verified_by_name, override_used, notes, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, 0, ?, 1)
    `);

    const planPrices = { 'plan-basic': 999, 'plan-pro': 1499, 'plan-premium': 2499 };
    const seededMembers = [];
    let attSeq = 1;

    memberDefs.forEach((def, idx) => {
      const [name, gender, age, locality, planId, trainerId, goal, joinOffset, expOffset, explicitStatus, explicitPay, lastVisitDays, visitCount] = def;
      const num = idx + 1;
      const id = `mem-${String(num).padStart(3, '0')}`;
      const code = `IFF-2026-${String(num).padStart(4, '0')}`;
      const qrToken = `QR-${code}-KANPUR`;
      const phone = idx === 0 ? '+91 98391 77001' : `+91 9839${String(100000 + num * 137).slice(0, 6)}`;
      const email = idx === 0 ? 'rohan.malhotra@example.in' : `${name.toLowerCase().replace(/\s+/g, '.')}@example.in`;
      const joiningDate = daysOffset(joinOffset);
      const expiryDate = daysOffset(expOffset);
      const status = explicitStatus || (expiryDate >= today ? 'active' : 'expired');
      const payStatus = explicitPay || 'paid';
      const userId = `usr-mem-${num}`;

      insertUser.run(userId, email, phone, name, 'member', defaultPasswordHash, isoAtDaysAgo(Math.max(0, -joinOffset), 10, 0));
      insertMember.run(
        id, userId, code, qrToken, name, phone, email, age, gender, locality,
        goal, planId, trainerId, joiningDate, expiryDate, status, payStatus,
        `+91 94150 ${String(10000 + num * 17).slice(0, 5)}`,
        isoAtDaysAgo(Math.max(0, -joinOffset), 10, 15),
      );
      seededMembers.push({ id, code, name, phone, planId, trainerId, goal, status, payStatus, expiryDate });

      if (lastVisitDays !== null) {
        for (let c = 0; c < visitCount; c++) {
          const dAgo = lastVisitDays + c * 2;
          const hour = c === 0 && lastVisitDays === 0 ? 6 + (idx % 11) : 7 + (idx % 10);
          const min = (idx * 11 + c * 7) % 55;
          insertAttendance.run(
            `att-${String(attSeq++).padStart(3, '0')}`,
            id,
            status,
            isoAtDaysAgo(dAgo, hour, min),
            daysOffset(-dAgo),
            idx % 5 === 0 ? 'manual' : 'qr',
            idx % 5 === 0 ? 'Priya Shukla' : 'QR Smart Gate',
            idx % 5 === 0 ? 'Desk assisted check-in' : 'Verified QR Pass',
          );
        }
      }
    });

    // 7. 24 Sample Payment Records
    const insertPayment = db.prepare(`
      INSERT INTO payments (
        id, receipt_number, member_id, plan_id, amount, payment_method, payment_date,
        duration_months, payment_type, payment_status, previous_expiry_date, new_expiry_date,
        recorded_by_user_id, recorded_by_name, notes, is_demo, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);
    const payMethods = ['UPI', 'Cash', 'Card', 'Online'];
    for (let i = 0; i < 24; i++) {
      const m = seededMembers[i % seededMembers.length];
      const dur = i % 4 === 0 ? 3 : 1;
      const dAgo = i < 3 ? 0 : i < 8 ? i : i < 14 ? i * 2 : 30 * ((i % 5) + 1);
      const pDate = daysOffset(-dAgo);
      const pType = i % 3 === 1 ? 'renewal' : 'new_joining';
      const pStatus = i >= 22 ? 'pending' : 'completed';
      insertPayment.run(
        `pay-${String(i + 1).padStart(3, '0')}`,
        `RCP-2026-${String(1001 + i)}`,
        m.id,
        m.planId,
        planPrices[m.planId] * dur,
        payMethods[i % payMethods.length],
        pDate,
        dur,
        pType,
        pStatus,
        pType === 'renewal' ? pDate : null,
        addMonthsStr(pDate, dur),
        i % 2 === 0 ? 'usr-rec-1' : 'usr-rec-2',
        i % 2 === 0 ? 'Priya Shukla' : 'Aman Mishra',
        pType === 'renewal' ? 'Membership renewal' : 'Joining fee payment',
        isoAtDaysAgo(dAgo, 11, 20),
      );
    }

    // 8. 10 Workout Plans & 10 Diet Plans
    const insertWorkout = db.prepare(`
      INSERT INTO workout_plans (id, member_id, trainer_id, title, category, fitness_goal, progress_notes, progress_percent, weekly_schedule, is_demo, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);
    const insertDiet = db.prepare(`
      INSERT INTO diet_plans (id, member_id, trainer_id, title, daily_water_liters, nutrition_notes, meals, is_demo, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);

    const workoutSchedules = [
      {
        title: 'Push / Pull / Legs Hypertrophy Split',
        category: 'Muscle Building',
        notes: 'Increase barbell compound lifts by 2.5 kg every 2 weeks while maintaining crisp eccentric control.',
        progress: 72,
        days: [
          {
            day: 'Monday & Thursday',
            focus: 'Push (Chest, Shoulders, Triceps)',
            exercises: [
              { name: 'Barbell Bench Press', sets: '4', reps: '8-10', rest: '90s', instructions: 'Retract scapulae, lower bar to mid-chest with 2s eccentric.' },
              { name: 'Incline Dumbbell Press', sets: '3', reps: '10-12', rest: '75s', instructions: '30-degree bench angle, full stretch at bottom.' },
              { name: 'Overhead Dumbbell Press', sets: '3', reps: '10', rest: '75s', instructions: 'Brace core tightly, avoid lower back hyperextension.' },
              { name: 'Rope Triceps Pushdown', sets: '3', reps: '12-15', rest: '60s', instructions: 'Keep elbows pinned at ribs and flare rope out.' },
            ],
          },
          {
            day: 'Tuesday & Friday',
            focus: 'Pull (Back, Rear Delts, Biceps)',
            exercises: [
              { name: 'Weighted Lat Pulldown', sets: '4', reps: '10', rest: '90s', instructions: 'Drive elbows toward hips, pause at upper chest.' },
              { name: 'Chest-Supported Row', sets: '3', reps: '10-12', rest: '75s', instructions: 'Hold peak contraction for 1 full second.' },
              { name: 'Face Pulls', sets: '3', reps: '15', rest: '60s', instructions: 'Pull rope toward forehead with external rotation.' },
              { name: 'EZ-Bar Bicep Curl', sets: '3', reps: '10-12', rest: '60s', instructions: 'Strict upper arm position, no torso swing.' },
            ],
          },
          {
            day: 'Wednesday & Saturday',
            focus: 'Legs & Core Conditioning',
            exercises: [
              { name: 'Barbell Back Squat', sets: '4', reps: '6-8', rest: '120s', instructions: 'Hit parallel depth with balanced midfoot pressure.' },
              { name: 'Romanian Deadlift', sets: '3', reps: '10', rest: '90s', instructions: 'Push hips straight back while keeping bar over midfoot.' },
              { name: 'Walking Dumbbell Lunges', sets: '3', reps: '12/leg', rest: '75s', instructions: 'Control knee tracking and drive through front heel.' },
              { name: 'Hanging Leg Raises', sets: '3', reps: '15', rest: '60s', instructions: 'Curl pelvis upward slowly without momentum.' },
            ],
          },
        ],
      },
      {
        title: 'Metabolic Fat-Loss & HIIT Circuit',
        category: 'Weight Loss',
        notes: 'Pair 4 resistance circuits per week with 8,500+ daily steps and 4L water target.',
        progress: 64,
        days: [
          {
            day: 'Monday & Thursday',
            focus: 'Full-Body Conditioning & Ropes',
            exercises: [
              { name: 'Goblet Squat', sets: '4', reps: '15', rest: '45s', instructions: 'Keep chest tall and descend between knees.' },
              { name: 'Dumbbell Push Press', sets: '3', reps: '12', rest: '45s', instructions: 'Drive cleanly with hips before locking overhead.' },
              { name: 'Battle Rope Alternating Waves', sets: '4', reps: '30 sec', rest: '30s', instructions: 'Stay low in athletic stance with steady wave rhythm.' },
            ],
          },
          {
            day: 'Tuesday & Friday',
            focus: 'Kettlebell & Sprint Intervals',
            exercises: [
              { name: 'Kettlebell Swings', sets: '4', reps: '15', rest: '45s', instructions: 'Sharp hip hinge snap; float bell to chest height.' },
              { name: 'Assault Bike Sprints', sets: '6', reps: '20s hard / 40s easy', rest: '0s', instructions: 'Max output during 20s work intervals.' },
            ],
          },
        ],
      },
    ];

    for (let i = 0; i < 10; i++) {
      const m = seededMembers[i];
      const tpl = workoutSchedules[i % workoutSchedules.length];
      const trId = m.trainerId || 'trn-1';
      insertWorkout.run(
        `wp-${String(i + 1).padStart(3, '0')}`,
        m.id,
        trId,
        tpl.title,
        tpl.category,
        m.goal,
        tpl.notes,
        tpl.progress,
        JSON.stringify(tpl.days),
        isoAtDaysAgo(i + 1, 16, 0),
      );

      const isFatLoss = m.goal.toLowerCase().includes('loss') || m.goal.toLowerCase().includes('fat');
      const meals = [
        {
          slot: 'Breakfast',
          timing: '7:30 AM',
          items: isFatLoss
            ? [
                { food_item: 'Moong Dal Chilla with Paneer', quantity: '2 chillas + 60g paneer', calories: '340 kcal' },
                { food_item: 'Boiled Egg Whites & Black Coffee', quantity: '3 whites + 1 cup', calories: '60 kcal' },
              ]
            : [
                { food_item: 'Masala Oats with Whey Protein', quantity: '70g oats + 1 scoop whey', calories: '460 kcal' },
                { food_item: 'Whole Eggs & Multigrain Toast', quantity: '3 eggs + 2 slices', calories: '320 kcal' },
              ],
        },
        {
          slot: 'Morning Snacks',
          timing: '11:00 AM',
          items: [
            { food_item: 'Roasted Makhana / Sprouts Chaat', quantity: '1 bowl (40g)', calories: '160 kcal' },
            { food_item: 'Almonds & Walnuts', quantity: '6 almonds + 2 walnuts', calories: '110 kcal' },
          ],
        },
        {
          slot: 'Lunch',
          timing: '1:30 PM',
          items: [
            { food_item: isFatLoss ? 'Grilled Chicken / Paneer Bhurji' : 'Chicken Breast / Soya Paneer Curry', quantity: '160g', calories: '310 kcal' },
            { food_item: 'Multigrain Roti + Yellow Dal + Salad', quantity: '2 rotis + 1 bowl dal', calories: '360 kcal' },
          ],
        },
        {
          slot: 'Evening Snacks',
          timing: '5:30 PM (Pre-Workout)',
          items: [
            { food_item: 'Banana + Natural Peanut Butter', quantity: '1 banana + 1 tbsp', calories: '210 kcal' },
            { food_item: 'Roasted Chana', quantity: '35g', calories: '125 kcal' },
          ],
        },
        {
          slot: 'Dinner',
          timing: '8:45 PM',
          items: [
            { food_item: 'Tandoori Paneer / Fish Tikka', quantity: '150g', calories: '290 kcal' },
            { food_item: 'Sauteed Broccoli & Clear Soup', quantity: '1 large bowl', calories: '140 kcal' },
          ],
        },
      ];
      insertDiet.run(
        `dp-${String(i + 1).padStart(3, '0')}`,
        m.id,
        trId,
        isFatLoss ? 'High-Protein Calorie Deficit (Indian Plan)' : 'Lean Muscle Recomp (Indian Macro Plan)',
        isFatLoss ? 4.0 : 4.5,
        isFatLoss
          ? 'Keep daily cooking oil under 15ml, hit 1.8g protein/kg, and finish dinner 2 hours before sleep.'
          : 'Consume pre-workout carbs 45 mins before session and hit 30g protein post-workout.',
        JSON.stringify(meals),
        isoAtDaysAgo(i + 1, 17, 30),
      );
    }

    // 9. Inactive Followup Seed
    db.prepare(`
      INSERT INTO inactive_followups (id, member_id, recovery_status, contacted_at, notes, updated_by, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      'inf-1',
      'mem-034',
      'contacted',
      isoAtDaysAgo(1, 15, 0),
      'Called on phone; member had office travel in Lucknow, returning Monday.',
      'usr-owner-1',
      isoAtDaysAgo(1, 15, 0),
    );

    // 10. Public Programs, Transformations, Gallery, Testimonials
    const insertProgram = db.prepare(`
      INSERT INTO fitness_programs (id, slug, title, short_description, full_description, image_url, intensity, duration_per_session, recommended_plan_slug, highlights, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const programs = [
      ['prog-1', 'weight-training', 'Weight Training', 'Structured progressive resistance training with calibrated dumbbells, cables, and selectorized machines.', 'Master movement patterns, build dense lean muscle, and boost resting metabolic rate with periodized weight training guided by our Kanpur floor coaches.', 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1000&q=80', 'Beginner to Pro', '60 mins', 'basic', ['Calibrated dumbbells up to 60 kg', 'Isolated cable & plate-loaded stations', 'Posture & tempo supervision'], 1],
      ['prog-2', 'strength-training', 'Strength Training', 'Barbell squat, bench, deadlift, and overhead press progressions built for raw force and bone density.', 'Engineered around Olympic power racks and competition barbells to take your absolute strength numbers higher safely with RPE tracking.', 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=1000&q=80', 'Intermediate to Advanced', '75 mins', 'pro', ['Competition Olympic power racks', 'Compound lift form audits', 'Weekly overload tracking'], 2],
      ['prog-3', 'cardio-training', 'Cardio Training', 'Heart-rate zone conditioning on curved treadmills, rowers, ski-ergs, and spin bikes.', 'Build unstoppable cardiovascular stamina and aerobic capacity using both steady-state Zone 2 conditioning and explosive interval blocks.', 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1000&q=80', 'All Levels', '45 mins', 'basic', ['Commercial curved treadmills & bikes', 'Heart-rate recovery protocols', 'Zero-impact elliptical options'], 3],
      ['prog-4', 'weight-loss', 'Weight Loss', 'High-burn metabolic circuits combined with practical Indian calorie-deficit nutrition.', 'Burn stubborn body fat while preserving hard-earned lean muscle through science-backed HIIT workouts and weekly body composition check-ins.', 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=1000&q=80', 'Moderate to High', '60 mins', 'premium', ['High-output fat burn circuits', 'Customized Indian home-food diet plan', 'Weekly inch & weight tracking'], 4],
      ['prog-5', 'muscle-building', 'Muscle Building', 'Hypertrophy splits engineered for balanced aesthetics, symmetry, and protein synthesis.', 'Push-Pull-Legs and Upper-Lower hypertrophy blocks designed with optimal training volume, mechanical tension, and recovery macros.', 'https://images.unsplash.com/photo-1526403223670-2aa44aaface2?auto=format&fit=crop&w=1000&q=80', 'Intermediate to Advanced', '70 mins', 'pro', ['Volume-periodized hypertrophy splits', 'Mind-muscle connection coaching', 'Surplus macro targets'], 5],
      ['prog-6', 'personal-training', 'Personal Training', 'Dedicated 1-on-1 coaching with custom workout programming, diet sheets, and daily accountability.', 'Get undivided attention from an ACE/ISSA certified Iron Force coach who adapts every rep, meal, and recovery day to your exact lifestyle.', 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=1000&q=80', '100% Personalized', '60 mins', 'premium', ['Dedicated personal trainer', 'Custom workout & Indian diet chart', 'Priority WhatsApp & gym support'], 6],
      ['prog-7', 'cross-training', 'Cross Training', 'High-energy athletic turf sessions with battle ropes, sled pushes, box jumps, and kettlebells.', 'Break plateaus with varied, multi-planar conditioning workouts that develop explosiveness, grip endurance, and athletic agility.', 'https://images.unsplash.com/photo-1534258936925-c58bed479fcb?auto=format&fit=crop&w=1000&q=80', 'High Intensity', '50 mins', 'pro', ['25-meter indoor athletic sled turf', 'Battle ropes, slam balls & plyo boxes', 'Small-group competitive energy'], 7],
      ['prog-8', 'functional-fitness', 'Functional Fitness', 'Real-world core stability, joint mobility, and injury-prevention movement training.', 'Enhance everyday strength, spinal stability, and pain-free range of motion using kettlebells, TRX suspension, and mobility flows.', 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?auto=format&fit=crop&w=1000&q=80', 'All Levels', '50 mins', 'pro', ['Core & rotational power work', 'Desk-posture & shoulder rehab', 'TRX & kettlebell mastery'], 8],
    ];
    for (const p of programs) {
      insertProgram.run(p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], p[8], JSON.stringify(p[9]), p[10]);
    }

    const insertTransform = db.prepare(`
      INSERT INTO transformation_stories (id, member_name, achievement, duration, before_weight_kg, after_weight_kg, before_image_url, after_image_url, story, is_demo, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);
    const transforms = [
      ['trf-1', 'Rohan Malhotra (Sample)', '-16 kg Fat Loss & Lean Abs', '5 Months', '92 kg', '76 kg', 'https://images.unsplash.com/photo-1583187856683-dddad0e87f79?auto=format&fit=crop&w=900&q=80', 'https://images.unsplash.com/photo-1567013127542-490d757e51fc?auto=format&fit=crop&w=900&q=80', 'Joined Iron Force in Civil Lines with high stress and zero routine. Coach Arjun structured a 5-day split and clean Indian macro diet that dropped 16 kg sustainably.', 1],
      ['trf-2', 'Aditi Tiwari (Sample)', '-12 kg & Core Toning', '4 Months', '74 kg', '62 kg', 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=900&q=80', 'https://images.unsplash.com/photo-1594381898411-846e7d193883?auto=format&fit=crop&w=900&q=80', 'Switched from endless crash dieting to strength training + HIIT under Coach Ananya. Gained energy, dropped 4 dress sizes, and ran her first 10K.', 2],
      ['trf-3', 'Siddharth Gupta (Sample)', '+9 kg Lean Muscle Mass', '6 Months', '63 kg', '72 kg', 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=900&q=80', 'https://images.unsplash.com/photo-1526403223670-2aa44aaface2?auto=format&fit=crop&w=900&q=80', 'Hardgainer who struggled to add size for years. Progressive barbell training with Kabir Chauhan doubled his squat and built visible shoulder & back thickness.', 3],
      ['trf-4', 'Neha Bajpai (Sample)', '-10 kg Post-Wedding Recomp', '16 Weeks', '69 kg', '59 kg', 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?auto=format&fit=crop&w=900&q=80', 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=900&q=80', 'Consistent 6 AM workouts and vegetarian high-protein meal prep helped Neha drop 10 kg while fixing lower-back stiffness.', 4],
      ['trf-5', 'Vivek Nigam (Sample)', '-19 kg Metabolic Reset', '7 Months', '104 kg', '85 kg', 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=900&q=80', 'https://images.unsplash.com/photo-1549476464-373922119b38?auto=format&fit=crop&w=900&q=80', 'Reversed borderline blood pressure and shed 19 kg through brisk Zone-2 cardio, guided weight training, and disciplined dinner timing.', 5],
      ['trf-6', 'Ishita Kapoor (Sample)', '-8.5 kg & Athletic Strength', '12 Weeks', '66.5 kg', '58 kg', 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=900&q=80', 'https://images.unsplash.com/photo-1458312732998-763933ed4896?auto=format&fit=crop&w=900&q=80', 'Consistent QR check-ins 5 days a week and personal training turned Ishita into one of the strongest women in the morning batch.', 6],
      ['trf-7', 'Pranav Trivedi (Sample)', '-14 kg & +40 kg Deadlift', '5 Months', '90 kg', '76 kg', 'https://images.unsplash.com/photo-1534258936925-c58bed479fcb?auto=format&fit=crop&w=900&q=80', 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=900&q=80', 'Cut waist circumference by 5 inches while hitting a 160 kg deadlift PR in front of the Kanpur Saturday crew.', 7],
      ['trf-8', 'Sakshi Sengar (Sample)', '+5 kg Lean Tone & Stamina', '4 Months', '49 kg', '54 kg', 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=900&q=80', 'https://images.unsplash.com/photo-1594381898411-846e7d193883?auto=format&fit=crop&w=900&q=80', 'Built athletic posture, strong glutes and shoulders, and zero fatigue throughout her 10-hour workday.', 8],
    ];
    for (const t of transforms) {
      insertTransform.run(...t);
    }

    const insertGallery = db.prepare(`
      INSERT INTO gallery_items (id, title, category, image_url, caption, sort_order) VALUES (?, ?, ?, ?, ?, ?)
    `);
    const gallery = [
      ['gal-1', 'Main Obsidian Training Floor', 'Gym Interior', 'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?auto=format&fit=crop&w=1000&q=80', '12,000 sq. ft. climate-controlled floor in Civil Lines, Kanpur', 1],
      ['gal-2', 'Free Weight & Dumbbell Bay', 'Weight Training', 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=1000&q=80', 'Full urethane dumbbell run from 2.5 kg to 60 kg', 2],
      ['gal-3', 'Olympic Barbell & Power Zone', 'Equipment', 'https://images.unsplash.com/photo-1583187856683-dddad0e87f79?auto=format&fit=crop&w=1000&q=80', 'Calibrated plates and heavy-duty squat stations', 3],
      ['gal-4', 'Dedicated Cardio Deck', 'Cardio Section', 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1000&q=80', 'Commercial treadmills, rowers & assault bikes', 4],
      ['gal-5', 'Evening Strength Session', 'Workout Sessions', 'https://images.unsplash.com/photo-1549476464-373922119b38?auto=format&fit=crop&w=1000&q=80', 'High-energy compound lifting atmosphere every evening', 5],
      ['gal-6', '1-on-1 Form Coaching', 'Trainers', 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=1000&q=80', 'Certified Iron Force coaches spotting every heavy set', 6],
      ['gal-7', 'Functional & Battle Rope Turf', 'Workout Sessions', 'https://images.unsplash.com/photo-1534258936925-c58bed479fcb?auto=format&fit=crop&w=1000&q=80', 'Dedicated conditioning lane for sleds, ropes & kettlebells', 7],
      ['gal-8', 'Strength Conditioning Arena', 'Equipment', 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=1000&q=80', 'Biomechanically smooth plate-loaded resistance machines', 8],
    ];
    for (const g of gallery) insertGallery.run(...g);

    const insertTestimonial = db.prepare(`
      INSERT INTO testimonials (id, member_name, photo_url, rating, review, transformation_summary, is_demo, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, 1, ?)
    `);
    const testimonials = [
      ['tst-1', 'Rohan Malhotra', 'https://images.unsplash.com/photo-1567013127542-490d757e51fc?auto=format&fit=crop&w=600&q=80', 5, 'Hands down the cleanest, best-equipped gym in Civil Lines, Kanpur. The QR check-in takes 2 seconds and having my workout & Indian diet plan inside my login changed my consistency completely.', 'Lost 16 kg in 5 Months • Premium Plan', 1],
      ['tst-2', 'Aditi Tiwari', 'https://images.unsplash.com/photo-1594381898411-846e7d193883?auto=format&fit=crop&w=600&q=80', 5, 'As a woman training early mornings at 6 AM, the environment at Iron Force feels super respectful, energetic, and motivating. Coach Ananya helped me drop 12 kg without starving.', 'Lost 12 kg in 4 Months • Pro Plan', 2],
      ['tst-3', 'Siddharth Gupta', 'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=600&q=80', 5, 'The calibrated barbells, chalk-friendly deadlift platform, and Kabir sir’s powerlifting programming took my deadlift from 110 kg to 185 kg.', '+9 kg Muscle Gain • Premium Plan', 3],
      ['tst-4', 'Neha Bajpai', 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=600&q=80', 5, 'What sets Iron Force apart is accountability—even if you miss a week, the coaches actually check in on you. Best investment in my health in Kanpur.', 'Lost 10 kg in 16 Weeks • Premium Plan', 4],
      ['tst-5', 'Vivek Nigam', 'https://images.unsplash.com/photo-1458312732998-763933ed4896?auto=format&fit=crop&w=600&q=80', 5, 'At 35, I thought losing 19 kg was impossible with my business schedule. The evening trainers and custom home-cooked diet plan made it effortless.', 'Lost 19 kg in 7 Months • Premium Plan', 5],
      ['tst-6', 'Harshvardhan Dubey', 'https://images.unsplash.com/photo-1549476464-373922119b38?auto=format&fit=crop&w=600&q=80', 5, 'Zero waiting for squat racks, crisp dark aesthetic, awesome music, and helpful reception staff. Easily the most premium fitness club in Uttar Pradesh.', 'Active 1+ Year • Pro & Premium Member', 6],
    ];
    for (const tst of testimonials) insertTestimonial.run(...tst);

    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}
