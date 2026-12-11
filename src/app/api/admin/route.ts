import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/session';
import { openComplaintCase, updateComplaintCase } from '@/modules/cases/service';
import { decideVerificationCategory, issueSignedDocAccess, submitProfessionalApplication } from '@/modules/verification/service';
import { getStore } from '@/lib/store';
import { recordAuditLog, requireStaffRole } from '@/modules/auth/service';
import { syncAuditLogToSupabase, syncCaseToSupabase } from '@/lib/supabase/sync';

const OpenCaseSchema = z.object({
  intent: z.literal('open_case'),
  bookingId: z.string().min(1),
  category: z.enum(['quality_rework', 'payment_mismatch', 'late_no_show', 'safety_impersonation', 'quote_dispute', 'other']),
  summary: z.string().min(5).max(500),
});

const UpdateCaseSchema = z.object({
  intent: z.literal('update_case'),
  caseId: z.string().min(1),
  status: z.enum(['open', 'investigating', 'resolution_proposed', 'resolved', 'appealed']),
  remedyProposed: z.string().optional(),
  resolutionNotes: z.string().optional(),
});

const DecideVerificationSchema = z.object({
  intent: z.literal('decide_verification'),
  applicationId: z.string().min(1),
  categoryId: z.string().min(1),
  decision: z.enum(['approved', 'rejected', 'information_required']),
  reason: z.string().min(3),
  aadhaarVerified: z.boolean().optional(),
});

const AccessDocSchema = z.object({
  intent: z.literal('access_doc'),
  docId: z.string().min(1),
});

const ToggleProOnlineSchema = z.object({
  intent: z.literal('toggle_pro_online'),
  isOnline: z.boolean(),
  chosenRadiusM: z.number().int().min(500).max(5000).optional(),
});

const SuspendUserSchema = z.object({
  intent: z.literal('set_user_status'),
  targetUserId: z.string().min(1),
  accountStatus: z.enum(['active', 'restricted', 'suspended']),
  reason: z.string().min(3),
});

const ProApplySchema = z.object({
  intent: z.literal('pro_apply'),
  displayName: z.string().min(2),
  locality: z.string().min(2),
  zoneId: z.string().min(1),
  categoryIds: z.array(z.string()).min(1),
  experienceYears: z.number().int().min(0),
  identityRoute: z.enum(['govt_id_manual', 'aadhaar_offline_consented', 'other_valid_id']),
  referenceNotes: z.string(),
  consentAccepted: z.boolean(),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });

  const body = await req.json().catch(() => null);

  if (body?.intent === 'open_case') {
    const parsed = OpenCaseSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
    const res = openComplaintCase({ ...parsed.data, actorId: user.id });
    if (res.ok) await syncCaseToSupabase(res.complaint);
    return NextResponse.json(res, { status: res.ok ? 201 : 400 });
  }

  if (body?.intent === 'update_case') {
    const parsed = UpdateCaseSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
    const res = updateComplaintCase({ ...parsed.data, staffId: user.id });
    if (res.ok) await syncCaseToSupabase(res.complaint);
    return NextResponse.json(res, { status: res.ok ? 200 : 403 });
  }

  if (body?.intent === 'decide_verification') {
    const parsed = DecideVerificationSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
    const res = decideVerificationCategory({ ...parsed.data, actorId: user.id });
    return NextResponse.json(res, { status: res.ok ? 200 : 403 });
  }

  if (body?.intent === 'access_doc') {
    const parsed = AccessDocSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
    const res = issueSignedDocAccess({ actorId: user.id, docId: parsed.data.docId });
    return NextResponse.json(res, { status: res.ok ? 200 : 403 });
  }

  if (body?.intent === 'toggle_pro_online') {
    const parsed = ToggleProOnlineSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
    const pro = getStore().professionals.get(user.id);
    if (!pro) return NextResponse.json({ error: 'PROFESSIONAL_NOT_FOUND' }, { status: 404 });
    if (pro.profileStatus !== 'approved') {
      return NextResponse.json({ error: 'CANNOT_GO_ONLINE_BEFORE_APPROVAL' }, { status: 403 });
    }
    pro.isOnline = parsed.data.isOnline;
    if (parsed.data.chosenRadiusM !== undefined) {
      pro.chosenRadiusM = Math.min(parsed.data.chosenRadiusM, 5000);
    }
    return NextResponse.json({ ok: true, professional: pro });
  }

  if (body?.intent === 'set_user_status') {
    const parsed = SuspendUserSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
    const staff = requireStaffRole(user.id, ['super_admin', 'support']);
    if (!staff.ok) return NextResponse.json(staff, { status: 403 });
    const target = getStore().users.get(parsed.data.targetUserId);
    if (!target) return NextResponse.json({ error: 'USER_NOT_FOUND' }, { status: 404 });
    target.accountStatus = parsed.data.accountStatus;
    const pro = getStore().professionals.get(target.id);
    if (pro && parsed.data.accountStatus === 'suspended') {
      pro.profileStatus = 'suspended';
      pro.isOnline = false;
    }
    const log = recordAuditLog({
      actorId: staff.user.id,
      actorRole: staff.activeRole,
      action: `user.status_${parsed.data.accountStatus}`,
      subjectType: 'user',
      subjectId: target.id,
      reason: parsed.data.reason,
    });
    await syncAuditLogToSupabase(log);
    return NextResponse.json({ ok: true, user: target });
  }

  if (body?.intent === 'pro_apply') {
    const parsed = ProApplySchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
    const res = submitProfessionalApplication({
      ...parsed.data,
      professionalId: user.id,
    });
    return NextResponse.json(res, { status: res.ok ? 201 : 400 });
  }

  return NextResponse.json({ error: 'UNKNOWN_INTENT' }, { status: 400 });
}
