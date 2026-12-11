import { randomUUID } from 'node:crypto';
import { getStore } from '@/lib/store';
import { requireActiveUser } from '@/modules/auth/service';
import type { Quote, QuoteLineItem } from '@/modules/types';

export function submitQuoteVersion(params: {
  bookingId: string;
  professionalId: string;
  scopeDescription: string;
  items: Array<Omit<QuoteLineItem, 'id' | 'lineTotalPaise'>>;
  differenceExplanation?: string;
  nowMs?: number;
}) {
  const auth = requireActiveUser(params.professionalId);
  if (!auth.ok) return auth;
  const store = getStore();
  const booking = store.bookings.get(params.bookingId);
  if (!booking) return { ok: false as const, error: 'BOOKING_NOT_FOUND' };
  if (booking.professionalId !== params.professionalId) return { ok: false as const, error: 'FORBIDDEN' };
  if (booking.priceMode === 'fixed') {
    return { ok: false as const, error: 'QUOTE_NOT_REQUIRED_FOR_FIXED_PRICE' };
  }
  if (!['arrived', 'awaiting_quote_approval', 'in_progress'].includes(booking.status)) {
    return { ok: false as const, error: 'INVALID_BOOKING_STATE_FOR_QUOTE' };
  }

  const existingQuotes = Array.from(store.quotes.values()).filter((q) => q.bookingId === booking.id);
  const nextVersion = existingQuotes.length + 1;

  // Supersede any prior sent/draft quotes so old versions cannot be approved
  for (const q of existingQuotes) {
    if (q.status === 'sent' || q.status === 'draft') {
      q.status = 'superseded';
    }
  }

  const computedItems: QuoteLineItem[] = params.items.map((item) => ({
    ...item,
    id: randomUUID(),
    lineTotalPaise: item.quantity * item.unitPricePaise,
  }));

  const labourPaise = computedItems.filter((i) => i.itemType === 'labour').reduce((s, i) => s + i.lineTotalPaise, 0);
  const materialsPaise = computedItems.filter((i) => i.itemType === 'material').reduce((s, i) => s + i.lineTotalPaise, 0);
  const travelPaise = computedItems.filter((i) => i.itemType === 'travel').reduce((s, i) => s + i.lineTotalPaise, 0);
  const taxPaise = computedItems.filter((i) => i.itemType === 'tax').reduce((s, i) => s + i.lineTotalPaise, 0);
  const visitFeeCreditPaise = booking.visitFeeCredited ? booking.disclosedVisitFeePaise : 0;

  const totalPaise = Math.max(0, labourPaise + materialsPaise + travelPaise + taxPaise - visitFeeCreditPaise);
  const nowMs = params.nowMs ?? Date.now();

  const quote: Quote = {
    id: `qt-${randomUUID().slice(0, 8)}`,
    bookingId: booking.id,
    versionNumber: nextVersion,
    createdBy: params.professionalId,
    status: 'sent',
    scopeDescription: params.scopeDescription,
    items: computedItems,
    labourPaise,
    materialsPaise,
    travelPaise,
    taxPaise,
    visitFeeCreditPaise,
    totalPaise,
    differenceExplanation: params.differenceExplanation,
    validUntil: new Date(nowMs + 12 * 3600_000).toISOString(),
    createdAt: new Date(nowMs).toISOString(),
  };

  store.quotes.set(quote.id, quote);
  booking.status = 'awaiting_quote_approval';
  booking.updatedAt = new Date(nowMs).toISOString();

  return { ok: true as const, quote };
}

export function decideQuoteVersion(params: {
  quoteId: string;
  customerId: string;
  decision: 'approved' | 'rejected';
  nowMs?: number;
}) {
  const auth = requireActiveUser(params.customerId);
  if (!auth.ok) return auth;
  const store = getStore();
  const quote = store.quotes.get(params.quoteId);
  if (!quote) return { ok: false as const, error: 'QUOTE_NOT_FOUND' };

  const booking = store.bookings.get(quote.bookingId);
  if (!booking) return { ok: false as const, error: 'BOOKING_NOT_FOUND' };
  if (booking.customerId !== params.customerId) return { ok: false as const, error: 'FORBIDDEN' };

  // Hard invariant: old or superseded quote versions cannot be approved
  if (quote.status === 'superseded') {
    const latest = Array.from(store.quotes.values())
      .filter((q) => q.bookingId === booking.id)
      .sort((a, b) => b.versionNumber - a.versionNumber)[0];
    return { ok: false as const, error: 'STALE_QUOTE_VERSION', latestQuote: latest };
  }
  if (quote.status !== 'sent') {
    return { ok: false as const, error: 'QUOTE_NOT_ACTIONABLE' };
  }

  const nowMs = params.nowMs ?? Date.now();
  if (nowMs > new Date(quote.validUntil).getTime()) {
    quote.status = 'expired';
    return { ok: false as const, error: 'QUOTE_EXPIRED' };
  }

  quote.status = params.decision;
  const nowIso = new Date(nowMs).toISOString();
  if (params.decision === 'approved') {
    booking.status = 'in_progress';
  } else {
    const prevStatus = booking.status;
    booking.status = 'closed_incomplete';
    store.activeAssignments.delete(booking.id);
    store.bookingEvents.push({
      id: randomUUID(),
      bookingId: booking.id,
      actorId: params.customerId,
      actorRole: 'customer',
      fromStatus: prevStatus,
      toStatus: 'closed_incomplete',
      reason: 'Customer declined quote; inspection visit fee applies',
      createdAt: nowIso,
    });

    const existingPayment = Array.from(store.paymentRecords.values()).find((p) => p.bookingId === booking.id);
    if (!existingPayment && booking.disclosedVisitFeePaise > 0) {
      const payId = `pay-${randomUUID().slice(0, 8)}`;
      store.paymentRecords.set(payId, {
        id: payId,
        bookingId: booking.id,
        status: 'due',
        expectedAmountPaise: booking.disclosedVisitFeePaise,
        reportedAmountPaise: null,
        confirmedAmountPaise: null,
        method: null,
        transactionRef: null,
        reportedBy: null,
        confirmedBy: null,
        reportedAt: null,
        confirmedAt: null,
        updatedAt: nowIso,
      });
    }
  }
  booking.updatedAt = nowIso;

  return { ok: true as const, quote, booking };
}
