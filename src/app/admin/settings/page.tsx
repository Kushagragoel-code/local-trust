import { getStore } from '@/lib/store';

export default function AdminSettingsPage() {
  const store = getStore();
  const zones = Array.from(store.zones.values());
  const categories = Array.from(store.categories.values());

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Zones, Categories &amp; Policy Configuration</h1>

      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
        <h2 className="font-bold text-lg">Service Zones</h2>
        {zones.map((z) => (
          <div key={z.id} className="text-sm border-t border-slate-100 pt-2 first:border-t-0">
            <strong>{z.city} — {z.name}</strong> • Radius cap: {z.pilotRadiusCapM / 1000} km • Support: {z.supportHoursStart}–{z.supportHoursEnd} IST
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
        <h2 className="font-bold text-lg">Category Task Boundaries</h2>
        {categories.map((c) => (
          <div key={c.id} className="text-sm border-t border-slate-100 pt-2 first:border-t-0 space-y-1">
            <div><strong>{c.nameEn}</strong> ({c.isActive ? 'Active' : 'Deferred to Phase 2'})</div>
            <div className="text-xs text-slate-600">Allowed: {c.allowedTasks.join(', ')}</div>
            <div className="text-xs text-rose-700">Excluded: {c.excludedTasks.join(', ')}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
