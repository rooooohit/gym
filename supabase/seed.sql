-- ============================================================================
-- IRON FORCE FITNESS CLUB - PostgreSQL / Supabase Seed Data (Demo Records)
-- Safe to re-run (uses ON CONFLICT DO NOTHING).
-- Dates are computed relative to CURRENT_DATE so reports & cohorts are live.
-- ============================================================================

-- 1. Default Gym Settings
insert into public.gym_settings (id) values ('default') on conflict (id) do nothing;

-- 2. Membership Plans
insert into public.membership_plans (id, slug, name, price_monthly, duration_months, badge, description, features, is_popular, is_active, sort_order) values
('plan-basic', 'basic', 'BASIC PLAN', 999, 1, 'STARTER', 'Essential floor access for beginners building a steady strength & fitness routine.', '["Gym Access", "Basic Equipment", "General Workout Guidance", "QR Smart Attendance Pass", "Locker Room & Shower Access"]'::jsonb, false, true, 1),
('plan-pro', 'pro', 'PRO PLAN', 1499, 1, 'MOST POPULAR', 'Complete strength, cardio & structured personal workout programming.', '["Full Gym Access", "Personal Workout Plan", "Cardio & Strength Training", "Trainer Assistance", "Cross-Training Zone Access"]'::jsonb, true, true, 2),
('plan-premium', 'premium', 'PREMIUM PLAN', 2499, 1, 'ELITE TRANSFORMATION', '1-on-1 dedicated coach, bespoke Indian meal planning & weekly body tracking.', '["All Pro Features", "Personal Trainer", "Custom Diet Plan", "Fitness Progress Tracking", "Priority Support"]'::jsonb, false, true, 3)
on conflict (id) do nothing;

-- 3. 4 Fictional Indian Trainers
insert into public.trainers (id, name, email, phone, photo_url, qualification, experience_years, specialization, bio, is_active, is_demo, sort_order) values
('trn-1', 'Arjun Rathore', 'arjun.trainer@ironforcefitness.in', '+91 99190 44551', 'https://images.unsplash.com/photo-1567013127542-490d757e51fc?auto=format&fit=crop&w=900&q=80', 'ACE Certified Personal Trainer, K11 Master Coach', 8, 'Strength Training & Hypertrophy', 'Former state-level classic physique athlete specializing in progressive overload splits and lean muscle recomp.', true, true, 1),
('trn-2', 'Ananya Verma', 'ananya.trainer@ironforcefitness.in', '+91 99190 44552', 'https://images.unsplash.com/photo-1594381898411-846e7d193883?auto=format&fit=crop&w=900&q=80', 'ISSA Certified Fitness Coach, CrossFit L1', 6, 'Weight Loss & HIIT Conditioning', 'Specializes in sustainable fat-loss transformations for working professionals and women strength athletes in Kanpur.', true, true, 2),
('trn-3', 'Kabir Chauhan', 'kabir.trainer@ironforcefitness.in', '+91 99190 44553', 'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=900&q=80', 'NSCA CSCS, Diploma in Sports Nutrition', 9, 'Powerlifting & Indian Sports Nutrition', 'Coaches compound lifting mechanics paired with practical Indian macro nutrition.', true, true, 3),
('trn-4', 'Meera Nair', 'meera.trainer@ironforcefitness.in', '+91 99190 44554', 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=900&q=80', 'ACSM Certified Exercise Physiologist, RYT-500', 7, 'Functional Fitness & Mobility Rehab', 'Blends kettlebell athletics, core stability, and joint-friendly conditioning.', true, true, 4)
on conflict (id) do nothing;

-- 4. 2 Fictional Receptionists
insert into public.receptionists (id, name, email, phone, shift, is_active, is_demo) values
('rec-1', 'Priya Shukla', 'reception@ironforcefitness.in', '+91 98390 11220', 'Morning (5:00 AM – 1:30 PM)', true, true),
('rec-2', 'Aman Mishra', 'aman.desk@ironforcefitness.in', '+91 98390 11221', 'Evening (1:30 PM – 10:00 PM)', true, true)
on conflict (id) do nothing;

-- 5. 8 Fitness Programs
insert into public.fitness_programs (id, slug, title, short_description, full_description, image_url, intensity, duration_per_session, recommended_plan_slug, highlights, sort_order) values
('prog-1', 'weight-training', 'Weight Training', 'Structured progressive resistance training with calibrated dumbbells and selectorized machines.', 'Master movement patterns and build lean muscle with periodized weight training guided by our Kanpur floor coaches.', 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1000&q=80', 'Beginner to Pro', '60 mins', 'basic', '["Calibrated dumbbells up to 60 kg", "Cable & plate-loaded stations", "Posture supervision"]'::jsonb, 1),
('prog-2', 'strength-training', 'Strength Training', 'Barbell squat, bench, deadlift, and overhead press progressions built for raw force.', 'Engineered around Olympic power racks and competition barbells to elevate compound strength.', 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=1000&q=80', 'Intermediate to Advanced', '75 mins', 'pro', '["Olympic power racks", "Form audits", "Weekly overload tracking"]'::jsonb, 2),
('prog-3', 'cardio-training', 'Cardio Training', 'Heart-rate zone conditioning on curved treadmills, rowers, and spin bikes.', 'Build cardiovascular stamina using Zone 2 steady-state and explosive intervals.', 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1000&q=80', 'All Levels', '45 mins', 'basic', '["Curved treadmills & bikes", "Heart-rate protocols", "Zero-impact options"]'::jsonb, 3),
('prog-4', 'weight-loss', 'Weight Loss', 'High-burn metabolic circuits combined with practical Indian calorie-deficit nutrition.', 'Burn body fat while preserving lean muscle through HIIT and weekly composition check-ins.', 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=1000&q=80', 'Moderate to High', '60 mins', 'premium', '["Fat-burn circuits", "Indian diet chart", "Weekly tracking"]'::jsonb, 4),
('prog-5', 'muscle-building', 'Muscle Building', 'Hypertrophy splits engineered for balanced aesthetics and symmetry.', 'Push-Pull-Legs hypertrophy blocks with optimal volume and recovery macros.', 'https://images.unsplash.com/photo-1526403223670-2aa44aaface2?auto=format&fit=crop&w=1000&q=80', 'Intermediate to Advanced', '70 mins', 'pro', '["Hypertrophy splits", "Mind-muscle coaching", "Surplus macro targets"]'::jsonb, 5),
('prog-6', 'personal-training', 'Personal Training', 'Dedicated 1-on-1 coaching with custom workouts, diet sheets, and accountability.', 'Undivided attention from an ACE/ISSA certified coach adapted to your lifestyle.', 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=1000&q=80', '100% Personalized', '60 mins', 'premium', '["Dedicated trainer", "Custom Indian diet", "Priority support"]'::jsonb, 6),
('prog-7', 'cross-training', 'Cross Training', 'High-energy athletic turf sessions with battle ropes, sleds, and kettlebells.', 'Develop explosiveness, grip endurance, and athletic agility on our indoor turf.', 'https://images.unsplash.com/photo-1534258936925-c58bed479fcb?auto=format&fit=crop&w=1000&q=80', 'High Intensity', '50 mins', 'pro', '["25m sled turf", "Battle ropes & kettlebells", "Group energy"]'::jsonb, 7),
('prog-8', 'functional-fitness', 'Functional Fitness', 'Real-world core stability, joint mobility, and injury-prevention training.', 'Enhance everyday strength and pain-free range of motion with TRX and kettlebells.', 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?auto=format&fit=crop&w=1000&q=80', 'All Levels', '50 mins', 'pro', '["Core & rotational work", "Mobility flows", "TRX mastery"]'::jsonb, 8)
on conflict (id) do nothing;

-- 6. 50 Fictional Indian Members + Attendance + Payments + Plans generated cleanly via SQL DO block
do $$
declare
  v_names text[] := array[
    'Rohan Malhotra','Aditi Tiwari','Siddharth Gupta','Neha Bajpai','Karan Dixit',
    'Pranav Trivedi','Ishita Kapoor','Aryan Saxena','Ritika Srivastava','Devansh Joshi',
    'Shreya Pandey','Harshvardhan Dubey','Muskan Awasthi','Yashwant Rajput','Tanvi Khare',
    'Ankit Sharma','Pooja Chaturvedi','Gaurav Agnihotri','Nandini Tripathi','Vivek Nigam',
    'Rashi Katiyar','Mayank Bhadoria','Deepak Kesarwani','Sakshi Sengar','Nikhil Dwivedi',
    'Meenakshi Yadav','Rajat Chauhan','Saurabh Tandon','Kavita Mehrotra','Abhinav Bajpai',
    'Pallavi Garg','Tushar Seth','Shubham Rastogi','Divya Kulshrestha','Prateek Johri',
    'Nidhi Agarwal','Rishabh Khanna','Swati Bhargava','Kunal Chhabra','Aishwarya Dubey',
    'Mohit Ahuja','Garima Mishra','Varun Khatri','Sonal Chawla','Aarav Pratap Singh',
    'Diya Malhotra','Harshil Verma','Kritika Chauhan','Vanshika Tiwari','Ujjwal Srivastava'
  ];
  v_genders text[] := array[
    'Male','Female','Male','Female','Male','Male','Female','Male','Female','Male',
    'Female','Male','Female','Male','Female','Male','Female','Male','Female','Male',
    'Female','Male','Male','Female','Male','Female','Male','Male','Female','Male',
    'Female','Male','Male','Female','Male','Female','Male','Female','Male','Female',
    'Male','Female','Male','Female','Male','Female','Male','Female','Female','Male'
  ];
  v_plans text[] := array['plan-basic','plan-pro','plan-premium'];
  v_trainers text[] := array['trn-1','trn-2','trn-3','trn-4'];
  v_methods text[] := array['UPI','Cash','Card','Online'];
  i integer;
  v_id text;
  v_code text;
  v_plan_id text;
  v_trainer_id text;
  v_join date;
  v_exp date;
  v_status text;
  v_pay_status text;
  v_visit_days integer;
  v_price integer;
begin
  if (select count(*) from public.members) = 0 then
    for i in 1..50 loop
      v_id := 'mem-' || lpad(i::text, 3, '0');
      v_code := 'IFF-2026-' || lpad(i::text, 4, '0');
      v_plan_id := v_plans[((i - 1) % 3) + 1];
      v_trainer_id := case when i in (32, 47) then null else v_trainers[((i - 1) % 4) + 1] end;
      v_price := case when v_plan_id = 'plan-basic' then 999 when v_plan_id = 'plan-pro' then 1499 else 2499 end;

      -- Cohort split matching app seed logic
      if i <= 15 then
        v_join := current_date - (20 + i * 4);
        v_exp := current_date + (15 + i * 3);
        v_status := 'active';
        v_pay_status := 'paid';
        v_visit_days := case when i <= 7 then 0 else (i % 4) + 1 end;
      elsif i <= 22 then
        v_join := current_date - 30;
        v_exp := current_date + (i - 17);
        if i <= 17 then v_exp := current_date; end if;
        v_status := 'active';
        v_pay_status := 'paid';
        v_visit_days := (i % 3) + 1;
      elsif i <= 27 then
        v_join := current_date - 45;
        v_exp := current_date + (8 + (i - 23));
        v_status := 'active';
        v_pay_status := 'paid';
        v_visit_days := (i % 4) + 1;
      elsif i <= 32 then
        v_join := current_date - 70;
        v_exp := current_date - ((i - 27) * 4);
        v_status := 'expired';
        v_pay_status := 'paid';
        v_visit_days := (i - 25) * 4;
      elsif i <= 44 then
        v_join := current_date - 60;
        v_exp := current_date + 35;
        v_status := 'active';
        v_pay_status := 'paid';
        v_visit_days := 8 + ((i - 33) * 3);
      else
        -- Brand new members with zero attendance history
        v_join := current_date - (50 - i);
        v_exp := current_date + 30;
        v_status := case when i >= 49 then 'pending' else 'active' end;
        v_pay_status := case when i >= 49 then 'pending' else 'paid' end;
        v_visit_days := null;
      end if;

      insert into public.members (
        id, member_code, qr_token, full_name, phone, email, age, gender, address,
        fitness_goal, plan_id, trainer_id, joining_date, expiry_date, status, payment_status, is_demo
      ) values (
        v_id, v_code, 'QR-' || v_code || '-KANPUR', v_names[i],
        '+91 9839' || lpad((100000 + i * 137)::text, 6, '0'),
        lower(replace(v_names[i], ' ', '.')) || '@example.in',
        21 + (i % 16), v_genders[i], 'Civil Lines, Kanpur, UP',
        case when i % 2 = 0 then 'Weight Loss & Conditioning' else 'Strength & Muscle Gain' end,
        v_plan_id, v_trainer_id, v_join, v_exp, v_status, v_pay_status, true
      );

      if v_visit_days is not null then
        insert into public.attendance (
          id, member_id, membership_status_at_checkin, check_in_at, check_in_date, method, verified_by_name, notes, is_demo
        ) values (
          'att-' || lpad(i::text, 3, '0'), v_id, v_status,
          (current_date - v_visit_days)::timestamp + interval '7 hours',
          current_date - v_visit_days, 'qr', 'QR Smart Gate', 'Demo seeded check-in', true
        );
      end if;

      if i <= 24 then
        insert into public.payments (
          id, receipt_number, member_id, plan_id, amount, payment_method, payment_date,
          duration_months, payment_type, payment_status, new_expiry_date, recorded_by_name, notes, is_demo
        ) values (
          'pay-' || lpad(i::text, 3, '0'), 'RCP-2026-' || (1000 + i)::text, v_id, v_plan_id,
          v_price, v_methods[((i - 1) % 4) + 1],
          case when i <= 3 then current_date else current_date - (i * 2) end,
          1, case when i % 3 = 0 then 'renewal' else 'new_joining' end,
          case when i >= 23 then 'pending' else 'completed' end,
          v_exp, 'Priya Shukla', 'Demo seeded fee record', true
        );
      end if;
    end loop;
  end if;
end $$;


-- 7. 10 Sample Workout Plans & 10 Sample Diet Plans
do $$
declare
  i integer;
  v_mem text;
  v_trn text;
begin
  if (select count(*) from public.workout_plans) = 0 then
    for i in 1..10 loop
      v_mem := 'mem-' || lpad(i::text, 3, '0');
      select coalesce(trainer_id, 'trn-1') into v_trn from public.members where id = v_mem;
      insert into public.workout_plans (id, member_id, trainer_id, title, category, fitness_goal, progress_notes, progress_percent, weekly_schedule, is_demo)
      values (
        'wp-' || lpad(i::text, 3, '0'),
        v_mem,
        v_trn,
        case when i % 2 = 0 then 'Metabolic Fat-Loss & HIIT Circuit' else 'Push / Pull / Legs Hypertrophy Split' end,
        case when i % 2 = 0 then 'Weight Loss' else 'Muscle Building' end,
        case when i % 2 = 0 then 'Fat Loss & Conditioning' else 'Lean Muscle Gain' end,
        'Increase primary barbell load by 2.5 kg every 2 weeks with controlled form.',
        60 + (i * 3),
        '[{"day":"Monday & Thursday","focus":"Upper Push & Core","exercises":[{"name":"Barbell Bench Press","sets":"4","reps":"8-10","rest":"90s","instructions":"Controlled 2s eccentric, press explosively."},{"name":"Overhead Dumbbell Press","sets":"3","reps":"10","rest":"75s","instructions":"Brace core tightly."}]},{"day":"Tuesday & Friday","focus":"Lower & Pull","exercises":[{"name":"Barbell Back Squat","sets":"4","reps":"8","rest":"120s","instructions":"Hit parallel depth smoothly."},{"name":"Lat Pulldown","sets":"3","reps":"10-12","rest":"75s","instructions":"Drive elbows toward hips."}]}]'::jsonb,
        true
      );
    end loop;
  end if;

  if (select count(*) from public.diet_plans) = 0 then
    for i in 1..10 loop
      v_mem := 'mem-' || lpad(i::text, 3, '0');
      select coalesce(trainer_id, 'trn-1') into v_trn from public.members where id = v_mem;
      insert into public.diet_plans (id, member_id, trainer_id, title, daily_water_liters, nutrition_notes, meals, is_demo)
      values (
        'dp-' || lpad(i::text, 3, '0'),
        v_mem,
        v_trn,
        case when i % 2 = 0 then 'High-Protein Calorie Deficit (Indian Plan)' else 'Lean Muscle Recomp (Indian Macro Plan)' end,
        4.0,
        'Target 1.8g protein/kg bodyweight with home-cooked Indian meals and 4L hydration.',
        '[{"slot":"Breakfast","timing":"7:30 AM","items":[{"food_item":"Moong Dal Chilla + Paneer","quantity":"2 chillas + 60g paneer","calories":"340 kcal"}]},{"slot":"Morning Snacks","timing":"11:00 AM","items":[{"food_item":"Roasted Makhana & Almonds","quantity":"40g + 6 almonds","calories":"210 kcal"}]},{"slot":"Lunch","timing":"1:30 PM","items":[{"food_item":"Grilled Chicken / Paneer Bhurji + Multigrain Roti + Dal","quantity":"160g + 2 rotis","calories":"540 kcal"}]},{"slot":"Evening Snacks","timing":"5:30 PM","items":[{"food_item":"Banana + Peanut Butter","quantity":"1 banana + 1 tbsp","calories":"210 kcal"}]},{"slot":"Dinner","timing":"8:45 PM","items":[{"food_item":"Tandoori Paneer / Fish Tikka + Veggies","quantity":"150g + 1 bowl","calories":"380 kcal"}]}]'::jsonb,
        true
      );
    end loop;
  end if;
end $$;

-- 8. Inactive Followup Seed
insert into public.inactive_followups (id, member_id, recovery_status, contacted_at, notes)
values ('inf-1', 'mem-034', 'contacted', now() - interval '1 day', 'Called on phone; member traveling in Lucknow, returning Monday.')
on conflict (id) do nothing;

-- 9. 8 Transformation Stories, 8 Gallery Items, 6 Testimonials
insert into public.transformation_stories (id, member_name, achievement, duration, before_weight_kg, after_weight_kg, before_image_url, after_image_url, story, is_demo, sort_order) values
('trf-1', 'Rohan Malhotra (Sample)', '-16 kg Fat Loss & Lean Abs', '5 Months', '92 kg', '76 kg', 'https://images.unsplash.com/photo-1583187856683-dddad0e87f79?auto=format&fit=crop&w=900&q=80', 'https://images.unsplash.com/photo-1567013127542-490d757e51fc?auto=format&fit=crop&w=900&q=80', 'Joined Iron Force in Civil Lines with high stress and zero routine. Dropped 16 kg sustainably.', true, 1),
('trf-2', 'Aditi Tiwari (Sample)', '-12 kg & Core Toning', '4 Months', '74 kg', '62 kg', 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=900&q=80', 'https://images.unsplash.com/photo-1594381898411-846e7d193883?auto=format&fit=crop&w=900&q=80', 'Switched to strength training + HIIT under Coach Ananya and dropped 4 dress sizes.', true, 2),
('trf-3', 'Siddharth Gupta (Sample)', '+9 kg Lean Muscle Mass', '6 Months', '63 kg', '72 kg', 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=900&q=80', 'https://images.unsplash.com/photo-1526403223670-2aa44aaface2?auto=format&fit=crop&w=900&q=80', 'Progressive barbell training doubled his squat and built visible shoulder & back thickness.', true, 3),
('trf-4', 'Neha Bajpai (Sample)', '-10 kg Post-Wedding Recomp', '16 Weeks', '69 kg', '59 kg', 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?auto=format&fit=crop&w=900&q=80', 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=900&q=80', 'Consistent 6 AM workouts and vegetarian high-protein meal prep dropped 10 kg.', true, 4),
('trf-5', 'Vivek Nigam (Sample)', '-19 kg Metabolic Reset', '7 Months', '104 kg', '85 kg', 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=900&q=80', 'https://images.unsplash.com/photo-1549476464-373922119b38?auto=format&fit=crop&w=900&q=80', 'Shed 19 kg through Zone-2 cardio, guided weight training, and disciplined dinner timing.', true, 5),
('trf-6', 'Ishita Kapoor (Sample)', '-8.5 kg & Athletic Strength', '12 Weeks', '66.5 kg', '58 kg', 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=900&q=80', 'https://images.unsplash.com/photo-1458312732998-763933ed4896?auto=format&fit=crop&w=900&q=80', 'Consistent QR check-ins 5 days a week transformed her morning energy.', true, 6),
('trf-7', 'Pranav Trivedi (Sample)', '-14 kg & +40 kg Deadlift', '5 Months', '90 kg', '76 kg', 'https://images.unsplash.com/photo-1534258936925-c58bed479fcb?auto=format&fit=crop&w=900&q=80', 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=900&q=80', 'Cut waist circumference by 5 inches while hitting a 160 kg deadlift PR.', true, 7),
('trf-8', 'Sakshi Sengar (Sample)', '+5 kg Lean Tone & Stamina', '4 Months', '49 kg', '54 kg', 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=900&q=80', 'https://images.unsplash.com/photo-1594381898411-846e7d193883?auto=format&fit=crop&w=900&q=80', 'Built athletic posture, strong glutes and shoulders, and lasting workday stamina.', true, 8)
on conflict (id) do nothing;

insert into public.gallery_items (id, title, category, image_url, caption, sort_order) values
('gal-1', 'Main Obsidian Training Floor', 'Gym Interior', 'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?auto=format&fit=crop&w=1000&q=80', '12,000 sq. ft. climate-controlled floor in Civil Lines, Kanpur', 1),
('gal-2', 'Free Weight & Dumbbell Bay', 'Weight Training', 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=1000&q=80', 'Full urethane dumbbell run from 2.5 kg to 60 kg', 2),
('gal-3', 'Olympic Barbell & Power Zone', 'Equipment', 'https://images.unsplash.com/photo-1583187856683-dddad0e87f79?auto=format&fit=crop&w=1000&q=80', 'Calibrated plates and heavy-duty squat stations', 3),
('gal-4', 'Dedicated Cardio Deck', 'Cardio Section', 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1000&q=80', 'Commercial treadmills, rowers & assault bikes', 4),
('gal-5', 'Evening Strength Session', 'Workout Sessions', 'https://images.unsplash.com/photo-1549476464-373922119b38?auto=format&fit=crop&w=1000&q=80', 'High-energy compound lifting atmosphere every evening', 5),
('gal-6', '1-on-1 Form Coaching', 'Trainers', 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=1000&q=80', 'Certified Iron Force coaches spotting every heavy set', 6),
('gal-7', 'Functional & Battle Rope Turf', 'Workout Sessions', 'https://images.unsplash.com/photo-1534258936925-c58bed479fcb?auto=format&fit=crop&w=1000&q=80', 'Dedicated conditioning lane for sleds, ropes & kettlebells', 7),
('gal-8', 'Strength Conditioning Arena', 'Equipment', 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=1000&q=80', 'Biomechanically smooth plate-loaded resistance machines', 8)
on conflict (id) do nothing;

insert into public.testimonials (id, member_name, photo_url, rating, review, transformation_summary, is_demo, sort_order) values
('tst-1', 'Rohan Malhotra', 'https://images.unsplash.com/photo-1567013127542-490d757e51fc?auto=format&fit=crop&w=600&q=80', 5, 'Hands down the cleanest, best-equipped gym in Civil Lines, Kanpur. The QR check-in takes 2 seconds and having my workout & Indian diet plan inside my login changed my consistency completely.', 'Lost 16 kg in 5 Months • Premium Plan', true, 1),
('tst-2', 'Aditi Tiwari', 'https://images.unsplash.com/photo-1594381898411-846e7d193883?auto=format&fit=crop&w=600&q=80', 5, 'As a woman training early mornings at 6 AM, the environment at Iron Force feels super respectful, energetic, and motivating. Coach Ananya helped me drop 12 kg without starving.', 'Lost 12 kg in 4 Months • Pro Plan', true, 2),
('tst-3', 'Siddharth Gupta', 'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=600&q=80', 5, 'The calibrated barbells, chalk-friendly deadlift platform, and Kabir sir’s powerlifting programming took my deadlift from 110 kg to 185 kg.', '+9 kg Muscle Gain • Premium Plan', true, 3),
('tst-4', 'Neha Bajpai', 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=600&q=80', 5, 'What sets Iron Force apart is accountability—even if you miss a week, the coaches actually check in on you. Best investment in my health in Kanpur.', 'Lost 10 kg in 16 Weeks • Premium Plan', true, 4),
('tst-5', 'Vivek Nigam', 'https://images.unsplash.com/photo-1458312732998-763933ed4896?auto=format&fit=crop&w=600&q=80', 5, 'At 35, I thought losing 19 kg was impossible with my business schedule. The evening trainers and custom home-cooked diet plan made it effortless.', 'Lost 19 kg in 7 Months • Premium Plan', true, 5),
('tst-6', 'Harshvardhan Dubey', 'https://images.unsplash.com/photo-1549476464-373922119b38?auto=format&fit=crop&w=600&q=80', 5, 'Zero waiting for squat racks, crisp dark aesthetic, awesome music, and helpful reception staff. Easily the most premium fitness club in Uttar Pradesh.', 'Active 1+ Year • Pro & Premium Member', true, 6)
on conflict (id) do nothing;
