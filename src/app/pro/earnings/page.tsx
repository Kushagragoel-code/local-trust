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
      <div>
        <h1 className="text-2xl font-bold">{lang === 'hi' ? 'कमाई का विवरण' : 'Recorded Service Income'}</h1>
        <p className="text-sm text-slate-600">
          {lang === 'hi'
            ? 'ग्राहकों से सीधे मिले नकद/UPI भुगतान का रिकॉर्ड (यह प्लेटफॉर्म वॉलेट नहीं है)।'
            : 'Record of direct Cash/UPI payments from customers. Not a platform wallet balance.'}
        </p>
      </div>

      <div className="rounded-2xl bg-gradient-to-r from-teal-800 to-emerald-800 text-white p-6 shadow-sm">
        <div className="text-xs text-teal-100">
          {lang === 'hi' ? 'पुष्ट की गई नकद/UPI कमाई' : 'Confirmed Cash/UPI Received'}
        </div>
        <div className="text-3xl font-bold mt-1">{formatInrFromPaise(confirmedTotal)}</div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <h2 className="font-bold">{lang === 'hi' ? 'भुगतान सूची' : 'Payment Records'}</h2>
        {myPayments.length === 0 ? (
          <p className="text-sm text-slate-500">{lang === 'hi' ? 'अभी कोई भुगतान रिकॉर्ड नहीं है।' : 'No payment records yet.'}</p>
        ) : (
          myPayments.map((p) => (
            <div key={p.id} className="flex justify-between items-center border-t border-slate-100 pt-3 first:border-t-0 text-sm">
              <span>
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
              <div className="flex items-center gap-2">
                <strong>{formatInrFromPaise(p.confirmedAmountPaise ?? p.reportedAmountPaise ?? p.expectedAmountPaise)}</strong>
                <StatusBadge label={formatPaymentStatus(lang, p.status)} tone={p.status === 'professional_confirmed_received' ? 'success' : 'warn'} />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
