import { getStore } from '@/lib/store';
import { getCurrentLanguage, getCurrentUser } from '@/lib/session';
import { formatProfileStatus } from '@/lib/i18n';
import { StatusBadge } from '@/components/AppShell';
import { VerificationDecisionButtons } from '@/components/AdminActions';

export default async function AdminVerificationsPage() {
  const [user, lang] = await Promise.all([getCurrentUser(), getCurrentLanguage()]);
  const store = getStore();
  const apps = Array.from(store.verificationApplications.values());
  const canVerify = Boolean(user?.roles.some((r) => r === 'verifier' || r === 'super_admin'));

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[var(--lt-ink)]">
          {lang === 'hi' ? 'सत्यापन कतार' : 'Verification Queue'}
        </h1>
        <p className="text-sm text-[var(--lt-ink-muted)]">
          {lang === 'hi'
            ? 'पहचान दस्तावेज़ केवल सत्यापनकर्ता (Verifier) और सुपर-एडमिन के लिए सीमित हैं। हर पहुंच लॉग की जाती है।'
            : 'Identity documents are restricted to Verifier and Super-Admin roles. Every access is logged.'}
        </p>
      </div>

      {apps.length === 0 ? (
        <div className="lt-card p-6 text-sm text-[var(--lt-ink-muted)]">
          {lang === 'hi' ? 'कोई सत्यापन आवेदन नहीं है।' : 'No verification applications in the queue.'}
        </div>
      ) : (
        <div className="grid gap-4">
          {apps.map((app) => {
            const pro = store.professionals.get(app.professionalId);
            return (
              <div key={app.id} className="lt-card p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-medium text-lg text-[var(--lt-ink)]">{pro?.displayName ?? app.professionalId}</h2>
                    <p className="text-xs text-[var(--lt-ink-muted)] lt-tabular">
                      {lang === 'hi' ? 'माध्यम' : 'Route'}: {app.identityRoute} •{' '}
                      {lang === 'hi' ? 'अनुभव' : 'Experience'}: {app.experienceYears}{' '}
                      {lang === 'hi' ? 'वर्ष' : 'yrs'} •{' '}
                      {lang === 'hi' ? 'सहमति' : 'Consent'}: {app.consentNoticeVersion}
                    </p>
                  </div>
                  <StatusBadge
                    label={formatProfileStatus(lang, app.status)}
                    tone={app.status === 'approved' ? 'success' : 'warn'}
                  />
                </div>
                <p className="text-sm text-[var(--lt-ink-secondary)]">
                  {lang === 'hi' ? 'संदर्भ' : 'References'}: {app.referenceNotes}
                </p>
                {canVerify && (
                  <VerificationDecisionButtons
                    applicationId={app.id}
                    categoryId={app.requestedCategoryIds[0] ?? 'cat-plumb'}
                    docId={app.documents[0]?.id}
                    lang={lang}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
