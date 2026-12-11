import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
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
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[var(--lt-ink)]">
        {t(lang, 'yourBookings')}
      </h1>
      {bookings.length === 0 ? (
        <div className="lt-card p-7 space-y-3">
          <p className="text-[var(--lt-ink-muted)]">{t(lang, 'noBookings')}</p>
          <Link href="/" className="lt-btn-primary px-5 py-2.5 text-sm">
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
                className="group lt-card rounded-[20px] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 hover:border-[var(--lt-border-strong)] transition-colors duration-150"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-medium text-base text-[var(--lt-ink)]">
                      {(lang === 'hi' ? svc?.nameHi : svc?.nameEn) ?? bk.serviceId}
                    </span>
                    <StatusBadge label={label} tone={tone} />
                  </div>
                  <p className="text-sm text-[var(--lt-ink-muted)] lt-tabular">
                    {lang === 'hi' ? 'कारीगर' : 'Professional'}: {pro?.displayName ?? bk.professionalId} •{' '}
                    {formatIstDateTime(bk.scheduledStart)}
                  </p>
                </div>
                <span className="inline-flex items-center gap-2 text-sm font-medium text-[var(--lt-ink)]">
                  <span>{t(lang, 'manageVisit')}</span>
                  <span className="w-8 h-8 rounded-full bg-[var(--lt-surface-muted)] text-[var(--lt-ink)] group-hover:bg-[var(--lt-accent)] group-hover:text-[var(--lt-accent-fg)] inline-flex items-center justify-center transition-colors">
                    <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
