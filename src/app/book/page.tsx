import Link from 'next/link';
import { getStore } from '@/lib/store';
import { getCurrentLanguage, getCurrentUser } from '@/lib/session';
import { BookingForm } from '@/components/BookingForm';
import { RequireAuthCard } from '@/components/RequireAuthCard';

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ proId?: string; serviceId?: string; kind?: string; slot?: string }>;
}) {
  const [sp, lang, user] = await Promise.all([searchParams, getCurrentLanguage(), getCurrentUser()]);
  if (!user) return <RequireAuthCard role="customer" lang={lang} />;
  const store = getStore();
  const pro = sp.proId ? store.professionals.get(sp.proId) : undefined;
  const offering = pro?.services.find((s) => s.serviceId === sp.serviceId && s.isApproved);
  const service = sp.serviceId ? store.services.get(sp.serviceId) : undefined;

  if (!pro || pro.profileStatus !== 'approved' || !offering || !service) {
    return (
      <div className="lt-card p-7 space-y-4">
        <h1 className="text-xl font-medium text-[var(--lt-ink)]">
          {lang === 'hi' ? 'पहले एक योग्य कारीगर चुनें' : 'Select an eligible professional first'}
        </h1>
        <Link href="/" className="lt-btn-secondary px-5 py-2 text-sm">
          {lang === 'hi' ? 'सेवाएं देखें' : 'Browse services'}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto lt-card p-6 sm:p-8 space-y-5">
      <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[var(--lt-ink)]">
        {lang === 'hi' ? 'बुकिंग अनुरोध की पुष्टि करें' : 'Confirm booking request'}
      </h1>
      <BookingForm
        professionalId={pro.userId}
        professionalName={pro.displayName}
        serviceId={service.id}
        serviceName={lang === 'hi' ? service.nameHi : service.nameEn}
        zoneId={pro.zoneId}
        defaultKind={sp.kind === 'same_day' ? 'same_day' : 'scheduled'}
        defaultSlotIso={sp.slot}
        visitFeePaise={offering.visitFeePaise}
        fixedPricePaise={offering.fixedPricePaise}
        visitFeeCredited={offering.visitFeeCredited}
        cancellationRule={offering.cancellationRule}
        lang={lang}
      />
    </div>
  );
}
