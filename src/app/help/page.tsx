import { getStore } from '@/lib/store';
import { getCurrentLanguage, getCurrentUser } from '@/lib/session';
import { StatusBadge } from '@/components/AppShell';
import { formatCaseStatus, formatIstDateTime, t } from '@/lib/i18n';

export default async function HelpPage() {
  const [lang, user] = await Promise.all([getCurrentLanguage(), getCurrentUser()]);
  const store = getStore();
  const cases = user
    ? Array.from(store.complaints.values()).filter((c) => c.openedBy === user.id)
    : [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t(lang, 'helpTitle')}</h1>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2 text-sm">
          <h2 className="font-bold text-base">
            {lang === 'hi' ? 'सहायता समय और शिकायत अधिकारी' : 'Support Hours & Grievance Officer'}
          </h2>
          <p>{lang === 'hi' ? 'सहायता समय: सुबह 8:00 – रात 8:00 (प्रतिदिन)' : 'Staffed support hours: 8:00 AM – 8:00 PM IST (daily).'}</p>
          <p>{lang === 'hi' ? 'ईमेल: grievance@localtrust.in' : 'Grievance contact: grievance@localtrust.in'}</p>
          <p>
            {lang === 'hi'
              ? 'शिकायत प्राप्ति सूचना 48 घंटे में और समाधान 1 महीने के भीतर।'
              : 'Acknowledgement within 48 hours, resolution within 1 month.'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2 text-sm">
          <h2 className="font-bold text-base">
            {lang === 'hi' ? 'रद्दीकरण और 7-दिन कार्य नीति' : 'Rework & Cancellation Policy'}
          </h2>
          <p>{lang === 'hi' ? 'कारीगर के निकलने से पहले रद्दीकरण मुफ़्त है।' : 'Free cancellation before worker dispatch.'}</p>
          <p>{lang === 'hi' ? 'योग्य मरम्मत पर 7-दिन की कार्य सहायता खिड़की।' : '7-day workmanship issue window for eligible repairs.'}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <h2 className="font-bold text-lg">{lang === 'hi' ? 'आपके सहायता केस' : 'Your Support Cases'}</h2>
        {cases.length === 0 ? (
          <p className="text-sm text-slate-500">{lang === 'hi' ? 'कोई खुला केस नहीं है।' : 'No open support cases.'}</p>
        ) : (
          <div className="space-y-3">
            {cases.map((c) => (
              <div key={c.id} className="border-t border-slate-100 pt-3 first:border-t-0 flex justify-between gap-4">
                <div>
                  <div className="font-semibold text-sm">{c.summary}</div>
                  <div className="text-xs text-slate-500">
                    {c.bookingId} • {formatIstDateTime(c.acknowledgeDueAt)}
                  </div>
                </div>
                <StatusBadge label={formatCaseStatus(lang, c.status)} tone={c.status === 'resolved' ? 'success' : 'warn'} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
