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
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
        <h1 className="text-xl font-bold">
          {lang === 'hi' ? 'पहले एक योग्य कारीगर चुनें' : 'Select an eligible professional first'}
        </h1>
        <Link href="/" className="inline-flex items-center text-teal-700 font-semibold text-sm">
          {lang === 'hi' ? 'सेवाएं देखें' : 'Browse services'}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">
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
