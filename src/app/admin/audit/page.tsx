import { getStore } from '@/lib/store';
import { getCurrentLanguage } from '@/lib/session';
import { formatIstDateTime } from '@/lib/i18n';

export default async function AdminAuditPage() {
  const lang = await getCurrentLanguage();
  const logs = getStore().auditLogs;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[var(--lt-ink)]">
        {lang === 'hi' ? 'अपरिवर्तनीय एडमिन ऑडिट लॉग' : 'Immutable Admin Audit Log'}
      </h1>
      {logs.length === 0 ? (
        <div className="lt-card p-6 text-sm text-[var(--lt-ink-muted)]">
          {lang === 'hi' ? 'अभी कोई ऑडिट लॉग नहीं है।' : 'No audit events recorded yet.'}
        </div>
      ) : (
        <div className="lt-card divide-y divide-[var(--lt-border)] overflow-hidden">
          {logs.map((log) => (
            <div key={log.id} className="p-4 sm:p-5 text-sm flex flex-wrap justify-between items-center gap-2">
              <div className="text-[var(--lt-ink-secondary)]">
                <span className="font-mono text-xs bg-[var(--lt-surface-muted)] text-[var(--lt-ink)] px-2.5 py-1 rounded-full mr-2">{log.action}</span>
                <strong className="font-medium text-[var(--lt-ink)]">{log.actorId}</strong> ({log.actorRole}) • {log.subjectType} <code>{log.subjectId}</code> — {log.reason}
              </div>
              <span className="text-xs text-[var(--lt-ink-muted)] lt-tabular">{formatIstDateTime(log.createdAt)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
