import { getStore } from '@/lib/store';
import { formatIstDateTime } from '@/lib/i18n';
import { StatusBadge } from '@/components/AppShell';

export default function AdminBookingsPage() {
  const store = getStore();
  const bookings = Array.from(store.bookings.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Bookings Supervision</h1>
      <div className="grid gap-3">
        {bookings.map((bk) => (
          <div key={bk.id} className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap justify-between gap-3 text-sm">
            <div>
              <div className="font-bold">{bk.id} — {bk.jobDescription}</div>
              <div className="text-xs text-slate-500">
                Customer: {bk.customerId} • Pro: {bk.professionalId} • Slot: {formatIstDateTime(bk.scheduledStart)}
              </div>
            </div>
            <StatusBadge label={bk.status.replaceAll('_', ' ')} tone={bk.status === 'completed' ? 'success' : 'warn'} />
          </div>
        ))}
      </div>
    </div>
  );
}
