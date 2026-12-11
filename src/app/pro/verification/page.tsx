'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';

export default function ProVerificationPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
  const [locality, setLocality] = useState('Indiranagar');
  const [categoryId, setCategoryId] = useState<'cat-elec' | 'cat-plumb'>('cat-elec');
  const [experienceYears, setExperienceYears] = useState(3);
  const [referenceNotes, setReferenceNotes] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        intent: 'pro_apply',
        displayName,
        locality,
        zoneId: 'zone-blr-ind',
        categoryIds: [categoryId],
        experienceYears,
        identityRoute: 'aadhaar_offline_consented',
        referenceNotes,
        consentAccepted,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) setError(data.error ?? 'Submission failed');
    else router.push('/pro/status');
  }

  return (
    <form onSubmit={onSubmit} className="max-w-xl mx-auto rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xs">
      <div className="flex items-center gap-2 text-teal-800">
        <ShieldCheck className="w-6 h-6" aria-hidden="true" />
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
          Professional Aadhaar &amp; Profile Details
        </h1>
      </div>

      <p className="text-xs text-slate-600">
        Fill in your own service details. We only verify your Aadhaar identity as a mediator platform.
      </p>

      {error && (
        <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div>
        <label className="block text-sm font-semibold mb-1">Full name (as on Aadhaar)</label>
        <input
          type="text"
          required
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2 min-h-[44px]"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-semibold mb-1">Trade Category</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value as 'cat-elec' | 'cat-plumb')}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 bg-white min-h-[44px]"
          >
            <option value="cat-elec">Electrician (इलेक्ट्रीशियन)</option>
            <option value="cat-plumb">Plumber (प्लंबर)</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1">Years of experience (self-declared)</label>
          <input
            type="number"
            min={0}
            value={experienceYears}
            onChange={(e) => setExperienceYears(Number(e.target.value))}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 min-h-[44px]"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold mb-1">Base locality</label>
        <input
          type="text"
          required
          value={locality}
          onChange={(e) => setLocality(e.target.value)}
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2 min-h-[44px]"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold mb-1">Bio / services you offer (self-declared)</label>
        <input
          type="text"
          value={referenceNotes}
          onChange={(e) => setReferenceNotes(e.target.value)}
          placeholder="e.g., 5 yrs experience in residential wiring & plumbing"
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2 min-h-[44px]"
        />
      </div>

      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          checked={consentAccepted}
          onChange={(e) => setConsentAccepted(e.target.checked)}
          className="mt-1"
        />
        <span>I explicitly consent to Aadhaar identity verification under the DPDP privacy notice.</span>
      </label>

      <button type="submit" className="w-full sm:w-auto rounded-xl bg-teal-700 text-white font-bold px-6 py-3 text-sm hover:bg-teal-800">
        Submit for Aadhaar check
      </button>
    </form>
  );
}
