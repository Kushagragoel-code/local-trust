import Link from 'next/link';
import { ShieldCheck, Star, CheckCircle2 } from 'lucide-react';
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
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
        <h1 className="text-xl font-bold">
          {lang === 'hi' ? 'कारीगर प्रोफ़ाइल उपलब्ध नहीं है' : 'Professional profile unavailable'}
        </h1>
        <p className="text-slate-600 text-sm">
          {lang === 'hi'
            ? 'केवल सक्रिय और सत्यापित कारीगरों की प्रोफ़ाइल दिखाई जाती है।'
            : 'Only active, verified professionals are publicly visible.'}
        </p>
        <Link href="/" className="text-teal-700 font-semibold text-sm">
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
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-teal-700 to-emerald-800 text-white font-bold text-xl flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="space-y-1">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{pro.displayName}</h1>
              <p className="text-xs sm:text-sm text-slate-600">
                {pro.locality} • {lang === 'hi' ? 'भाषाएं' : 'Languages'}: {pro.languages.join(', ').toUpperCase()} • {pro.completedJobsCount}{' '}
                {lang === 'hi' ? 'पूरे काम' : 'completed jobs'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-200 px-3 py-1.5">
            <Star className="w-5 h-5 text-amber-500 fill-amber-500" aria-hidden="true" />
            <span className="font-bold text-base sm:text-lg">{pro.ratingCount > 0 ? pro.ratingAvg : t(lang, 'newPro')}</span>
            <span className="text-xs sm:text-sm text-slate-600">
              ({pro.ratingCount})
            </span>
          </div>
        </div>
        <p className="text-sm sm:text-base text-slate-700 leading-relaxed">{pro.bio}</p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
        <h2 className="font-bold text-lg flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-teal-700" aria-hidden="true" />
          {lang === 'hi' ? 'आधार सत्यापन विवरण' : 'Aadhaar Verification'}
        </h2>
        <p className="text-xs text-slate-500">
          {lang === 'hi'
            ? 'हमारा प्लेटफॉर्म मध्यस्थ के रूप में केवल आधार पहचान की जांच करता है; अन्य सेवा विवरण कारीगर द्वारा स्वयं भरे गए हैं।'
            : 'Our platform acts as a mediator and verifies Aadhaar identity only; all service details are self-declared by the professional.'}
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {pro.checks.map((chk) => (
            <div key={chk.id} className="rounded-xl border border-slate-200 p-3.5 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm">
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
                        : 'PASSED'
                      : chk.outcome === 'pending'
                        ? lang === 'hi'
                          ? 'लंबित'
                          : 'PENDING'
                        : chk.outcome.toUpperCase()
                  }
                  tone={chk.outcome === 'passed' ? 'success' : 'warn'}
                />
              </div>
              <p className="text-sm text-slate-600">{chk.evidenceSummary}</p>
              {chk.checkedAt && (
                <p className="text-xs text-slate-600">
                  {lang === 'hi' ? 'जांच तिथि' : 'Checked'}: {formatIstDateTime(chk.checkedAt)}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="font-bold text-lg">
          {lang === 'hi' ? 'स्वीकृत सेवाएं और तय शर्तें' : 'Approved Services & Disclosed Terms'}
        </h2>
        <div className="grid gap-4">
          {pro.services.filter((s) => s.isApproved).map((offering) => {
            const svc = store.services.get(offering.serviceId);
            return (
              <div key={offering.id} className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="font-bold text-slate-900">
                    {(lang === 'hi' ? svc?.nameHi : svc?.nameEn) ?? offering.serviceId}
                  </h3>
                  <p className="text-sm text-slate-600">{offering.taskScope}</p>
                  <p className="text-xs text-slate-500">{offering.materialExclusions}</p>
                  <p className="text-xs text-slate-500">{offering.cancellationRule}</p>
                </div>
                <div className="flex flex-col sm:items-end gap-2 shrink-0">
                  <div className="text-sm font-semibold text-slate-900">
                    {t(lang, 'visitFee')}: {formatInrFromPaise(offering.visitFeePaise)}
                    {offering.fixedPricePaise !== null && ` • ${t(lang, 'fixedPrice')}: ${formatInrFromPaise(offering.fixedPricePaise)}`}
                  </div>
                  <Link
                    href={`/book?proId=${pro.userId}&serviceId=${offering.serviceId}&kind=scheduled`}
                    className="inline-flex items-center justify-center rounded-xl bg-teal-700 text-white font-semibold px-4 py-2.5 text-sm hover:bg-teal-800 min-h-[44px]"
                  >
                    {t(lang, 'selectPro')}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
        <h2 className="font-bold text-lg">{lang === 'hi' ? 'पूरे कामों की समीक्षाएं' : 'Completed-job Reviews'}</h2>
        {proReviews.length === 0 ? (
          <p className="text-sm text-slate-500">{lang === 'hi' ? 'अभी कोई समीक्षा नहीं है।' : 'No completed-job reviews yet.'}</p>
        ) : (
          <div className="space-y-3">
            {proReviews.map((rev) => (
              <div key={rev.id} className="border-t border-slate-100 pt-3 first:border-t-0 first:pt-0">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-teal-700" aria-hidden="true" />
                  <span>{rev.rating} / 5</span>
                  <span className="text-xs text-slate-400 font-normal">{formatIstDateTime(rev.createdAt)}</span>
                </div>
                <p className="text-sm text-slate-700 mt-1">{rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
