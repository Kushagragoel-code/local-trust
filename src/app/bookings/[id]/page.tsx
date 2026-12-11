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
      <div className="lt-card p-7 space-y-3">
        <h1 className="text-xl font-medium text-[var(--lt-ink)]">
          {lang === 'hi' ? 'बुकिंग नहीं मिली या अनुमति नहीं है' : 'Booking not found or access denied'}
        </h1>
        <Link href="/bookings" className="lt-btn-secondary px-5 py-2 text-sm">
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
      <div className="lt-card p-6 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[var(--lt-ink)]">
            {(lang === 'hi' ? svc?.nameHi : svc?.nameEn) ?? booking.serviceId}
          </h1>
          <StatusBadge
            label={formatBookingStatus(lang, booking.status)}
            tone={booking.status === 'completed' ? 'success' : 'warn'}
          />
        </div>
        <p className="text-sm text-[var(--lt-ink-secondary)] leading-relaxed">{booking.jobDescription}</p>
        <div className="grid gap-3 sm:grid-cols-2 text-sm text-[var(--lt-ink-muted)] pt-3 border-t border-[var(--lt-border)] lt-tabular">
          <div>{lang === 'hi' ? 'कारीगर' : 'Professional'}: <strong className="font-medium text-[var(--lt-ink)]">{pro?.displayName}</strong></div>
          <div>{lang === 'hi' ? 'समय' : 'Slot'}: <strong className="font-medium text-[var(--lt-ink)]">{formatIstDateTime(booking.scheduledStart)}</strong></div>
          <div>{lang === 'hi' ? 'पता' : 'Address'}: <strong className="font-medium text-[var(--lt-ink)]">{booking.exactAddressSnapshot}</strong></div>
          <div>{t(lang, 'visitFee')}: <strong className="font-medium text-[var(--lt-ink)]">{formatInrFromPaise(booking.disclosedVisitFeePaise)}</strong></div>
        </div>
        {booking.problemVideoId && (
          <div className="pt-3 border-t border-[var(--lt-border)] space-y-2">
            <div className="text-xs font-medium text-[var(--lt-ink-muted)]">
              {lang === 'hi' ? 'समस्या का रिकॉर्ड किया गया वीडियो' : 'Recorded Problem Video'}
            </div>
            <video
              controls
              src={`/api/uploads/video?id=${encodeURIComponent(booking.problemVideoId)}`}
              className="w-full max-w-md max-h-64 rounded-[16px] bg-black"
            />
          </div>
        )}
      </div>

      {/* Parallel state summary: Booking vs Quote vs Payment */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="lt-card p-5">
          <div className="text-xs text-[var(--lt-ink-muted)]">{t(lang, 'bookingProgress')}</div>
          <div className="font-medium text-[var(--lt-ink)] mt-1.5">{formatBookingStatus(lang, booking.status)}</div>
        </div>
        <div className="lt-card p-5">
          <div className="text-xs text-[var(--lt-ink-muted)]">{t(lang, 'quoteStatus')}</div>
          <div className="font-medium text-[var(--lt-ink)] mt-1.5 lt-tabular">
            {quotes[0]
              ? `v${quotes[0].versionNumber} • ${formatQuoteStatus(lang, quotes[0].status)} (${formatInrFromPaise(quotes[0].totalPaise)})`
              : booking.priceMode === 'fixed'
                ? t(lang, 'fixedPrice')
                : lang === 'hi'
                  ? 'अभी कोटेशन नहीं'
                  : 'No quote yet'}
          </div>
        </div>
        <div className="lt-card-dark p-5">
          <div className="text-xs text-[var(--lt-card-contrast-muted)]">{t(lang, 'paymentStatus')}</div>
          <div className="font-medium text-[var(--lt-card-contrast-fg)] mt-1.5">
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

      <section className="lt-card p-6 space-y-3">
        <h2 className="font-medium text-lg text-[var(--lt-ink)]">{t(lang, 'timeline')}</h2>
        <ul className="space-y-2.5 text-sm">
          {events.map((ev) => (
            <li key={ev.id} className="flex flex-wrap justify-between gap-2 border-b border-[var(--lt-border)] pb-2.5 last:border-b-0 last:pb-0">
              <span className="text-[var(--lt-ink-secondary)]">
                <strong className="font-medium text-[var(--lt-ink)]">{formatBookingStatus(lang, ev.toStatus)}</strong> — {ev.reason}
              </span>
              <span className="text-xs text-[var(--lt-ink-muted)] lt-tabular">{formatIstDateTime(ev.createdAt)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
