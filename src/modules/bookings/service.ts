import { randomInt, randomUUID } from 'node:crypto';
import { getStore, hashCode } from '@/lib/store';
import { haversineDistanceM } from '@/lib/geo';
import { requireActiveUser, requireStaffRole, recordAuditLog } from '@/modules/auth/service';
import type { AppRole, Booking, BookingKind, BookingStatus, LatLng } from '@/modules/types';

function enqueueOutbox(eventType: string, idempotencyKey: string, payload: Record<string, unknown>) {
  const store = getStore();
  if (store.outboxEvents.has(idempotencyKey)) return;
  store.outboxEvents.set(idempotencyKey, {
    id: randomUUID(),
    eventType,
    idempotencyKey,
    payload,
    status: 'pending',
    attemptCount: 0,
    nextAttemptAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  });
}

function recordBookingEvent(
  bookingId: string,
  actorId: string,
  actorRole: AppRole | 'system',
  fromStatus: BookingStatus | null,
  toStatus: BookingStatus,
  reason: string
) {
  getStore().bookingEvents.push({
    id: randomUUID(),
    bookingId,
    actorId,
    actorRole,
    fromStatus,
    toStatus,
    reason,
    createdAt: new Date().toISOString(),
  });
}

export function createBookingRequest(params: {
  idempotencyKey?: string;
  customerId: string;
  professionalId: string;
  serviceId: string;
  zoneId: string;
  bookingKind: BookingKind;
  jobDescription: string;
  localitySnapshot: string;
  exactAddressSnapshot: string;
  servicePoint: LatLng;
  scheduledStartIso: string;
  problemVideoId?: string;
  nowMs?: number;
}) {
  const auth = requireActiveUser(params.customerId);
  if (!auth.ok) return auth;

  const store = getStore();
  if (params.idempotencyKey) {
    const existing = Array.from(store.bookings.values()).find(
      (b) => b.idempotencyKey === params.idempotencyKey
    );
    if (existing) {
      return { ok: true as const, booking: existing, idempotent: true };
    }
  }

  const pro = store.professionals.get(params.professionalId);
  const proUser = store.users.get(params.professionalId);
  if (!pro || !proUser || proUser.accountStatus !== 'active' || pro.profileStatus !== 'approved' || pro.isPaused) {
    return { ok: false as const, error: 'PROFESSIONAL_NOT_ELIGIBLE' };
  }

  const zone = store.zones.get(params.zoneId);
  if (!zone || !zone.isActive) {
    return { ok: false as const, error: 'ZONE_NOT_ACTIVE' };
  }

  const distanceM = haversineDistanceM(pro.basePoint, params.servicePoint);
  if (distanceM > pro.chosenRadiusM) {
    return { ok: false as const, error: 'OUTSIDE_SERVICE_RADIUS' };
  }

  const offering = pro.services.find((s) => s.serviceId === params.serviceId && s.isApproved);
  if (!offering) {
    return { ok: false as const, error: 'SERVICE_NOT_APPROVED' };
  }

  const nowMs = params.nowMs ?? Date.now();
  const startMs = new Date(params.scheduledStartIso).getTime();
  if (!Number.isFinite(startMs)) {
    return { ok: false as const, error: 'INVALID_SCHEDULE_TIME' };
  }
  if (params.bookingKind === 'scheduled' && startMs < nowMs - 5 * 60_000) {
    return { ok: false as const, error: 'SCHEDULE_IN_PAST' };
  }
  const endMs = startMs + offering.durationMin * 60_000;
  // Same-day: 3-minute response window; scheduled: 30 minutes
  const expiryWindowMs = params.bookingKind === 'same_day' ? 3 * 60_000 : 30 * 60_000;

  const booking: Booking = {
    id: `bk-${randomUUID().slice(0, 8)}`,
    idempotencyKey: params.idempotencyKey,
    customerId: params.customerId,
    professionalId: params.professionalId,
    categoryId: offering.categoryId,
    serviceId: offering.serviceId,
    zoneId: params.zoneId,
    bookingKind: params.bookingKind,
    priceMode: offering.priceMode,
    status: 'requested',
    jobDescription: params.jobDescription,
    localitySnapshot: params.localitySnapshot,
    exactAddressSnapshot: params.exactAddressSnapshot,
    servicePoint: params.servicePoint,
    disclosedVisitFeePaise: offering.visitFeePaise,
    disclosedFixedPricePaise: offering.fixedPricePaise,
    visitFeeCredited: offering.visitFeeCredited,
    scheduledStart: new Date(startMs).toISOString(),
    scheduledEnd: new Date(endMs).toISOString(),
    travelBufferMin: 30,
    requestExpiresAt: new Date(nowMs + expiryWindowMs).toISOString(),
    problemVideoId: params.problemVideoId,
    createdAt: new Date(nowMs).toISOString(),
    updatedAt: new Date(nowMs).toISOString(),
  };

  store.bookings.set(booking.id, booking);
  recordBookingEvent(booking.id, params.customerId, 'customer', null, 'requested', 'Customer submitted request');
  enqueueOutbox('booking.requested', `bk-req-${booking.id}`, {
    bookingId: booking.id,
    professionalId: booking.professionalId,
  });

  return { ok: true as const, booking };
}

export function getBookingForActor(bookingId: string, actorId: string) {
  const auth = requireActiveUser(actorId);
  if (!auth.ok) return auth;

  const store = getStore();
  const booking = store.bookings.get(bookingId);
  if (!booking) return { ok: false as const, error: 'BOOKING_NOT_FOUND' };

  const isStaff = auth.user.roles.some((r) => ['support', 'super_admin', 'finance_viewer'].includes(r)) && auth.user.aal === 'aal2';
  const isParticipant = booking.customerId === actorId || booking.professionalId === actorId;
  if (!isParticipant && !isStaff) {
    return { ok: false as const, error: 'FORBIDDEN' };
  }

  // Before acceptance, worker sees locality only, NOT exact home address
  if (booking.professionalId === actorId && booking.status === 'requested') {
    return {
      ok: true as const,
      booking: { ...booking, exactAddressSnapshot: '[Hidden until accepted]' },
    };
  }

  return { ok: true as const, booking };
}

export function acceptBooking(bookingId: string, professionalId: string, nowMs = Date.now()) {
  const auth = requireActiveUser(professionalId);
  if (!auth.ok) return auth;

  const store = getStore();
  const booking = store.bookings.get(bookingId);
  if (!booking) return { ok: false as const, error: 'BOOKING_NOT_FOUND' };
  if (booking.professionalId !== professionalId) return { ok: false as const, error: 'FORBIDDEN' };

  if (booking.status === 'accepted') {
    return { ok: true as const, booking, idempotent: true };
  }
  if (booking.status !== 'requested') {
    return { ok: false as const, error: 'INVALID_STATE' };
  }
  if (nowMs > new Date(booking.requestExpiresAt).getTime()) {
    booking.status = 'expired';
    booking.updatedAt = new Date(nowMs).toISOString();
    recordBookingEvent(booking.id, 'system', 'system', 'requested', 'expired', 'Request window expired');
    return { ok: false as const, error: 'REQUEST_EXPIRED' };
  }

  const pro = store.professionals.get(professionalId);
  if (!pro || pro.profileStatus !== 'approved' || pro.isPaused) {
    return { ok: false as const, error: 'PROFESSIONAL_NOT_ELIGIBLE' };
  }
  const approvedService = pro.services.some((s) => s.serviceId === booking.serviceId && s.isApproved);
  if (!approvedService) {
    return { ok: false as const, error: 'CATEGORY_NOT_APPROVED' };
  }

  // Atomic slot overlap check (mirrors booking_assignments GiST exclusion constraint)
  const startMs = new Date(booking.scheduledStart).getTime();
  const endMs = new Date(booking.scheduledEnd).getTime() + booking.travelBufferMin * 60_000;

  for (const assignment of store.activeAssignments.values()) {
    if (assignment.professionalId !== professionalId) continue;
    if (startMs < assignment.endMs && endMs > assignment.startMs) {
      return { ok: false as const, error: 'SLOT_CONFLICT' };
    }
  }

  store.activeAssignments.set(booking.id, {
    bookingId: booking.id,
    professionalId,
    startMs,
    endMs,
  });

  booking.status = 'accepted';
  booking.updatedAt = new Date(nowMs).toISOString();
  recordBookingEvent(booking.id, professionalId, 'professional', 'requested', 'accepted', 'Professional accepted request');
  enqueueOutbox('booking.accepted', `bk-acc-${booking.id}`, {
    bookingId: booking.id,
    customerId: booking.customerId,
    professionalId,
  });

  return { ok: true as const, booking };
}

export function declineOrCancelBooking(params: {
  bookingId: string;
  actorId: string;
  action: 'reject' | 'cancel';
  reason: string;
}) {
  const auth = requireActiveUser(params.actorId);
  if (!auth.ok) return auth;

  const store = getStore();
  const booking = store.bookings.get(params.bookingId);
  if (!booking) return { ok: false as const, error: 'BOOKING_NOT_FOUND' };

  const prev = booking.status;
  if (params.action === 'reject') {
    if (booking.professionalId !== params.actorId) return { ok: false as const, error: 'FORBIDDEN' };
    if (prev !== 'requested') return { ok: false as const, error: 'INVALID_STATE' };
    booking.status = 'rejected';
  } else {
    const isStaffCancel =
      auth.user.aal === 'aal2' &&
      auth.user.roles.some((r) => r === 'support' || r === 'super_admin');
    if (booking.customerId !== params.actorId && !isStaffCancel) {
      return { ok: false as const, error: 'FORBIDDEN' };
    }
    if (['completed', 'cancelled', 'closed_incomplete', 'rejected', 'expired'].includes(prev)) {
      return { ok: false as const, error: 'INVALID_STATE' };
    }
    if (booking.customerId === params.actorId && !isStaffCancel && !['requested', 'accepted', 'on_the_way'].includes(prev)) {
      return { ok: false as const, error: 'INVALID_STATE' };
    }
    booking.status = 'cancelled';
    store.activeAssignments.delete(booking.id);
  }

  booking.updatedAt = new Date().toISOString();
  recordBookingEvent(booking.id, params.actorId, auth.user.roles[0] ?? 'customer', prev, booking.status, params.reason);
  return { ok: true as const, booking };
}

export function markOnTheWay(bookingId: string, professionalId: string) {
  const auth = requireActiveUser(professionalId);
  if (!auth.ok) return auth;
  const store = getStore();
  const booking = store.bookings.get(bookingId);
  if (!booking) return { ok: false as const, error: 'BOOKING_NOT_FOUND' };
  if (booking.professionalId !== professionalId) return { ok: false as const, error: 'FORBIDDEN' };
  if (booking.status !== 'accepted') return { ok: false as const, error: 'INVALID_STATE' };

  booking.status = 'on_the_way';
  booking.updatedAt = new Date().toISOString();
  recordBookingEvent(booking.id, professionalId, 'professional', 'accepted', 'on_the_way', 'Worker on the way');
  return { ok: true as const, booking };
}

export function issueArrivalCode(bookingId: string, customerId: string, nowMs = Date.now()) {
  const auth = requireActiveUser(customerId);
  if (!auth.ok) return auth;
  const store = getStore();
  const booking = store.bookings.get(bookingId);
  if (!booking) return { ok: false as const, error: 'BOOKING_NOT_FOUND' };
  if (booking.customerId !== customerId) return { ok: false as const, error: 'FORBIDDEN' };
  if (!['accepted', 'on_the_way'].includes(booking.status)) {
    return { ok: false as const, error: 'INVALID_STATE_FOR_ARRIVAL_CODE' };
  }

  const code = String(randomInt(1000, 9999));
  store.bookingOtpChallenges.set(bookingId, {
    id: randomUUID(),
    bookingId,
    codeHash: hashCode(code),
    attempts: 0,
    maxAttempts: 5,
    expiresAt: new Date(nowMs + 30 * 60_000).toISOString(),
    consumedAt: null,
  });

  return { ok: true as const, arrivalCode: code };
}

export function verifyArrivalCode(bookingId: string, professionalId: string, code: string, nowMs = Date.now()) {
  const auth = requireActiveUser(professionalId);
  if (!auth.ok) return auth;
  const store = getStore();
  const pro = store.professionals.get(professionalId);
  if (!pro || pro.profileStatus !== 'approved' || pro.isPaused) {
    return { ok: false as const, error: 'PROFESSIONAL_NOT_ELIGIBLE' };
  }
  const booking = store.bookings.get(bookingId);
  if (!booking) return { ok: false as const, error: 'BOOKING_NOT_FOUND' };
  if (booking.professionalId !== professionalId) return { ok: false as const, error: 'FORBIDDEN' };
  if (['cancelled', 'rejected', 'expired', 'completed', 'closed_incomplete'].includes(booking.status)) {
    return { ok: false as const, error: 'CANCELLED_OR_CLOSED_JOB_CANNOT_START' };
  }

  const challenge = store.bookingOtpChallenges.get(bookingId);
  if (!challenge) return { ok: false as const, error: 'ARRIVAL_CODE_NOT_ISSUED' };
  if (challenge.consumedAt) return { ok: false as const, error: 'ARRIVAL_CODE_ALREADY_USED' };
  if (!['accepted', 'on_the_way'].includes(booking.status)) {
    return { ok: false as const, error: 'INVALID_STATE_FOR_ARRIVAL' };
  }
  if (nowMs > new Date(challenge.expiresAt).getTime()) return { ok: false as const, error: 'ARRIVAL_CODE_EXPIRED' };
  if (challenge.attempts >= challenge.maxAttempts) return { ok: false as const, error: 'ARRIVAL_CODE_RATE_LIMITED' };

  challenge.attempts += 1;
  if (hashCode(code) !== challenge.codeHash) {
    return { ok: false as const, error: 'INVALID_ARRIVAL_CODE' };
  }

  challenge.consumedAt = new Date(nowMs).toISOString();
  const prev = booking.status;
  // Fixed-scope jobs transition directly to in_progress; inspection jobs await quote approval
  booking.status = booking.priceMode === 'fixed' ? 'in_progress' : 'arrived';
  booking.updatedAt = new Date(nowMs).toISOString();
  recordBookingEvent(booking.id, professionalId, 'professional', prev, booking.status, 'Arrival code verified');
  return { ok: true as const, booking };
}

export function recoverArrivalBySupport(bookingId: string, staffId: string, reason: string) {
  const staff = requireStaffRole(staffId, ['support', 'super_admin']);
  if (!staff.ok) return staff;

  const store = getStore();
  const booking = store.bookings.get(bookingId);
  if (!booking) return { ok: false as const, error: 'BOOKING_NOT_FOUND' };
  if (!['accepted', 'on_the_way'].includes(booking.status)) {
    return { ok: false as const, error: 'INVALID_STATE' };
  }

  const prev = booking.status;
  booking.status = booking.priceMode === 'fixed' ? 'in_progress' : 'arrived';
  booking.updatedAt = new Date().toISOString();
  recordBookingEvent(booking.id, staff.user.id, staff.activeRole, prev, booking.status, `Support recovery: ${reason}`);
  recordAuditLog({
    actorId: staff.user.id,
    actorRole: staff.activeRole,
    action: 'booking.arrival_recovery',
    subjectType: 'booking',
    subjectId: booking.id,
    reason,
  });

  return { ok: true as const, booking };
}

export function requestCompletion(bookingId: string, professionalId: string, summary: string) {
  const auth = requireActiveUser(professionalId);
  if (!auth.ok) return auth;
  const store = getStore();
  const booking = store.bookings.get(bookingId);
  if (!booking) return { ok: false as const, error: 'BOOKING_NOT_FOUND' };
  if (booking.professionalId !== professionalId) return { ok: false as const, error: 'FORBIDDEN' };
  if (booking.status !== 'in_progress') return { ok: false as const, error: 'INVALID_STATE' };

  booking.completionSummary = summary;
  booking.status = 'completion_pending';
  booking.updatedAt = new Date().toISOString();
  recordBookingEvent(booking.id, professionalId, 'professional', 'in_progress', 'completion_pending', 'Worker submitted completion summary');
  return { ok: true as const, booking };
}

export function confirmCompletion(bookingId: string, customerId: string) {
  const auth = requireActiveUser(customerId);
  if (!auth.ok) return auth;
  const store = getStore();
  const booking = store.bookings.get(bookingId);
  if (!booking) return { ok: false as const, error: 'BOOKING_NOT_FOUND' };
  if (booking.customerId !== customerId) return { ok: false as const, error: 'FORBIDDEN' };
  if (booking.status !== 'completion_pending') return { ok: false as const, error: 'INVALID_STATE' };

  booking.status = 'completed';
  booking.updatedAt = new Date().toISOString();
  store.activeAssignments.delete(booking.id);
  recordBookingEvent(booking.id, customerId, 'customer', 'completion_pending', 'completed', 'Customer confirmed job completion');

  // Create due payment record if none exists yet (completion never implies payment!)
  const hasPayment = Array.from(store.paymentRecords.values()).some((p) => p.bookingId === booking.id);
  if (!hasPayment) {
    const approvedQuote = Array.from(store.quotes.values()).find(
      (q) => q.bookingId === booking.id && q.status === 'approved'
    );
    const expectedAmountPaise = approvedQuote
      ? approvedQuote.totalPaise
      : booking.disclosedFixedPricePaise ?? booking.disclosedVisitFeePaise;

    const payId = `pay-${randomUUID().slice(0, 8)}`;
    store.paymentRecords.set(payId, {
      id: payId,
      bookingId: booking.id,
      status: 'due',
      expectedAmountPaise,
      reportedAmountPaise: null,
      confirmedAmountPaise: null,
      method: null,
      transactionRef: null,
      reportedBy: null,
      confirmedBy: null,
      reportedAt: null,
      confirmedAt: null,
      updatedAt: new Date().toISOString(),
    });
  }

  return { ok: true as const, booking };
}
