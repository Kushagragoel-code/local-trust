import Link from 'next/link';
import { ArrowRight, Clock, MapPin, ShieldCheck, IndianRupee } from 'lucide-react';
import { getStore } from '@/lib/store';
import { getCurrentLanguage, getCurrentUser } from '@/lib/session';
import { formatBookingStatus, formatInrFromPaise, formatIstDateTime, t } from '@/lib/i18n';
import { StatusBadge } from '@/components/AppShell';
import { ProOnlineToggle } from '@/components/ProActions';
import { RequireAuthCard } from '@/components/RequireAuthCard';

export default async function ProTodayPage() {
  const [user, lang] = await Promise.all([getCurrentUser(), getCurrentLanguage()]);
  if (!user || !user.roles.includes('professional')) return <RequireAuthCard role="professional" lang={lang} />;
  const store = getStore();
  const pro = store.professionals.get(user.id);

  if (!pro) {
    return (
      <div className="lt-card p-7 space-y-4">
        <h1 className="text-xl font-medium text-[var(--lt-ink)]">
          {lang === 'hi' ? 'कारीगर प्रोफ़ाइल पूरी करें' : 'Complete professional onboarding'}
        </h1>
        <p className="text-sm text-[var(--lt-ink-muted)]">
          {lang === 'hi'
            ? 'काम लेने से पहले अपना सत्यापन आवेदन जमा करें।'
            : 'Submit your verification application before taking jobs.'}
        </p>
        <Link href="/pro/verification" className="lt-btn-primary px-6 py-2.5 text-sm">
          {lang === 'hi' ? 'आवेदन शुरू करें' : 'Start application'}
        </Link>
      </div>
    );
  }

  const myBookings = Array.from(store.bookings.values())
    .filter((b) => b.professionalId === pro.userId)
    .sort((a, b) => a.scheduledStart.localeCompare(b.scheduledStart));

  const newRequests = myBookings.filter((b) => b.status === 'requested');
  const activeJobs = myBookings.filter((b) =>
    ['accepted', 'on_the_way', 'arrived', 'awaiting_quote_approval', 'in_progress', 'completion_pending'].includes(b.status)
  );
  const nextJob = newRequests[0] ?? activeJobs[0];

  return (
    <div className="space-y-6">
      {/* Hero Online/Offline Status Card */}
      <div
        className={`rounded-[22px] p-6 sm:p-8 text-[var(--lt-card-contrast-fg)] border border-[var(--lt-border-strong)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors duration-200 ${
          pro.isOnline
            ? 'bg-[#233227]'
            : 'bg-[var(--lt-card-contrast)]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  pro.isOnline ? 'bg-[#7AD3A2]' : 'bg-[var(--lt-card-contrast-muted)]'
                }`}
              />
              <span className="text-xs font-medium text-[var(--lt-card-contrast-muted)]">
                {pro.isOnline ? t(lang, 'proOnlineBanner') : t(lang, 'proOfflineBanner')}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.025em]">{pro.displayName}</h1>
            <p className="text-sm text-[var(--lt-card-contrast-muted)] flex flex-wrap gap-4 lt-tabular">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4" strokeWidth={1.6} aria-hidden="true" />
                {pro.locality}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" strokeWidth={1.6} aria-hidden="true" />
                {pro.completedJobsCount} {lang === 'hi' ? 'पूरे काम' : 'completed jobs'}
              </span>
            </p>
          </div>

          {pro.profileStatus === 'approved' ? (
            <ProOnlineToggle isOnline={pro.isOnline} chosenRadiusM={pro.chosenRadiusM} lang={lang} />
          ) : (
            <Link
              href="/pro/status"
              className="lt-btn-secondary px-5 py-2.5 text-sm inline-flex items-center gap-2"
            >
              <span>{lang === 'hi' ? 'सत्यापन स्थिति देखें' : 'View verification status'}</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.6} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>

      {/* Prominent One-Next-Action Card */}
      {nextJob && (
        <Link
          href={`/pro/jobs/${nextJob.id}`}
          className="group block lt-card rounded-[22px] border-[var(--lt-border-strong)] p-5 sm:p-6 hover:border-[var(--lt-ink-muted)] transition-colors duration-150"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[var(--lt-ink-muted)]">
                {t(lang, 'nextActionTitle')}
              </span>
              <h2 className="text-lg font-medium text-[var(--lt-ink)]">{nextJob.jobDescription}</h2>
              <div className="flex flex-wrap gap-4 text-xs text-[var(--lt-ink-secondary)] lt-tabular">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[var(--lt-ink-secondary)]" strokeWidth={1.6} aria-hidden="true" />
                  {formatIstDateTime(nextJob.scheduledStart)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <IndianRupee className="w-3.5 h-3.5 text-[var(--lt-ink-secondary)]" strokeWidth={1.6} aria-hidden="true" />
                  {t(lang, 'visitFee')}: {formatInrFromPaise(nextJob.disclosedVisitFeePaise)}
                </span>
              </div>
            </div>
            <span className="lt-btn-primary pl-5 pr-2 py-2 text-sm">
              <span>{lang === 'hi' ? 'खोलें' : 'Open Job'}</span>
              <span className="w-7 h-7 rounded-full bg-[var(--lt-accent-fg)] text-[var(--lt-accent)] inline-flex items-center justify-center">
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              </span>
            </span>
          </div>
        </Link>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <section className="space-y-3">
          <h2 className="font-medium text-lg text-[var(--lt-ink)] lt-tabular">
            {t(lang, 'newRequests')} ({newRequests.length})
          </h2>
          {newRequests.length === 0 ? (
            <div className="lt-card p-5 text-sm text-[var(--lt-ink-muted)]">
              {lang === 'hi' ? 'अभी कोई नया अनुरोध नहीं है।' : 'No pending requests right now.'}
            </div>
          ) : (
            newRequests.map((bk) => (
              <Link
                key={bk.id}
                href={`/pro/jobs/${bk.id}`}
                className="block rounded-[18px] border border-[var(--lt-warn-border)] bg-[var(--lt-warn-bg)] p-5 hover:opacity-95 transition-opacity"
              >
                <div className="flex justify-between items-center gap-2">
                  <strong className="font-medium text-[var(--lt-warn-fg)]">{bk.jobDescription}</strong>
                  <StatusBadge label={lang === 'hi' ? 'जल्दी जवाब दें' : 'Respond now'} tone="warn" />
                </div>
                <p className="text-xs text-[var(--lt-warn-fg)]/85 mt-1.5 lt-tabular">
                  {bk.localitySnapshot} • {formatIstDateTime(bk.scheduledStart)}
                </p>
              </Link>
            ))
          )}
        </section>

        <section className="space-y-3">
          <h2 className="font-medium text-lg text-[var(--lt-ink)] lt-tabular">
            {t(lang, 'activeSchedule')} ({activeJobs.length})
          </h2>
          {activeJobs.length === 0 ? (
            <div className="lt-card p-5 text-sm text-[var(--lt-ink-muted)]">
              {lang === 'hi' ? 'कोई सक्रिय काम शेड्यूल नहीं है।' : 'No active jobs scheduled.'}
            </div>
          ) : (
            activeJobs.map((bk) => (
              <Link
                key={bk.id}
                href={`/pro/jobs/${bk.id}`}
                className="block lt-card rounded-[18px] p-5 hover:border-[var(--lt-border-strong)] transition-colors"
              >
                <div className="flex justify-between items-center gap-2">
                  <strong className="font-medium text-[var(--lt-ink)]">{bk.jobDescription}</strong>
                  <StatusBadge label={formatBookingStatus(lang, bk.status)} tone="neutral" />
                </div>
                <p className="text-xs text-[var(--lt-ink-muted)] mt-1.5 lt-tabular">
                  {bk.localitySnapshot} • {formatIstDateTime(bk.scheduledStart)}
                </p>
              </Link>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
