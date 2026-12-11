-- Phase 0 / MVP Initial Schema
-- Hyperlocal Services Marketplace (India)
-- Stores all timestamps in UTC; money in integer paise; geospatial in PostGIS geography(Point, 4326).

create extension if not exists postgis;
create extension if not exists pgcrypto;
create extension if not exists btree_gist;

-- 1. Users & Roles (links to auth.users)
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  phone_e164 text unique,
  email text unique,
  account_status text not null default 'active' check (account_status in ('active', 'restricted', 'suspended')),
  preferred_language text not null default 'en' check (preferred_language in ('en', 'hi')),
  is_adult boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  role text not null check (role in ('customer', 'professional', 'verifier', 'support', 'finance_viewer', 'super_admin')),
  granted_by uuid references public.users(id),
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique (user_id, role)
);

create table if not exists public.customer_profiles (
  user_id uuid primary key references public.users(id) on delete cascade,
  display_name text not null,
  saved_professional_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.professional_profiles (
  user_id uuid primary key references public.users(id) on delete cascade,
  display_name text not null,
  photo_url text,
  bio text,
  languages text[] not null default '{"en"}',
  locality text not null,
  profile_status text not null default 'draft' check (
    profile_status in ('draft', 'submitted', 'under_review', 'information_required', 'resubmitted', 'approved', 'rejected', 'suspended', 'expired', 'reverification')
  ),
  is_online boolean not null default false,
  is_paused boolean not null default false,
  daily_job_cap integer not null default 4 check (daily_job_cap > 0),
  completed_jobs_count integer not null default 0,
  rating_avg numeric(3, 2) not null default 0,
  rating_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Categories, Services & Professional Offerings
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_en text not null,
  name_hi text not null,
  is_active boolean not null default true,
  default_radius_cap_m integer not null default 5000 check (default_radius_cap_m <= 15000),
  allowed_tasks text[] not null default '{}',
  excluded_tasks text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  slug text not null unique,
  name_en text not null,
  name_hi text not null,
  price_mode text not null check (price_mode in ('fixed', 'inspection')),
  default_duration_min integer not null default 45 check (default_duration_min > 0),
  is_active boolean not null default true
);

create table if not exists public.professional_services (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professional_profiles(user_id) on delete cascade,
  category_id uuid not null references public.categories(id),
  service_id uuid not null references public.services(id),
  price_mode text not null check (price_mode in ('fixed', 'inspection')),
  visit_fee_paise integer not null check (visit_fee_paise >= 0),
  fixed_price_paise integer check (fixed_price_paise >= 0),
  visit_fee_credited boolean not null default true,
  duration_min integer not null default 45 check (duration_min > 0),
  task_scope text not null,
  material_exclusions text not null default 'Materials charged separately with itemised quote.',
  cancellation_rule text not null default 'Free cancellation before dispatch.',
  category_approval_id uuid,
  is_approved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (professional_id, service_id)
);

-- 3. Verification & Private Evidence
create table if not exists public.verification_applications (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professional_profiles(user_id) on delete cascade,
  status text not null default 'draft' check (
    status in ('draft', 'submitted', 'under_review', 'information_required', 'resubmitted', 'approved', 'rejected')
  ),
  identity_route text not null check (identity_route in ('govt_id_manual', 'aadhaar_offline_consented', 'other_valid_id')),
  consent_record_id uuid,
  requested_category_ids uuid[] not null default '{}',
  experience_years integer not null default 0,
  reference_notes text,
  assigned_verifier_id uuid references public.users(id),
  assessor_notes text,
  rejection_reason text,
  next_review_at timestamptz,
  submitted_at timestamptz,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.verification_checks (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.verification_applications(id) on delete cascade,
  professional_id uuid not null references public.professional_profiles(user_id) on delete cascade,
  check_type text not null check (check_type in ('identity_age', 'contact_locality', 'skill_category', 'experience', 'credentials')),
  category_id uuid references public.categories(id),
  outcome text not null check (outcome in ('pending', 'passed', 'failed', 'info_needed')),
  assessor_id uuid references public.users(id),
  evidence_summary text not null,
  checked_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.verification_documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.verification_applications(id) on delete cascade,
  professional_id uuid not null references public.professional_profiles(user_id) on delete cascade,
  doc_kind text not null check (doc_kind in ('id_front', 'id_back', 'selfie_match', 'skill_evidence', 'credential')),
  storage_bucket text not null default 'verification-quarantine',
  object_key text not null,
  scan_status text not null default 'quarantined' check (scan_status in ('quarantined', 'clean', 'rejected')),
  retention_delete_after timestamptz,
  created_at timestamptz not null default now()
);

-- 4. Zones, Service Areas & Availability
create table if not exists public.zones (
  id uuid primary key default gen_random_uuid(),
  city text not null,
  name text not null,
  is_active boolean not null default true,
  pilot_radius_cap_m integer not null default 5000 check (pilot_radius_cap_m <= 15000),
  boundary geography(Polygon, 4326),
  center geography(Point, 4326) not null,
  support_hours_start time not null default '08:00',
  support_hours_end time not null default '20:00',
  created_at timestamptz not null default now()
);

create table if not exists public.professional_service_areas (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professional_profiles(user_id) on delete cascade,
  zone_id uuid not null references public.zones(id),
  base_point geography(Point, 4326) not null,
  chosen_radius_m integer not null default 3000 check (chosen_radius_m >= 500 and chosen_radius_m <= 15000),
  updated_at timestamptz not null default now(),
  unique (professional_id, zone_id)
);

create index if not exists idx_pro_service_areas_geo on public.professional_service_areas using gist (base_point);

create table if not exists public.availability_rules (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professional_profiles(user_id) on delete cascade,
  day_of_week integer not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  is_active boolean not null default true,
  unique (professional_id, day_of_week)
);

create table if not exists public.time_off (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professional_profiles(user_id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text,
  check (ends_at > starts_at)
);

-- 5. Customer Addresses, Bookings & Assignments (Overlap Protected)
create table if not exists public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customer_profiles(user_id) on delete cascade,
  zone_id uuid references public.zones(id),
  label text not null,
  locality text not null,
  exact_address text not null,
  pin geography(Point, 4326) not null,
  created_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  idempotency_key text unique,
  customer_id uuid not null references public.customer_profiles(user_id),
  professional_id uuid references public.professional_profiles(user_id),
  category_id uuid not null references public.categories(id),
  service_id uuid not null references public.services(id),
  zone_id uuid not null references public.zones(id),
  booking_kind text not null check (booking_kind in ('same_day', 'scheduled')),
  price_mode text not null check (price_mode in ('fixed', 'inspection')),
  status text not null default 'requested' check (
    status in (
      'requested', 'accepted', 'rejected', 'expired', 'cancelled',
      'on_the_way', 'arrived', 'awaiting_quote_approval', 'in_progress',
      'completion_pending', 'completed', 'closed_incomplete'
    )
  ),
  job_description text not null,
  locality_snapshot text not null,
  address_snapshot_encrypted text not null,
  service_point geography(Point, 4326) not null,
  disclosed_visit_fee_paise integer not null check (disclosed_visit_fee_paise >= 0),
  disclosed_fixed_price_paise integer check (disclosed_fixed_price_paise >= 0),
  visit_fee_credited boolean not null default true,
  scheduled_start timestamptz not null,
  scheduled_end timestamptz not null,
  travel_buffer_min integer not null default 30,
  request_expires_at timestamptz not null,
  completion_summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (scheduled_end > scheduled_start)
);

create index if not exists idx_bookings_customer on public.bookings (customer_id, status);
create index if not exists idx_bookings_professional on public.bookings (professional_id, status, scheduled_start);

-- Active slot reservation table with GiST exclusion constraint to prevent overlapping accepted visits
create table if not exists public.booking_assignments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  professional_id uuid not null references public.professional_profiles(user_id),
  reserved_range tstzrange not null,
  is_active boolean not null default true,
  assigned_at timestamptz not null default now(),
  released_at timestamptz,
  exclude using gist (professional_id with =, reserved_range with &&) where (is_active)
);

create table if not exists public.booking_events (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  actor_id uuid references public.users(id),
  actor_role text not null,
  from_status text,
  to_status text not null,
  reason text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.booking_otp_challenges (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  code_hash text not null,
  attempts integer not null default 0,
  max_attempts integer not null default 5,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

-- 6. Versioned Quotes & Approvals
create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  version_number integer not null check (version_number > 0),
  created_by uuid not null references public.users(id),
  status text not null default 'draft' check (status in ('draft', 'sent', 'approved', 'rejected', 'superseded', 'expired')),
  scope_description text not null,
  labour_paise integer not null check (labour_paise >= 0),
  materials_paise integer not null check (materials_paise >= 0),
  travel_paise integer not null default 0 check (travel_paise >= 0),
  tax_paise integer not null default 0 check (tax_paise >= 0),
  visit_fee_credit_paise integer not null default 0 check (visit_fee_credit_paise >= 0),
  total_paise integer not null check (total_paise >= 0),
  difference_explanation text,
  valid_until timestamptz not null,
  created_at timestamptz not null default now(),
  unique (booking_id, version_number)
);

create table if not exists public.quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  item_type text not null check (item_type in ('labour', 'material', 'travel', 'tax', 'credit')),
  label text not null,
  quantity integer not null default 1 check (quantity > 0),
  unit_price_paise integer not null,
  line_total_paise integer not null
);

create table if not exists public.quote_approvals (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null unique references public.quotes(id) on delete cascade,
  booking_id uuid not null references public.bookings(id) on delete cascade,
  customer_id uuid not null references public.customer_profiles(user_id),
  decision text not null check (decision in ('approved', 'rejected')),
  reason text,
  decided_at timestamptz not null default now()
);

-- 7. Direct Cash / UPI Payments (Separate from Completion)
create table if not exists public.payment_records (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  status text not null default 'not_due' check (
    status in ('not_due', 'due', 'customer_reported_paid', 'professional_confirmed_received', 'disputed', 'refund_reported', 'refund_confirmed')
  ),
  expected_amount_paise integer not null check (expected_amount_paise >= 0),
  reported_amount_paise integer check (reported_amount_paise >= 0),
  confirmed_amount_paise integer check (confirmed_amount_paise >= 0),
  method text check (method in ('cash', 'upi_direct')),
  transaction_ref text,
  reported_by uuid references public.users(id),
  confirmed_by uuid references public.users(id),
  reported_at timestamptz,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  payment_record_id uuid not null references public.payment_records(id) on delete cascade,
  actor_id uuid not null references public.users(id),
  event_type text not null,
  amount_paise integer,
  notes text,
  created_at timestamptz not null default now()
);

-- 8. Reviews, Complaints & Media Assets
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  customer_id uuid not null references public.customer_profiles(user_id),
  professional_id uuid not null references public.professional_profiles(user_id),
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  is_moderated boolean not null default false,
  moderation_reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  opened_by uuid not null references public.users(id),
  category text not null check (category in ('quality_rework', 'payment_mismatch', 'late_no_show', 'safety_impersonation', 'quote_dispute', 'other')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'critical_safety')),
  status text not null default 'open' check (status in ('open', 'investigating', 'resolution_proposed', 'resolved', 'appealed')),
  owner_id uuid references public.users(id),
  summary text not null,
  remedy_proposed text,
  resolution_notes text,
  acknowledge_due_at timestamptz not null default (now() + interval '48 hours'),
  resolve_due_at timestamptz not null default (now() + interval '30 days'),
  acknowledged_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.complaint_events (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  actor_id uuid not null references public.users(id),
  from_status text,
  to_status text not null,
  notes text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users(id),
  booking_id uuid references public.bookings(id) on delete set null,
  complaint_id uuid references public.complaints(id) on delete set null,
  storage_bucket text not null,
  object_key text not null,
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'application/pdf')),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 10485760),
  scan_status text not null default 'quarantined' check (scan_status in ('quarantined', 'clean', 'rejected')),
  created_at timestamptz not null default now()
);

-- 9. Consent, Notifications, Outbox & Audit Logs
create table if not exists public.consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  purpose text not null,
  notice_version text not null,
  consented_at timestamptz not null default now(),
  withdrawn_at timestamptz
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete set null,
  channel text not null check (channel in ('in_app', 'sms', 'email')),
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.outbox_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  idempotency_key text not null unique,
  payload jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'processing', 'completed', 'failed')),
  attempt_count integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  lease_expires_at timestamptz,
  last_error text,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references public.users(id),
  actor_role text not null,
  action text not null,
  subject_type text not null,
  subject_id uuid not null,
  reason text not null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);
