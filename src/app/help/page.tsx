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
      <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[var(--lt-ink)]">
        {t(lang, 'helpTitle')}
      </h1>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="lt-card p-6 space-y-2.5 text-sm text-[var(--lt-ink-secondary)]">
          <h2 className="font-medium text-base text-[var(--lt-ink)]">
            {lang === 'hi' ? 'सहायता समय और शिकायत अधिकारी' : 'Support Hours & Grievance Officer'}
          </h2>
          <p>{lang === 'hi' ? 'सहायता समय: सुबह 8:00 – रात 8:00 (प्रतिदिन)' : 'Staffed support hours: 8:00 AM – 8:00 PM IST (daily).'}</p>
          <p>{lang === 'hi' ? 'ईमेल: grievance@nexdo.in' : 'Grievance contact: grievance@nexdo.in'}</p>
          <p>
            {lang === 'hi'
              ? 'शिकायत प्राप्ति सूचना 48 घंटे में और समाधान 1 महीने के भीतर।'
              : 'Acknowledgement within 48 hours, resolution within 1 month.'}
          </p>
        </div>

        <div className="lt-card-muted p-6 space-y-2.5 text-sm text-[var(--lt-ink-secondary)]">
          <h2 className="font-medium text-base text-[var(--lt-ink)]">
            {lang === 'hi' ? 'रद्दीकरण और 7-दिन कार्य नीति' : 'Rework & Cancellation Policy'}
          </h2>
          <p>{lang === 'hi' ? 'कारीगर के निकलने से पहले रद्दीकरण मुफ़्त है।' : 'Free cancellation before worker dispatch.'}</p>
          <p>{lang === 'hi' ? 'योग्य मरम्मत पर 7-दिन की कार्य सहायता खिड़की।' : '7-day workmanship issue window for eligible repairs.'}</p>
        </div>
      </div>

      <div className="lt-card p-6 space-y-3">
        <h2 className="font-medium text-lg text-[var(--lt-ink)]">
          {lang === 'hi' ? 'आपके सहायता केस' : 'Your Support Cases'}
        </h2>
        {cases.length === 0 ? (
          <p className="text-sm text-[var(--lt-ink-muted)]">{lang === 'hi' ? 'कोई खुला केस नहीं है।' : 'No open support cases.'}</p>
        ) : (
          <div className="space-y-3">
            {cases.map((c) => (
              <div key={c.id} className="border-t border-[var(--lt-border)] pt-3.5 first:border-t-0 first:pt-0 flex justify-between items-center gap-4">
                <div>
                  <div className="font-medium text-sm text-[var(--lt-ink)]">{c.summary}</div>
                  <div className="text-xs text-[var(--lt-ink-muted)] lt-tabular">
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
