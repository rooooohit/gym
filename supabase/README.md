# IRON FORCE FITNESS CLUB — Supabase PostgreSQL Setup

## Running Out-of-the-Box (Local Full-Stack SQLite Mode)
When `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are not set in `.env`, the application runs automatically against the built-in Node + `node:sqlite` full-stack relational database (`data/ironforce.db`) with matching RBAC, scrypt password hashing, and 50+ Indian gym sample records.

## Connecting Your Live Supabase PostgreSQL Project
1. Create a project at [supabase.com](https://supabase.com).
2. In the **Supabase SQL Editor**, run the migration scripts in order:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_policies.sql`
   - `supabase/migrations/003_functions.sql`
   - `supabase/seed.sql`
3. Create Auth users in Supabase Authentication (Owner, Receptionist, Trainer, Member) and link their UUIDs in `public.user_profiles` (and optionally `trainers.user_id` / `members.user_id`).
4. Deploy the secure staff provisioning Edge Function (optional, for creating new staff logins from the Owner Dashboard without exposing `SUPABASE_SERVICE_ROLE_KEY` in client code):
   ```bash
   supabase functions deploy manage-users
   ```
5. Copy `.env.example` to `.env` and set:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
   ```
   **Security:** Never put `SUPABASE_SERVICE_ROLE_KEY` in any `VITE_*` variable or frontend source file.
