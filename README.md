# IRON FORCE FITNESS CLUB — Gym Website + Management System

Complete full-stack Gym Business Website & Gym Management System built for **IRON FORCE FITNESS CLUB** (Civil Lines, Kanpur, Uttar Pradesh).

## Two Connected Products on One Database

1. **Part 1 — Public Gym Business Website (`/`)**
   - Full-screen Hero (`TRANSFORM YOUR BODY. TRANSFORM YOUR LIFE.`), About Us (mission, vision, owner profile, stats), 8 Fitness Programs with interactive Details modals, 3 Membership Plans (`₹999`, `₹1,499`, `₹2,499`), 4 Certified Indian Trainers, Before/After Transformations gallery, Categorized Gym Gallery with Lightbox, Member Testimonials, Contact Form + Google Maps + WhatsApp link, and **Online Joining (`/join`)**.
2. **Part 2 — Gym Management System (11 Core Screens across 4 Roles)**
   - **Screen 1 – Login (`/login`)**: Email or phone login, Remember me, Forgot password, Role-based redirection.
   - **Member Panel**:
     - **Screen 2 – Online Joining (`/join`, `/app/online-joining`)**: Registration, auto expiry calculation, unique Member ID (`IFF-2026-XXXX`), QR pass generation.
     - **Screen 3 – QR Attendance (`/app/qr-attendance`)**: Unique member QR pass, live device camera QR scanner (`jsQR`), QR PNG upload, configurable duplicate check-in cooldown, validity checks & Owner override.
     - **Screen 4 – Workout Plan (`/app/workout-plan`)**: Read-only personalized workout split, exercises, sets/reps, instructions, progress + Assigned Diet Plan view.
   - **Reception Panel**:
     - **Screen 5 – Today's Attendance (`/app/todays-attendance`)**: Daily check-in totals, search, date filter, authorized manual entry.
     - **Screen 6 – Fee Entry (`/app/fee-entry`)**: Member search, Cash/UPI/Card/Online billing, append-only immutable payment ledger, automatic expiry extension, printable payment receipts.
     - **Screen 7 – Renewal List (`/app/renewal-list`)**: Expiring Today, Within 7 Days, Within 15 Days, Expired; 1-click renewal payment & WhatsApp reminder templates.
   - **Trainer Panel**:
     - **Screen 8 – My Members (`/app/my-members`)**: Trainer-scoped member roster, goals, attendance history, workout editor.
     - **Screen 9 – Diet Plan (`/app/diet-plan`)**: Personalized Indian meal builder (Breakfast, Morning Snacks, Lunch, Evening Snacks, Dinner, water target).
   - **Owner Panel**:
     - **Screen 10 – Daily Report (`/app/daily-report`)**: Real-time Member, Financial & Attendance analytics, 4 Recharts visualizations, date presets & custom range, plus full **Owner Settings & CMS** (Members, Trainers, Receptionists, Plans, Gym Info/Timings, WhatsApp Config, Transformations, Gallery, Testimonials, Inquiries, CSV Exports).
     - **Screen 11 – Missing Members (`/app/missing-members`)**: Tracks inactive members absent 7 / 15 / 30+ days (strictly excluding newly joined members with zero attendance), recovery status & WhatsApp follow-up.

## Quick Start (Out-of-the-Box Local SQLite Mode)

```bash
npm install
npm run dev
```
Open `http://localhost:5173`. On first start, `data/ironforce.db` is automatically created and seeded with 50 Indian gym members, 4 trainers, 2 receptionists, 3 membership plans, attendance logs, payment receipts, workout plans, diet plans, testimonials, and transformation stories.

### Demo Accounts (Password: `IronForce@2026`)
| Role | Email | Phone |
|---|---|---|
| Owner | `owner@ironforcefitness.in` | `+91 98765 43210` |
| Receptionist | `reception@ironforcefitness.in` | `+91 98390 11220` |
| Trainer | `arjun.trainer@ironforcefitness.in` | `+91 99190 44551` |
| Member | `rohan.malhotra@example.in` | `+91 98391 77001` |

## Connecting Live Supabase PostgreSQL + Auth
See [supabase/README.md](supabase/README.md) for SQL migrations (`001_initial_schema.sql`, `002_rls_policies.sql`, `003_functions.sql`), seed script (`seed.sql`), and Edge Function deployment.

## Running Production Server & Tests

```bash
npm run build
npm test
npm start
```
# gym
# gym
