'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MessageSquare, Phone } from 'lucide-react';
import type { Booking, Language, PaymentRecord, Quote } from '@/modules/types';
import { formatErrorMessage, formatInrFromPaise, t } from '@/lib/i18n';
import { ChatDrawer } from '@/components/ChatDrawer';

export function CustomerBookingActions({
  booking,
  proName,
  proPhone,
  latestQuote,
  approvedQuote,
  payment,
  hasReview,
  lang,
}: {
  booking: Booking;
  proName: string;
  proPhone?: string;
  latestQuote?: Quote;
  approvedQuote?: Quote;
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
  const [caseError, setCaseError] = useState<string | null>(null);
  const [caseSuccess, setCaseSuccess] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  async function callBookingAction(action: string, extra: Record<string, unknown> = {}) {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/bookings?intent=action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: booking.id, action, ...extra }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setFeedback(formatErrorMessage(lang, data?.error));
        return;
      }
      if (data.arrivalCode) setArrivalCode(data.arrivalCode);
      router.refresh();
    } catch {
      setFeedback(formatErrorMessage(lang, 'NETWORK_ERROR'));
    } finally {
      setBusy(false);
    }
  }

  async function decideQuote(decision: 'approved' | 'rejected') {
    if (!latestQuote || busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/quotes?intent=decide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quoteId: latestQuote.id, decision }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setFeedback(formatErrorMessage(lang, data?.error));
        return;
      }
      router.refresh();
    } catch {
      setFeedback(formatErrorMessage(lang, 'NETWORK_ERROR'));
    } finally {
      setBusy(false);
    }
  }

  async function submitPayment() {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    const amountPaise =
      payment?.expectedAmountPaise ??
      approvedQuote?.totalPaise ??
      booking.disclosedFixedPricePaise ??
      booking.disclosedVisitFeePaise;
    try {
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
      if (!res.ok || !data.ok) setFeedback(formatErrorMessage(lang, data?.error));
      else router.refresh();
    } catch {
      setFeedback(formatErrorMessage(lang, 'NETWORK_ERROR'));
    } finally {
      setBusy(false);
    }
  }

  async function submitReview() {
    if (busy) return;
    if (comment.trim().length < 3) {
      setFeedback(
        lang === 'hi'
          ? 'कृपया समीक्षा में कम से कम 3 अक्षर लिखें।'
          : 'Please write at least 3 characters in your review.'
      );
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ intent: 'review', bookingId: booking.id, rating, comment: comment.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) setFeedback(formatErrorMessage(lang, data?.error));
      else router.refresh();
    } catch {
      setFeedback(formatErrorMessage(lang, 'NETWORK_ERROR'));
    } finally {
      setBusy(false);
    }
  }

  async function openHelpCase() {
    if (busy) return;
    setCaseError(null);
    setCaseSuccess(null);
    const trimmed = caseSummary.trim();
    if (trimmed.length < 10) {
      setCaseError(
        lang === 'hi'
          ? 'कृपया अपनी समस्या का विवरण कम से कम 10 अक्षरों में लिखें।'
          : 'Please enter at least 10 characters describing your issue.'
      );
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intent: 'open_case',
          bookingId: booking.id,
          category: 'quality_rework',
          summary: trimmed,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) setCaseError(formatErrorMessage(lang, data?.error));
      else {
        setCaseSummary('');
        setCaseSuccess(
          lang === 'hi'
            ? `केस ${data.complaint.id} दर्ज हो गया। 48 घंटे में सहायता मिलेगी।`
            : `Case ${data.complaint.id} opened. Support responds within 48 hours.`
        );
      }
    } catch {
      setCaseError(formatErrorMessage(lang, 'NETWORK_ERROR'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {feedback && (
        <div role="alert" className="rounded-[18px] bg-[var(--lt-warn-bg)] border border-[var(--lt-warn-border)] p-4 text-sm text-[var(--lt-warn-fg)]">
          {feedback}
        </div>
      )}

      {/* Direct Call & Chat bar */}
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          className="lt-btn-secondary px-4 py-2.5 text-sm"
        >
          <MessageSquare className="w-4 h-4 text-[var(--lt-ink-secondary)]" strokeWidth={1.6} aria-hidden="true" />
          {t(lang, 'chatPro')}
        </button>
        <a
          href={`tel:${proPhone ?? '+919845011111'}`}
          className="lt-btn-secondary px-4 py-2.5 text-sm"
        >
          <Phone className="w-4 h-4 text-[var(--lt-ink-secondary)]" strokeWidth={1.6} aria-hidden="true" />
          {t(lang, 'callPro')}
        </a>
      </div>

      {['accepted', 'on_the_way'].includes(booking.status) && (
        <div className="lt-card p-6 space-y-3">
          <h3 className="font-medium text-[var(--lt-ink)]">
            {lang === 'hi' ? 'आगमन सत्यापन कोड' : 'Arrival verification code'}
          </h3>
          <p className="text-sm text-[var(--lt-ink-muted)]">
            {lang === 'hi'
              ? 'कारीगर के आने और पहचान जांचने के बाद ही यह कोड साझा करें।'
              : 'Share this single-use code only after checking the arriving professional.'}
          </p>
          {arrivalCode ? (
            <div className="text-2xl font-mono font-semibold tracking-widest text-[var(--lt-card-contrast-fg)] bg-[var(--lt-card-contrast)] border border-[var(--lt-border-strong)] inline-block px-5 py-2.5 rounded-2xl lt-tabular">
              {arrivalCode}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => callBookingAction('issue_arrival_code')}
              className="lt-btn-primary px-5 py-2.5 text-sm"
            >
              {t(lang, 'generateArrivalCode')}
            </button>
          )}
        </div>
      )}

      {latestQuote && latestQuote.status === 'sent' && (
        <div className="rounded-[20px] border border-[var(--lt-warn-border)] bg-[var(--lt-warn-bg)] p-6 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-medium text-[var(--lt-warn-fg)]">
              {lang === 'hi'
                ? `कोटेशन v${latestQuote.versionNumber} मंजूरी के लिए तैयार है`
                : `Quote v${latestQuote.versionNumber} awaiting your approval`}
            </h3>
            <span className="font-semibold text-lg text-[var(--lt-warn-fg)] lt-tabular">{formatInrFromPaise(latestQuote.totalPaise)}</span>
          </div>
          <p className="text-sm text-[var(--lt-warn-fg)]/90">{latestQuote.scopeDescription}</p>
          <ul className="text-sm text-[var(--lt-warn-fg)] space-y-1 lt-tabular">
            <li>{lang === 'hi' ? 'मेहनताना' : 'Labour'}: {formatInrFromPaise(latestQuote.labourPaise)}</li>
            <li>{lang === 'hi' ? 'सामान' : 'Materials'}: {formatInrFromPaise(latestQuote.materialsPaise)}</li>
            {latestQuote.visitFeeCreditPaise > 0 && (
              <li>
                {lang === 'hi' ? 'विज़िट शुल्क समायोजन' : 'Inspection fee credit'}: -{formatInrFromPaise(latestQuote.visitFeeCreditPaise)}
              </li>
            )}
          </ul>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => decideQuote('approved')}
              className="lt-btn-primary px-5 py-2.5 text-sm"
            >
              {lang === 'hi' ? `कोटेशन v${latestQuote.versionNumber} स्वीकार करें` : `Approve Quote v${latestQuote.versionNumber}`}
            </button>
            <button
              type="button"
              onClick={() => decideQuote('rejected')}
              className="lt-btn-secondary px-5 py-2.5 text-sm"
            >
              {lang === 'hi' ? 'अस्वीकार करें (केवल विज़िट शुल्क)' : 'Decline quote (only inspection fee applies)'}
            </button>
          </div>
        </div>
      )}

      {booking.status === 'completion_pending' && (
        <div className="rounded-[20px] border border-[var(--lt-verified-border)] bg-[var(--lt-verified-bg)] p-6 space-y-3">
          <h3 className="font-medium text-[var(--lt-verified-fg)]">
            {lang === 'hi' ? 'कारीगर ने काम पूरा होने की सूचना दी है' : 'Professional marked work complete'}
          </h3>
          <p className="text-sm text-[var(--lt-verified-fg)]/90">{booking.completionSummary}</p>
          <button
            type="button"
            onClick={() => callBookingAction('confirm_completion')}
            className="lt-btn-primary px-5 py-2.5 text-sm"
          >
            {t(lang, 'confirmWorkDone')}
          </button>
        </div>
      )}

      {payment?.status === 'disputed' && (
        <div role="alert" className="rounded-[20px] border border-[var(--lt-danger-border)] bg-[var(--lt-danger-bg)] p-6 space-y-2">
          <h3 className="font-medium text-[var(--lt-danger-fg)]">
            {lang === 'hi' ? 'भुगतान विवादित है' : 'Payment Disputed'}
          </h3>
          <p className="text-sm text-[var(--lt-danger-fg)]/90">
            {lang === 'hi'
              ? 'कारीगर ने भुगतान प्राप्ति में अंतर बताया है। सहायता के लिए नीचे समस्या दर्ज करें या दोबारा विवरण भेजें।'
              : 'The professional flagged a payment disagreement. You can open a support case below or contact them directly.'}
          </p>
        </div>
      )}

      {((booking.status === 'completed' && (!payment || payment.status === 'due')) ||
        (booking.status === 'closed_incomplete' && payment?.status === 'due')) && (
        <div className="lt-card p-6 space-y-3">
          <h3 className="font-medium text-[var(--lt-ink)]">{t(lang, 'recordPayment')}</h3>
          <p className="text-xs text-[var(--lt-ink-muted)]">
            {lang === 'hi'
              ? 'कारीगर को सीधे भुगतान करें। इस साइट पर कभी भी UPI पिन या OTP न डालें।'
              : 'Pay the worker directly. Never enter a UPI PIN or banking OTP on this site.'}
          </p>
          <div className="flex flex-wrap gap-3">
            <select
              id="customer-pay-method"
              name="payMethod"
              aria-label={lang === 'hi' ? 'भुगतान का तरीका' : 'Payment method'}
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as 'upi_direct' | 'cash')}
              className="lt-input px-3.5 py-2 text-sm"
            >
              <option value="upi_direct">{lang === 'hi' ? 'सीधा UPI' : 'Direct UPI'}</option>
              <option value="cash">{lang === 'hi' ? 'नकद (Cash)' : 'Cash'}</option>
            </select>
            <input
              id="customer-pay-ref"
              name="payRef"
              type="text"
              aria-label={lang === 'hi' ? 'UPI रेफरेंस / UTR' : 'Optional UPI UTR or reference'}
              placeholder={lang === 'hi' ? 'UPI रेफरेंस / UTR (वैकल्पिक)' : 'Optional UPI UTR / ref'}
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              className="lt-input px-3.5 py-2 text-sm min-h-[44px]"
            />
            <button
              type="button"
              disabled={busy}
              onClick={submitPayment}
              className="lt-btn-primary px-5 py-2.5 text-sm disabled:opacity-50"
            >
              {t(lang, 'recordPayment')}
            </button>
          </div>
        </div>
      )}

      {booking.status === 'completed' && !hasReview && (
        <div className="lt-card p-6 space-y-3">
          <h3 className="font-medium text-[var(--lt-ink)]">{lang === 'hi' ? 'पूरे काम की समीक्षा दें' : 'Rate completed job'}</h3>
          <div className="flex flex-wrap gap-3">
            <select
              id="customer-review-rating"
              name="rating"
              aria-label={lang === 'hi' ? 'रेटिंग' : 'Rating'}
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="lt-input px-3.5 py-2 text-sm lt-tabular"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{n} / 5</option>
              ))}
            </select>
            <input
              id="customer-review-comment"
              name="comment"
              type="text"
              aria-label={lang === 'hi' ? 'समीक्षा टिप्पणी' : 'Review comment'}
              placeholder={lang === 'hi' ? 'समय की पाबंदी और काम के बारे में लिखें' : 'Share feedback on punctuality and work'}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="lt-input flex-1 min-w-[200px] px-3.5 py-2 text-sm min-h-[44px]"
            />
            <button
              type="button"
              disabled={busy}
              onClick={submitReview}
              className="lt-btn-primary px-5 py-2.5 text-sm disabled:opacity-50"
            >
              {t(lang, 'submitReview')}
            </button>
          </div>
        </div>
      )}

      {['requested', 'accepted'].includes(booking.status) && (
        <button
          type="button"
          disabled={busy}
          onClick={() => callBookingAction('cancel', { reason: 'Customer cancelled before work' })}
          className="inline-flex items-center justify-center rounded-full border border-[var(--lt-danger-border)] text-[var(--lt-danger-fg)] bg-[var(--lt-danger-bg)] px-5 py-2.5 text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
        >
          {t(lang, 'cancelBooking')}
        </button>
      )}

      <div className="lt-card p-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-medium text-sm text-[var(--lt-ink)]">{t(lang, 'getHelp')}</h3>
          <span className="text-[11px] text-[var(--lt-ink-muted)] lt-tabular">
            {lang === 'hi' ? `न्यूनतम 10 अक्षर (${caseSummary.trim().length}/10)` : `Min 10 characters (${caseSummary.trim().length}/10)`}
          </span>
        </div>

        {/* Preset issue chips */}
        <div className="flex flex-wrap gap-1.5">
          {(lang === 'hi'
            ? [
                'कारीगर समय पर नहीं पहुंचे / देरी हो रही है',
                'काम की गुणवत्ता ठीक नहीं है, दोबारा जांच चाहिए',
                'भुगतान या रसीद में अंतर है',
                'कोटेशन राशि को लेकर समस्या है',
              ]
            : [
                'Professional is running late / no-show',
                'Workmanship issue — reinspection needed',
                'Payment or receipt mismatch',
                'Disagreement on quoted amount',
              ]
          ).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setCaseSummary(preset);
                setCaseError(null);
              }}
              className="rounded-full border border-[var(--lt-border)] bg-[var(--lt-surface-muted)] px-3 py-1 text-xs text-[var(--lt-ink-secondary)] hover:text-[var(--lt-ink)] hover:border-[var(--lt-border-strong)]"
            >
              {preset}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2.5">
          <input
            id="customer-case-summary"
            name="caseSummary"
            type="text"
            aria-label={lang === 'hi' ? 'समस्या का विवरण' : 'Issue summary'}
            aria-invalid={Boolean(caseError)}
            placeholder={
              lang === 'hi'
                ? 'समस्या लिखें (उदा. कारीगर देर से आए या काम अधूरा है)'
                : 'Describe your issue (e.g., Professional is late or work needs rework)'
            }
            value={caseSummary}
            onChange={(e) => {
              setCaseSummary(e.target.value);
              if (caseError) setCaseError(null);
            }}
            className={`lt-input flex-1 min-w-[220px] px-3.5 py-2 text-sm min-h-[44px] ${
              caseError ? 'border-[var(--lt-danger-border)]' : ''
            }`}
          />
          <button
            type="button"
            disabled={busy}
            onClick={openHelpCase}
            className="lt-btn-secondary px-5 py-2.5 text-sm disabled:opacity-50"
          >
            {t(lang, 'getHelp')}
          </button>
        </div>

        {caseError && (
          <p role="alert" className="text-xs text-[var(--lt-danger-fg)] font-medium">
            {caseError}
          </p>
        )}
        {caseSuccess && (
          <p role="status" className="text-xs text-[var(--lt-verified-fg)] font-medium">
            {caseSuccess}
          </p>
        )}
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
