import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import path from 'node:path';

// Load .env.local manually for standalone script
const envPath = path.resolve(process.cwd(), '.env.local');
const envRaw = readFileSync(envPath, 'utf8');
for (const line of envRaw.split('\n')) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const eq = trimmed.indexOf('=');
  if (eq === -1) continue;
  const key = trimmed.slice(0, eq).trim();
  const val = trimmed.slice(eq + 1).trim();
  if (!process.env[key]) process.env[key] = val;
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !secretKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in .env.local');
  process.exit(1);
}

const supabase = createClient(url, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const IDS = {
  zoneBlr: '11111111-1111-4111-8111-111111111101',
  catElec: '22222222-2222-4222-8222-222222222201',
  catPlumb: '22222222-2222-4222-8222-222222222202',
  catCarp: '22222222-2222-4222-8222-222222222203',
  svcSwitch: '33333333-3333-4333-8333-333333333301',
  svcFan: '33333333-3333-4333-8333-333333333302',
  svcElecInspect: '33333333-3333-4333-8333-333333333303',
  svcTap: '33333333-3333-4333-8333-333333333304',
  svcLeak: '33333333-3333-4333-8333-333333333305',
};

async function ensureAuthUser({ email, phone, password, metadata }) {
  const { data: list } = await supabase.auth.admin.listUsers({ perPage: 200 });
  const existing = list?.users?.find(
    (u) => (email && u.email === email) || (phone && u.phone === phone)
  );
  if (existing) return existing.id;

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    phone,
    password,
    email_confirm: Boolean(email),
    phone_confirm: Boolean(phone),
    user_metadata: metadata,
  });
  if (error) throw error;
  return data.user.id;
}

async function run() {
  console.log('Seeding Supabase project:', url);

  // 1. Zone
  const { error: zErr } = await supabase.from('zones').upsert({
    id: IDS.zoneBlr,
    city: 'Bengaluru',
    name: 'Indiranagar - Koramangala Cluster',
    is_active: true,
    pilot_radius_cap_m: 5000,
    center: 'SRID=4326;POINT(77.6412 12.9716)',
    support_hours_start: '08:00',
    support_hours_end: '20:00',
  });
  if (zErr) throw zErr;

  // 2. Categories
  const { error: cErr } = await supabase.from('categories').upsert([
    {
      id: IDS.catElec,
      slug: 'electrician',
      name_en: 'Electrician',
      name_hi: 'इलेक्ट्रीशियन',
      is_active: true,
      default_radius_cap_m: 5000,
      allowed_tasks: ['Switch/socket replacement', 'Ceiling fan installation', 'MCB & minor fault inspection'],
      excluded_tasks: ['High-voltage HT panel work', 'Full building rewiring'],
    },
    {
      id: IDS.catPlumb,
      slug: 'plumber',
      name_en: 'Plumber',
      name_hi: 'प्लंबर',
      is_active: true,
      default_radius_cap_m: 5000,
      allowed_tasks: ['Tap/mixer replacement', 'Minor leak inspection', 'Drain unblocking'],
      excluded_tasks: ['Structural pipe excavation', 'Overhead tank construction'],
    },
    {
      id: IDS.catCarp,
      slug: 'carpentry',
      name_en: 'Carpentry',
      name_hi: 'बढ़ई',
      is_active: false,
      default_radius_cap_m: 5000,
      allowed_tasks: ['Door hinge & lock repair'],
      excluded_tasks: ['Full modular kitchen fabrication'],
    },
  ]);
  if (cErr) throw cErr;

  // 3. Services
  const { error: sErr } = await supabase.from('services').upsert([
    {
      id: IDS.svcSwitch,
      category_id: IDS.catElec,
      slug: 'switch-replacement',
      name_en: 'Switch / Socket Replacement',
      name_hi: 'स्विच / सॉकेट बदलना',
      price_mode: 'fixed',
      default_duration_min: 45,
      is_active: true,
    },
    {
      id: IDS.svcFan,
      category_id: IDS.catElec,
      slug: 'fan-installation',
      name_en: 'Ceiling Fan Installation',
      name_hi: 'सीलिंग फैन इंस्टॉलेशन',
      price_mode: 'fixed',
      default_duration_min: 60,
      is_active: true,
    },
    {
      id: IDS.svcElecInspect,
      category_id: IDS.catElec,
      slug: 'mcb-fault-inspection',
      name_en: 'MCB / Wiring Fault Inspection',
      name_hi: 'एमसीबी / वायरिंग जांच',
      price_mode: 'inspection',
      default_duration_min: 45,
      is_active: true,
    },
    {
      id: IDS.svcTap,
      category_id: IDS.catPlumb,
      slug: 'tap-replacement',
      name_en: 'Tap / Mixer Replacement',
      name_hi: 'नल / मिक्सर बदलना',
      price_mode: 'fixed',
      default_duration_min: 45,
      is_active: true,
    },
    {
      id: IDS.svcLeak,
      category_id: IDS.catPlumb,
      slug: 'minor-leak-inspection',
      name_en: 'Minor Leak Inspection & Repair',
      name_hi: 'लीकेज जांच और मरम्मत',
      price_mode: 'inspection',
      default_duration_min: 45,
      is_active: true,
    },
  ]);
  if (sErr) throw sErr;

  // 4. Auth Users + Public Users + Roles
  const custId = await ensureAuthUser({ phone: '+919845000001', metadata: { display_name: 'Ananya Rao' } });
  const pro1Id = await ensureAuthUser({ phone: '+919845011111', metadata: { display_name: 'Rajesh Kumar' } });
  const pro2Id = await ensureAuthUser({ phone: '+919845022222', metadata: { display_name: 'Suresh Nair' } });
  const adminId = await ensureAuthUser({
    email: 'admin@localtrust.in',
    password: 'LocalTrust#2026',
    metadata: { display_name: 'Rohan Kulkarni (Super Admin)' },
  });
  const verifierId = await ensureAuthUser({
    email: 'verifier@localtrust.in',
    password: 'LocalTrust#2026',
    metadata: { display_name: 'Meera Iyer (Verifier)' },
  });
  const supportId = await ensureAuthUser({
    email: 'support@localtrust.in',
    password: 'LocalTrust#2026',
    metadata: { display_name: 'Arjun Das (Support)' },
  });

  await supabase.from('users').upsert([
    { id: custId, phone_e164: '+919845000001', account_status: 'active', preferred_language: 'hi' },
    { id: pro1Id, phone_e164: '+919845011111', account_status: 'active', preferred_language: 'hi' },
    { id: pro2Id, phone_e164: '+919845022222', account_status: 'active', preferred_language: 'en' },
    { id: adminId, email: 'admin@localtrust.in', account_status: 'active', preferred_language: 'en' },
    { id: verifierId, email: 'verifier@localtrust.in', account_status: 'active', preferred_language: 'en' },
    { id: supportId, email: 'support@localtrust.in', account_status: 'active', preferred_language: 'en' },
  ]);

  await supabase.from('user_roles').upsert(
    [
      { user_id: custId, role: 'customer' },
      { user_id: pro1Id, role: 'professional' },
      { user_id: pro2Id, role: 'professional' },
      { user_id: adminId, role: 'super_admin' },
      { user_id: verifierId, role: 'verifier' },
      { user_id: supportId, role: 'support' },
    ],
    { onConflict: 'user_id,role' }
  );

  await supabase.from('customer_profiles').upsert({
    user_id: custId,
    display_name: 'Ananya Rao',
  });

  await supabase.from('professional_profiles').upsert([
    {
      user_id: pro1Id,
      display_name: 'Rajesh Kumar',
      bio: '9 years serving Indiranagar & Domlur apartments for electrical and plumbing repairs.',
      languages: ['en', 'hi'],
      locality: 'Indiranagar 100ft Road',
      profile_status: 'approved',
      is_online: true,
      is_paused: false,
      daily_job_cap: 5,
      completed_jobs_count: 38,
      rating_avg: 4.8,
      rating_count: 29,
    },
    {
      user_id: pro2Id,
      display_name: 'Suresh Nair',
      bio: 'Residential electrician covering Koramangala & Indiranagar.',
      languages: ['en'],
      locality: 'Koramangala 4th Block',
      profile_status: 'approved',
      is_online: true,
      is_paused: false,
      daily_job_cap: 4,
      completed_jobs_count: 14,
      rating_avg: 4.6,
      rating_count: 11,
    },
  ]);

  await supabase.from('professional_service_areas').upsert(
    [
      {
        professional_id: pro1Id,
        zone_id: IDS.zoneBlr,
        base_point: 'SRID=4326;POINT(77.6412 12.9718)',
        chosen_radius_m: 4000,
      },
      {
        professional_id: pro2Id,
        zone_id: IDS.zoneBlr,
        base_point: 'SRID=4326;POINT(77.6245 12.9352)',
        chosen_radius_m: 5000,
      },
    ],
    { onConflict: 'professional_id,zone_id' }
  );

  await supabase.from('professional_services').upsert(
    [
      {
        professional_id: pro1Id,
        category_id: IDS.catElec,
        service_id: IDS.svcSwitch,
        price_mode: 'fixed',
        visit_fee_paise: 10000,
        fixed_price_paise: 35000,
        visit_fee_credited: true,
        duration_min: 45,
        task_scope: 'Replace up to 2 modular switches/sockets (parts extra if needed).',
        is_approved: true,
      },
      {
        professional_id: pro1Id,
        category_id: IDS.catPlumb,
        service_id: IDS.svcLeak,
        price_mode: 'inspection',
        visit_fee_paise: 10000,
        fixed_price_paise: null,
        visit_fee_credited: true,
        duration_min: 45,
        task_scope: 'Inspect sink, angle-valve or tap leak; itemised quote before repair.',
        is_approved: true,
      },
      {
        professional_id: pro2Id,
        category_id: IDS.catElec,
        service_id: IDS.svcFan,
        price_mode: 'fixed',
        visit_fee_paise: 12000,
        fixed_price_paise: 45000,
        visit_fee_credited: true,
        duration_min: 60,
        task_scope: 'Install standard ceiling fan with regulator check.',
        is_approved: true,
      },
    ],
    { onConflict: 'professional_id,service_id' }
  );

  console.log('Supabase seed completed successfully!');
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
