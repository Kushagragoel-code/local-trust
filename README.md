# LocalTrust Services

A mobile-first, bilingual (**Hindi & English**) hyperlocal home-services marketplace MVP connecting households with **Aadhaar-verified** local electricians and plumbers within a 3–5 km launch cluster.

Built as a modular monolith with Next.js (App Router), strict TypeScript, Tailwind CSS, Zod, and Supabase PostgreSQL/PostGIS migrations. Runs out-of-the-box locally with a seeded in-memory store and provider adapters when external credentials are not configured.

---

## Core Product Model

- **Mediator Posture**: The platform verifies worker **Aadhaar identity**; trade details, experience, and service descriptions are self-declared by professionals.
- **Three Role-Based Interfaces in One App**:
  - **Customer (`/`, `/services/[category]`, `/pros/[id]`, `/book`, `/bookings`, `/bookings/[id]`, `/account`, `/help`)**
  - **Professional (`/pro`, `/pro/jobs/[id]`, `/pro/availability`, `/pro/earnings`, `/pro/profile`, `/pro/verification`, `/pro/status`)**
  - **Internal Admin (`/admin`, `/admin/verifications`, `/admin/bookings`, `/admin/cases`, `/admin/users`, `/admin/settings`, `/admin/audit`)**
- **Four Separate State Machines**:
  1. **Booking Progress**: `requested` → `accepted` → `on_the_way` → `arrived` → `awaiting_quote_approval` → `in_progress` → `completion_pending` → `completed` (plus `rejected`, `expired`, `cancelled`, `closed_incomplete`)
  2. **Quotes**: Immutable versioned quotes (`draft`, `sent`, `approved`, `rejected`, `superseded`, `expired`); stale versions cannot be approved
  3. **Direct Cash / UPI Payments**: `not_due` → `due` → `customer_reported_paid` → `professional_confirmed_received` or `disputed` (completion never implies payment)
  4. **Support Cases**: `open` → `investigating` → `resolution_proposed` → `resolved` / `appealed` with 48-hour acknowledgement and 1-month resolution deadlines

---

## Key Features

- **Bilingual Hindi + English (`hi` / `en`)**: Instant language toggle in the header (`lt_lang` cookie).
- **Listed Work Search & Slot Scheduling**: Customers pick a listed repair task, choose a **Scheduled Slot** or **Same-day** visit, compare eligible workers with responsive **WorkerProfileCard**s (Android-friendly 48px touch targets), and book.
- **Recorded Problem Video Upload**: Customers can record or upload an MP4/WebM/MOV problem video (up to 25 MB) during booking (`/api/uploads/video`), with participant-only playback in both Customer and Professional job views.
- **In-App Chat & Direct Call**: Participant-scoped chat (`/api/chat`) and direct call modal.
- **Arrival Verification Code**: Single-use, short-lived, rate-limited 4-digit booking arrival code separate from login OTP.
- **3-Role Login (`/login`)**:
  - Customer & Professional: Indian phone OTP (6-digit, 5-minute expiry, 60-second resend cooldown).
  - Internal Admin: Privately provisioned email + password + 6-digit TOTP MFA (`aal2`).
- **Database & Security**:
  - `supabase/migrations/0001_initial_schema.sql` & `0002_rls_and_rpcs.sql` with PostGIS `ST_DWithin` radius filtering, GiST slot-overlap exclusion (`booking_assignments`), atomic `accept_booking` RPC, and RLS policies.
  - Suspended/pending/rejected workers are excluded from discovery and blocked mid-session from starting work or submitting quotes.
  - Support staff are denied access to private Aadhaar/identity documents; verifier access is logged in `admin_audit_logs`.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack), React 19, TypeScript (strict)
- **Styling & UI**: Tailwind CSS v4, Lucide icons
- **Forms & Validation**: React Hook Form, Zod
- **Database & Auth**: Supabase (`@supabase/supabase-js`, `@supabase/ssr`), PostgreSQL + PostGIS migrations
- **Testing**: Vitest (`tests/acceptance.test.ts`)

---

## Project Structure

```text
src/
  app/
    (public & customer): page.tsx, services/[category], pros/[id], book, bookings, bookings/[id], account, help, login
    pro/: page.tsx, jobs/[id], availability, earnings, profile, verification, status
    admin/: layout.tsx, page.tsx, verifications, bookings, cases, users, settings, audit
    api/: auth, bookings, quotes, payments, chat, admin, uploads/video
  components/: AppShell, WorkerProfileCard, ServiceMatcher, BookingForm, CustomerBookingActions, ProActions, AdminActions, ChatDrawer, LoginForm, ListedServicesGrid, RequireAuthCard
  modules/: auth, verification, matching, bookings, quotes, payments, reviews, cases, types.ts
  lib/: store.ts, session.ts, i18n.ts, geo.ts, providers/adapters.ts, supabase/server.ts
  jobs/: outbox.ts
supabase/migrations/
  0001_initial_schema.sql
  0002_rls_and_rpcs.sql
tests/
  acceptance.test.ts
```

---

## Getting Started

### Prerequisites
- Node.js 20+ (tested on Node 24)
- `pnpm`

### Install & Run Locally

```bash
pnpm install
cp .env.example .env
pnpm dev
```

Open `http://localhost:3000`.

### Demo Login Credentials (Local Development)

Go to `/login` and choose a tab:

| Role | Credentials |
| :--- | :--- |
| **Customer** | Phone `9845000001` (dev OTP is shown on screen after requesting) |
| **Professional** | Phone `9845011111` (dev OTP is shown on screen after requesting) |
| **Admin** | Email `admin@localtrust.in` (or `verifier@localtrust.in` / `support@localtrust.in`), Password `LocalTrust#2026`, TOTP `123456` |

---

## Scripts

```bash
pnpm dev        # Start Next.js development server
pnpm build      # Production build
pnpm start      # Start production server
pnpm typecheck  # Run tsc --noEmit
pnpm lint       # Run ESLint
pnpm test       # Run Vitest acceptance suite (12 tests)
```
