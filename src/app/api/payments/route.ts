import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/session';
import { confirmWorkerPaymentReceipt, reportCustomerPayment } from '@/modules/payments/service';
import { createReview } from '@/modules/reviews/service';
import { syncPaymentToSupabase, syncReviewToSupabase } from '@/lib/supabase/sync';

const ReportPaymentSchema = z.object({
  intent: z.literal('report'),
  bookingId: z.string().min(1),
  method: z.enum(['cash', 'upi_direct']),
  amountPaise: z.number().int().min(0),
  transactionRef: z.string().optional(),
});

const ConfirmPaymentSchema = z.object({
  intent: z.literal('confirm'),
  bookingId: z.string().min(1),
  received: z.boolean(),
  confirmedAmountPaise: z.number().int().min(0).optional(),
});

const ReviewSchema = z.object({
  intent: z.literal('review'),
  bookingId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(3).max(500),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });

  const body = await req.json().catch(() => null);

  if (body?.intent === 'report') {
    const parsed = ReportPaymentSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
    const res = reportCustomerPayment({
      bookingId: parsed.data.bookingId,
      customerId: user.id,
      method: parsed.data.method,
      amountPaise: parsed.data.amountPaise,
      transactionRef: parsed.data.transactionRef,
    });
    if (res.ok) await syncPaymentToSupabase(res.payment);
    return NextResponse.json(res, { status: res.ok ? 200 : 400 });
  }

  if (body?.intent === 'confirm') {
    const parsed = ConfirmPaymentSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
    const res = confirmWorkerPaymentReceipt({
      bookingId: parsed.data.bookingId,
      professionalId: user.id,
      received: parsed.data.received,
      confirmedAmountPaise: parsed.data.confirmedAmountPaise,
    });
    if (res.ok) await syncPaymentToSupabase(res.payment);
    return NextResponse.json(res, { status: res.ok ? 200 : 400 });
  }

  if (body?.intent === 'review') {
    const parsed = ReviewSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
    const res = createReview({
      bookingId: parsed.data.bookingId,
      customerId: user.id,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
    });
    if (res.ok) await syncReviewToSupabase(res.review);
    return NextResponse.json(res, { status: res.ok ? 201 : 400 });
  }

  return NextResponse.json({ error: 'UNKNOWN_INTENT' }, { status: 400 });
}
