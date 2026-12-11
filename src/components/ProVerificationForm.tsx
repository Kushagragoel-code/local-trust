'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import type { Language } from '@/modules/types';
import { formatErrorMessage } from '@/lib/i18n';

export function ProVerificationForm({ lang }: { lang: Language }) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
  const [locality, setLocality] = useState('Indiranagar');
  const [categoryId, setCategoryId] = useState<'cat-elec' | 'cat-plumb'>('cat-elec');
  const [experienceYears, setExperienceYears] = useState(3);
  const [referenceNotes, setReferenceNotes] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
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
      if (!res.ok || !data.ok) setError(formatErrorMessage(lang, data?.error));
      else router.push('/pro/status');
    } catch {
      setError(formatErrorMessage(lang, 'NETWORK_ERROR'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-xl mx-auto lt-card p-6 sm:p-7 space-y-5">
      <div className="flex items-center gap-3 text-[var(--lt-ink)]">
        <span className="w-10 h-10 rounded-xl bg-[var(--lt-surface-muted)] border border-[var(--lt-border)] flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5 text-[var(--lt-ink)]" strokeWidth={1.6} aria-hidden="true" />
        </span>
        <h1 className="text-xl sm:text-2xl font-medium tracking-[-0.02em] text-[var(--lt-ink)]">
          {lang === 'hi' ? 'कारीगर आधार और प्रोफ़ाइल विवरण' : 'Professional Aadhaar & Profile Details'}
        </h1>
      </div>

      <p className="text-xs text-[var(--lt-ink-muted)] leading-relaxed">
        {lang === 'hi'
          ? 'अपना सेवा विवरण भरें। मध्यस्थ प्लेटफॉर्म के रूप में हम केवल आपकी आधार पहचान सत्यापित करते हैं।'
          : 'Fill in your own service details. We only verify your Aadhaar identity as a mediator platform.'}
      </p>

      {error && (
        <div role="alert" className="rounded-[16px] bg-[var(--lt-danger-bg)] border border-[var(--lt-danger-border)] p-3.5 text-sm text-[var(--lt-danger-fg)]">
          {error}
        </div>
      )}

      <div>
        <label htmlFor="pro-verify-name" className="block text-sm font-medium text-[var(--lt-ink)] mb-1.5">
          {lang === 'hi' ? 'आधार के अनुसार पूरा नाम' : 'Full name as on Aadhaar'}
        </label>
        <input
          id="pro-verify-name"
          name="displayName"
          required
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          className="lt-input w-full px-3.5 py-2.5 text-sm min-h-[44px]"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pro-verify-locality" className="block text-sm font-medium text-[var(--lt-ink)] mb-1.5">
            {lang === 'hi' ? 'आधार क्षेत्र / इलाका' : 'Base locality'}
          </label>
          <input
            id="pro-verify-locality"
            name="locality"
            required
            value={locality}
            onChange={(e) => setLocality(e.target.value)}
            className="lt-input w-full px-3.5 py-2.5 text-sm min-h-[44px]"
          />
        </div>
        <div>
          <label htmlFor="pro-verify-category" className="block text-sm font-medium text-[var(--lt-ink)] mb-1.5">
            {lang === 'hi' ? 'स्व-घोषित सेवा श्रेणी' : 'Self-declared trade'}
          </label>
          <select
            id="pro-verify-category"
            name="categoryId"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value as 'cat-elec' | 'cat-plumb')}
            className="lt-input w-full px-3.5 py-2.5 text-sm min-h-[44px]"
          >
            <option value="cat-elec">{lang === 'hi' ? 'इलेक्ट्रीशियन' : 'Electrician'}</option>
            <option value="cat-plumb">{lang === 'hi' ? 'प्लंबर' : 'Plumber'}</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="pro-verify-experience" className="block text-sm font-medium text-[var(--lt-ink)] mb-1.5">
          {lang === 'hi' ? 'स्व-घोषित अनुभव (वर्ष)' : 'Self-declared experience (years)'}
        </label>
        <input
          id="pro-verify-experience"
          name="experienceYears"
          type="number"
          min={0}
          max={50}
          value={experienceYears}
          onChange={(e) => setExperienceYears(Number(e.target.value))}
          className="lt-input w-full px-3.5 py-2.5 text-sm min-h-[44px] lt-tabular"
        />
      </div>

      <div>
        <label htmlFor="pro-verify-notes" className="block text-sm font-medium text-[var(--lt-ink)] mb-1.5">
          {lang === 'hi' ? 'सेवा विवरण और संपर्क नोट्स' : 'Service description & reference notes'}
        </label>
        <textarea
          id="pro-verify-notes"
          name="referenceNotes"
          rows={2}
          required
          placeholder={
            lang === 'hi'
              ? 'आप किस प्रकार के बिजली या प्लंबिंग कार्य करते हैं, लिखें'
              : 'Describe the types of electrical or plumbing work you do'
          }
          value={referenceNotes}
          onChange={(e) => setReferenceNotes(e.target.value)}
          className="lt-input w-full px-3.5 py-2.5 text-sm"
        />
      </div>

      <label htmlFor="pro-verify-consent" className="flex items-start gap-3 text-xs text-[var(--lt-ink-secondary)] lt-card-muted p-4 rounded-[16px]">
        <input
          id="pro-verify-consent"
          name="consentAccepted"
          type="checkbox"
          checked={consentAccepted}
          onChange={(e) => setConsentAccepted(e.target.checked)}
          className="mt-0.5 accent-[var(--lt-accent)]"
        />
        <span className="leading-relaxed">
          {lang === 'hi'
            ? 'मैं पुष्टि करता/करती हूं कि मैं 18+ वर्ष का/की हूं और अपनी पहचान सत्यापित करने के लिए आधार का उपयोग करने की स्पष्ट सहमति देता/देती हूं। मेरी सेवा विवरण स्व-घोषित हैं।'
            : 'I confirm I am 18+ years old and give explicit consent to use my Aadhaar only for identity verification. My trade details are self-declared.'}
        </span>
      </label>

      <button
        type="submit"
        disabled={submitting}
        className="lt-btn-primary w-full px-6 py-3 text-sm disabled:opacity-50"
      >
        {submitting
          ? lang === 'hi'
            ? 'जमा हो रहा है'
            : 'Submitting'
          : lang === 'hi'
            ? 'आधार सत्यापन के लिए जमा करें'
            : 'Submit for Aadhaar verification'}
      </button>
    </form>
  );
}
