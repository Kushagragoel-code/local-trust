import { getStore } from '@/lib/store';
import { getCurrentLanguage, getCurrentUser } from '@/lib/session';
import { formatCasePriority, formatCaseStatus, formatIstDateTime } from '@/lib/i18n';
import { StatusBadge } from '@/components/AppShell';
import { CaseResolveButton } from '@/components/AdminActions';

export default async function AdminCasesPage() {
  const [user, lang] = await Promise.all([getCurrentUser(), getCurrentLanguage()]);
  const store = getStore();
  const cases = Array.from(store.complaints.values());
  const canResolve = Boolean(user?.roles.some((r) => r === 'support' || r === 'super_admin'));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[var(--lt-ink)]">
        {lang === 'hi' ? 'शिकायतें और सुरक्षा मामले' : 'Complaints & Safety Cases'}
      </h1>
      {cases.length === 0 ? (
        <div className="lt-card p-6 text-sm text-[var(--lt-ink-muted)]">
          {lang === 'hi' ? 'कोई खुला मामला नहीं है।' : 'No open cases.'}
        </div>
      ) : (
        <div className="grid gap-3.5">
          {cases.map((c) => (
            <div key={c.id} className="lt-card p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="font-medium text-[var(--lt-ink)]">{c.id}</strong>
                  <StatusBadge
                    label={formatCasePriority(lang, c.priority)}
                    tone={c.priority === 'critical_safety' ? 'danger' : 'warn'}
                  />
                  <StatusBadge
                    label={formatCaseStatus(lang, c.status)}
                    tone={c.status === 'resolved' ? 'success' : 'neutral'}
                  />
                </div>
                <p className="text-[var(--lt-ink-secondary)]">{c.summary}</p>
                <p className="text-xs text-[var(--lt-ink-muted)] lt-tabular">
                  {lang === 'hi' ? 'पावती समय-सीमा' : 'Ack due'}: {formatIstDateTime(c.acknowledgeDueAt)} •{' '}
                  {lang === 'hi' ? 'समाधान समय-सीमा' : 'Resolve due'}: {formatIstDateTime(c.resolveDueAt)}
                </p>
              </div>
              {canResolve && c.status !== 'resolved' && <CaseResolveButton caseId={c.id} lang={lang} />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
