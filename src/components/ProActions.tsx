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
      {msg && <span className="text-xs text-rose-200">{msg}</span>}
      <select
        id="pro-travel-radius"
        name="chosenRadiusM"
        aria-label={lang === 'hi' ? 'सेवा दूरी सीमा' : 'Travel radius'}
        value={radius}
        onChange={(e) => setRadius(Number(e.target.value))}
        className="rounded-xl border border-white/20 bg-white/10 text-white px-3 py-2 text-sm min-h-[44px]"
      >
        <option value={2000} className="text-slate-900">2 km</option>
        <option value={3000} className="text-slate-900">3 km</option>
        <option value={4000} className="text-slate-900">4 km</option>
        <option value={5000} className="text-slate-900">
          {lang === 'hi' ? '5 किमी (सीमा)' : '5 km (cap)'}
        </option>
      </select>
      <button
        type="button"
        disabled={busy}
        onClick={() => toggle(!isOnline)}
        className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold shadow-sm transition disabled:opacity-50 ${
          isOnline
            ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
            : 'bg-white text-slate-900 hover:bg-slate-100'
        }`}
      >
        <Power className="w-4 h-4" aria-hidden="true" />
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
        <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          <MessageSquare className="w-4 h-4 text-teal-700" aria-hidden="true" />
          {lang === 'hi' ? 'ग्राहक से चैट करें' : 'Chat with Customer'}
        </button>
        <a
          href={`tel:${customerPhone ?? '+919845000001'}`}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 min-h-[44px]"
        >
          <Phone className="w-4 h-4 text-teal-700" aria-hidden="true" />
          {lang === 'hi' ? 'ग्राहक को कॉल करें' : 'Call Customer'}
        </a>
      </div>

      {booking.status === 'requested' && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => act('accept')}
            className="flex-1 min-w-[160px] rounded-xl bg-teal-700 text-white font-bold px-5 py-3 text-base hover:bg-teal-800"
          >
            {t(lang, 'acceptJob')}
          </button>
          <button
            type="button"
            onClick={() => act('reject', { reason: 'Schedule conflict' })}
            className="rounded-xl border border-slate-300 bg-white text-slate-800 font-semibold px-5 py-3 text-base hover:bg-slate-50"
          >
            {t(lang, 'declineJob')}
          </button>
        </div>
      )}

      {booking.status === 'accepted' && (
        <button
          type="button"
          onClick={() => act('on_the_way')}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 text-white font-bold px-6 py-3 text-base hover:bg-teal-800"
        >
          <Navigation className="w-4 h-4" aria-hidden="true" />
          {t(lang, 'onTheWay')}
        </button>
      )}

      {['accepted', 'on_the_way'].includes(booking.status) && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-xs">
          <label htmlFor="arrivalCode" className="block text-sm font-bold text-slate-900">
            {lang === 'hi' ? 'ग्राहक से मिला 4-अंकों का आगमन कोड डालें' : 'Enter 4-digit customer arrival code'}
          </label>
          <div className="flex gap-2">
            <input
              id="arrivalCode"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="1234"
              className="rounded-xl border border-slate-300 px-4 py-2 text-lg font-mono tracking-widest min-h-[44px] w-36"
            />
            <button
              type="button"
              onClick={() => act('verify_arrival_code', { code })}
              className="rounded-xl bg-teal-700 text-white font-bold px-5 py-2.5 text-sm hover:bg-teal-800"
            >
              {t(lang, 'verifyArrival')}
            </button>
          </div>
        </div>
      )}

      {booking.priceMode === 'inspection' &&
        ['arrived', 'awaiting_quote_approval', 'in_progress'].includes(booking.status) && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-xs">
          <h3 className="font-bold flex items-center gap-2">
            <FileText className="w-4 h-4 text-teal-700" aria-hidden="true" />
            {t(lang, 'sendQuote')}
          </h3>
          <div>
            <label htmlFor="pro-quote-scope" className="block text-xs text-slate-600 mb-1">
              {lang === 'hi' ? 'काम का विवरण' : 'Scope description'}
            </label>
            <input
              id="pro-quote-scope"
              name="scopeDescription"
              type="text"
              placeholder={lang === 'hi' ? 'काम का विवरण (जैसे ब्रास एंगल वाल्व बदलना)' : 'Scope description'}
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm min-h-[44px]"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="pro-quote-labour" className="block text-xs text-slate-600 mb-1">
                {lang === 'hi' ? 'मेहनताना (INR)' : 'Labour (INR)'}
              </label>
              <input
                id="pro-quote-labour"
                name="labourInr"
                type="number"
                min={0}
                value={labourInr}
                onChange={(e) => setLabourInr(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm min-h-[44px]"
              />
            </div>
            <div>
              <label htmlFor="pro-quote-materials" className="block text-xs text-slate-600 mb-1">
                {lang === 'hi' ? 'सामान की कीमत (INR)' : 'Materials (INR)'}
              </label>
              <input
                id="pro-quote-materials"
                name="materialsInr"
                type="number"
                min={0}
                value={materialsInr}
                onChange={(e) => setMaterialsInr(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm min-h-[44px]"
              />
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={submitQuote}
            className="rounded-xl bg-slate-900 text-white font-semibold px-5 py-2.5 text-sm hover:bg-slate-800 disabled:opacity-50"
          >
            {t(lang, 'sendQuote')}
          </button>
        </div>
      )}

      {booking.status === 'in_progress' && (
        <div className="rounded-2xl border border-teal-200 bg-teal-50 p-5 space-y-3">
          <label htmlFor="completionSummary" className="block text-sm font-bold text-teal-950">
            {lang === 'hi' ? 'पूरे हुए काम का विवरण लिखें' : 'Work summary to request completion'}
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id="completionSummary"
              type="text"
              placeholder={lang === 'hi' ? 'जैसे: नया स्विच लगाया और जांच की।' : 'Describe completed work...'}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="flex-1 min-w-[200px] rounded-xl border border-teal-300 bg-white px-3.5 py-2 text-sm min-h-[44px]"
            />
            <button
              type="button"
              onClick={() => act('request_completion', { summary: summary || 'Work completed as agreed.' })}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 text-white font-bold px-5 py-2.5 text-sm hover:bg-teal-800"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              {t(lang, 'markComplete')}
            </button>
          </div>
        </div>
      )}

      {payment && payment.status === 'customer_reported_paid' && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 space-y-3">
          <p className="text-sm font-bold text-amber-950">
            {lang === 'hi'
              ? `ग्राहक ने ${payment.method === 'cash' ? 'नकद' : 'UPI'} से भुगतान दर्ज किया है। क्या आपको राशि मिल गई?`
              : `Customer reported direct ${payment.method} payment. Did you receive it?`}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => confirmPayment(true)}
              className="rounded-xl bg-emerald-700 text-white font-bold px-4 py-2.5 text-sm"
            >
              {t(lang, 'confirmReceipt')}
            </button>
            <button
              type="button"
              onClick={() => confirmPayment(false)}
              className="rounded-xl border border-rose-300 bg-white text-rose-800 font-semibold px-4 py-2.5 text-sm"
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
