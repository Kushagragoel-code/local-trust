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
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
      <h1 className="text-2xl font-bold">{lang === 'hi' ? 'सत्यापन स्थिति' : 'Verification Status'}</h1>
      {!app ? (
        <p className="text-sm text-slate-600">
          {lang === 'hi' ? 'कोई लंबित आवेदन नहीं।' : 'No pending application.'}{' '}
          <Link href="/pro/verification" className="text-teal-700 font-semibold">
            {lang === 'hi' ? 'यहाँ आवेदन करें' : 'Apply here'}
          </Link>
          .
        </p>
      ) : (
        <div className="space-y-2">
          <StatusBadge label={formatProfileStatus(lang, app.status)} tone={app.status === 'approved' ? 'success' : 'warn'} />
          <p className="text-sm text-slate-700">
            {lang === 'hi' ? 'सत्यापन टिप्पणी' : 'Assessor notes'}: {app.assessorNotes ?? (lang === 'hi' ? 'समीक्षाधीन (लक्ष्य: 2 कार्यदिवस)' : 'Under review (target: 2 working days)')}
          </p>
          {app.rejectionReason && <p className="text-sm text-rose-700">{app.rejectionReason}</p>}
        </div>
      )}
    </div>
  );
}
