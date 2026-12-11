'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Language } from '@/modules/types';
import { formatErrorMessage } from '@/lib/i18n';

export function VerificationDecisionButtons({
  applicationId,
  categoryId,
  docId,
  lang = 'en',
}: {
  applicationId: string;
  categoryId: string;
  docId?: string;
  lang?: Language;
}) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const [aadhaarVerified, setAadhaarVerified] = useState(false);
  const [busy, setBusy] = useState(false);

  async function decide(decision: 'approved' | 'rejected' | 'information_required') {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    try {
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
      if (!res.ok || !data.ok) setMsg(formatErrorMessage(lang, data?.error));
      else router.refresh();
    } catch {
      setMsg(formatErrorMessage(lang, 'NETWORK_ERROR'));
    } finally {
      setBusy(false);
    }
  }

  async function inspectDoc() {
    if (!docId || busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ intent: 'access_doc', docId }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) setMsg(formatErrorMessage(lang, data?.error));
      else
        setMsg(
          lang === 'hi'
            ? `अल्पकालिक हस्ताक्षरित टोकन जारी (ऑडिट में दर्ज): ${data.token.slice(0, 8)}...`
            : `Short-lived signed token issued (logged in audit): ${data.token.slice(0, 8)}...`
        );
    } catch {
      setMsg(formatErrorMessage(lang, 'NETWORK_ERROR'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 pt-3 border-t border-[var(--lt-border)]">
      <div className="lt-card-muted rounded-[14px] p-3.5 text-xs">
        <label htmlFor={`aadhaar-check-${applicationId}`} className="flex items-center gap-2.5 font-medium text-[var(--lt-ink)]">
          <input
            id={`aadhaar-check-${applicationId}`}
            type="checkbox"
            checked={aadhaarVerified}
            onChange={(e) => setAadhaarVerified(e.target.checked)}
            className="accent-[var(--lt-accent)]"
          />
          <span>
            {lang === 'hi'
              ? 'आधार पहचान जांची और मिलान की गई (कारीगर विवरण स्व-घोषित हैं)'
              : 'Aadhaar identity checked & matched (worker details are self-declared)'}
          </span>
        </label>
      </div>

      {msg && (
        <div role="alert" className="text-xs text-[var(--lt-warn-fg)] bg-[var(--lt-warn-bg)] border border-[var(--lt-warn-border)] px-3 py-2 rounded-[12px]">
          {msg}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {docId && (
          <button
            type="button"
            disabled={busy}
            onClick={inspectDoc}
            className="lt-btn-secondary px-4 py-2 text-xs disabled:opacity-50"
          >
            {lang === 'hi' ? 'आधार दस्तावेज़ देखें (ऑडिटेड)' : 'Inspect Aadhaar document (audited)'}
          </button>
        )}
        <button
          type="button"
          disabled={!aadhaarVerified || busy}
          onClick={() => decide('approved')}
          className="rounded-full bg-[var(--lt-verified-solid)] text-[#FAF7F2] px-4 py-2 text-xs font-medium hover:opacity-95 disabled:opacity-40 transition-opacity"
        >
          {lang === 'hi' ? 'स्वीकृत करें (आधार सत्यापित)' : 'Approve (Aadhaar verified)'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => decide('information_required')}
          className="rounded-full bg-[var(--lt-warn-solid)] text-[#FAF7F2] px-4 py-2 text-xs font-medium hover:opacity-95 disabled:opacity-50 transition-opacity"
        >
          {lang === 'hi' ? 'जानकारी मांगें' : 'Request info'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => decide('rejected')}
          className="rounded-full bg-[var(--lt-danger-solid)] text-[#FAF7F2] px-4 py-2 text-xs font-medium hover:opacity-95 disabled:opacity-50 transition-opacity"
        >
          {lang === 'hi' ? 'अस्वीकार करें' : 'Reject'}
        </button>
      </div>
    </div>
  );
}

export function UserSuspendButton({
  userId,
  currentStatus,
  lang = 'en',
}: {
  userId: string;
  currentStatus: string;
  lang?: Language;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    if (busy) return;
    setBusy(true);
    setError(null);
    const next = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intent: 'set_user_status',
          targetUserId: userId,
          accountStatus: next,
          reason: `Admin toggled status to ${next}`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) setError(formatErrorMessage(lang, data?.error));
      else router.refresh();
    } catch {
      setError(formatErrorMessage(lang, 'NETWORK_ERROR'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={busy}
        onClick={toggle}
        className="lt-btn-secondary px-4 py-1.5 text-xs disabled:opacity-50"
      >
        {currentStatus === 'active'
          ? lang === 'hi'
            ? 'निलंबित करें'
            : 'Suspend'
          : lang === 'hi'
            ? 'पुनः सक्रिय करें'
            : 'Reactivate'}
      </button>
      {error && <span className="text-[11px] text-[var(--lt-danger-fg)]">{error}</span>}
    </div>
  );
}

export function CaseResolveButton({ caseId, lang = 'en' }: { caseId: string; lang?: Language }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function resolve() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/admin', {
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
      const data = await res.json();
      if (!res.ok || !data.ok) setError(formatErrorMessage(lang, data?.error));
      else router.refresh();
    } catch {
      setError(formatErrorMessage(lang, 'NETWORK_ERROR'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={busy}
        onClick={resolve}
        className="lt-btn-primary px-4 py-1.5 text-xs disabled:opacity-50"
      >
        {lang === 'hi' ? 'सुलझाया हुआ चिह्नित करें' : 'Mark resolved'}
      </button>
      {error && <span className="text-[11px] text-[var(--lt-danger-fg)]">{error}</span>}
    </div>
  );
}
