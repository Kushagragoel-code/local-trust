import { getStore } from '@/lib/store';
import { getCurrentLanguage } from '@/lib/session';
import { formatBookingStatus, formatIstDateTime } from '@/lib/i18n';
import { StatusBadge } from '@/components/AppShell';

export default async function AdminBookingsPage() {
  const lang = await getCurrentLanguage();
  const store = getStore();
  const bookings = Array.from(store.bookings.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">
        {lang === 'hi' ? 'बुकिंग निगरानी' : 'Bookings Supervision'}
      </h1>
      {bookings.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
          {lang === 'hi' ? 'अभी कोई बुकिंग नहीं है।' : 'No bookings recorded yet.'}
        </div>
      ) : (
        <div className="grid gap-3">
          {bookings.map((bk) => (
            <div key={bk.id} className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap justify-between gap-3 text-sm">
              <div>
                <div className="font-bold">{bk.id} — {bk.jobDescription}</div>
                <div className="text-xs text-slate-600">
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
