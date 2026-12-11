import { NextResponse } from 'next/server';
import { z } from 'zod';
import { cookies } from 'next/headers';
import {
  normalizeIndianPhone,
  requestLoginOtp,
  verifyLoginOtp,
  verifyStaffLogin,
} from '@/modules/auth/service';
import { getStore } from '@/lib/store';
import { LANG_COOKIE, SESSION_COOKIE } from '@/lib/session';
import { createSupabaseServerClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { ensureSupabaseUser, fetchSupabaseUser } from '@/lib/supabase/sync';

const DemoSwitchSchema = z.object({
  userId: z.string().min(1),
});

const OtpRequestSchema = z.object({
  phone: z.string().min(10),
});

const OtpVerifySchema = z.object({
  phone: z.string().min(10),
  code: z.string().length(6),
  roleIntent: z.enum(['customer', 'professional']).default('customer'),
});

const LangSchema = z.object({
  lang: z.enum(['en', 'hi']),
});

const StaffLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  totpCode: z.string().length(6),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const url = new URL(req.url);
  const mode = url.searchParams.get('mode');

  if (mode === 'request_otp') {
    const parsed = OtpRequestSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
    try {
      const normalized = normalizeIndianPhone(parsed.data.phone);
      if (isSupabaseConfigured()) {
        const supabase = await createSupabaseServerClient();
        if (supabase) {
          const { error } = await supabase.auth.signInWithOtp({ phone: normalized });
          if (!error) {
            return NextResponse.json({ ok: true, phone: normalized });
          }
        }
      }

      const res = await requestLoginOtp(parsed.data.phone);
      return NextResponse.json(res, { status: res.ok ? 200 : 429 });
    } catch {
      return NextResponse.json({ error: 'INVALID_INDIAN_PHONE' }, { status: 400 });
    }
  }

  if (mode === 'verify_otp') {
    const parsed = OtpVerifySchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });

    if (isSupabaseConfigured()) {
      try {
        const normalized = normalizeIndianPhone(parsed.data.phone);
        const supabase = await createSupabaseServerClient();
        if (supabase) {
          const { data, error } = await supabase.auth.verifyOtp({
            phone: normalized,
            token: parsed.data.code,
            type: 'sms',
          });
          if (!error && data.user) {
            const dbUser = await ensureSupabaseUser({
              id: data.user.id,
              phoneE164: normalized,
              displayName:
                parsed.data.roleIntent === 'professional'
                  ? `Pro ${normalized.slice(-4)}`
                  : `User ${normalized.slice(-4)}`,
              role: parsed.data.roleIntent,
            });
            if (dbUser) {
              getStore().users.set(dbUser.id, dbUser);
              const cookieStore = await cookies();
              cookieStore.set(SESSION_COOKIE, dbUser.id, { path: '/', sameSite: 'lax' });
              return NextResponse.json({ ok: true, user: dbUser });
            }
          }
        }
      } catch {
        // Fall through to local OTP verification if Supabase SMS is not configured
      }
    }

    const res = verifyLoginOtp(parsed.data.phone, parsed.data.code, parsed.data.roleIntent);
    if (!res.ok) return NextResponse.json(res, { status: 400 });
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, res.user.id, { path: '/', sameSite: 'lax' });
    return NextResponse.json({ ok: true, user: res.user });
  }

  if (mode === 'set_lang') {
    const parsed = LangSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
    const cookieStore = await cookies();
    cookieStore.set(LANG_COOKIE, parsed.data.lang, { path: '/', sameSite: 'lax' });
    return NextResponse.json({ ok: true });
  }

  if (mode === 'staff_login') {
    const parsed = StaffLoginSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        });
        if (!error && data.user) {
          const dbUser = await fetchSupabaseUser(data.user.id);
          const hasStaff = dbUser?.roles.some((r) =>
            ['verifier', 'support', 'finance_viewer', 'super_admin'].includes(r)
          );
          if (dbUser && hasStaff && dbUser.accountStatus === 'active') {
            getStore().users.set(dbUser.id, dbUser);
            const cookieStore = await cookies();
            cookieStore.set(SESSION_COOKIE, dbUser.id, { path: '/', sameSite: 'lax' });
            return NextResponse.json({ ok: true, user: dbUser });
          }
        }
      }
    }

    const res = verifyStaffLogin(parsed.data);
    if (!res.ok) return NextResponse.json(res, { status: 401 });
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, res.user.id, { path: '/', sameSite: 'lax' });
    return NextResponse.json({ ok: true, user: res.user });
  }

  if (mode === 'logout') {
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        await supabase.auth.signOut().catch(() => null);
      }
    }
    const cookieStore = await cookies();
    cookieStore.delete(SESSION_COOKIE);
    return NextResponse.json({ ok: true });
  }

  if (mode === 'demo_switch') {
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json({ error: 'DEMO_SWITCH_DISABLED_IN_PROD' }, { status: 403 });
    }
    const parsed = DemoSwitchSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
    const user = getStore().users.get(parsed.data.userId);
    if (!user) return NextResponse.json({ error: 'USER_NOT_FOUND' }, { status: 404 });
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, user.id, { path: '/', sameSite: 'lax' });
    return NextResponse.json({ ok: true, user });
  }

  return NextResponse.json({ error: 'UNKNOWN_AUTH_MODE' }, { status: 400 });
}
