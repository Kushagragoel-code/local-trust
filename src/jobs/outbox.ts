import { getStore } from '@/lib/store';
import { smsAdapter } from '@/lib/providers/adapters';

const MAX_RETRIES = 3;

export async function processOutboxBatch(nowMs = Date.now()) {
  const store = getStore();
  let processed = 0;
  let failed = 0;

  for (const event of store.outboxEvents.values()) {
    if (event.status !== 'pending') continue;
    if (new Date(event.nextAttemptAt).getTime() > nowMs) continue;

    event.status = 'processing';
    event.attemptCount += 1;

    try {
      await smsAdapter.sendTransactionalSms(
        '+919845000001',
        `LocalTrust update: ${event.eventType}`,
        event.idempotencyKey
      );
      event.status = 'completed';
      processed += 1;
    } catch (err) {
      event.lastError = err instanceof Error ? err.message : 'UNKNOWN_ERROR';
      if (event.attemptCount >= MAX_RETRIES) {
        event.status = 'failed';
        failed += 1;
      } else {
        event.status = 'pending';
        event.nextAttemptAt = new Date(nowMs + event.attemptCount * 30_000).toISOString();
      }
    }
  }

  return { processed, failed };
}

export function expireOverdueBookingRequests(nowMs = Date.now()): number {
  const store = getStore();
  let expiredCount = 0;
  for (const booking of store.bookings.values()) {
    if (booking.status === 'requested' && nowMs > new Date(booking.requestExpiresAt).getTime()) {
      booking.status = 'expired';
      booking.updatedAt = new Date(nowMs).toISOString();
      expiredCount += 1;
    }
  }
  return expiredCount;
}
