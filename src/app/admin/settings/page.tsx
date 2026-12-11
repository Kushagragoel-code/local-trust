import { getStore } from '@/lib/store';
import { getCurrentLanguage } from '@/lib/session';

export default async function AdminSettingsPage() {
  const lang = await getCurrentLanguage();
  const store = getStore();
  const zones = Array.from(store.zones.values());
  const categories = Array.from(store.categories.values());

  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[var(--lt-ink)]">
        {lang === 'hi' ? 'क्षेत्र, श्रेणियां और नीति सेटिंग्स' : 'Zones, Categories & Policy Configuration'}
      </h1>

      <div className="lt-card p-6 space-y-3">
        <h2 className="font-medium text-lg text-[var(--lt-ink)]">{lang === 'hi' ? 'सेवा क्षेत्र' : 'Service Zones'}</h2>
        {zones.map((z) => (
          <div key={z.id} className="text-sm text-[var(--lt-ink-secondary)] border-t border-[var(--lt-border)] pt-3 first:border-t-0 first:pt-0 lt-tabular">
            <strong className="font-medium text-[var(--lt-ink)]">{z.city} — {z.name}</strong> •{' '}
            {lang === 'hi' ? 'दूरी सीमा' : 'Radius cap'}: {z.pilotRadiusCapM / 1000} {lang === 'hi' ? 'किमी' : 'km'} •{' '}
            {lang === 'hi' ? 'सहायता समय' : 'Support'}: {z.supportHoursStart}–{z.supportHoursEnd} IST
          </div>
        ))}
      </div>

      <div className="lt-card p-6 space-y-3">
        <h2 className="font-medium text-lg text-[var(--lt-ink)]">{lang === 'hi' ? 'श्रेणी कार्य सीमाएं' : 'Category Task Boundaries'}</h2>
        {categories.map((c) => (
          <div key={c.id} className="text-sm border-t border-[var(--lt-border)] pt-3 first:border-t-0 first:pt-0 space-y-1">
            <div className="text-[var(--lt-ink-secondary)]">
              <strong className="font-medium text-[var(--lt-ink)]">{lang === 'hi' ? c.nameHi : c.nameEn}</strong> (
              {c.isActive
                ? lang === 'hi'
                  ? 'सक्रिय'
                  : 'Active'
                : lang === 'hi'
                  ? 'फेज़ 2 के लिए स्थगित'
                  : 'Deferred to Phase 2'}
              )
            </div>
            <div className="text-xs text-[var(--lt-ink-muted)]">
              {lang === 'hi' ? 'अनुमत' : 'Allowed'}: {c.allowedTasks.join(', ')}
            </div>
            <div className="text-xs text-[var(--lt-danger-fg)]">
              {lang === 'hi' ? 'बहिष्कृत' : 'Excluded'}: {c.excludedTasks.join(', ')}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
