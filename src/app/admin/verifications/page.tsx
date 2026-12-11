import { getStore } from '@/lib/store';
import { StatusBadge } from '@/components/AppShell';
import { VerificationDecisionButtons } from '@/components/AdminActions';

export default function AdminVerificationsPage() {
  const store = getStore();
  const apps = Array.from(store.verificationApplications.values());

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Verification Queue</h1>
        <p className="text-sm text-slate-600">
          Identity documents are restricted to Verifier and Super-Admin roles. Every access is logged.
        </p>
      </div>

      <div className="grid gap-4">
        {apps.map((app) => {
          const pro = store.professionals.get(app.professionalId);
          return (
            <div key={app.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-bold text-lg">{pro?.displayName ?? app.professionalId}</h2>
                  <p className="text-xs text-slate-500">
                    Route: {app.identityRoute} • Experience: {app.experienceYears} yrs • Consent: {app.consentNoticeVersion}
                  </p>
                </div>
                <StatusBadge label={app.status.replaceAll('_', ' ')} tone={app.status === 'approved' ? 'success' : 'warn'} />
              </div>
              <p className="text-sm text-slate-700">References: {app.referenceNotes}</p>
              <VerificationDecisionButtons
                applicationId={app.id}
                categoryId={app.requestedCategoryIds[0] ?? 'cat-plumb'}
                docId={app.documents[0]?.id}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
