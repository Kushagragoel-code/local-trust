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
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
        <h1 className="text-xl font-bold">
          {lang === 'hi' ? 'कारीगर प्रोफ़ाइल पूरी करें' : 'Complete professional onboarding'}
        </h1>
        <p className="text-sm text-slate-600">
          {lang === 'hi'
            ? 'काम लेने से पहले अपना सत्यापन आवेदन जमा करें।'
            : 'Submit your verification application before taking jobs.'}
        </p>
        <Link href="/pro/verification" className="inline-flex rounded-xl bg-teal-700 text-white px-5 py-2.5 text-sm font-semibold">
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
        className={`rounded-2xl p-6 text-white shadow-md transition ${
          pro.isOnline
            ? 'bg-gradient-to-br from-teal-900 via-teal-800 to-emerald-900'
            : 'bg-gradient-to-br from-slate-800 to-slate-900'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <span
                className={`w-3 h-3 rounded-full ${
                  pro.isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'
                }`}
              />
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-100">
                {pro.isOnline ? t(lang, 'proOnlineBanner') : t(lang, 'proOfflineBanner')}
              </span>
            </div>
            <h1 className="text-2xl font-bold">{pro.displayName}</h1>
            <p className="text-sm text-teal-100 flex flex-wrap gap-3">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-4 h-4" aria-hidden="true" />
                {pro.locality}
              </span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                {pro.completedJobsCount} {lang === 'hi' ? 'पूरे काम' : 'completed jobs'}
              </span>
            </p>
          </div>

          {pro.profileStatus === 'approved' ? (
            <ProOnlineToggle isOnline={pro.isOnline} chosenRadiusM={pro.chosenRadiusM} lang={lang} />
          ) : (
            <Link href="/pro/status" className="rounded-xl bg-white text-slate-900 px-4 py-2 text-sm font-semibold">
              {lang === 'hi' ? 'सत्यापन स्थिति देखें' : 'View verification status'} &rarr;
            </Link>
          )}
        </div>
      </div>

      {/* Prominent One-Next-Action Card */}
      {nextJob && (
        <Link
          href={`/pro/jobs/${nextJob.id}`}
          className="block rounded-2xl border-2 border-teal-600 bg-white p-5 shadow-sm hover:shadow-md transition"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wide text-teal-700">
                {t(lang, 'nextActionTitle')}
              </span>
              <h2 className="text-lg font-bold text-slate-900">{nextJob.jobDescription}</h2>
              <div className="flex flex-wrap gap-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                  {formatIstDateTime(nextJob.scheduledStart)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <IndianRupee className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                  {t(lang, 'visitFee')}: {formatInrFromPaise(nextJob.disclosedVisitFeePaise)}
                </span>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 text-white px-4 py-2.5 text-sm font-bold">
              {lang === 'hi' ? 'खोलें' : 'Open Job'}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
        </Link>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <section className="space-y-3">
          <h2 className="font-bold text-lg text-slate-900">
            {t(lang, 'newRequests')} ({newRequests.length})
          </h2>
          {newRequests.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
              {lang === 'hi' ? 'अभी कोई नया अनुरोध नहीं है।' : 'No pending requests right now.'}
            </div>
          ) : (
            newRequests.map((bk) => (
              <Link
                key={bk.id}
                href={`/pro/jobs/${bk.id}`}
                className="block rounded-2xl border border-amber-300 bg-amber-50 p-4 hover:border-amber-500 transition"
              >
                <div className="flex justify-between items-center gap-2">
                  <strong className="text-amber-950">{bk.jobDescription}</strong>
                  <StatusBadge label={lang === 'hi' ? 'जल्दी जवाब दें' : 'Respond now'} tone="warn" />
                </div>
                <p className="text-xs text-amber-900 mt-1">
                  {bk.localitySnapshot} • {formatIstDateTime(bk.scheduledStart)}
                </p>
              </Link>
            ))
          )}
        </section>

        <section className="space-y-3">
          <h2 className="font-bold text-lg text-slate-900">
            {t(lang, 'activeSchedule')} ({activeJobs.length})
          </h2>
          {activeJobs.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
              {lang === 'hi' ? 'कोई सक्रिय काम शेड्यूल नहीं है।' : 'No active jobs scheduled.'}
            </div>
          ) : (
            activeJobs.map((bk) => (
              <Link
                key={bk.id}
                href={`/pro/jobs/${bk.id}`}
                className="block rounded-2xl border border-slate-200 bg-white p-4 hover:border-teal-500 transition"
              >
                <div className="flex justify-between items-center gap-2">
                  <strong className="text-slate-900">{bk.jobDescription}</strong>
                  <StatusBadge label={formatBookingStatus(lang, bk.status)} tone="neutral" />
                </div>
                <p className="text-xs text-slate-600 mt-1">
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
