import Link from 'next/link';
import { getStore } from '@/lib/store';
import { getCurrentLanguage, getCurrentUser } from '@/lib/session';
import { StatusBadge } from '@/components/AppShell';
import { RequireAuthCard } from '@/components/RequireAuthCard';

export default async function AdminOverviewPage() {
  const [user, lang] = await Promise.all([getCurrentUser(), getCurrentLanguage()]);
  const isStaff =
    user &&
    user.aal === 'aal2' &&
    user.roles.some((r) => ['verifier', 'support', 'finance_viewer', 'super_admin'].includes(r));
  if (!isStaff) return <RequireAuthCard role="admin" lang={lang} />;
  const store = getStore();
  const pendingVerifications = Array.from(store.verificationApplications.values()).filter(
    (a) => !['approved', 'rejected'].includes(a.status)
  );
  const unfilledBookings = Array.from(store.bookings.values()).filter((b) => b.status === 'requested');
  const openCases = Array.from(store.complaints.values()).filter((c) => c.status !== 'resolved');
  const disputedPayments = Array.from(store.paymentRecords.values()).filter((p) => p.status === 'disputed');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[var(--lt-ink)]">
          {lang === 'hi' ? 'आंतरिक एडमिन कंसोल' : 'Internal Admin Console'}
        </h1>
        <StatusBadge label={lang === 'hi' ? 'MFA aal2 + भूमिका-आधारित अनुमतियाँ' : 'MFA aal2 + Role-Based Permissions'} tone="success" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/admin/cases" className="lt-card p-5 hover:border-[var(--lt-border-strong)] transition-colors duration-150">
          <div className="text-xs text-[var(--lt-ink-muted)]">{lang === 'hi' ? 'खुली शिकायतें / सुरक्षा' : 'Open Complaints / Safety'}</div>
          <div className="text-3xl font-medium tracking-[-0.02em] text-[var(--lt-ink)] mt-2 lt-tabular">{openCases.length}</div>
        </Link>
        <Link href="/admin/verifications" className="lt-card p-5 hover:border-[var(--lt-border-strong)] transition-colors duration-150">
          <div className="text-xs text-[var(--lt-ink-muted)]">{lang === 'hi' ? 'सत्यापन कतार' : 'Verification Queue'}</div>
          <div className="text-3xl font-medium tracking-[-0.02em] text-[var(--lt-ink)] mt-2 lt-tabular">{pendingVerifications.length}</div>
        </Link>
        <Link href="/admin/bookings" className="lt-card p-5 hover:border-[var(--lt-border-strong)] transition-colors duration-150">
          <div className="text-xs text-[var(--lt-ink-muted)]">{lang === 'hi' ? 'अधूरे अनुरोध' : 'Unfilled Requests'}</div>
          <div className="text-3xl font-medium tracking-[-0.02em] text-[var(--lt-ink)] mt-2 lt-tabular">{unfilledBookings.length}</div>
        </Link>
        <Link href="/admin/audit" className="lt-card-dark p-5 hover:opacity-95 transition-opacity duration-150">
          <div className="text-xs text-[var(--lt-card-contrast-muted)]">{lang === 'hi' ? 'विवादित भुगतान' : 'Disputed Payments'}</div>
          <div className="text-3xl font-medium tracking-[-0.02em] text-[var(--lt-card-contrast-fg)] mt-2 lt-tabular">{disputedPayments.length}</div>
        </Link>
      </div>

      <div className="lt-card-muted p-6 space-y-2.5 text-sm text-[var(--lt-ink-secondary)]">
        <h2 className="font-medium text-base text-[var(--lt-ink)]">
          {lang === 'hi' ? 'पायलट संचालन नियम' : 'Pilot Operational Rules'}
        </h2>
        <p className="leading-relaxed">
          {lang === 'hi'
            ? 'किसी भी क्षेत्र को खोलने से पहले प्रति सक्रिय श्रेणी कम से कम 3 योग्य कारीगर सत्यापित करें।'
            : 'Before opening any zone, verify at least 3 eligible workers per active category covering staffed hours (8 AM – 8 PM).'}
        </p>
        <p className="leading-relaxed">
          {lang === 'hi'
            ? 'एडमिन के हर बदलाव का ऑडिट लॉग बनता है; स्वीकृत कोटेशन या विवादित राशि चुपचाप नहीं बदली जा सकती।'
            : 'Admin overrides create visible audit events and never silently change approved quotes, forge OTPs, or mark disputed money received.'}
        </p>
      </div>
    </div>
  );
}
