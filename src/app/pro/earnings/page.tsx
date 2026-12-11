import { getStore } from '@/lib/store';
import { getCurrentLanguage, getCurrentUser } from '@/lib/session';
import { formatInrFromPaise, formatPaymentStatus } from '@/lib/i18n';
import { StatusBadge } from '@/components/AppShell';
import { RequireAuthCard } from '@/components/RequireAuthCard';

export default async function ProEarningsPage() {
  const [user, lang] = await Promise.all([getCurrentUser(), getCurrentLanguage()]);
  if (!user || !user.roles.includes('professional')) return <RequireAuthCard role="professional" lang={lang} />;
  const store = getStore();
  const proId = user.id;
  const myBookings = Array.from(store.bookings.values()).filter((b) => b.professionalId === proId);
  const myPayments = Array.from(store.paymentRecords.values()).filter((p) =>
    myBookings.some((b) => b.id === p.bookingId)
  );

  const confirmedTotal = myPayments
    .filter((p) => p.status === 'professional_confirmed_received')
    .reduce((sum, p) => sum + (p.confirmedAmountPaise ?? 0), 0);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[var(--lt-ink)]">
          {lang === 'hi' ? 'कमाई का विवरण' : 'Recorded Service Income'}
        </h1>
        <p className="text-sm text-[var(--lt-ink-muted)]">
          {lang === 'hi'
            ? 'ग्राहकों से सीधे मिले नकद/UPI भुगतान का रिकॉर्ड (यह प्लेटफॉर्म वॉलेट नहीं है)।'
            : 'Record of direct Cash/UPI payments from customers. Not a platform wallet balance.'}
        </p>
      </div>

      <div className="lt-card-dark p-6 sm:p-8">
        <div className="text-xs text-[var(--lt-card-contrast-muted)]">
          {lang === 'hi' ? 'पुष्ट की गई नकद/UPI कमाई' : 'Confirmed Cash/UPI Received'}
        </div>
        <div className="text-3xl sm:text-4xl font-medium tracking-[-0.02em] mt-2 lt-tabular text-[var(--lt-card-contrast-fg)]">
          {formatInrFromPaise(confirmedTotal)}
        </div>
      </div>

      <div className="lt-card p-6 space-y-3">
        <h2 className="font-medium text-lg text-[var(--lt-ink)]">{lang === 'hi' ? 'भुगतान सूची' : 'Payment Records'}</h2>
        {myPayments.length === 0 ? (
          <p className="text-sm text-[var(--lt-ink-muted)]">{lang === 'hi' ? 'अभी कोई भुगतान रिकॉर्ड नहीं है।' : 'No payment records yet.'}</p>
        ) : (
          myPayments.map((p) => (
            <div key={p.id} className="flex flex-wrap justify-between items-center gap-3 border-t border-[var(--lt-border)] pt-3.5 first:border-t-0 first:pt-0 text-sm">
              <span className="text-[var(--lt-ink-secondary)] lt-tabular">
                {p.bookingId} •{' '}
                {p.method
                  ? p.method === 'upi_direct'
                    ? lang === 'hi'
                      ? 'सीधा UPI'
                      : 'Direct UPI'
                    : lang === 'hi'
                      ? 'नकद'
                      : 'Cash'
                  : lang === 'hi'
                    ? 'लंबित'
                    : 'Pending'}
              </span>
              <div className="flex items-center gap-2.5">
                <strong className="font-medium text-[var(--lt-ink)] lt-tabular">
                  {formatInrFromPaise(p.confirmedAmountPaise ?? p.reportedAmountPaise ?? p.expectedAmountPaise)}
                </strong>
                <StatusBadge label={formatPaymentStatus(lang, p.status)} tone={p.status === 'professional_confirmed_received' ? 'success' : 'warn'} />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
