import { randomUUID } from 'node:crypto';
import { getStore } from '@/lib/store';
import { requireActiveUser } from '@/modules/auth/service';

export function createReview(params: {
  bookingId: string;
  customerId: string;
  rating: number;
  comment: string;
}) {
  const auth = requireActiveUser(params.customerId);
  if (!auth.ok) return auth;
  const store = getStore();
  const booking = store.bookings.get(params.bookingId);
  if (!booking) return { ok: false as const, error: 'BOOKING_NOT_FOUND' };
  if (booking.customerId !== params.customerId) return { ok: false as const, error: 'FORBIDDEN' };
  if (booking.status !== 'completed') {
    return { ok: false as const, error: 'REVIEW_REQUIRES_COMPLETED_BOOKING' };
  }

  const alreadyReviewed = Array.from(store.reviews.values()).some((r) => r.bookingId === booking.id);
  if (alreadyReviewed) {
    return { ok: false as const, error: 'DUPLICATE_REVIEW' };
  }

  const review = {
    id: `rev-${randomUUID().slice(0, 8)}`,
    bookingId: booking.id,
    customerId: params.customerId,
    professionalId: booking.professionalId,
    rating: params.rating,
    comment: params.comment,
    createdAt: new Date().toISOString(),
  };
  store.reviews.set(review.id, review);

  const pro = store.professionals.get(booking.professionalId);
  if (pro) {
    const total = pro.ratingAvg * pro.ratingCount + params.rating;
    pro.ratingCount += 1;
    pro.ratingAvg = Number((total / pro.ratingCount).toFixed(2));
  }

  return { ok: true as const, review };
}
