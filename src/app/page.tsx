import { Clock, MapPin } from 'lucide-react';
import { getStore } from '@/lib/store';
import { getCurrentLanguage } from '@/lib/session';
import { t } from '@/lib/i18n';
import { StatusBadge } from '@/components/AppShell';
import { ListedServicesGrid } from '@/components/ListedServicesGrid';

export default async function HomePage() {
  const lang = await getCurrentLanguage();
  const store = getStore();
  const activeServices = Array.from(store.services.values())
    .filter((s) => s.isActive)
    .map((svc) => {
      const cat = store.categories.get(svc.categoryId);
      return {
        id: svc.id,
        categorySlug: cat?.slug ?? 'electrician',
        categoryName: lang === 'hi' ? (cat?.nameHi ?? '') : (cat?.nameEn ?? ''),
        name: lang === 'hi' ? svc.nameHi : svc.nameEn,
        priceMode: svc.priceMode,
      };
    });

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-gradient-to-br from-teal-900 via-teal-800 to-slate-900 text-white p-6 sm:p-8 shadow-md">
        <div className="max-w-2xl space-y-3">
          <StatusBadge
            label={lang === 'hi' ? 'बेंगलुरु पायलट • 3–5 किमी दायरा' : 'Bengaluru Pilot • 3–5 km Radius'}
            tone="success"
          />
          <h1 className="text-2xl sm:text-3xl font-bold leading-tight">{t(lang, 'tagline')}</h1>
          <p className="text-sm sm:text-base text-teal-100">{t(lang, 'subtitle')}</p>
          <div className="flex flex-wrap gap-3 pt-1 text-xs text-teal-100">
            <span className="inline-flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-lg">
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              {lang === 'hi' ? 'इंदिरानगर – कोरमंगला क्षेत्र' : 'Indiranagar – Koramangala'}
            </span>
            <span className="inline-flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-lg">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              {lang === 'hi' ? 'सुबह 8:00 – रात 8:00' : '8:00 AM – 8:00 PM'}
            </span>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-slate-900">{t(lang, 'listedWorksTitle')}</h2>
          <p className="text-sm text-slate-600">{t(lang, 'listedWorksHint')}</p>
        </div>

        <ListedServicesGrid services={activeServices} lang={lang} />
      </section>
    </div>
  );
}
