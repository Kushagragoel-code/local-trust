import { getStore } from '@/lib/store';
import { formatIstDateTime } from '@/lib/i18n';
import { StatusBadge } from '@/components/AppShell';
import { CaseResolveButton } from '@/components/AdminActions';

export default function AdminCasesPage() {
  const store = getStore();
  const cases = Array.from(store.complaints.values());

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Complaints &amp; Safety Cases</h1>
      {cases.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
          No open cases.
        </div>
      ) : (
        <div className="grid gap-3">
          {cases.map((c) => (
            <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1 text-sm">
                <div className="flex items-center gap-2">
                  <strong>{c.id}</strong>
                  <StatusBadge label={c.priority} tone={c.priority === 'critical_safety' ? 'danger' : 'warn'} />
                  <StatusBadge label={c.status} tone={c.status === 'resolved' ? 'success' : 'neutral'} />
                </div>
                <p>{c.summary}</p>
                <p className="text-xs text-slate-500">
                  Ack due: {formatIstDateTime(c.acknowledgeDueAt)} • Resolve due: {formatIstDateTime(c.resolveDueAt)}
                </p>
              </div>
              {c.status !== 'resolved' && <CaseResolveButton caseId={c.id} />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
