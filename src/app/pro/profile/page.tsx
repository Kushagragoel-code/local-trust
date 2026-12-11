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
      <div className="lt-card p-6 text-sm text-[var(--lt-ink-secondary)]">
        {lang === 'hi' ? 'प्रोफ़ाइल नहीं मिली।' : 'Profile not found.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[var(--lt-ink)]">
        {lang === 'hi' ? 'कारीगर प्रोफ़ाइल और सेवा दरें' : 'Professional Profile & Services'}
      </h1>
      <div className="lt-card p-6 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <strong className="text-lg font-medium text-[var(--lt-ink)]">{pro.displayName}</strong>
          <StatusBadge label={formatProfileStatus(lang, pro.profileStatus)} tone={pro.profileStatus === 'approved' ? 'success' : 'warn'} />
        </div>
        <p className="text-sm text-[var(--lt-ink-secondary)] leading-relaxed">{pro.bio}</p>
        <p className="text-xs text-[var(--lt-ink-muted)]">
          {lang === 'hi'
            ? 'दरों में बदलाव केवल नई बुकिंग पर लागू होता है, पुरानी बुकिंग पर नहीं।'
            : 'Price edits apply to future requests only and never silently alter existing bookings.'}
        </p>
      </div>

      <div className="lt-card p-6 space-y-3">
        <h2 className="font-medium text-lg text-[var(--lt-ink)]">{lang === 'hi' ? 'स्वीकृत सेवाएं' : 'Approved Offerings'}</h2>
        {pro.services.map((s) => {
          const svc = store.services.get(s.serviceId);
          return (
            <div key={s.id} className="border-t border-[var(--lt-border)] pt-3.5 first:border-t-0 first:pt-0 flex flex-wrap justify-between gap-2 text-sm">
              <div>
                <strong className="font-medium text-[var(--lt-ink)]">{(lang === 'hi' ? svc?.nameHi : svc?.nameEn) ?? s.serviceId}</strong>
                <div className="text-xs text-[var(--lt-ink-muted)] mt-0.5">{s.taskScope}</div>
              </div>
              <div className="text-right font-medium text-[var(--lt-ink)] lt-tabular">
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
