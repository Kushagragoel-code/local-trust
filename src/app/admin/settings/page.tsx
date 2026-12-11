import { getStore } from '@/lib/store';
import { getCurrentLanguage } from '@/lib/session';

export default async function AdminSettingsPage() {
  const lang = await getCurrentLanguage();
  const store = getStore();
  const zones = Array.from(store.zones.values());
  const categories = Array.from(store.categories.values());

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">
        {lang === 'hi' ? 'क्षेत्र, श्रेणियां और नीति सेटिंग्स' : 'Zones, Categories & Policy Configuration'}
      </h1>

      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
        <h2 className="font-bold text-lg">{lang === 'hi' ? 'सेवा क्षेत्र' : 'Service Zones'}</h2>
        {zones.map((z) => (
          <div key={z.id} className="text-sm border-t border-slate-100 pt-2 first:border-t-0">
            <strong>{z.city} — {z.name}</strong> •{' '}
            {lang === 'hi' ? 'दूरी सीमा' : 'Radius cap'}: {z.pilotRadiusCapM / 1000} {lang === 'hi' ? 'किमी' : 'km'} •{' '}
            {lang === 'hi' ? 'सहायता समय' : 'Support'}: {z.supportHoursStart}–{z.supportHoursEnd} IST
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
        <h2 className="font-bold text-lg">{lang === 'hi' ? 'श्रेणी कार्य सीमाएं' : 'Category Task Boundaries'}</h2>
        {categories.map((c) => (
          <div key={c.id} className="text-sm border-t border-slate-100 pt-2 first:border-t-0 space-y-1">
            <div>
              <strong>{lang === 'hi' ? c.nameHi : c.nameEn}</strong> (
              {c.isActive
                ? lang === 'hi'
                  ? 'सक्रिय'
                  : 'Active'
                : lang === 'hi'
                  ? 'फेज़ 2 के लिए स्थगित'
                  : 'Deferred to Phase 2'}
              )
            </div>
            <div className="text-xs text-slate-600">
              {lang === 'hi' ? 'अनुमत' : 'Allowed'}: {c.allowedTasks.join(', ')}
            </div>
            <div className="text-xs text-rose-700">
              {lang === 'hi' ? 'बहिष्कृत' : 'Excluded'}: {c.excludedTasks.join(', ')}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
