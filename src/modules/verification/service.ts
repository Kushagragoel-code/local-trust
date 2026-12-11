import { randomUUID } from 'node:crypto';
import { getStore } from '@/lib/store';
import { uploadSecurityAdapter } from '@/lib/providers/adapters';
import { recordAuditLog, requireActiveUser, requireStaffRole } from '@/modules/auth/service';
import type { VerificationApplication, VerificationDocument } from '@/modules/types';

export function submitVerificationUpload(params: {
  professionalId: string;
  applicationId: string;
  docKind: VerificationDocument['docKind'];
  mimeType: string;
  sizeBytes: number;
  contentHeaderHex?: string;
}) {
  const auth = requireActiveUser(params.professionalId);
  if (!auth.ok) return auth;

  const scan = uploadSecurityAdapter.validateAndScanUpload(
    params.mimeType,
    params.sizeBytes,
    params.contentHeaderHex
  );
  if (!scan.clean) {
    return { ok: false as const, error: scan.reason ?? 'UPLOAD_REJECTED' };
  }

  const store = getStore();
  const app = store.verificationApplications.get(params.applicationId);
  if (!app || app.professionalId !== params.professionalId) {
    return { ok: false as const, error: 'APPLICATION_NOT_FOUND' };
  }

  const doc: VerificationDocument = {
    id: randomUUID(),
    applicationId: app.id,
    professionalId: params.professionalId,
    docKind: params.docKind,
    mimeType: params.mimeType as VerificationDocument['mimeType'],
    sizeBytes: params.sizeBytes,
    scanStatus: 'clean',
    objectKey: `verification-clean/${params.professionalId}/${randomUUID()}`,
    createdAt: new Date().toISOString(),
  };
  app.documents.push(doc);
  app.updatedAt = new Date().toISOString();
  return { ok: true as const, document: doc };
}

export function issueSignedDocAccess(params: {
  actorId: string;
  docId: string;
  ttlSeconds?: number;
  nowMs?: number;
}) {
  // Support and finance_viewer are explicitly denied access to identity documents
  const staff = requireStaffRole(params.actorId, ['verifier', 'super_admin']);
  if (!staff.ok) {
    return { ok: false as const, error: 'DOCUMENT_ACCESS_DENIED' };
  }

  const store = getStore();
  let targetDoc: VerificationDocument | undefined;
  for (const app of store.verificationApplications.values()) {
    const found = app.documents.find((d) => d.id === params.docId);
    if (found) {
      targetDoc = found;
      break;
    }
  }
  if (!targetDoc || targetDoc.scanStatus !== 'clean') {
    return { ok: false as const, error: 'DOCUMENT_UNAVAILABLE' };
  }

  const nowMs = params.nowMs ?? Date.now();
  const token = randomUUID();
  const ttlMs = (params.ttlSeconds ?? 120) * 1000;
  store.signedDocTokens.set(token, {
    docId: targetDoc.id,
    expiresAtMs: nowMs + ttlMs,
    issuedTo: staff.user.id,
  });

  recordAuditLog({
    actorId: staff.user.id,
    actorRole: staff.activeRole,
    action: 'verification.document_access',
    subjectType: 'verification_document',
    subjectId: targetDoc.id,
    reason: 'Verifier inspected identity/skill document',
  });

  return { ok: true as const, token, expiresAt: new Date(nowMs + ttlMs).toISOString() };
}

export function redeemSignedDocToken(token: string, actorId: string, nowMs = Date.now()) {
  const store = getStore();
  const grant = store.signedDocTokens.get(token);
  if (!grant) return { ok: false as const, error: 'INVALID_SIGNED_URL' };
  if (nowMs > grant.expiresAtMs) {
    store.signedDocTokens.delete(token);
    return { ok: false as const, error: 'SIGNED_URL_EXPIRED' };
  }
  if (grant.issuedTo !== actorId) {
    return { ok: false as const, error: 'UNAUTHORISED_SIGNED_URL' };
  }
  // Single-use / non-reusable bearer token
  store.signedDocTokens.delete(token);
  return { ok: true as const, docId: grant.docId };
}

export function decideVerificationCategory(params: {
  actorId: string;
  applicationId: string;
  categoryId: string;
  decision: 'approved' | 'rejected' | 'information_required';
  reason: string;
  aadhaarVerified?: boolean;
}) {
  const staff = requireStaffRole(params.actorId, ['verifier', 'super_admin']);
  if (!staff.ok) return staff;

  const store = getStore();
  const app = store.verificationApplications.get(params.applicationId);
  if (!app) return { ok: false as const, error: 'APPLICATION_NOT_FOUND' };

  const pro = store.professionals.get(app.professionalId);
  if (!pro) return { ok: false as const, error: 'PROFESSIONAL_NOT_FOUND' };

  if (params.decision === 'approved' && params.aadhaarVerified === false) {
    return { ok: false as const, error: 'AADHAAR_CHECK_REQUIRED' };
  }

  const nowIso = new Date().toISOString();
  if (params.decision === 'approved') {
    app.status = 'approved';
    app.assessorNotes = params.reason;
    pro.profileStatus = 'approved';
    const hasCategoryServices = pro.services.some((s) => s.categoryId === params.categoryId);
    if (!hasCategoryServices) {
      for (const svc of store.services.values()) {
        if (svc.isActive && svc.categoryId === params.categoryId) {
          pro.services.push({
            id: `ps-${pro.userId}-${svc.id}`,
            professionalId: pro.userId,
            categoryId: svc.categoryId,
            serviceId: svc.id,
            priceMode: svc.priceMode,
            visitFeePaise: 14900,
            fixedPricePaise: svc.priceMode === 'fixed' ? 39900 : null,
            visitFeeCredited: true,
            durationMin: svc.defaultDurationMin,
            taskScope: svc.nameEn,
            materialExclusions: 'Spare parts billed separately',
            cancellationRule: 'Free cancel 2h prior',
            isApproved: true,
          });
        }
      }
    } else {
      pro.services.forEach((s) => {
        if (s.categoryId === params.categoryId) {
          s.isApproved = true;
        }
      });
    }
    pro.checks.push({
      id: randomUUID(),
      checkType: 'identity_age',
      outcome: 'passed',
      evidenceSummary: 'Aadhaar identity verified; worker details self-declared',
      assessorId: staff.user.id,
      checkedAt: nowIso,
    });
  } else if (params.decision === 'rejected') {
    app.status = 'rejected';
    app.rejectionReason = params.reason;
    pro.profileStatus = 'rejected';
    pro.isOnline = false;
  } else {
    app.status = 'information_required';
    app.assessorNotes = params.reason;
    pro.profileStatus = 'information_required';
  }
  app.updatedAt = nowIso;

  recordAuditLog({
    actorId: staff.user.id,
    actorRole: staff.activeRole,
    action: `verification.${params.decision}`,
    subjectType: 'verification_application',
    subjectId: app.id,
    reason: params.reason,
    metadata: { categoryId: params.categoryId, professionalId: pro.userId },
  });

  return { ok: true as const, application: app };
}

export function submitProfessionalApplication(params: {
  professionalId: string;
  displayName: string;
  locality: string;
  zoneId: string;
  categoryIds: string[];
  experienceYears: number;
  identityRoute: VerificationApplication['identityRoute'];
  referenceNotes: string;
  consentAccepted: boolean;
}) {
  const auth = requireActiveUser(params.professionalId);
  if (!auth.ok) return auth;
  if (!params.consentAccepted) {
    return { ok: false as const, error: 'EXPLICIT_CONSENT_REQUIRED' };
  }

  const store = getStore();
  const appId = `app-${params.professionalId}`;
  const nowIso = new Date().toISOString();
  const app: VerificationApplication = {
    id: appId,
    professionalId: params.professionalId,
    status: 'submitted',
    identityRoute: params.identityRoute,
    consentNoticeVersion: 'dpdp-2026-v1',
    requestedCategoryIds: params.categoryIds,
    experienceYears: params.experienceYears,
    referenceNotes: params.referenceNotes,
    checks: [
      {
        id: randomUUID(),
        checkType: 'identity_age',
        outcome: 'pending',
        evidenceSummary: 'Submitted for manual review',
      },
    ],
    documents: store.verificationApplications.get(appId)?.documents ?? [],
    updatedAt: nowIso,
  };
  store.verificationApplications.set(appId, app);

  if (!store.professionals.has(params.professionalId)) {
    const seededServices = Array.from(store.services.values())
      .filter((svc) => svc.isActive && params.categoryIds.includes(svc.categoryId))
      .map((svc) => ({
        id: `ps-${params.professionalId}-${svc.id}`,
        professionalId: params.professionalId,
        categoryId: svc.categoryId,
        serviceId: svc.id,
        priceMode: svc.priceMode,
        visitFeePaise: 14900,
        fixedPricePaise: svc.priceMode === 'fixed' ? 39900 : null,
        visitFeeCredited: true,
        durationMin: svc.defaultDurationMin,
        taskScope: svc.nameEn,
        materialExclusions: 'Spare parts billed separately',
        cancellationRule: 'Free cancel 2h prior',
        isApproved: false,
      }));

    store.professionals.set(params.professionalId, {
      userId: params.professionalId,
      displayName: params.displayName,
      photoUrl: '/avatars/default-pro.svg',
      bio: `${params.experienceYears} years experience in ${params.locality}.`,
      languages: [auth.user.preferredLanguage],
      locality: params.locality,
      zoneId: params.zoneId,
      basePoint: store.zones.get(params.zoneId)?.center ?? { lat: 12.9716, lng: 77.6412 },
      chosenRadiusM: 3000,
      profileStatus: 'submitted',
      isOnline: false,
      isPaused: false,
      dailyJobCap: 4,
      completedJobsCount: 0,
      ratingAvg: 0,
      ratingCount: 0,
      checks: app.checks,
      services: seededServices,
    });
  } else {
    const pro = store.professionals.get(params.professionalId)!;
    pro.profileStatus = 'submitted';
  }

  return { ok: true as const, application: app };
}
