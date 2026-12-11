import Link from 'next/link';
import { getStore } from '@/lib/store';
import { getCurrentLanguage, getCurrentUser } from '@/lib/session';
import { formatProfileStatus } from '@/lib/i18n';
import { StatusBadge } from '@/components/AppShell';
import { RequireAuthCard } from '@/components/RequireAuthCard';

export default async function ProStatusPage() {
  const [user, lang] = await Promise.all([getCurrentUser(), getCurrentLanguage()]);
  if (!user || !user.roles.includes('professional')) return <RequireAuthCard role="professional" lang={lang} />;
  const store = getStore();
  const app = Array.from(store.verificationApplications.values()).find(
    (a) => a.professionalId === user.id
  );

  return (
    <div className="lt-card p-6 sm:p-7 space-y-4">
      <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[var(--lt-ink)]">
        {lang === 'hi' ? 'सत्यापन स्थिति' : 'Verification Status'}
      </h1>
      {!app ? (
        <p className="text-sm text-[var(--lt-ink-muted)]">
          {lang === 'hi' ? 'कोई लंबित आवेदन नहीं।' : 'No pending application.'}{' '}
          <Link href="/pro/verification" className="text-[var(--lt-ink)] underline font-medium">
            {lang === 'hi' ? 'यहाँ आवेदन करें' : 'Apply here'}
          </Link>
          .
        </p>
      ) : (
        <div className="space-y-3">
          <StatusBadge label={formatProfileStatus(lang, app.status)} tone={app.status === 'approved' ? 'success' : 'warn'} />
          <p className="text-sm text-[var(--lt-ink-secondary)]">
            {lang === 'hi' ? 'सत्यापन टिप्पणी' : 'Assessor notes'}: {app.assessorNotes ?? (lang === 'hi' ? 'समीक्षाधीन (लक्ष्य: 2 कार्यदिवस)' : 'Under review (target: 2 working days)')}
          </p>
          {app.rejectionReason && <p className="text-sm text-[var(--lt-danger-fg)]">{app.rejectionReason}</p>}
        </div>
      )}
    </div>
  );
}
