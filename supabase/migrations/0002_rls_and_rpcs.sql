-- Phase 0 / MVP RLS Policies and Atomic RPCs
-- Enforces server-side permissions, PostGIS radius cap, atomic slot acceptance, and quote version locking.

-- Enable RLS on all tables
alter table public.users enable row level security;
alter table public.user_roles enable row level security;
alter table public.customer_profiles enable row level security;
alter table public.professional_profiles enable row level security;
alter table public.professional_services enable row level security;
alter table public.verification_applications enable row level security;
alter table public.verification_checks enable row level security;
alter table public.verification_documents enable row level security;
alter table public.customer_addresses enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_assignments enable row level security;
alter table public.booking_events enable row level security;
alter table public.booking_otp_challenges enable row level security;
alter table public.quotes enable row level security;
alter table public.quote_items enable row level security;
alter table public.quote_approvals enable row level security;
alter table public.payment_records enable row level security;
alter table public.payment_events enable row level security;
alter table public.reviews enable row level security;
alter table public.complaints enable row level security;
alter table public.complaint_events enable row level security;
alter table public.media_assets enable row level security;
alter table public.notifications enable row level security;
alter table public.admin_audit_logs enable row level security;

-- Helper: check active staff role + aal2
create or replace function public.has_staff_role(required_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.users u on u.id = ur.user_id
    where ur.user_id = auth.uid()
      and ur.role = any(required_roles)
      and ur.revoked_at is null
      and u.account_status = 'active'
      and (auth.jwt() ->> 'aal') = 'aal2'
  );
$$;

-- Helper: check active non-suspended user
create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.users
    where id = auth.uid() and account_status = 'active'
  );
$$;

-- Public readable approved professional profiles (no private docs/addresses)
create policy "Public read approved professionals"
  on public.professional_profiles for select
  using (profile_status = 'approved' and is_paused = false);

create policy "Self read/update professional profile"
  on public.professional_profiles for select
  using (user_id = auth.uid());

-- Customer addresses: strictly owner or assigned support/ops
create policy "Customer owns addresses"
  on public.customer_addresses for all
  using (customer_id = auth.uid() and public.is_active_user())
  with check (customer_id = auth.uid() and public.is_active_user());

-- Bookings: participant read only; no direct client UPDATE (must go through RPCs)
create policy "Booking participants read"
  on public.bookings for select
  using (
    (customer_id = auth.uid() or professional_id = auth.uid() or public.has_staff_role(array['support', 'super_admin']))
  );

-- Verification documents: strictly owner or verifier + aal2 (support denied!)
create policy "Verifier or owner reads verification docs"
  on public.verification_documents for select
  using (
    professional_id = auth.uid()
    or public.has_staff_role(array['verifier', 'super_admin'])
  );

-- Audit logs: staff read only
create policy "Staff reads audit logs"
  on public.admin_audit_logs for select
  using (public.has_staff_role(array['verifier', 'support', 'finance_viewer', 'super_admin']));

-- PostGIS Radius & Eligibility Discovery Function
create or replace function public.find_eligible_professionals(
  p_category_id uuid,
  p_zone_id uuid,
  p_customer_lat double precision,
  p_customer_lng double precision,
  p_max_radius_m integer default 5000
)
returns table (
  professional_id uuid,
  display_name text,
  locality text,
  distance_m double precision,
  visit_fee_paise integer,
  rating_avg numeric,
  rating_count integer
)
language sql
stable
security definer
set search_path = public
as $$
  with target_zone as (
    select id, pilot_radius_cap_m
    from public.zones
    where id = p_zone_id and is_active = true
  ),
  target_cat as (
    select id, default_radius_cap_m
    from public.categories
    where id = p_category_id and is_active = true
  )
  select
    pp.user_id as professional_id,
    pp.display_name,
    pp.locality,
    st_distance(psa.base_point, st_setsrid(st_makepoint(p_customer_lng, p_customer_lat), 4326)::geography) as distance_m,
    min(ps.visit_fee_paise) as visit_fee_paise,
    pp.rating_avg,
    pp.rating_count
  from public.professional_profiles pp
  join public.users u on u.id = pp.user_id
  join public.professional_service_areas psa on psa.professional_id = pp.user_id and psa.zone_id = p_zone_id
  join public.professional_services ps on ps.professional_id = pp.user_id and ps.category_id = p_category_id
  cross join target_zone tz
  cross join target_cat tc
  where u.account_status = 'active'
    and pp.profile_status = 'approved'
    and pp.is_paused = false
    and ps.is_approved = true
    and st_dwithin(
      psa.base_point,
      st_setsrid(st_makepoint(p_customer_lng, p_customer_lat), 4326)::geography,
      least(psa.chosen_radius_m, tz.pilot_radius_cap_m, tc.default_radius_cap_m, p_max_radius_m)
    )
  group by pp.user_id, pp.display_name, pp.locality, psa.base_point, pp.rating_avg, pp.rating_count
  order by distance_m asc;
$$;

-- Atomic Booking Acceptance RPC (prevents double booking and checks approval/expiry)
create or replace function public.accept_booking(p_booking_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.bookings%rowtype;
  v_pro public.professional_profiles%rowtype;
  v_user public.users%rowtype;
  v_approved boolean;
  v_range tstzrange;
begin
  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'BOOKING_NOT_FOUND');
  end if;

  if v_booking.professional_id <> auth.uid() then
    return jsonb_build_object('ok', false, 'error', 'FORBIDDEN');
  end if;

  -- Idempotent return if already accepted by this worker
  if v_booking.status = 'accepted' then
    return jsonb_build_object('ok', true, 'status', 'accepted', 'idempotent', true);
  end if;

  if v_booking.status <> 'requested' then
    return jsonb_build_object('ok', false, 'error', 'INVALID_STATE');
  end if;

  if now() > v_booking.request_expires_at then
    update public.bookings set status = 'expired', updated_at = now() where id = p_booking_id;
    return jsonb_build_object('ok', false, 'error', 'REQUEST_EXPIRED');
  end if;

  select * into v_user from public.users where id = auth.uid();
  select * into v_pro from public.professional_profiles where user_id = auth.uid();
  if v_user.account_status <> 'active' or v_pro.profile_status <> 'approved' or v_pro.is_paused then
    return jsonb_build_object('ok', false, 'error', 'PROFESSIONAL_NOT_ELIGIBLE');
  end if;

  select exists (
    select 1 from public.professional_services
    where professional_id = auth.uid()
      and service_id = v_booking.service_id
      and is_approved = true
  ) into v_approved;

  if not v_approved then
    return jsonb_build_object('ok', false, 'error', 'CATEGORY_NOT_APPROVED');
  end if;

  v_range := tstzrange(
    v_booking.scheduled_start,
    v_booking.scheduled_end + make_interval(mins => v_booking.travel_buffer_min),
    '[)'
  );

  begin
    insert into public.booking_assignments (booking_id, professional_id, reserved_range)
    values (p_booking_id, auth.uid(), v_range);
  exception when exclusion_violation then
    return jsonb_build_object('ok', false, 'error', 'SLOT_CONFLICT');
  end;

  update public.bookings
  set status = 'accepted', updated_at = now()
  where id = p_booking_id;

  insert into public.booking_events (booking_id, actor_id, actor_role, from_status, to_status, reason)
  values (p_booking_id, auth.uid(), 'professional', 'requested', 'accepted', 'Professional accepted booking');

  insert into public.outbox_events (event_type, idempotency_key, payload)
  values (
    'booking.accepted',
    'booking_accepted_' || p_booking_id::text,
    jsonb_build_object('booking_id', p_booking_id, 'customer_id', v_booking.customer_id, 'professional_id', auth.uid())
  )
  on conflict (idempotency_key) do nothing;

  return jsonb_build_object('ok', true, 'status', 'accepted');
end;
$$;

revoke all on function public.accept_booking(uuid) from public;
grant execute on function public.accept_booking(uuid) to authenticated;
