import { getStore } from '@/lib/store';
import { getCurrentLanguage, getCurrentUser } from '@/lib/session';
import { formatInrFromPaise, formatProfileStatus, t } from '@/lib/i18n';
import { StatusBadge } from '@/components/AppShell';
import { RequireAuthCard } from '@/components/RequireAuthCard';

export default async function ProProfilePage() {
  const [user, lang] = await Promise.all([getCurrentUser(), getCurrentLanguage()]);
  if (!user || !user.roles.includes('professional')) return <RequireAuthCard role="professional" lang={lang} />;
  const store = getStore();
  const pro = store.professionals.get(user.id);
  if (!pro) {
    return (
      <div className="p-6 bg-white rounded-xl border border-slate-200 text-sm text-slate-700">
        {lang === 'hi' ? 'प्रोफ़ाइल नहीं मिली।' : 'Profile not found.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">
        {lang === 'hi' ? 'कारीगर प्रोफ़ाइल और सेवा दरें' : 'Professional Profile & Services'}
      </h1>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
        <div className="flex items-center gap-2">
          <strong className="text-lg">{pro.displayName}</strong>
          <StatusBadge label={formatProfileStatus(lang, pro.profileStatus)} tone={pro.profileStatus === 'approved' ? 'success' : 'warn'} />
        </div>
        <p className="text-sm text-slate-600">{pro.bio}</p>
        <p className="text-xs text-slate-500">
          {lang === 'hi'
            ? 'दरों में बदलाव केवल नई बुकिंग पर लागू होता है, पुरानी बुकिंग पर नहीं।'
            : 'Price edits apply to future requests only and never silently alter existing bookings.'}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <h2 className="font-bold text-lg">{lang === 'hi' ? 'स्वीकृत सेवाएं' : 'Approved Offerings'}</h2>
        {pro.services.map((s) => {
          const svc = store.services.get(s.serviceId);
          return (
            <div key={s.id} className="border-t border-slate-100 pt-3 first:border-t-0 flex flex-wrap justify-between gap-2 text-sm">
              <div>
                <strong>{(lang === 'hi' ? svc?.nameHi : svc?.nameEn) ?? s.serviceId}</strong>
                <div className="text-xs text-slate-500">{s.taskScope}</div>
              </div>
              <div className="text-right font-semibold text-teal-800">
                {t(lang, 'visitFee')}: {formatInrFromPaise(s.visitFeePaise)}
                {s.fixedPricePaise !== null && ` • ${t(lang, 'fixedPrice')}: ${formatInrFromPaise(s.fixedPricePaise)}`}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
