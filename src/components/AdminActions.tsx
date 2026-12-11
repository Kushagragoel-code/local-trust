'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export function VerificationDecisionButtons({
  applicationId,
  categoryId,
  docId,
}: {
  applicationId: string;
  categoryId: string;
  docId?: string;
}) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const [aadhaarVerified, setAadhaarVerified] = useState(false);

  async function decide(decision: 'approved' | 'rejected' | 'information_required') {
    setMsg(null);
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        intent: 'decide_verification',
        applicationId,
        categoryId,
        decision,
        reason: decision === 'approved' ? 'Aadhaar verified' : `Verifier ${decision}`,
        aadhaarVerified: decision === 'approved' ? aadhaarVerified : undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) setMsg(data.error ?? 'Denied');
    else router.refresh();
  }

  async function inspectDoc() {
    if (!docId) return;
    setMsg(null);
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ intent: 'access_doc', docId }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) setMsg(data.error ?? 'Access denied');
    else setMsg(`Short-lived signed token issued (logged in audit): ${data.token.slice(0, 8)}...`);
  }

  return (
    <div className="space-y-3 pt-2 border-t border-slate-100">
      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs">
        <label className="flex items-center gap-2 font-semibold text-slate-900">
          <input type="checkbox" checked={aadhaarVerified} onChange={(e) => setAadhaarVerified(e.target.checked)} />
          <span>Aadhaar identity checked &amp; matched (worker details are self-declared)</span>
        </label>
      </div>

      {msg && <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 p-2 rounded">{msg}</div>}
      <div className="flex flex-wrap gap-2">
        {docId && (
          <button
            type="button"
            onClick={inspectDoc}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold hover:bg-slate-50"
          >
            Inspect Aadhaar document (audited)
          </button>
        )}
        <button
          type="button"
          disabled={!aadhaarVerified}
          onClick={() => decide('approved')}
          className="rounded-lg bg-emerald-700 text-white px-3 py-2 text-xs font-semibold hover:bg-emerald-800 disabled:opacity-40"
        >
          Approve (Aadhaar verified)
        </button>
        <button
          type="button"
          onClick={() => decide('information_required')}
          className="rounded-lg bg-amber-600 text-white px-3 py-2 text-xs font-semibold hover:bg-amber-700"
        >
          Request info
        </button>
        <button
          type="button"
          onClick={() => decide('rejected')}
          className="rounded-lg bg-rose-700 text-white px-3 py-2 text-xs font-semibold hover:bg-rose-800"
        >
          Reject
        </button>
      </div>
    </div>
  );
}

export function UserSuspendButton({ userId, currentStatus }: { userId: string; currentStatus: string }) {
  const router = useRouter();
  async function toggle() {
    const next = currentStatus === 'active' ? 'suspended' : 'active';
    await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        intent: 'set_user_status',
        targetUserId: userId,
        accountStatus: next,
        reason: `Admin toggled status to ${next}`,
      }),
    });
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"
    >
      {currentStatus === 'active' ? 'Suspend' : 'Reactivate'}
    </button>
  );
}

export function CaseResolveButton({ caseId }: { caseId: string }) {
  const router = useRouter();
  async function resolve() {
    await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        intent: 'update_case',
        caseId,
        status: 'resolved',
        remedyProposed: 'Reinspection scheduled',
        resolutionNotes: 'Resolved by support owner',
      }),
    });
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={resolve}
      className="rounded-lg bg-teal-700 text-white px-3 py-1.5 text-xs font-semibold hover:bg-teal-800"
    >
      Mark resolved
    </button>
  );
}
