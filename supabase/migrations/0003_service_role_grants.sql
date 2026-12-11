-- Grant schema & table privileges for Supabase API roles
grant usage on schema public to anon, authenticated, service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant all privileges on all routines in schema public to service_role;

-- Public read access for catalog and approved professional listings
grant select on public.zones, public.categories, public.services, public.professional_profiles, public.professional_services, public.reviews to anon, authenticated;
grant select, insert, update, delete on public.customer_addresses to authenticated;
grant select on public.bookings, public.booking_events, public.quotes, public.quote_items, public.payment_records, public.complaints, public.notifications to authenticated;
