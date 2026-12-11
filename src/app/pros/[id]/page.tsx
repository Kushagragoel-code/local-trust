import Link from 'next/link';
import { ShieldCheck, Star, CheckCircle2, ArrowRight } from 'lucide-react';
import { getStore } from '@/lib/store';
import { getCurrentLanguage } from '@/lib/session';
import { formatInrFromPaise, formatIstDateTime, t } from '@/lib/i18n';
import { StatusBadge } from '@/components/AppShell';

export default async function ProfessionalPublicProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const lang = await getCurrentLanguage();
  const store = getStore();
  const pro = store.professionals.get(id);
  const user = store.users.get(id);

  if (!pro || !user || user.accountStatus !== 'active' || pro.profileStatus !== 'approved') {
    return (
      <div className="lt-card p-7 space-y-3">
        <h1 className="text-xl font-medium text-[var(--lt-ink)]">
          {lang === 'hi' ? 'कारीगर प्रोफ़ाइल उपलब्ध नहीं है' : 'Professional profile unavailable'}
        </h1>
        <p className="text-[var(--lt-ink-muted)] text-sm">
          {lang === 'hi'
            ? 'केवल सक्रिय और सत्यापित कारीगरों की प्रोफ़ाइल दिखाई जाती है।'
            : 'Only active, verified professionals are publicly visible.'}
        </p>
        <Link href="/" className="lt-btn-secondary px-5 py-2 text-sm">
          {lang === 'hi' ? 'होम पर वापस जाएं' : 'Return home'}
        </Link>
      </div>
    );
  }

  const proReviews = Array.from(store.reviews.values()).filter((r) => r.professionalId === pro.userId);

  const initials = pro.displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="space-y-6">
      <div className="lt-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-[18px] bg-[var(--lt-accent)] text-[var(--lt-accent-fg)] font-medium text-xl flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[var(--lt-ink)]">
                {pro.displayName}
              </h1>
              <p className="text-xs sm:text-sm text-[var(--lt-ink-muted)] lt-tabular">
                {pro.locality} • {lang === 'hi' ? 'भाषाएं' : 'Languages'}: {pro.languages.join(', ').toUpperCase()} • {pro.completedJobsCount}{' '}
                {lang === 'hi' ? 'पूरे काम' : 'completed jobs'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 rounded-full bg-[var(--lt-warn-bg)] border border-[var(--lt-warn-border)] px-3.5 py-1.5 lt-tabular">
            <Star className="w-4 h-4 text-[var(--lt-warn-fg)] fill-current" strokeWidth={1.5} aria-hidden="true" />
            <span className="font-medium text-base text-[var(--lt-warn-fg)]">
              {pro.ratingCount > 0 ? pro.ratingAvg : t(lang, 'newPro')}
            </span>
            <span className="text-xs sm:text-sm text-[var(--lt-ink-muted)]">
              ({pro.ratingCount})
            </span>
          </div>
        </div>
        <p className="text-sm sm:text-base text-[var(--lt-ink-secondary)] leading-relaxed">{pro.bio}</p>
      </div>

      <section className="lt-card p-6 sm:p-7 space-y-4">
        <h2 className="font-medium text-lg text-[var(--lt-ink)] flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[var(--lt-verified-fg)]" strokeWidth={1.6} aria-hidden="true" />
          {lang === 'hi' ? 'आधार सत्यापन विवरण' : 'Aadhaar Verification'}
        </h2>
        <p className="text-xs text-[var(--lt-ink-muted)] leading-relaxed">
          {lang === 'hi'
            ? 'हमारा प्लेटफॉर्म मध्यस्थ के रूप में केवल आधार पहचान की जांच करता है; अन्य सेवा विवरण कारीगर द्वारा स्वयं भरे गए हैं।'
            : 'Our platform acts as a mediator and verifies Aadhaar identity only; all service details are self-declared by the professional.'}
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {pro.checks.map((chk) => (
            <div key={chk.id} className="lt-card-muted rounded-[16px] p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-sm text-[var(--lt-ink)]">
                  {chk.checkType === 'identity_age'
                    ? lang === 'hi'
                      ? 'आधार पहचान और आयु'
                      : 'Aadhaar Identity & Age'
                    : chk.checkType.replaceAll('_', ' ')}
                </span>
                <StatusBadge
                  label={
                    chk.outcome === 'passed'
                      ? lang === 'hi'
                        ? 'सत्यापित'
                        : 'Passed'
                      : chk.outcome === 'pending'
                        ? lang === 'hi'
                          ? 'लंबित'
                          : 'Pending'
                        : chk.outcome
                  }
                  tone={chk.outcome === 'passed' ? 'success' : 'warn'}
                />
              </div>
              <p className="text-sm text-[var(--lt-ink-secondary)]">{chk.evidenceSummary}</p>
              {chk.checkedAt && (
                <p className="text-xs text-[var(--lt-ink-muted)] lt-tabular">
                  {lang === 'hi' ? 'जांच तिथि' : 'Checked'}: {formatIstDateTime(chk.checkedAt)}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="lt-card p-6 sm:p-7 space-y-4">
        <h2 className="font-medium text-lg text-[var(--lt-ink)]">
          {lang === 'hi' ? 'स्वीकृत सेवाएं और तय शर्तें' : 'Approved Services & Disclosed Terms'}
        </h2>
        <div className="grid gap-4">
          {pro.services.filter((s) => s.isApproved).map((offering) => {
            const svc = store.services.get(offering.serviceId);
            return (
              <div key={offering.id} className="rounded-[18px] border border-[var(--lt-border)] bg-[var(--lt-surface-muted)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="font-medium text-[var(--lt-ink)]">
                    {(lang === 'hi' ? svc?.nameHi : svc?.nameEn) ?? offering.serviceId}
                  </h3>
                  <p className="text-sm text-[var(--lt-ink-secondary)]">{offering.taskScope}</p>
                  <p className="text-xs text-[var(--lt-ink-muted)]">{offering.materialExclusions}</p>
                  <p className="text-xs text-[var(--lt-ink-muted)]">{offering.cancellationRule}</p>
                </div>
                <div className="flex flex-col sm:items-end gap-2.5 shrink-0">
                  <div className="text-sm font-medium text-[var(--lt-ink)] lt-tabular">
                    {t(lang, 'visitFee')}: {formatInrFromPaise(offering.visitFeePaise)}
                    {offering.fixedPricePaise !== null && ` • ${t(lang, 'fixedPrice')}: ${formatInrFromPaise(offering.fixedPricePaise)}`}
                  </div>
                  <Link
                    href={`/book?proId=${pro.userId}&serviceId=${offering.serviceId}&kind=scheduled`}
                    className="lt-btn-primary pl-5 pr-2 py-2 text-sm min-h-[44px]"
                  >
                    <span>{t(lang, 'selectPro')}</span>
                    <span className="w-7 h-7 rounded-full bg-[var(--lt-accent-fg)] text-[var(--lt-accent)] inline-flex items-center justify-center">
                      <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="lt-card p-6 sm:p-7 space-y-4">
        <h2 className="font-medium text-lg text-[var(--lt-ink)]">
          {lang === 'hi' ? 'पूरे कामों की समीक्षाएं' : 'Completed-job Reviews'}
        </h2>
        {proReviews.length === 0 ? (
          <p className="text-sm text-[var(--lt-ink-muted)]">{lang === 'hi' ? 'अभी कोई समीक्षा नहीं है।' : 'No completed-job reviews yet.'}</p>
        ) : (
          <div className="space-y-3">
            {proReviews.map((rev) => (
              <div key={rev.id} className="border-t border-[var(--lt-border)] pt-3.5 first:border-t-0 first:pt-0">
                <div className="flex items-center gap-2 text-sm font-medium text-[var(--lt-ink)] lt-tabular">
                  <CheckCircle2 className="w-4 h-4 text-[var(--lt-verified-fg)]" strokeWidth={1.6} aria-hidden="true" />
                  <span>{rev.rating} / 5</span>
                  <span className="text-xs text-[var(--lt-ink-muted)] font-normal">{formatIstDateTime(rev.createdAt)}</span>
                </div>
                <p className="text-sm text-[var(--lt-ink-secondary)] mt-1">{rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
