import { randomUUID } from 'node:crypto';
import { getStore } from '@/lib/store';
import { requireActiveUser } from '@/modules/auth/service';

export function reportCustomerPayment(params: {
  bookingId: string;
  customerId: string;
  method: 'cash' | 'upi_direct';
  amountPaise: number;
  transactionRef?: string;
}) {
  const auth = requireActiveUser(params.customerId);
  if (!auth.ok) return auth;
  const store = getStore();
  const booking = store.bookings.get(params.bookingId);
  if (!booking) return { ok: false as const, error: 'BOOKING_NOT_FOUND' };
  if (booking.customerId !== params.customerId) return { ok: false as const, error: 'FORBIDDEN' };

  let record = Array.from(store.paymentRecords.values()).find((p) => p.bookingId === booking.id);
  const nowIso = new Date().toISOString();
  if (!record) {
    record = {
      id: `pay-${randomUUID().slice(0, 8)}`,
      bookingId: booking.id,
      status: 'due',
      expectedAmountPaise: params.amountPaise,
      reportedAmountPaise: null,
      confirmedAmountPaise: null,
      method: null,
      transactionRef: null,
      reportedBy: null,
      confirmedBy: null,
      reportedAt: null,
      confirmedAt: null,
      updatedAt: nowIso,
    };
    store.paymentRecords.set(record.id, record);
  }

  record.status = 'customer_reported_paid';
  record.method = params.method;
  record.reportedAmountPaise = params.amountPaise;
  record.transactionRef = params.transactionRef ?? null;
  record.reportedBy = params.customerId;
  record.reportedAt = nowIso;
  record.updatedAt = nowIso;

  return { ok: true as const, payment: record };
}

export function confirmWorkerPaymentReceipt(params: {
  bookingId: string;
  professionalId: string;
  received: boolean;
  confirmedAmountPaise?: number;
}) {
  const auth = requireActiveUser(params.professionalId);
  if (!auth.ok) return auth;
  const store = getStore();
  const booking = store.bookings.get(params.bookingId);
  if (!booking) return { ok: false as const, error: 'BOOKING_NOT_FOUND' };
  if (booking.professionalId !== params.professionalId) return { ok: false as const, error: 'FORBIDDEN' };

  const record = Array.from(store.paymentRecords.values()).find((p) => p.bookingId === booking.id);
  if (!record) return { ok: false as const, error: 'PAYMENT_RECORD_NOT_FOUND' };

  const nowIso = new Date().toISOString();
  if (!params.received) {
    // Disagreement marks payment as disputed for support investigation
    record.status = 'disputed';
    record.updatedAt = nowIso;
    return { ok: true as const, payment: record };
  }

  const amount = params.confirmedAmountPaise ?? record.reportedAmountPaise ?? record.expectedAmountPaise;
  if (record.reportedAmountPaise !== null && amount !== record.reportedAmountPaise) {
    record.status = 'disputed';
    record.confirmedAmountPaise = amount;
    record.updatedAt = nowIso;
    return { ok: true as const, payment: record };
  }

  record.status = 'professional_confirmed_received';
  record.confirmedAmountPaise = amount;
  record.confirmedBy = params.professionalId;
  record.confirmedAt = nowIso;
  record.updatedAt = nowIso;

  return { ok: true as const, payment: record };
}
