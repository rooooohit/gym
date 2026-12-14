-- ============================================================================
-- IRON FORCE FITNESS CLUB - Hardened Row Level Security (RLS) Policies
-- Follows Supabase & Postgres best practices:
-- - Private unexposed schema for SECURITY DEFINER role lookups
-- - Cached (select auth.uid()) subqueries
-- - Explicit TO anon / TO authenticated clauses
-- - Both USING and WITH CHECK on UPDATE / ALL policies
-- ============================================================================

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.current_user_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role
  from public.user_profiles
  where id = (select auth.uid())
    and is_active = true
  limit 1;
$$;

create or replace function private.current_trainer_id()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select id
  from public.trainers
  where user_id = (select auth.uid())
    and is_active = true
  limit 1;
$$;

create or replace function private.current_member_id()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select id
  from public.members
  where user_id = (select auth.uid())
  limit 1;
$$;

revoke all on function private.current_user_role() from public, anon;
revoke all on function private.current_trainer_id() from public, anon;
revoke all on function private.current_member_id() from public, anon;
grant execute on function private.current_user_role() to authenticated;
grant execute on function private.current_trainer_id() to authenticated;
grant execute on function private.current_member_id() to authenticated;

-- Enable RLS across every public table
alter table public.gym_settings enable row level security;
alter table public.user_profiles enable row level security;
alter table public.membership_plans enable row level security;
alter table public.trainers enable row level security;
alter table public.receptionists enable row level security;
alter table public.members enable row level security;
alter table public.payments enable row level security;
alter table public.attendance enable row level security;
alter table public.workout_plans enable row level security;
alter table public.diet_plans enable row level security;
alter table public.renewal_records enable row level security;
alter table public.inactive_followups enable row level security;
alter table public.fitness_programs enable row level security;
alter table public.transformation_stories enable row level security;
alter table public.gallery_items enable row level security;
alter table public.testimonials enable row level security;
alter table public.contact_inquiries enable row level security;

-- Public Website Read Access
create policy "Public read gym_settings" on public.gym_settings
  for select to anon, authenticated using (true);
create policy "Public read membership_plans" on public.membership_plans
  for select to anon, authenticated using (true);
create policy "Public read trainers" on public.trainers
  for select to anon, authenticated using (true);
create policy "Public read fitness_programs" on public.fitness_programs
  for select to anon, authenticated using (true);
create policy "Public read transformation_stories" on public.transformation_stories
  for select to anon, authenticated using (true);
create policy "Public read gallery_items" on public.gallery_items
  for select to anon, authenticated using (true);
create policy "Public read testimonials" on public.testimonials
  for select to anon, authenticated using (true);

-- Public Contact Form Submit
create policy "Public submit contact_inquiries" on public.contact_inquiries
  for insert to anon, authenticated
  with check (length(trim(name)) >= 2 and length(trim(phone)) >= 6 and length(trim(message)) >= 2);

-- Owner Full Access on Website & Settings
create policy "Owner all gym_settings" on public.gym_settings
  for all to authenticated
  using ((select private.current_user_role()) = 'owner')
  with check ((select private.current_user_role()) = 'owner');

create policy "Owner all membership_plans" on public.membership_plans
  for all to authenticated
  using ((select private.current_user_role()) = 'owner')
  with check ((select private.current_user_role()) = 'owner');

create policy "Owner all trainers" on public.trainers
  for all to authenticated
  using ((select private.current_user_role()) = 'owner')
  with check ((select private.current_user_role()) = 'owner');

create policy "Owner all receptionists" on public.receptionists
  for all to authenticated
  using ((select private.current_user_role()) = 'owner')
  with check ((select private.current_user_role()) = 'owner');

create policy "Owner all fitness_programs" on public.fitness_programs
  for all to authenticated
  using ((select private.current_user_role()) = 'owner')
  with check ((select private.current_user_role()) = 'owner');

create policy "Owner all transformation_stories" on public.transformation_stories
  for all to authenticated
  using ((select private.current_user_role()) = 'owner')
  with check ((select private.current_user_role()) = 'owner');

create policy "Owner all gallery_items" on public.gallery_items
  for all to authenticated
  using ((select private.current_user_role()) = 'owner')
  with check ((select private.current_user_role()) = 'owner');

create policy "Owner all testimonials" on public.testimonials
  for all to authenticated
  using ((select private.current_user_role()) = 'owner')
  with check ((select private.current_user_role()) = 'owner');

create policy "Owner & Reception contact_inquiries" on public.contact_inquiries
  for all to authenticated
  using ((select private.current_user_role()) in ('owner', 'receptionist'))
  with check ((select private.current_user_role()) in ('owner', 'receptionist'));

-- User Profiles
create policy "Users view own profile" on public.user_profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.current_user_role()) = 'owner');

create policy "Owner manage user_profiles" on public.user_profiles
  for all to authenticated
  using ((select private.current_user_role()) = 'owner')
  with check ((select private.current_user_role()) = 'owner');

-- Members
create policy "Owner & Reception manage members" on public.members
  for all to authenticated
  using ((select private.current_user_role()) in ('owner', 'receptionist'))
  with check ((select private.current_user_role()) in ('owner', 'receptionist'));

create policy "Trainer reads assigned members" on public.members
  for select to authenticated
  using (
    (select private.current_user_role()) = 'trainer'
    and trainer_id = (select private.current_trainer_id())
  );

create policy "Member reads own profile" on public.members
  for select to authenticated
  using (
    (select private.current_user_role()) = 'member'
    and user_id = (select auth.uid())
  );

-- Payments (Append-Only for Receptionist, Full Read/Manage for Owner, Own Read for Member)
create policy "Owner & Reception select payments" on public.payments
  for select to authenticated
  using ((select private.current_user_role()) in ('owner', 'receptionist'));

create policy "Owner & Reception insert payments" on public.payments
  for insert to authenticated
  with check ((select private.current_user_role()) in ('owner', 'receptionist'));

create policy "Owner update payments" on public.payments
  for update to authenticated
  using ((select private.current_user_role()) = 'owner')
  with check ((select private.current_user_role()) = 'owner');

create policy "Member reads own payments" on public.payments
  for select to authenticated
  using (
    (select private.current_user_role()) = 'member'
    and member_id = (select private.current_member_id())
  );

-- Attendance
create policy "Owner & Reception manage attendance" on public.attendance
  for all to authenticated
  using ((select private.current_user_role()) in ('owner', 'receptionist'))
  with check ((select private.current_user_role()) in ('owner', 'receptionist'));

create policy "Trainer reads assigned member attendance" on public.attendance
  for select to authenticated
  using (
    (select private.current_user_role()) = 'trainer'
    and exists (
      select 1 from public.members m
      where m.id = attendance.member_id
        and m.trainer_id = (select private.current_trainer_id())
    )
  );

create policy "Member reads own attendance" on public.attendance
  for select to authenticated
  using (
    (select private.current_user_role()) = 'member'
    and member_id = (select private.current_member_id())
  );

create policy "Member inserts own qr attendance" on public.attendance
  for insert to authenticated
  with check (
    (select private.current_user_role()) = 'member'
    and member_id = (select private.current_member_id())
    and method = 'qr'
    and override_used = false
  );

-- Workout Plans (Trainers manage assigned; Members read own ONLY)
create policy "Owner full workout_plans" on public.workout_plans
  for all to authenticated
  using ((select private.current_user_role()) = 'owner')
  with check ((select private.current_user_role()) = 'owner');

create policy "Trainer manage assigned workout_plans" on public.workout_plans
  for all to authenticated
  using (
    (select private.current_user_role()) = 'trainer'
    and trainer_id = (select private.current_trainer_id())
  )
  with check (
    (select private.current_user_role()) = 'trainer'
    and trainer_id = (select private.current_trainer_id())
  );

create policy "Member read own workout_plans" on public.workout_plans
  for select to authenticated
  using (
    (select private.current_user_role()) = 'member'
    and member_id = (select private.current_member_id())
  );

-- Diet Plans (Trainers manage assigned; Members read own ONLY)
create policy "Owner full diet_plans" on public.diet_plans
  for all to authenticated
  using ((select private.current_user_role()) = 'owner')
  with check ((select private.current_user_role()) = 'owner');

create policy "Trainer manage assigned diet_plans" on public.diet_plans
  for all to authenticated
  using (
    (select private.current_user_role()) = 'trainer'
    and trainer_id = (select private.current_trainer_id())
  )
  with check (
    (select private.current_user_role()) = 'trainer'
    and trainer_id = (select private.current_trainer_id())
  );

create policy "Member read own diet_plans" on public.diet_plans
  for select to authenticated
  using (
    (select private.current_user_role()) = 'member'
    and member_id = (select private.current_member_id())
  );

-- Renewal Records & Inactive Followups
create policy "Owner & Reception manage renewal_records" on public.renewal_records
  for all to authenticated
  using ((select private.current_user_role()) in ('owner', 'receptionist'))
  with check ((select private.current_user_role()) in ('owner', 'receptionist'));

create policy "Owner & Reception manage inactive_followups" on public.inactive_followups
  for all to authenticated
  using ((select private.current_user_role()) in ('owner', 'receptionist'))
  with check ((select private.current_user_role()) in ('owner', 'receptionist'));
