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
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
  isSupabaseConfigured,
} from '@/lib/supabase/server';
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

const EmailSignupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  displayName: z.string().trim().min(2).max(80),
  roleIntent: z.enum(['customer', 'professional']).default('customer'),
});

const EmailLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  roleIntent: z.enum(['customer', 'professional']).default('customer'),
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

  if (mode === 'email_signup') {
    const parsed = EmailSignupSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });

    const emailLower = parsed.data.email.trim().toLowerCase();
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: 'SUPABASE_NOT_CONFIGURED' }, { status: 503 });
    }

    const admin = createSupabaseAdminClient();
    const supabase = await createSupabaseServerClient();
    let userId: string | null = null;

    if (admin) {
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email: emailLower,
        password: parsed.data.password,
        email_confirm: true,
        user_metadata: { display_name: parsed.data.displayName },
      });
      if (createErr || !created.user) {
        const msg = createErr?.message ?? 'SIGNUP_FAILED';
        const code = msg.toLowerCase().includes('already') ? 'EMAIL_ALREADY_EXISTS' : 'SIGNUP_FAILED';
        return NextResponse.json({ error: code, message: msg }, { status: code === 'EMAIL_ALREADY_EXISTS' ? 409 : 400 });
      }
      userId = created.user.id;
      if (supabase) {
        await supabase.auth.signInWithPassword({ email: emailLower, password: parsed.data.password }).catch(() => null);
      }
    } else if (supabase) {
      const { data: signedUp, error: signUpErr } = await supabase.auth.signUp({
        email: emailLower,
        password: parsed.data.password,
        options: { data: { display_name: parsed.data.displayName } },
      });
      if (signUpErr || !signedUp.user) {
        return NextResponse.json({ error: 'SIGNUP_FAILED', message: signUpErr?.message }, { status: 400 });
      }
      userId = signedUp.user.id;
    }

    if (!userId) {
      return NextResponse.json({ error: 'SIGNUP_FAILED' }, { status: 500 });
    }

    const dbUser = await ensureSupabaseUser({
      id: userId,
      email: emailLower,
      displayName: parsed.data.displayName,
      role: parsed.data.roleIntent,
    });

    if (!dbUser) {
      return NextResponse.json({ error: 'USER_SYNC_FAILED' }, { status: 500 });
    }

    getStore().users.set(dbUser.id, dbUser);
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, dbUser.id, { path: '/', sameSite: 'lax' });
    return NextResponse.json({ ok: true, user: dbUser });
  }

  if (mode === 'email_login') {
    const parsed = EmailLoginSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: 'SUPABASE_NOT_CONFIGURED' }, { status: 503 });
    }

    const emailLower = parsed.data.email.trim().toLowerCase();
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ error: 'SUPABASE_UNAVAILABLE' }, { status: 503 });
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: emailLower,
      password: parsed.data.password,
    });
    if (error || !data.user) {
      return NextResponse.json({ error: 'INVALID_CREDENTIALS' }, { status: 401 });
    }

    const metaName =
      typeof data.user.user_metadata?.display_name === 'string' && data.user.user_metadata.display_name.trim()
        ? data.user.user_metadata.display_name.trim()
        : emailLower.split('@')[0] ?? 'User';

    const dbUser = await ensureSupabaseUser({
      id: data.user.id,
      email: data.user.email ?? emailLower,
      displayName: metaName,
      role: parsed.data.roleIntent,
    });
    if (!dbUser) {
      return NextResponse.json({ error: 'USER_SYNC_FAILED' }, { status: 500 });
    }

    getStore().users.set(dbUser.id, dbUser);
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, dbUser.id, { path: '/', sameSite: 'lax' });
    return NextResponse.json({ ok: true, user: dbUser });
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
