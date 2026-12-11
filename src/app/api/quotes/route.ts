import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/session';
import { decideQuoteVersion, submitQuoteVersion } from '@/modules/quotes/service';
import { syncBookingToSupabase, syncQuoteToSupabase } from '@/lib/supabase/sync';

const SubmitQuoteSchema = z.object({
  bookingId: z.string().min(1),
  scopeDescription: z.string().min(5),
  labourPaise: z.number().int().min(0),
  materialsPaise: z.number().int().min(0),
  differenceExplanation: z.string().optional(),
});

const DecideQuoteSchema = z.object({
  quoteId: z.string().min(1),
  decision: z.enum(['approved', 'rejected']),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });

  const body = await req.json().catch(() => null);
  const url = new URL(req.url);

  if (url.searchParams.get('intent') === 'decide') {
    const parsed = DecideQuoteSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
    const res = decideQuoteVersion({
      quoteId: parsed.data.quoteId,
      customerId: user.id,
      decision: parsed.data.decision,
    });
    if (res.ok) {
      await syncQuoteToSupabase(res.quote);
      await syncBookingToSupabase(res.booking);
    }
    return NextResponse.json(res, { status: res.ok ? 200 : 409 });
  }

  const parsed = SubmitQuoteSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });

  const res = submitQuoteVersion({
    bookingId: parsed.data.bookingId,
    professionalId: user.id,
    scopeDescription: parsed.data.scopeDescription,
    differenceExplanation: parsed.data.differenceExplanation,
    items: [
      { itemType: 'labour', label: 'Labour charge', quantity: 1, unitPricePaise: parsed.data.labourPaise },
      { itemType: 'material', label: 'Materials (itemised)', quantity: 1, unitPricePaise: parsed.data.materialsPaise },
    ],
  });

  if (res.ok) {
    await syncQuoteToSupabase(res.quote);
  }

  return NextResponse.json(res, { status: res.ok ? 201 : 400 });
}
