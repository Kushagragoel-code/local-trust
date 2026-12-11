import Link from 'next/link';
import { getStore } from '@/lib/store';
import { getCurrentLanguage, getCurrentUser } from '@/lib/session';
import { formatBookingStatus, formatInrFromPaise, formatIstDateTime, formatPaymentStatus, formatQuoteStatus, t } from '@/lib/i18n';
import { StatusBadge } from '@/components/AppShell';
import { CustomerBookingActions } from '@/components/CustomerBookingActions';
import { RequireAuthCard } from '@/components/RequireAuthCard';

export default async function CustomerBookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [user, lang] = await Promise.all([getCurrentUser(), getCurrentLanguage()]);
  if (!user) return <RequireAuthCard role="customer" lang={lang} />;
  const store = getStore();
  const booking = store.bookings.get(id);

  if (!booking || (booking.customerId !== user.id && !user.roles.includes('super_admin'))) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2">
        <h1 className="text-xl font-bold">
          {lang === 'hi' ? 'बुकिंग नहीं मिली या अनुमति नहीं है' : 'Booking not found or access denied'}
        </h1>
        <Link href="/bookings" className="text-teal-700 font-semibold text-sm">
          {t(lang, 'backToBookings')}
        </Link>
      </div>
    );
  }

  const pro = store.professionals.get(booking.professionalId);
  const proUser = store.users.get(booking.professionalId);
  const svc = store.services.get(booking.serviceId);
  const events = store.bookingEvents.filter((e) => e.bookingId === booking.id);
  const quotes = Array.from(store.quotes.values())
    .filter((q) => q.bookingId === booking.id)
    .sort((a, b) => b.versionNumber - a.versionNumber);
  const approvedQuote = quotes.find((q) => q.status === 'approved');
  const payment = Array.from(store.paymentRecords.values()).find((p) => p.bookingId === booking.id);
  const hasReview = Array.from(store.reviews.values()).some((r) => r.bookingId === booking.id);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-slate-900">
            {(lang === 'hi' ? svc?.nameHi : svc?.nameEn) ?? booking.serviceId}
          </h1>
          <StatusBadge
            label={formatBookingStatus(lang, booking.status)}
            tone={booking.status === 'completed' ? 'success' : 'warn'}
          />
        </div>
        <p className="text-sm text-slate-700">{booking.jobDescription}</p>
        <div className="grid gap-2 sm:grid-cols-2 text-sm text-slate-600 pt-2 border-t border-slate-100">
          <div>{lang === 'hi' ? 'कारीगर' : 'Professional'}: <strong className="text-slate-900">{pro?.displayName}</strong></div>
          <div>{lang === 'hi' ? 'समय' : 'Slot'}: <strong className="text-slate-900">{formatIstDateTime(booking.scheduledStart)}</strong></div>
          <div>{lang === 'hi' ? 'पता' : 'Address'}: <strong className="text-slate-900">{booking.exactAddressSnapshot}</strong></div>
          <div>{t(lang, 'visitFee')}: <strong className="text-slate-900">{formatInrFromPaise(booking.disclosedVisitFeePaise)}</strong></div>
        </div>
        {booking.problemVideoId && (
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <div className="text-xs font-bold text-slate-600">
              {lang === 'hi' ? 'समस्या का रिकॉर्ड किया गया वीडियो' : 'Recorded Problem Video'}
            </div>
            <video
              controls
              src={`/api/uploads/video?id=${encodeURIComponent(booking.problemVideoId)}`}
              className="w-full max-w-md max-h-64 rounded-xl bg-black"
            />
          </div>
        )}
      </div>

      {/* Parallel state summary: Booking vs Quote vs Payment */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">{t(lang, 'bookingProgress')}</div>
          <div className="font-bold mt-1">{formatBookingStatus(lang, booking.status)}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">{t(lang, 'quoteStatus')}</div>
          <div className="font-bold mt-1">
            {quotes[0]
              ? `v${quotes[0].versionNumber} • ${formatQuoteStatus(lang, quotes[0].status)} (${formatInrFromPaise(quotes[0].totalPaise)})`
              : booking.priceMode === 'fixed'
                ? t(lang, 'fixedPrice')
                : lang === 'hi'
                  ? 'अभी कोटेशन नहीं'
                  : 'No quote yet'}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">{t(lang, 'paymentStatus')}</div>
          <div className="font-bold mt-1">
            {payment ? formatPaymentStatus(lang, payment.status) : formatPaymentStatus(lang, 'not_due')}
          </div>
        </div>
      </div>

      <CustomerBookingActions
        booking={booking}
        proName={pro?.displayName ?? booking.professionalId}
        proPhone={proUser?.phoneE164 ?? undefined}
        latestQuote={quotes[0]}
        approvedQuote={approvedQuote}
        payment={payment}
        hasReview={hasReview}
        lang={lang}
      />

      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <h2 className="font-bold">{t(lang, 'timeline')}</h2>
        <ul className="space-y-2 text-sm">
          {events.map((ev) => (
            <li key={ev.id} className="flex justify-between border-b border-slate-100 pb-2 last:border-b-0">
              <span>
                <strong>{formatBookingStatus(lang, ev.toStatus)}</strong> — {ev.reason}
              </span>
              <span className="text-xs text-slate-400">{formatIstDateTime(ev.createdAt)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
