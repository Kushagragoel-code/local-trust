'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Power, MessageSquare, Phone, CheckCircle2, Navigation, FileText } from 'lucide-react';
import type { Booking, Language, PaymentRecord } from '@/modules/types';
import { formatErrorMessage, t } from '@/lib/i18n';
import { ChatDrawer } from '@/components/ChatDrawer';

export function ProOnlineToggle({
  isOnline,
  chosenRadiusM,
  lang,
}: {
  isOnline: boolean;
  chosenRadiusM: number;
  lang: Language;
}) {
  const router = useRouter();
  const [radius, setRadius] = useState(chosenRadiusM);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function toggle(next: boolean) {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ intent: 'toggle_pro_online', isOnline: next, chosenRadiusM: radius }),
      });
      const data = await res.json();
      if (!res.ok) setMsg(formatErrorMessage(lang, data?.error));
      else router.refresh();
    } catch {
      setMsg(formatErrorMessage(lang, 'NETWORK_ERROR'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {msg && <span className="text-xs text-[var(--lt-danger-fg)] bg-[var(--lt-danger-bg)] px-2.5 py-1 rounded-full">{msg}</span>}
      <select
        id="pro-travel-radius"
        name="chosenRadiusM"
        aria-label={lang === 'hi' ? 'सेवा दूरी सीमा' : 'Travel radius'}
        value={radius}
        onChange={(e) => setRadius(Number(e.target.value))}
        className="rounded-full border border-white/20 bg-white/10 text-[#FAF7F2] px-4 py-2 text-sm min-h-[44px] focus:outline-none focus:ring-2 focus:ring-white/40"
      >
        <option value={2000} className="bg-[var(--lt-surface)] text-[var(--lt-ink)]">2 km</option>
        <option value={3000} className="bg-[var(--lt-surface)] text-[var(--lt-ink)]">3 km</option>
        <option value={4000} className="bg-[var(--lt-surface)] text-[var(--lt-ink)]">4 km</option>
        <option value={5000} className="bg-[var(--lt-surface)] text-[var(--lt-ink)]">
          {lang === 'hi' ? '5 किमी (सीमा)' : '5 km (cap)'}
        </option>
      </select>
      <button
        type="button"
        disabled={busy}
        onClick={() => toggle(!isOnline)}
        className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition-[background-color,transform] duration-150 disabled:opacity-50 ${
          isOnline
            ? 'bg-[#E6EFE7] text-[#1E462C] hover:bg-[#FAF7F2]'
            : 'bg-[#FAF7F2] text-[#1F1B16] hover:bg-[#E8E2D8]'
        }`}
      >
        <Power className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
        {isOnline ? t(lang, 'goOffline') : t(lang, 'goOnline')}
      </button>
    </div>
  );
}

export function ProJobActions({
  booking,
  customerPhone,
  payment,
  lang,
}: {
  booking: Booking;
  customerPhone?: string;
  payment?: PaymentRecord;
  lang: Language;
}) {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [scope, setScope] = useState('');
  const [labourInr, setLabourInr] = useState('450');
  const [materialsInr, setMaterialsInr] = useState('250');
  const [summary, setSummary] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  async function act(action: string, extra: Record<string, unknown> = {}) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/bookings?intent=action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: booking.id, action, ...extra }),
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

  async function submitQuote() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: booking.id,
          scopeDescription: scope.trim() || (lang === 'hi' ? 'जांच के बाद तय काम' : 'Inspection repair scope'),
          labourPaise: Math.max(0, Math.round(Number(labourInr || 0) * 100)),
          materialsPaise: Math.max(0, Math.round(Number(materialsInr || 0) * 100)),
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

  async function confirmPayment(received: boolean) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ intent: 'confirm', bookingId: booking.id, received }),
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
    <div className="space-y-4">
      {error && (
        <div role="alert" className="rounded-[18px] bg-[var(--lt-danger-bg)] border border-[var(--lt-danger-border)] p-3.5 text-sm text-[var(--lt-danger-fg)]">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          className="lt-btn-secondary px-4 py-2.5 text-sm"
        >
          <MessageSquare className="w-4 h-4 text-[var(--lt-ink-secondary)]" strokeWidth={1.6} aria-hidden="true" />
          {lang === 'hi' ? 'ग्राहक से चैट करें' : 'Chat with Customer'}
        </button>
        <a
          href={`tel:${customerPhone ?? '+919845000001'}`}
          className="lt-btn-secondary px-4 py-2.5 text-sm"
        >
          <Phone className="w-4 h-4 text-[var(--lt-ink-secondary)]" strokeWidth={1.6} aria-hidden="true" />
          {lang === 'hi' ? 'ग्राहक को कॉल करें' : 'Call Customer'}
        </a>
      </div>

      {booking.status === 'requested' && (
        <div className="rounded-[20px] border border-[var(--lt-warn-border)] bg-[var(--lt-warn-bg)] p-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => act('accept')}
            className="lt-btn-primary flex-1 min-w-[160px] px-5 py-3 text-base"
          >
            {t(lang, 'acceptJob')}
          </button>
          <button
            type="button"
            onClick={() => act('reject', { reason: 'Schedule conflict' })}
            className="lt-btn-secondary px-5 py-3 text-base"
          >
            {t(lang, 'declineJob')}
          </button>
        </div>
      )}

      {booking.status === 'accepted' && (
        <button
          type="button"
          onClick={() => act('on_the_way')}
          className="lt-btn-primary w-full sm:w-auto px-6 py-3 text-base"
        >
          <Navigation className="w-4 h-4" strokeWidth={1.6} aria-hidden="true" />
          {t(lang, 'onTheWay')}
        </button>
      )}

      {['accepted', 'on_the_way'].includes(booking.status) && (
        <div className="lt-card p-6 space-y-3">
          <label htmlFor="arrivalCode" className="block text-sm font-medium text-[var(--lt-ink)]">
            {lang === 'hi' ? 'ग्राहक से मिला 4-अंकों का आगमन कोड डालें' : 'Enter 4-digit customer arrival code'}
          </label>
          <div className="flex flex-wrap gap-2.5">
            <input
              id="arrivalCode"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="1234"
              className="lt-input px-4 py-2 text-lg font-mono tracking-widest min-h-[44px] w-36 lt-tabular"
            />
            <button
              type="button"
              onClick={() => act('verify_arrival_code', { code })}
              className="lt-btn-primary px-5 py-2.5 text-sm"
            >
              {t(lang, 'verifyArrival')}
            </button>
          </div>
        </div>
      )}

      {booking.priceMode === 'inspection' &&
        ['arrived', 'awaiting_quote_approval', 'in_progress'].includes(booking.status) && (
        <div className="lt-card p-6 space-y-4">
          <h3 className="font-medium text-[var(--lt-ink)] flex items-center gap-2">
            <FileText className="w-4 h-4 text-[var(--lt-ink-secondary)]" strokeWidth={1.6} aria-hidden="true" />
            {t(lang, 'sendQuote')}
          </h3>
          <div>
            <label htmlFor="pro-quote-scope" className="block text-xs text-[var(--lt-ink-muted)] mb-1.5">
              {lang === 'hi' ? 'काम का विवरण' : 'Scope description'}
            </label>
            <input
              id="pro-quote-scope"
              name="scopeDescription"
              type="text"
              placeholder={lang === 'hi' ? 'काम का विवरण (जैसे ब्रास एंगल वाल्व बदलना)' : 'Scope description'}
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              className="lt-input w-full px-3.5 py-2 text-sm min-h-[44px]"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="pro-quote-labour" className="block text-xs text-[var(--lt-ink-muted)] mb-1.5">
                {lang === 'hi' ? 'मेहनताना (INR)' : 'Labour (INR)'}
              </label>
              <input
                id="pro-quote-labour"
                name="labourInr"
                type="number"
                min={0}
                value={labourInr}
                onChange={(e) => setLabourInr(e.target.value)}
                className="lt-input w-full px-3.5 py-2 text-sm min-h-[44px] lt-tabular"
              />
            </div>
            <div>
              <label htmlFor="pro-quote-materials" className="block text-xs text-[var(--lt-ink-muted)] mb-1.5">
                {lang === 'hi' ? 'सामान की कीमत (INR)' : 'Materials (INR)'}
              </label>
              <input
                id="pro-quote-materials"
                name="materialsInr"
                type="number"
                min={0}
                value={materialsInr}
                onChange={(e) => setMaterialsInr(e.target.value)}
                className="lt-input w-full px-3.5 py-2 text-sm min-h-[44px] lt-tabular"
              />
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={submitQuote}
            className="lt-btn-primary px-6 py-2.5 text-sm disabled:opacity-50"
          >
            {t(lang, 'sendQuote')}
          </button>
        </div>
      )}

      {booking.status === 'in_progress' && (
        <div className="rounded-[20px] border border-[var(--lt-verified-border)] bg-[var(--lt-verified-bg)] p-6 space-y-3">
          <label htmlFor="completionSummary" className="block text-sm font-medium text-[var(--lt-verified-fg)]">
            {lang === 'hi' ? 'पूरे हुए काम का विवरण लिखें' : 'Work summary to request completion'}
          </label>
          <div className="flex flex-wrap gap-2.5">
            <input
              id="completionSummary"
              type="text"
              placeholder={lang === 'hi' ? 'जैसे: नया स्विच लगाया और जांच की' : 'Describe completed work'}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="lt-input flex-1 min-w-[200px] px-3.5 py-2 text-sm min-h-[44px]"
            />
            <button
              type="button"
              onClick={() => act('request_completion', { summary: summary || 'Work completed as agreed.' })}
              className="lt-btn-primary px-5 py-2.5 text-sm"
            >
              <CheckCircle2 className="w-4 h-4" strokeWidth={1.6} aria-hidden="true" />
              {t(lang, 'markComplete')}
            </button>
          </div>
        </div>
      )}

      {payment && payment.status === 'customer_reported_paid' && (
        <div className="rounded-[20px] border border-[var(--lt-warn-border)] bg-[var(--lt-warn-bg)] p-6 space-y-3">
          <p className="text-sm font-medium text-[var(--lt-warn-fg)]">
            {lang === 'hi'
              ? `ग्राहक ने ${payment.method === 'cash' ? 'नकद' : 'UPI'} से भुगतान दर्ज किया है। क्या आपको राशि मिल गई?`
              : `Customer reported direct ${payment.method} payment. Did you receive it?`}
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => confirmPayment(true)}
              className="rounded-full bg-[var(--lt-verified-solid)] text-[#FAF7F2] font-medium px-5 py-2.5 text-sm hover:opacity-90 transition-opacity"
            >
              {t(lang, 'confirmReceipt')}
            </button>
            <button
              type="button"
              onClick={() => confirmPayment(false)}
              className="rounded-full border border-[var(--lt-danger-border)] bg-[var(--lt-danger-bg)] text-[var(--lt-danger-fg)] font-medium px-5 py-2.5 text-sm hover:opacity-90 transition-opacity"
            >
              {t(lang, 'disputePayment')}
            </button>
          </div>
        </div>
      )}

      {chatOpen && (
        <ChatDrawer
          threadId={`${booking.customerId}:${booking.professionalId}`}
          peerName={lang === 'hi' ? 'ग्राहक' : 'Customer'}
          currentUserId={booking.professionalId}
          lang={lang}
          onClose={() => setChatOpen(false)}
        />
      )}
    </div>
  );
}
