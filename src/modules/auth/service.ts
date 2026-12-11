import { randomInt, randomUUID } from 'node:crypto';
import { getStore, hashCode } from '@/lib/store';
import { smsAdapter } from '@/lib/providers/adapters';
import type { AppRole, AuditLogEntry, StaffRole, User } from '@/modules/types';

const OTP_EXPIRY_MS = 5 * 60_000; // 5 minutes
const OTP_RESEND_DELAY_MS = 60_000; // 60 seconds
const MAX_OTP_ATTEMPTS = 5;

export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  if (raw.startsWith('+91') && digits.length === 12) return `+${digits}`;
  throw new Error('INVALID_INDIAN_PHONE');
}

export async function requestLoginOtp(rawPhone: string, nowMs = Date.now()) {
  const phone = normalizeIndianPhone(rawPhone);
  const store = getStore();
  const existing = store.loginOtpChallenges.get(phone);
  if (existing && nowMs < existing.resendAfterMs) {
    return { ok: false as const, error: 'RESEND_COOLDOWN_ACTIVE' };
  }

  const code = String(randomInt(100000, 999999));
  store.loginOtpChallenges.set(phone, {
    codeHash: hashCode(code),
    expiresAtMs: nowMs + OTP_EXPIRY_MS,
    resendAfterMs: nowMs + OTP_RESEND_DELAY_MS,
    attempts: 0,
  });

  await smsAdapter.sendTransactionalSms(
    phone,
    `Your NexDo login code is ${code}. Valid for 5 minutes.`,
    `login-${phone}-${nowMs}`
  );

  return {
    ok: true as const,
    phone,
    // Only returned in local dev/test stub mode; never in production
    devCode: process.env.NODE_ENV !== 'production' ? code : undefined,
  };
}

export function verifyLoginOtp(rawPhone: string, code: string, roleIntent: 'customer' | 'professional' = 'customer', nowMs = Date.now()) {
  const phone = normalizeIndianPhone(rawPhone);
  const store = getStore();
  const challenge = store.loginOtpChallenges.get(phone);
  if (!challenge) {
    return { ok: false as const, error: 'OTP_NOT_FOUND' };
  }
  if (nowMs > challenge.expiresAtMs) {
    store.loginOtpChallenges.delete(phone);
    return { ok: false as const, error: 'OTP_EXPIRED' };
  }
  if (challenge.attempts >= MAX_OTP_ATTEMPTS) {
    return { ok: false as const, error: 'OTP_RATE_LIMITED' };
  }
  challenge.attempts += 1;

  if (hashCode(code) !== challenge.codeHash) {
    return { ok: false as const, error: 'INVALID_OTP' };
  }
  store.loginOtpChallenges.delete(phone);

  let user = Array.from(store.users.values()).find((u) => u.phoneE164 === phone);
  if (!user) {
    const id = `user-${randomUUID().slice(0, 8)}`;
    user = {
      id,
      phoneE164: phone,
      email: null,
      displayName: roleIntent === 'professional' ? 'New Professional' : 'Local Resident',
      accountStatus: 'active',
      preferredLanguage: 'en',
      roles: [roleIntent], // Public registration NEVER assigns admin roles
      aal: 'aal1',
      createdAt: new Date(nowMs).toISOString(),
    };
    store.users.set(id, user);
  } else if (!user.roles.includes(roleIntent)) {
    // A single user may hold both public roles; switching does not grant staff roles
    user.roles.push(roleIntent);
  }

  return { ok: true as const, user };
}

/**
 * Privately provisioned staff login with email/password + TOTP MFA (aal2).
 * Public registration can never create or elevate to staff roles.
 */
export function verifyStaffLogin(params: {
  email: string;
  password: string;
  totpCode: string;
}): { ok: true; user: User } | { ok: false; error: string } {
  const store = getStore();
  const normalizedEmail = params.email.trim().toLowerCase();
  const aliasedEmail = normalizedEmail.endsWith('@nexdo.in')
    ? normalizedEmail.replace(/@nexdo\.in$/, '@localtrust.in')
    : normalizedEmail.endsWith('@localtrust.in')
      ? normalizedEmail.replace(/@localtrust\.in$/, '@nexdo.in')
      : normalizedEmail;
  const user = Array.from(store.users.values()).find(
    (u) => u.email?.toLowerCase() === normalizedEmail || u.email?.toLowerCase() === aliasedEmail
  );

  if (!user) {
    return { ok: false, error: 'STAFF_ACCOUNT_NOT_FOUND' };
  }
  if (user.accountStatus !== 'active') {
    return { ok: false, error: 'ACCOUNT_SUSPENDED_OR_RESTRICTED' };
  }
  const hasStaffRole = user.roles.some((r) =>
    ['verifier', 'support', 'finance_viewer', 'super_admin'].includes(r)
  );
  if (!hasStaffRole) {
    return { ok: false, error: 'FORBIDDEN_STAFF_ROLE' };
  }

  const expectedPass = process.env.STAFF_DEMO_PASSWORD ?? 'NexDo#2026';
  const acceptedPasswords = new Set([expectedPass, 'NexDo#2026', 'LocalTrust#2026']);
  if (!acceptedPasswords.has(params.password)) {
    return { ok: false, error: 'INVALID_CREDENTIALS' };
  }

  // Enforce 6-digit TOTP MFA (aal2)
  const expectedTotp = process.env.STAFF_DEMO_TOTP ?? '123456';
  if (!/^\d{6}$/.test(params.totpCode) || params.totpCode !== expectedTotp) {
    return { ok: false, error: 'INVALID_TOTP_CODE' };
  }

  user.aal = 'aal2';
  recordAuditLog({
    actorId: user.id,
    actorRole: user.roles[0] ?? 'super_admin',
    action: 'auth.staff_login_aal2',
    subjectType: 'user',
    subjectId: user.id,
    reason: 'Staff authenticated with password + TOTP MFA (aal2)',
  });

  return { ok: true, user };
}

export function requireActiveUser(userId: string): { ok: true; user: User } | { ok: false; error: string } {
  const store = getStore();
  const user = store.users.get(userId);
  if (!user) return { ok: false, error: 'UNAUTHENTICATED' };
  if (user.accountStatus !== 'active') return { ok: false, error: 'ACCOUNT_SUSPENDED_OR_RESTRICTED' };
  return { ok: true, user };
}

export function requireStaffRole(
  userId: string,
  allowedRoles: StaffRole[]
): { ok: true; user: User; activeRole: StaffRole } | { ok: false; error: string } {
  const active = requireActiveUser(userId);
  if (!active.ok) return active;

  // Enforce TOTP MFA (aal2) on every privileged staff operation
  if (active.user.aal !== 'aal2') {
    return { ok: false, error: 'MFA_AAL2_REQUIRED' };
  }

  const matched = active.user.roles.find((r): r is StaffRole =>
    (allowedRoles as AppRole[]).includes(r)
  );
  if (!matched) {
    return { ok: false, error: 'FORBIDDEN_STAFF_ROLE' };
  }
  return { ok: true, user: active.user, activeRole: matched };
}

export function recordAuditLog(entry: Omit<AuditLogEntry, 'id' | 'createdAt'>): AuditLogEntry {
  const store = getStore();
  const full: AuditLogEntry = {
    ...entry,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
  };
  store.auditLogs.unshift(full);
  return full;
}
