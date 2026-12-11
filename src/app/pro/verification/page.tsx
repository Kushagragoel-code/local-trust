'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function ProVerificationPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
  const [locality, setLocality] = useState('Indiranagar');
  const [experienceYears, setExperienceYears] = useState(3);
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
        categoryIds: ['cat-elec'],
        experienceYears,
        identityRoute: 'govt_id_manual',
        referenceNotes: 'Local hardware reference',
        consentAccepted,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) setError(data.error ?? 'Submission failed');
    else router.push('/pro/status');
  }

  return (
    <form onSubmit={onSubmit} className="max-w-xl mx-auto rounded-xl border border-slate-200 bg-white p-6 space-y-4">
      <h1 className="text-2xl font-bold">Professional Verification Application</h1>
      {error && <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-sm text-rose-800">{error}</div>}
      <div>
        <label className="block text-sm font-semibold">Full name</label>
        <input
          type="text"
          required
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 min-h-[44px]"
        />
      </div>
      <div>
        <label className="block text-sm font-semibold">Base locality</label>
        <input
          type="text"
          required
          value={locality}
          onChange={(e) => setLocality(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 min-h-[44px]"
        />
      </div>
      <div>
        <label className="block text-sm font-semibold">Years of experience</label>
        <input
          type="number"
          min={0}
          value={experienceYears}
          onChange={(e) => setExperienceYears(Number(e.target.value))}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 min-h-[44px]"
        />
      </div>
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          checked={consentAccepted}
          onChange={(e) => setConsentAccepted(e.target.checked)}
          className="mt-1"
        />
        <span>I explicitly consent to identity and category skill verification under the DPDP privacy notice.</span>
      </label>
      <button type="submit" className="rounded-lg bg-teal-700 text-white font-semibold px-5 py-2.5 text-sm">
        Submit for manual review
      </button>
    </form>
  );
}
