import { getStore } from '@/lib/store';
import { formatIstDateTime } from '@/lib/i18n';

export default function AdminAuditPage() {
  const logs = getStore().auditLogs;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Immutable Admin Audit Log</h1>
      <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
        {logs.map((log) => (
          <div key={log.id} className="p-4 text-sm flex flex-wrap justify-between gap-2">
            <div>
              <span className="font-mono text-xs bg-slate-100 px-2 py-0.5 rounded mr-2">{log.action}</span>
              <strong>{log.actorId}</strong> ({log.actorRole}) on {log.subjectType} <code>{log.subjectId}</code> — {log.reason}
            </div>
            <span className="text-xs text-slate-400">{formatIstDateTime(log.createdAt)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
