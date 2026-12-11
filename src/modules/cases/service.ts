import { randomUUID } from 'node:crypto';
import { getStore } from '@/lib/store';
import { recordAuditLog, requireActiveUser, requireStaffRole } from '@/modules/auth/service';
import type { CasePriority, ComplaintCase } from '@/modules/types';

export function openComplaintCase(params: {
  bookingId: string;
  actorId: string;
  category: ComplaintCase['category'];
  summary: string;
  nowMs?: number;
}) {
  const auth = requireActiveUser(params.actorId);
  if (!auth.ok) return auth;

  const store = getStore();
  const booking = store.bookings.get(params.bookingId);
  if (!booking) return { ok: false as const, error: 'BOOKING_NOT_FOUND' };
  if (booking.customerId !== params.actorId && booking.professionalId !== params.actorId) {
    return { ok: false as const, error: 'FORBIDDEN' };
  }

  const nowMs = params.nowMs ?? Date.now();
  const priority: CasePriority =
    params.category === 'safety_impersonation' ? 'critical_safety' : 'normal';

  const complaint: ComplaintCase = {
    id: `case-${randomUUID().slice(0, 8)}`,
    bookingId: booking.id,
    openedBy: params.actorId,
    category: params.category,
    priority,
    status: 'open',
    ownerId: 'staff-support',
    summary: params.summary,
    remedyProposed: null,
    resolutionNotes: null,
    // E-Commerce Rules: 48h acknowledgement, 1-month resolution deadline
    acknowledgeDueAt: new Date(nowMs + 48 * 3600_000).toISOString(),
    resolveDueAt: new Date(nowMs + 30 * 86400_000).toISOString(),
    acknowledgedAt: null,
    resolvedAt: null,
    createdAt: new Date(nowMs).toISOString(),
    updatedAt: new Date(nowMs).toISOString(),
  };

  store.complaints.set(complaint.id, complaint);
  return { ok: true as const, complaint };
}

export function updateComplaintCase(params: {
  caseId: string;
  staffId: string;
  status: ComplaintCase['status'];
  remedyProposed?: string;
  resolutionNotes?: string;
}) {
  const staff = requireStaffRole(params.staffId, ['support', 'super_admin']);
  if (!staff.ok) return staff;

  const store = getStore();
  const complaint = store.complaints.get(params.caseId);
  if (!complaint) return { ok: false as const, error: 'CASE_NOT_FOUND' };

  const nowIso = new Date().toISOString();
  complaint.status = params.status;
  if (params.remedyProposed !== undefined) complaint.remedyProposed = params.remedyProposed;
  if (params.resolutionNotes !== undefined) complaint.resolutionNotes = params.resolutionNotes;
  if (!complaint.acknowledgedAt) complaint.acknowledgedAt = nowIso;
  if (params.status === 'resolved') complaint.resolvedAt = nowIso;
  complaint.updatedAt = nowIso;

  recordAuditLog({
    actorId: staff.user.id,
    actorRole: staff.activeRole,
    action: `case.${params.status}`,
    subjectType: 'complaint_case',
    subjectId: complaint.id,
    reason: params.resolutionNotes ?? params.remedyProposed ?? 'Case updated',
  });

  return { ok: true as const, complaint };
}
