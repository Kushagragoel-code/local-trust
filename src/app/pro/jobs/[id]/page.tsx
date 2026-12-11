import Link from 'next/link';
import { getStore } from '@/lib/store';
import { getCurrentLanguage, getCurrentUser } from '@/lib/session';
import { formatBookingStatus, formatInrFromPaise, formatIstDateTime, t } from '@/lib/i18n';
import { StatusBadge } from '@/components/AppShell';
import { ProJobActions } from '@/components/ProActions';
import { RequireAuthCard } from '@/components/RequireAuthCard';

export default async function ProJobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [user, lang] = await Promise.all([getCurrentUser(), getCurrentLanguage()]);
  if (!user) return <RequireAuthCard role="professional" lang={lang} />;
  const store = getStore();
  const booking = store.bookings.get(id);

  if (!booking || (booking.professionalId !== user.id && !user.roles.includes('super_admin'))) {
    return (
      <div className="lt-card p-7 space-y-3">
        <h1 className="text-xl font-medium text-[var(--lt-ink)]">{lang === 'hi' ? 'काम नहीं मिला' : 'Job not found or forbidden'}</h1>
        <Link href="/pro" className="lt-btn-secondary px-5 py-2 text-sm">
          {lang === 'hi' ? 'वापस जाएं' : 'Back to Today'}
        </Link>
      </div>
    );
  }

  const svc = store.services.get(booking.serviceId);
  const customerUser = store.users.get(booking.customerId);
  const payment = Array.from(store.paymentRecords.values()).find((p) => p.bookingId === booking.id);
  const latestQuote = Array.from(store.quotes.values())
    .filter((q) => q.bookingId === booking.id)
    .sort((a, b) => b.versionNumber - a.versionNumber)[0];
  const addressDisplay =
    booking.status === 'requested'
      ? `${booking.localitySnapshot} (${lang === 'hi' ? 'स्वीकार करने के बाद पूरा पता दिखेगा' : 'exact address revealed after acceptance'})`
      : booking.exactAddressSnapshot;

  return (
    <div className="space-y-6">
      <div className="lt-card p-6 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[var(--lt-ink)]">
            {(lang === 'hi' ? svc?.nameHi : svc?.nameEn) ?? booking.serviceId}
          </h1>
          <StatusBadge label={formatBookingStatus(lang, booking.status)} tone={booking.status === 'completed' ? 'success' : 'warn'} />
        </div>
        <p className="text-sm text-[var(--lt-ink-secondary)] leading-relaxed">{booking.jobDescription}</p>
        <div className="grid gap-3 sm:grid-cols-2 text-sm text-[var(--lt-ink-muted)] pt-3 border-t border-[var(--lt-border)] lt-tabular">
          <div>{lang === 'hi' ? 'पता' : 'Location'}: <strong className="font-medium text-[var(--lt-ink)]">{addressDisplay}</strong></div>
          <div>{lang === 'hi' ? 'समय' : 'Slot'}: <strong className="font-medium text-[var(--lt-ink)]">{formatIstDateTime(booking.scheduledStart)}</strong></div>
          <div>{t(lang, 'visitFee')}: <strong className="font-medium text-[var(--lt-ink)]">{formatInrFromPaise(booking.disclosedVisitFeePaise)}</strong></div>
          <div>{lang === 'hi' ? 'अनुरोध समाप्ति' : 'Expires'}: <strong className="font-medium text-[var(--lt-ink)]">{formatIstDateTime(booking.requestExpiresAt)}</strong></div>
        </div>
        {booking.problemVideoId && (
          <div className="pt-3 border-t border-[var(--lt-border)] space-y-2">
            <div className="text-xs font-medium text-[var(--lt-ink-muted)]">
              {lang === 'hi' ? 'ग्राहक द्वारा भेजा गया समस्या वीडियो' : 'Customer Problem Video'}
            </div>
            <video
              controls
              src={`/api/uploads/video?id=${encodeURIComponent(booking.problemVideoId)}`}
              className="w-full max-w-md max-h-64 rounded-[16px] bg-black"
            />
          </div>
        )}
      </div>

      <ProJobActions
        booking={booking}
        customerPhone={customerUser?.phoneE164 ?? undefined}
        payment={payment}
        latestQuote={latestQuote}
        lang={lang}
      />
    </div>
  );
}
