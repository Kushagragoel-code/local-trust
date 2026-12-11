import Link from 'next/link';
import { getStore } from '@/lib/store';
import { getCurrentLanguage, getCurrentUser } from '@/lib/session';
import { formatBookingStatus, formatIstDateTime, t } from '@/lib/i18n';
import { StatusBadge } from '@/components/AppShell';
import { RequireAuthCard } from '@/components/RequireAuthCard';

export default async function CustomerBookingsPage() {
  const [user, lang] = await Promise.all([getCurrentUser(), getCurrentLanguage()]);
  if (!user) return <RequireAuthCard role="customer" lang={lang} />;
  const store = getStore();
  const bookings = Array.from(store.bookings.values())
    .filter((b) => b.customerId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-slate-900">{t(lang, 'yourBookings')}</h1>
      {bookings.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2">
          <p className="text-slate-600">{t(lang, 'noBookings')}</p>
          <Link href="/" className="text-teal-700 font-semibold text-sm">
            {t(lang, 'browseServices')}
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {bookings.map((bk) => {
            const pro = store.professionals.get(bk.professionalId);
            const svc = store.services.get(bk.serviceId);
            const label = formatBookingStatus(lang, bk.status);
            const tone =
              bk.status === 'completed'
                ? 'success'
                : ['awaiting_quote_approval', 'completion_pending'].includes(bk.status)
                  ? 'warn'
                  : ['cancelled', 'rejected', 'expired'].includes(bk.status)
                    ? 'danger'
                    : 'neutral';
            return (
              <Link
                key={bk.id}
                href={`/bookings/${bk.id}`}
                className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4 hover:border-teal-500 transition"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">
                      {(lang === 'hi' ? svc?.nameHi : svc?.nameEn) ?? bk.serviceId}
                    </span>
                    <StatusBadge label={label} tone={tone} />
                  </div>
                  <p className="text-sm text-slate-600">
                    {lang === 'hi' ? 'कारीगर' : 'Professional'}: {pro?.displayName ?? bk.professionalId} •{' '}
                    {formatIstDateTime(bk.scheduledStart)}
                  </p>
                </div>
                <span className="text-sm font-semibold text-teal-700">{t(lang, 'manageVisit')} &rarr;</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
