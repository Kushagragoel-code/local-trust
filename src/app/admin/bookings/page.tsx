import { getStore } from '@/lib/store';
import { getCurrentLanguage } from '@/lib/session';
import { formatBookingStatus, formatIstDateTime } from '@/lib/i18n';
import { StatusBadge } from '@/components/AppShell';

export default async function AdminBookingsPage() {
  const lang = await getCurrentLanguage();
  const store = getStore();
  const bookings = Array.from(store.bookings.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[var(--lt-ink)]">
        {lang === 'hi' ? 'बुकिंग निगरानी' : 'Bookings Supervision'}
      </h1>
      {bookings.length === 0 ? (
        <div className="lt-card p-6 text-sm text-[var(--lt-ink-muted)]">
          {lang === 'hi' ? 'अभी कोई बुकिंग नहीं है।' : 'No bookings recorded yet.'}
        </div>
      ) : (
        <div className="grid gap-3.5">
          {bookings.map((bk) => (
            <div key={bk.id} className="lt-card p-5 flex flex-wrap items-center justify-between gap-3 text-sm">
              <div className="space-y-1">
                <div className="font-medium text-[var(--lt-ink)]">{bk.id} — {bk.jobDescription}</div>
                <div className="text-xs text-[var(--lt-ink-muted)] lt-tabular">
                  {lang === 'hi' ? 'ग्राहक' : 'Customer'}: {bk.customerId} •{' '}
                  {lang === 'hi' ? 'कारीगर' : 'Pro'}: {bk.professionalId} •{' '}
                  {lang === 'hi' ? 'समय' : 'Slot'}: {formatIstDateTime(bk.scheduledStart)}
                </div>
              </div>
              <StatusBadge
                label={formatBookingStatus(lang, bk.status)}
                tone={bk.status === 'completed' ? 'success' : 'warn'}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
