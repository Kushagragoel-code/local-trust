import { beforeEach, describe, expect, it } from 'vitest';
import { resetStoreForTests, getStore } from '@/lib/store';
import { findEligibleProfessionals } from '@/modules/matching/service';
import {
  acceptBooking,
  confirmCompletion,
  createBookingRequest,
  declineOrCancelBooking,
  getBookingForActor,
  issueArrivalCode,
  recoverArrivalBySupport,
  requestCompletion,
  verifyArrivalCode,
} from '@/modules/bookings/service';
import { decideQuoteVersion, submitQuoteVersion } from '@/modules/quotes/service';
import { confirmWorkerPaymentReceipt, reportCustomerPayment } from '@/modules/payments/service';
import { createReview } from '@/modules/reviews/service';
import {
  decideVerificationCategory,
  issueSignedDocAccess,
  redeemSignedDocToken,
  submitProfessionalApplication,
  submitVerificationUpload,
} from '@/modules/verification/service';
import { openComplaintCase, updateComplaintCase } from '@/modules/cases/service';
import { processOutboxBatch } from '@/jobs/outbox';
import { requestLoginOtp, verifyLoginOtp, verifyStaffLogin } from '@/modules/auth/service';
import { uploadSecurityAdapter } from '@/lib/providers/adapters';

describe('Blueprint Page 26 Acceptance Criteria', () => {
  beforeEach(() => {
    resetStoreForTests();
  });

  it('1. Excludes pending, rejected, or suspended professionals from discovery and booking', () => {
    const res = findEligibleProfessionals({
      categoryId: 'cat-elec',
      zoneId: 'zone-blr-ind',
      customerPoint: { lat: 12.9716, lng: 77.6412 },
      bookingKind: 'scheduled',
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const ids = res.matches.map((m) => m.professional.userId);
    expect(ids).toContain('pro-1');
    expect(ids).not.toContain('pro-4'); // suspended electrician

    const plumbRes = findEligibleProfessionals({
      categoryId: 'cat-plumb',
      zoneId: 'zone-blr-ind',
      customerPoint: { lat: 12.9716, lng: 77.6412 },
      bookingKind: 'scheduled',
    });
    expect(plumbRes.ok).toBe(true);
    if (!plumbRes.ok) return;
    const plumbIds = plumbRes.matches.map((m) => m.professional.userId);
    expect(plumbIds).not.toContain('pro-3'); // under_review plumber

    const unapprovedBook = createBookingRequest({
      customerId: 'cust-1',
      professionalId: 'pro-3',
      serviceId: 'svc-tap',
      zoneId: 'zone-blr-ind',
      bookingKind: 'scheduled',
      jobDescription: 'Tap replacement',
      localitySnapshot: 'Indiranagar',
      exactAddressSnapshot: 'Flat 302',
      servicePoint: { lat: 12.9709, lng: 77.6408 },
      scheduledStartIso: new Date(Date.now() + 7200_000).toISOString(),
    });
    expect(unapprovedBook.ok).toBe(false);
  });

  it('2. Denies cross-customer access to another customer booking', () => {
    const res = getBookingForActor('bk-demo-1', 'cust-2');
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toBe('FORBIDDEN');

    // Also hides exact address from worker before acceptance
    const created = createBookingRequest({
      customerId: 'cust-1',
      professionalId: 'pro-1',
      serviceId: 'svc-switch',
      zoneId: 'zone-blr-ind',
      bookingKind: 'scheduled',
      jobDescription: 'Switch replacement',
      localitySnapshot: 'Indiranagar 12th Main',
      exactAddressSnapshot: 'Flat 302 Secret Address',
      servicePoint: { lat: 12.9709, lng: 77.6408 },
      scheduledStartIso: new Date(Date.now() + 10 * 3600_000).toISOString(),
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const proView = getBookingForActor(created.booking.id, 'pro-1');
    expect(proView.ok).toBe(true);
    if (proView.ok) {
      expect(proView.booking.exactAddressSnapshot).toBe('[Hidden until accepted]');
    }
  });

  it('3. Denies support role from opening identity documents; allows verifier and logs audit', () => {
    const supportAttempt = issueSignedDocAccess({
      actorId: 'staff-support',
      docId: 'doc-pro-3-id',
    });
    expect(supportAttempt.ok).toBe(false);
    if (!supportAttempt.ok) expect(supportAttempt.error).toBe('DOCUMENT_ACCESS_DENIED');

    const verifierAttempt = issueSignedDocAccess({
      actorId: 'staff-verifier',
      docId: 'doc-pro-3-id',
    });
    expect(verifierAttempt.ok).toBe(true);
    if (!verifierAttempt.ok) return;

    // Signed token is single-use and cannot be reused
    const firstRedeem = redeemSignedDocToken(verifierAttempt.token, 'staff-verifier');
    expect(firstRedeem.ok).toBe(true);
    const secondRedeem = redeemSignedDocToken(verifierAttempt.token, 'staff-verifier');
    expect(secondRedeem.ok).toBe(false);
  });

  it('4. Prevents overlapping slot acceptances (1 succeeds, 1 gets SLOT_CONFLICT)', () => {
    const slotIso = new Date(Date.now() + 24 * 3600_000).toISOString();
    const b1 = createBookingRequest({
      customerId: 'cust-1',
      professionalId: 'pro-1',
      serviceId: 'svc-switch',
      zoneId: 'zone-blr-ind',
      bookingKind: 'scheduled',
      jobDescription: 'Job 1',
      localitySnapshot: 'Indiranagar',
      exactAddressSnapshot: 'Addr 1',
      servicePoint: { lat: 12.9709, lng: 77.6408 },
      scheduledStartIso: slotIso,
    });
    const b2 = createBookingRequest({
      customerId: 'cust-2',
      professionalId: 'pro-1',
      serviceId: 'svc-switch',
      zoneId: 'zone-blr-ind',
      bookingKind: 'scheduled',
      jobDescription: 'Job 2',
      localitySnapshot: 'Indiranagar',
      exactAddressSnapshot: 'Addr 2',
      servicePoint: { lat: 12.9709, lng: 77.6408 },
      scheduledStartIso: slotIso,
    });
    expect(b1.ok && b2.ok).toBe(true);
    if (!b1.ok || !b2.ok) return;

    const a1 = acceptBooking(b1.booking.id, 'pro-1');
    expect(a1.ok).toBe(true);

    const a2 = acceptBooking(b2.booking.id, 'pro-1');
    expect(a2.ok).toBe(false);
    if (!a2.ok) expect(a2.error).toBe('SLOT_CONFLICT');
  });

  it('5. Rejects expired, wrong, or reused arrival codes; cancelled job cannot start', () => {
    const slotIso = new Date(Date.now() + 30 * 3600_000).toISOString();
    const b = createBookingRequest({
      customerId: 'cust-1',
      professionalId: 'pro-1',
      serviceId: 'svc-switch',
      zoneId: 'zone-blr-ind',
      bookingKind: 'scheduled',
      jobDescription: 'Switch job',
      localitySnapshot: 'Indiranagar',
      exactAddressSnapshot: 'Addr 1',
      servicePoint: { lat: 12.9709, lng: 77.6408 },
      scheduledStartIso: slotIso,
    });
    expect(b.ok).toBe(true);
    if (!b.ok) return;

    acceptBooking(b.booking.id, 'pro-1');
    const issued = issueArrivalCode(b.booking.id, 'cust-1');
    expect(issued.ok).toBe(true);
    if (!issued.ok) return;

    const wrong = verifyArrivalCode(b.booking.id, 'pro-1', '0000');
    expect(wrong.ok).toBe(false);

    const right = verifyArrivalCode(b.booking.id, 'pro-1', issued.arrivalCode);
    expect(right.ok).toBe(true);

    // Reused arrival code rejected
    const reused = verifyArrivalCode(b.booking.id, 'pro-1', issued.arrivalCode);
    expect(reused.ok).toBe(false);
    if (!reused.ok) expect(reused.error).toBe('ARRIVAL_CODE_ALREADY_USED');

    // Cancelled job cannot start
    const bCancelled = createBookingRequest({
      customerId: 'cust-1',
      professionalId: 'pro-2',
      serviceId: 'svc-fan',
      zoneId: 'zone-blr-ind',
      bookingKind: 'scheduled',
      jobDescription: 'Fan install',
      localitySnapshot: 'Indiranagar',
      exactAddressSnapshot: 'Addr 1',
      servicePoint: { lat: 12.9709, lng: 77.6408 },
      scheduledStartIso: slotIso,
    });
    if (!bCancelled.ok) return;
    acceptBooking(bCancelled.booking.id, 'pro-2');
    const code2 = issueArrivalCode(bCancelled.booking.id, 'cust-1');
    declineOrCancelBooking({ bookingId: bCancelled.booking.id, actorId: 'cust-1', action: 'cancel', reason: 'Changed plan' });
    if (code2.ok) {
      const startCancelled = verifyArrivalCode(bCancelled.booking.id, 'pro-2', code2.arrivalCode);
      expect(startCancelled.ok).toBe(false);
    }
  });

  it('6. Rejects stale quote version approval when a newer quote is submitted', () => {
    const q2 = submitQuoteVersion({
      bookingId: 'bk-demo-1',
      professionalId: 'pro-1',
      scopeDescription: 'Updated valve + braided pipe',
      differenceExplanation: 'Added braided hose',
      items: [
        { itemType: 'labour', label: 'Labour', quantity: 1, unitPricePaise: 50000 },
        { itemType: 'material', label: 'Valve + hose', quantity: 1, unitPricePaise: 40000 },
      ],
    });
    expect(q2.ok).toBe(true);

    // Try approving old quote v1 (qt-demo-1)
    const stale = decideQuoteVersion({
      quoteId: 'qt-demo-1',
      customerId: 'cust-1',
      decision: 'approved',
    });
    expect(stale.ok).toBe(false);
    if (!stale.ok) expect(stale.error).toBe('STALE_QUOTE_VERSION');
  });

  it('7. Keeps completion and direct payment separate; flags payment disagreements as disputed', () => {
    const slotIso = new Date(Date.now() + 48 * 3600_000).toISOString();
    const b = createBookingRequest({
      customerId: 'cust-1',
      professionalId: 'pro-1',
      serviceId: 'svc-switch',
      zoneId: 'zone-blr-ind',
      bookingKind: 'scheduled',
      jobDescription: 'Switch fix',
      localitySnapshot: 'Indiranagar',
      exactAddressSnapshot: 'Addr 1',
      servicePoint: { lat: 12.9709, lng: 77.6408 },
      scheduledStartIso: slotIso,
    });
    if (!b.ok) return;
    acceptBooking(b.booking.id, 'pro-1');
    recoverArrivalBySupport(b.booking.id, 'staff-support', 'Network issue at site');
    requestCompletion(b.booking.id, 'pro-1', 'Done');
    const completed = confirmCompletion(b.booking.id, 'cust-1');
    expect(completed.ok).toBe(true);

    // Payment is due, NOT paid upon completion
    const reported = reportCustomerPayment({
      bookingId: b.booking.id,
      customerId: 'cust-1',
      method: 'upi_direct',
      amountPaise: 35000,
      transactionRef: 'UTR12345',
    });
    expect(reported.ok).toBe(true);
    if (reported.ok) expect(reported.payment.status).toBe('customer_reported_paid');

    // Worker disputes receipt
    const disputed = confirmWorkerPaymentReceipt({
      bookingId: b.booking.id,
      professionalId: 'pro-1',
      received: false,
    });
    expect(disputed.ok).toBe(true);
    if (disputed.ok) expect(disputed.payment.status).toBe('disputed');

    // Review allowed for completed booking (max 1)
    const rev = createReview({ bookingId: b.booking.id, customerId: 'cust-1', rating: 5, comment: 'Good work' });
    expect(rev.ok).toBe(true);
    const dupRev = createReview({ bookingId: b.booking.id, customerId: 'cust-1', rating: 4, comment: 'Again' });
    expect(dupRev.ok).toBe(false);
  });

  it('8. Rejects invalid upload types/executables, handles idempotency & outbox, and resolves cases', async () => {
    const badUpload = submitVerificationUpload({
      professionalId: 'pro-3',
      applicationId: 'app-pro-3',
      docKind: 'id_front',
      mimeType: 'application/x-msdownload',
      sizeBytes: 1024,
    });
    expect(badUpload.ok).toBe(false);

    const spoofedExe = submitVerificationUpload({
      professionalId: 'pro-3',
      applicationId: 'app-pro-3',
      docKind: 'id_front',
      mimeType: 'image/jpeg',
      sizeBytes: 1024,
      contentHeaderHex: '4d5a9000',
    });
    expect(spoofedExe.ok).toBe(false);

    // Idempotent booking creation
    const slotIso = new Date(Date.now() + 72 * 3600_000).toISOString();
    const first = createBookingRequest({
      idempotencyKey: 'idem-123',
      customerId: 'cust-1',
      professionalId: 'pro-1',
      serviceId: 'svc-switch',
      zoneId: 'zone-blr-ind',
      bookingKind: 'scheduled',
      jobDescription: 'Idem test',
      localitySnapshot: 'Indiranagar',
      exactAddressSnapshot: 'Addr 1',
      servicePoint: { lat: 12.9709, lng: 77.6408 },
      scheduledStartIso: slotIso,
    });
    const second = createBookingRequest({
      idempotencyKey: 'idem-123',
      customerId: 'cust-1',
      professionalId: 'pro-1',
      serviceId: 'svc-switch',
      zoneId: 'zone-blr-ind',
      bookingKind: 'scheduled',
      jobDescription: 'Idem test',
      localitySnapshot: 'Indiranagar',
      exactAddressSnapshot: 'Addr 1',
      servicePoint: { lat: 12.9709, lng: 77.6408 },
      scheduledStartIso: slotIso,
    });
    expect(first.ok && second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(second.booking.id).toBe(first.booking.id);
    }

    const outboxRes = await processOutboxBatch();
    expect(outboxRes.processed).toBeGreaterThanOrEqual(1);

    // Case lifecycle
    const c = openComplaintCase({
      bookingId: 'bk-demo-completed',
      actorId: 'cust-1',
      category: 'quality_rework',
      summary: 'Socket plate slightly loose',
    });
    expect(c.ok).toBe(true);
    if (!c.ok) return;
    const resolved = updateComplaintCase({
      caseId: c.complaint.id,
      staffId: 'staff-support',
      status: 'resolved',
      resolutionNotes: 'Worker tightened plate on revisit',
    });
    expect(resolved.ok).toBe(true);
    if (resolved.ok) expect(resolved.complaint.status).toBe('resolved');
  });

  it('9. Enforces phone OTP login for customer/pro and TOTP aal2 for staff without public admin signup', async () => {
    const req = await requestLoginOtp('9845099999');
    expect(req.ok).toBe(true);
    if (!req.ok || !req.devCode) return;

    const badOtp = verifyLoginOtp('9845099999', '000000', 'customer');
    expect(badOtp.ok).toBe(false);

    const goodOtp = verifyLoginOtp('9845099999', req.devCode, 'customer');
    expect(goodOtp.ok).toBe(true);
    if (goodOtp.ok) {
      expect(goodOtp.user.roles).toEqual(['customer']);
      expect(goodOtp.user.roles).not.toContain('super_admin');
    }

    const badStaff = verifyStaffLogin({
      email: 'admin@localtrust.in',
      password: 'LocalTrust#2026',
      totpCode: '000000',
    });
    expect(badStaff.ok).toBe(false);

    const goodStaff = verifyStaffLogin({
      email: 'admin@localtrust.in',
      password: 'LocalTrust#2026',
      totpCode: '123456',
    });
    expect(goodStaff.ok).toBe(true);
    if (goodStaff.ok) expect(goodStaff.user.aal).toBe('aal2');
  });

  it('10. Blocks suspended worker from starting work or submitting quotes even with an existing accepted booking', () => {
    const slotIso = new Date(Date.now() + 96 * 3600_000).toISOString();
    const b = createBookingRequest({
      customerId: 'cust-1',
      professionalId: 'pro-1',
      serviceId: 'svc-switch',
      zoneId: 'zone-blr-ind',
      bookingKind: 'scheduled',
      jobDescription: 'Suspension test',
      localitySnapshot: 'Indiranagar',
      exactAddressSnapshot: 'Addr 1',
      servicePoint: { lat: 12.9709, lng: 77.6408 },
      scheduledStartIso: slotIso,
    });
    if (!b.ok) return;
    acceptBooking(b.booking.id, 'pro-1');
    const code = issueArrivalCode(b.booking.id, 'cust-1');
    if (!code.ok) return;

    // Suspend worker mid-session
    const store = getStore();
    store.users.get('pro-1')!.accountStatus = 'suspended';

    const startRes = verifyArrivalCode(b.booking.id, 'pro-1', code.arrivalCode);
    expect(startRes.ok).toBe(false);

    const quoteRes = submitQuoteVersion({
      bookingId: b.booking.id,
      professionalId: 'pro-1',
      scopeDescription: 'Attempted quote',
      items: [{ itemType: 'labour', label: 'Labour', quantity: 1, unitPricePaise: 20000 }],
    });
    expect(quoteRes.ok).toBe(false);
  });

  it('11. Validates problem video uploads and attaches problemVideoId to booking', () => {
    expect(uploadSecurityAdapter.validateProblemVideo('video/mp4', 1024 * 1024).clean).toBe(true);
    expect(uploadSecurityAdapter.validateProblemVideo('video/webm', 500_000).clean).toBe(true);
    expect(uploadSecurityAdapter.validateProblemVideo('application/x-msdownload', 1000).clean).toBe(false);
    expect(uploadSecurityAdapter.validateProblemVideo('video/mp4', 30 * 1024 * 1024).clean).toBe(false);
    expect(uploadSecurityAdapter.validateProblemVideo('video/mp4', 1024, '4d5a9000').clean).toBe(false);

    const slotIso = new Date(Date.now() + 120 * 3600_000).toISOString();
    const b = createBookingRequest({
      customerId: 'cust-1',
      professionalId: 'pro-1',
      serviceId: 'svc-leak',
      zoneId: 'zone-blr-ind',
      bookingKind: 'scheduled',
      jobDescription: 'Kitchen pipe leak video attached',
      localitySnapshot: 'Indiranagar',
      exactAddressSnapshot: 'Flat 302',
      servicePoint: { lat: 12.9709, lng: 77.6408 },
      scheduledStartIso: slotIso,
      problemVideoId: 'vid-demo123',
    });
    expect(b.ok).toBe(true);
    if (b.ok) {
      expect(b.booking.problemVideoId).toBe('vid-demo123');
    }
  });

  it('12. Approves worker based on Aadhaar verification only without skill assessment', () => {
    const blocked = decideVerificationCategory({
      actorId: 'staff-verifier',
      applicationId: 'app-pro-3',
      categoryId: 'cat-plumb',
      decision: 'approved',
      reason: 'Missing Aadhaar check',
      aadhaarVerified: false,
    });
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.error).toBe('AADHAAR_CHECK_REQUIRED');

    const approved = decideVerificationCategory({
      actorId: 'staff-verifier',
      applicationId: 'app-pro-3',
      categoryId: 'cat-plumb',
      decision: 'approved',
      reason: 'Aadhaar verified',
      aadhaarVerified: true,
    });
    expect(approved.ok).toBe(true);
  });

  it('13. Newly onboarded & approved professional gets approved services and can be discovered', async () => {
    const otp = await requestLoginOtp('+919845099999');
    expect(otp.ok).toBe(true);
    if (!otp.ok) return;
    const login = verifyLoginOtp('+919845099999', otp.devCode!, 'professional');
    expect(login.ok).toBe(true);
    if (!login.ok) return;

    const app = submitProfessionalApplication({
      professionalId: login.user.id,
      displayName: 'Vikram Rao',
      locality: 'Indiranagar',
      zoneId: 'zone-blr-ind',
      categoryIds: ['cat-elec'],
      experienceYears: 4,
      identityRoute: 'aadhaar_offline_consented',
      referenceNotes: 'Wiring and fan repairs',
      consentAccepted: true,
    });
    expect(app.ok).toBe(true);
    if (!app.ok) return;

    const approved = decideVerificationCategory({
      actorId: 'staff-verifier',
      applicationId: app.application.id,
      categoryId: 'cat-elec',
      decision: 'approved',
      reason: 'Aadhaar verified',
      aadhaarVerified: true,
    });
    expect(approved.ok).toBe(true);

    const store = getStore();
    const pro = store.professionals.get(login.user.id);
    expect(pro?.services.some((s) => s.categoryId === 'cat-elec' && s.isApproved)).toBe(true);

    const matches = findEligibleProfessionals({
      categoryId: 'cat-elec',
      zoneId: 'zone-blr-ind',
      customerPoint: { lat: 12.9716, lng: 77.6412 },
      bookingKind: 'scheduled',
    });
    expect(matches.ok).toBe(true);
    if (matches.ok) {
      expect(matches.matches.some((m) => m.professional.userId === login.user.id)).toBe(true);
    }
  });

  it('14. Rejecting a quote closes booking as closed_incomplete, releases slot lock, and records visit fee due', () => {
    const slotIso = new Date(Date.now() + 36 * 3600_000).toISOString();
    const b = createBookingRequest({
      customerId: 'cust-1',
      professionalId: 'pro-1',
      serviceId: 'svc-leak',
      zoneId: 'zone-blr-ind',
      bookingKind: 'scheduled',
      jobDescription: 'Tap leak inspection',
      localitySnapshot: 'Indiranagar',
      exactAddressSnapshot: 'Flat 302',
      servicePoint: { lat: 12.9709, lng: 77.6408 },
      scheduledStartIso: slotIso,
    });
    expect(b.ok).toBe(true);
    if (!b.ok) return;

    acceptBooking(b.booking.id, 'pro-1');
    const codeRes = issueArrivalCode(b.booking.id, 'cust-1');
    expect(codeRes.ok).toBe(true);
    if (!codeRes.ok) return;
    verifyArrivalCode(b.booking.id, 'pro-1', codeRes.arrivalCode);

    const qt = submitQuoteVersion({
      bookingId: b.booking.id,
      professionalId: 'pro-1',
      scopeDescription: 'Full mixer replacement',
      items: [
        { itemType: 'labour', label: 'Labour', quantity: 1, unitPricePaise: 50000 },
        { itemType: 'material', label: 'Mixer', quantity: 1, unitPricePaise: 120000 },
      ],
    });
    expect(qt.ok).toBe(true);
    if (!qt.ok) return;

    const rejected = decideQuoteVersion({
      quoteId: qt.quote.id,
      customerId: 'cust-1',
      decision: 'rejected',
    });
    expect(rejected.ok).toBe(true);
    if (rejected.ok) {
      expect(rejected.booking.status).toBe('closed_incomplete');
    }

    const store = getStore();
    expect(store.activeAssignments.has(b.booking.id)).toBe(false);
    const payment = Array.from(store.paymentRecords.values()).find((p) => p.bookingId === b.booking.id);
    expect(payment?.status).toBe('due');
    expect(payment?.expectedAmountPaise).toBe(b.booking.disclosedVisitFeePaise);
  });

  it('15. Blocks suspended users from reporting/confirming payments and submitting reviews', () => {
    const slotIso = new Date(Date.now() + 48 * 3600_000).toISOString();
    const b = createBookingRequest({
      customerId: 'cust-1',
      professionalId: 'pro-1',
      serviceId: 'svc-switch',
      zoneId: 'zone-blr-ind',
      bookingKind: 'scheduled',
      jobDescription: 'Switch replacement',
      localitySnapshot: 'Indiranagar',
      exactAddressSnapshot: 'Flat 302',
      servicePoint: { lat: 12.9709, lng: 77.6408 },
      scheduledStartIso: slotIso,
    });
    expect(b.ok).toBe(true);
    if (!b.ok) return;

    acceptBooking(b.booking.id, 'pro-1');
    recoverArrivalBySupport(b.booking.id, 'staff-support', 'Verified');
    // Fixed-price job should not allow itemised quote submission
    const badQuote = submitQuoteVersion({
      bookingId: b.booking.id,
      professionalId: 'pro-1',
      scopeDescription: 'Extra',
      items: [{ itemType: 'labour', label: 'Labour', quantity: 1, unitPricePaise: 10000 }],
    });
    expect(badQuote.ok).toBe(false);
    if (!badQuote.ok) expect(badQuote.error).toBe('QUOTE_NOT_REQUIRED_FOR_FIXED_PRICE');

    requestCompletion(b.booking.id, 'pro-1', 'Done');
    confirmCompletion(b.booking.id, 'cust-1');

    // Suspend customer and ensure payment report & review are blocked
    getStore().users.get('cust-1')!.accountStatus = 'suspended';
    const payBlocked = reportCustomerPayment({
      bookingId: b.booking.id,
      customerId: 'cust-1',
      method: 'cash',
      amountPaise: 35000,
    });
    expect(payBlocked.ok).toBe(false);
    if (!payBlocked.ok) expect(payBlocked.error).toBe('ACCOUNT_SUSPENDED_OR_RESTRICTED');

    const revBlocked = createReview({
      bookingId: b.booking.id,
      customerId: 'cust-1',
      rating: 5,
      comment: 'Great',
    });
    expect(revBlocked.ok).toBe(false);
    if (!revBlocked.ok) expect(revBlocked.error).toBe('ACCOUNT_SUSPENDED_OR_RESTRICTED');
  });
});
