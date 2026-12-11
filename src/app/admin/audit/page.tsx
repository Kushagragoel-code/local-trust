import { getStore } from '@/lib/store';
import { getCurrentLanguage } from '@/lib/session';
import { formatIstDateTime } from '@/lib/i18n';

export default async function AdminAuditPage() {
  const lang = await getCurrentLanguage();
  const logs = getStore().auditLogs;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">
        {lang === 'hi' ? 'अपरिवर्तनीय एडमिन ऑडिट लॉग' : 'Immutable Admin Audit Log'}
      </h1>
      {logs.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
          {lang === 'hi' ? 'अभी कोई ऑडिट लॉग नहीं है।' : 'No audit events recorded yet.'}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
          {logs.map((log) => (
            <div key={log.id} className="p-4 text-sm flex flex-wrap justify-between gap-2">
              <div>
                <span className="font-mono text-xs bg-slate-100 px-2 py-0.5 rounded mr-2">{log.action}</span>
                <strong>{log.actorId}</strong> ({log.actorRole}) • {log.subjectType} <code>{log.subjectId}</code> — {log.reason}
              </div>
              <span className="text-xs text-slate-600">{formatIstDateTime(log.createdAt)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
