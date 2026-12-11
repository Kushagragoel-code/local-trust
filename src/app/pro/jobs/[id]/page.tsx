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
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2">
        <h1 className="text-xl font-bold">{lang === 'hi' ? 'काम नहीं मिला' : 'Job not found or forbidden'}</h1>
        <Link href="/pro" className="text-teal-700 font-semibold text-sm">
          {lang === 'hi' ? 'वापस जाएं' : 'Back to Today'}
        </Link>
      </div>
    );
  }

  const svc = store.services.get(booking.serviceId);
  const customerUser = store.users.get(booking.customerId);
  const payment = Array.from(store.paymentRecords.values()).find((p) => p.bookingId === booking.id);
  const addressDisplay =
    booking.status === 'requested'
      ? `${booking.localitySnapshot} (${lang === 'hi' ? 'स्वीकार करने के बाद पूरा पता दिखेगा' : 'exact address revealed after acceptance'})`
      : booking.exactAddressSnapshot;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-bold">{(lang === 'hi' ? svc?.nameHi : svc?.nameEn) ?? booking.serviceId}</h1>
          <StatusBadge label={formatBookingStatus(lang, booking.status)} tone={booking.status === 'completed' ? 'success' : 'warn'} />
        </div>
        <p className="text-slate-700">{booking.jobDescription}</p>
        <div className="grid gap-2 sm:grid-cols-2 text-sm text-slate-600 pt-3 border-t border-slate-100">
          <div>{lang === 'hi' ? 'पता' : 'Location'}: <strong className="text-slate-900">{addressDisplay}</strong></div>
          <div>{lang === 'hi' ? 'समय' : 'Slot'}: <strong className="text-slate-900">{formatIstDateTime(booking.scheduledStart)}</strong></div>
          <div>{t(lang, 'visitFee')}: <strong className="text-slate-900">{formatInrFromPaise(booking.disclosedVisitFeePaise)}</strong></div>
          <div>{lang === 'hi' ? 'अनुरोध समाप्ति' : 'Expires'}: <strong className="text-slate-900">{formatIstDateTime(booking.requestExpiresAt)}</strong></div>
        </div>
        {booking.problemVideoId && (
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <div className="text-xs font-bold text-slate-600">
              {lang === 'hi' ? 'ग्राहक द्वारा भेजा गया समस्या वीडियो' : 'Customer Problem Video'}
            </div>
            <video
              controls
              src={`/api/uploads/video?id=${encodeURIComponent(booking.problemVideoId)}`}
              className="w-full max-w-md max-h-64 rounded-xl bg-black"
            />
          </div>
        )}
      </div>

      <ProJobActions
        booking={booking}
        customerPhone={customerUser?.phoneE164 ?? undefined}
        payment={payment}
        lang={lang}
      />
    </div>
  );
}
