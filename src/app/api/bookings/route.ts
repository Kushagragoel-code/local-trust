import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/session';
import { findEligibleProfessionals } from '@/modules/matching/service';
import { createBookingRequest, acceptBooking, declineOrCancelBooking, markOnTheWay, issueArrivalCode, verifyArrivalCode, requestCompletion, confirmCompletion, recoverArrivalBySupport } from '@/modules/bookings/service';
import { getStore } from '@/lib/store';

const CreateBookingSchema = z.object({
  idempotencyKey: z.string().optional(),
  professionalId: z.string().min(1),
  serviceId: z.string().min(1),
  zoneId: z.string().min(1),
  bookingKind: z.enum(['same_day', 'scheduled']),
  jobDescription: z.string().min(5).max(500),
  localitySnapshot: z.string().min(2),
  exactAddressSnapshot: z.string().min(5),
  lat: z.number(),
  lng: z.number(),
  scheduledStartIso: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'INVALID_DATE'),
  problemVideoId: z.string().optional(),
});

const BookingActionSchema = z.object({
  bookingId: z.string().min(1),
  action: z.enum([
    'accept',
    'reject',
    'cancel',
    'on_the_way',
    'issue_arrival_code',
    'verify_arrival_code',
    'recover_arrival',
    'request_completion',
    'confirm_completion',
  ]),
  reason: z.string().optional(),
  code: z.string().optional(),
  summary: z.string().optional(),
});

export async function GET(req: Request) {
  const url = new URL(req.url);
  const categoryId = url.searchParams.get('categoryId') ?? 'cat-elec';
  const serviceId = url.searchParams.get('serviceId') ?? undefined;
  const zoneId = url.searchParams.get('zoneId') ?? 'zone-blr-ind';
  const bookingKind = (url.searchParams.get('bookingKind') as 'same_day' | 'scheduled') ?? 'scheduled';
  const lat = Number(url.searchParams.get('lat') ?? '12.9716');
  const lng = Number(url.searchParams.get('lng') ?? '77.6412');

  const res = findEligibleProfessionals({
    categoryId,
    serviceId,
    zoneId,
    customerPoint: { lat, lng },
    bookingKind,
  });
  return NextResponse.json(res, { status: res.ok ? 200 : 400 });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });

  const body = await req.json().catch(() => null);
  const url = new URL(req.url);

  if (url.searchParams.get('intent') === 'action') {
    const parsed = BookingActionSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
    const { bookingId, action, reason, code, summary } = parsed.data;

    let result;
    switch (action) {
      case 'accept':
        result = acceptBooking(bookingId, user.id);
        break;
      case 'reject':
      case 'cancel':
        result = declineOrCancelBooking({ bookingId, actorId: user.id, action, reason: reason ?? 'User requested' });
        break;
      case 'on_the_way':
        result = markOnTheWay(bookingId, user.id);
        break;
      case 'issue_arrival_code':
        result = issueArrivalCode(bookingId, user.id);
        break;
      case 'verify_arrival_code':
        result = verifyArrivalCode(bookingId, user.id, code ?? '');
        break;
      case 'recover_arrival':
        result = recoverArrivalBySupport(bookingId, user.id, reason ?? 'Support arrival recovery');
        break;
      case 'request_completion':
        result = requestCompletion(bookingId, user.id, summary ?? 'Job completed');
        break;
      case 'confirm_completion':
        result = confirmCompletion(bookingId, user.id);
        break;
    }

    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  }

  const parsed = CreateBookingSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT', details: parsed.error.flatten() }, { status: 400 });

  const d = parsed.data;
  const res = createBookingRequest({
    idempotencyKey: d.idempotencyKey,
    customerId: user.id,
    professionalId: d.professionalId,
    serviceId: d.serviceId,
    zoneId: d.zoneId,
    bookingKind: d.bookingKind,
    jobDescription: d.jobDescription,
    localitySnapshot: d.localitySnapshot,
    exactAddressSnapshot: d.exactAddressSnapshot,
    servicePoint: { lat: d.lat, lng: d.lng },
    scheduledStartIso: d.scheduledStartIso,
    problemVideoId: d.problemVideoId,
  });

  if (res.ok) {
    // Also ensure zone exists
    void getStore().zones.get(d.zoneId);
  }

  return NextResponse.json(res, { status: res.ok ? 201 : 400 });
}
