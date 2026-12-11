'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MessageSquare, Phone } from 'lucide-react';
import type { Booking, Language, PaymentRecord, Quote } from '@/modules/types';
import { formatInrFromPaise, t } from '@/lib/i18n';
import { ChatDrawer } from '@/components/ChatDrawer';

export function CustomerBookingActions({
  booking,
  proName,
  latestQuote,
  payment,
  hasReview,
  lang,
}: {
  booking: Booking;
  proName: string;
  latestQuote?: Quote;
  payment?: PaymentRecord;
  hasReview: boolean;
  lang: Language;
}) {
  const router = useRouter();
  const [arrivalCode, setArrivalCode] = useState<string | null>(null);
  const [payMethod, setPayMethod] = useState<'upi_direct' | 'cash'>('upi_direct');
  const [payRef, setPayRef] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [caseSummary, setCaseSummary] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);

  async function callBookingAction(action: string, extra: Record<string, unknown> = {}) {
    setFeedback(null);
    const res = await fetch('/api/bookings?intent=action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingId: booking.id, action, ...extra }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setFeedback(data.error ?? 'Action failed');
      return;
    }
    if (data.arrivalCode) setArrivalCode(data.arrivalCode);
    router.refresh();
  }

  async function decideQuote(decision: 'approved' | 'rejected') {
    if (!latestQuote) return;
    setFeedback(null);
    const res = await fetch('/api/quotes?intent=decide', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quoteId: latestQuote.id, decision }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setFeedback(data.error ?? 'Quote decision failed');
      return;
    }
    router.refresh();
  }

  async function submitPayment() {
    const amountPaise = latestQuote?.totalPaise ?? booking.disclosedFixedPricePaise ?? booking.disclosedVisitFeePaise;
    const res = await fetch('/api/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        intent: 'report',
        bookingId: booking.id,
        method: payMethod,
        amountPaise,
        transactionRef: payRef || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) setFeedback(data.error ?? 'Payment report failed');
    else router.refresh();
  }

  async function submitReview() {
    const res = await fetch('/api/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ intent: 'review', bookingId: booking.id, rating, comment }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) setFeedback(data.error ?? 'Review failed');
    else router.refresh();
  }

  async function openHelpCase() {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        intent: 'open_case',
        bookingId: booking.id,
        category: 'quality_rework',
        summary: caseSummary || 'Customer requested support review',
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) setFeedback(data.error ?? 'Could not open case');
    else
      setFeedback(
        lang === 'hi'
          ? `केस ${data.complaint.id} दर्ज हो गया। 48 घंटे में सहायता मिलेगी।`
          : `Case ${data.complaint.id} opened. Support responds within 48 hours.`
      );
  }

  return (
    <div className="space-y-4">
      {feedback && (
        <div role="alert" className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm text-amber-900">
          {feedback}
        </div>
      )}

      {/* Direct Call & Chat bar */}
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          <MessageSquare className="w-4 h-4 text-teal-700" aria-hidden="true" />
          {t(lang, 'chatPro')}
        </button>
        <a
          href="tel:+919845011111"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 min-h-[44px]"
        >
          <Phone className="w-4 h-4 text-teal-700" aria-hidden="true" />
          {t(lang, 'callPro')}
        </a>
      </div>

      {['accepted', 'on_the_way'].includes(booking.status) && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
          <h3 className="font-bold">
            {lang === 'hi' ? 'आगमन सत्यापन कोड' : 'Arrival verification code'}
          </h3>
          <p className="text-sm text-slate-600">
            {lang === 'hi'
              ? 'कारीगर के आने और पहचान जांचने के बाद ही यह कोड साझा करें।'
              : 'Share this single-use code only after checking the arriving professional.'}
          </p>
          {arrivalCode ? (
            <div className="text-2xl font-mono font-bold tracking-widest text-teal-800 bg-teal-50 inline-block px-4 py-2 rounded-xl">
              {arrivalCode}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => callBookingAction('issue_arrival_code')}
              className="rounded-xl bg-teal-700 text-white font-semibold px-4 py-2.5 text-sm hover:bg-teal-800"
            >
              {t(lang, 'generateArrivalCode')}
            </button>
          )}
        </div>
      )}

      {latestQuote && latestQuote.status === 'sent' && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-amber-950">
              {lang === 'hi'
                ? `कोटेशन v${latestQuote.versionNumber} मंजूरी के लिए तैयार है`
                : `Quote v${latestQuote.versionNumber} awaiting your approval`}
            </h3>
            <span className="font-bold text-lg text-amber-950">{formatInrFromPaise(latestQuote.totalPaise)}</span>
          </div>
          <p className="text-sm text-amber-900">{latestQuote.scopeDescription}</p>
          <ul className="text-sm text-amber-900 space-y-1">
            <li>{lang === 'hi' ? 'मेहनताना' : 'Labour'}: {formatInrFromPaise(latestQuote.labourPaise)}</li>
            <li>{lang === 'hi' ? 'सामान' : 'Materials'}: {formatInrFromPaise(latestQuote.materialsPaise)}</li>
            {latestQuote.visitFeeCreditPaise > 0 && (
              <li>
                {lang === 'hi' ? 'विज़िट शुल्क समायोजन' : 'Inspection fee credit'}: -{formatInrFromPaise(latestQuote.visitFeeCreditPaise)}
              </li>
            )}
          </ul>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => decideQuote('approved')}
              className="rounded-xl bg-teal-700 text-white font-semibold px-4 py-2.5 text-sm hover:bg-teal-800"
            >
              {lang === 'hi' ? `कोटेशन v${latestQuote.versionNumber} स्वीकार करें` : `Approve Quote v${latestQuote.versionNumber}`}
            </button>
            <button
              type="button"
              onClick={() => decideQuote('rejected')}
              className="rounded-xl border border-slate-300 bg-white text-slate-800 font-semibold px-4 py-2.5 text-sm hover:bg-slate-50"
            >
              {lang === 'hi' ? 'अस्वीकार करें (केवल विज़िट शुल्क)' : 'Decline quote (only inspection fee applies)'}
            </button>
          </div>
        </div>
      )}

      {booking.status === 'completion_pending' && (
        <div className="rounded-2xl border border-teal-300 bg-teal-50 p-5 space-y-3">
          <h3 className="font-bold text-teal-950">
            {lang === 'hi' ? 'कारीगर ने काम पूरा होने की सूचना दी है' : 'Professional marked work complete'}
          </h3>
          <p className="text-sm text-teal-900">{booking.completionSummary}</p>
          <button
            type="button"
            onClick={() => callBookingAction('confirm_completion')}
            className="rounded-xl bg-teal-700 text-white font-semibold px-4 py-2.5 text-sm hover:bg-teal-800"
          >
            {t(lang, 'confirmWorkDone')}
          </button>
        </div>
      )}

      {booking.status === 'completed' && (!payment || payment.status === 'due') && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <h3 className="font-bold">{t(lang, 'recordPayment')}</h3>
          <p className="text-xs text-slate-500">
            {lang === 'hi'
              ? 'कारीगर को सीधे भुगतान करें। इस साइट पर कभी भी UPI पिन या OTP न डालें।'
              : 'Pay the worker directly. Never enter a UPI PIN or banking OTP on this site.'}
          </p>
          <div className="flex flex-wrap gap-3">
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as 'upi_direct' | 'cash')}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="upi_direct">{lang === 'hi' ? 'सीधा UPI' : 'Direct UPI'}</option>
              <option value="cash">{lang === 'hi' ? 'नकद (Cash)' : 'Cash'}</option>
            </select>
            <input
              type="text"
              placeholder={lang === 'hi' ? 'UPI रेफरेंस / UTR (वैकल्पिक)' : 'Optional UPI UTR / ref'}
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm min-h-[44px]"
            />
            <button
              type="button"
              onClick={submitPayment}
              className="rounded-xl bg-teal-700 text-white font-semibold px-4 py-2.5 text-sm hover:bg-teal-800"
            >
              {t(lang, 'recordPayment')}
            </button>
          </div>
        </div>
      )}

      {booking.status === 'completed' && !hasReview && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <h3 className="font-bold">{lang === 'hi' ? 'पूरे काम की समीक्षा दें' : 'Rate completed job'}</h3>
          <div className="flex flex-wrap gap-3">
            <select
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{n} ★</option>
              ))}
            </select>
            <input
              type="text"
              placeholder={lang === 'hi' ? 'समय की पाबंदी और काम के बारे में लिखें...' : 'Share feedback on punctuality & work...'}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="flex-1 min-w-[200px] rounded-xl border border-slate-300 px-3 py-2 text-sm min-h-[44px]"
            />
            <button
              type="button"
              onClick={submitReview}
              className="rounded-xl bg-slate-900 text-white font-semibold px-4 py-2.5 text-sm hover:bg-slate-800"
            >
              {t(lang, 'submitReview')}
            </button>
          </div>
        </div>
      )}

      {['requested', 'accepted'].includes(booking.status) && (
        <button
          type="button"
          onClick={() => callBookingAction('cancel', { reason: 'Customer cancelled before work' })}
          className="rounded-xl border border-rose-300 text-rose-800 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-rose-50"
        >
          {t(lang, 'cancelBooking')}
        </button>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
        <h3 className="font-bold text-sm">{t(lang, 'getHelp')}</h3>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            placeholder={lang === 'hi' ? 'समस्या लिखें (7-दिन कार्य सहायता)...' : 'Describe issue (7-day workmanship window)...'}
            value={caseSummary}
            onChange={(e) => setCaseSummary(e.target.value)}
            className="flex-1 min-w-[220px] rounded-xl border border-slate-300 px-3 py-2 text-sm min-h-[44px]"
          />
          <button
            type="button"
            onClick={openHelpCase}
            className="rounded-xl border border-slate-300 bg-slate-100 px-4 py-2.5 text-sm font-semibold hover:bg-slate-200"
          >
            {t(lang, 'getHelp')}
          </button>
        </div>
      </div>

      {chatOpen && (
        <ChatDrawer
          threadId={`${booking.customerId}:${booking.professionalId}`}
          peerName={proName}
          currentUserId={booking.customerId}
          lang={lang}
          onClose={() => setChatOpen(false)}
        />
      )}
    </div>
  );
}
