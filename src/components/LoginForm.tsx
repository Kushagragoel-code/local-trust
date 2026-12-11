'use client';

import React, { useEffect, useState } from 'react';
import { ShieldCheck, Smartphone, Wrench, Lock, ArrowRight, RefreshCw } from 'lucide-react';
import type { Language } from '@/modules/types';

type LoginTab = 'customer' | 'professional' | 'admin';

export function LoginForm({
  initialTab = 'customer',
  lang,
}: {
  initialTab?: LoginTab;
  lang: Language;
}) {
  const [tab, setTab] = useState<LoginTab>(initialTab);

  // Customer / Pro OTP state
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [resendSeconds, setResendSeconds] = useState(0);

  // Admin email + password + TOTP state
  const [email, setEmail] = useState('admin@localtrust.in');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setInterval(() => setResendSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [resendSeconds]);

  function switchTab(next: LoginTab) {
    setTab(next);
    setError(null);
    setOtpSent(false);
    setOtpCode('');
    setDevOtpHint(null);
  }

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth?mode=request_otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(
          data.error === 'RESEND_COOLDOWN_ACTIVE'
            ? lang === 'hi'
              ? 'कृपया 60 सेकंड प्रतीक्षा करें।'
              : 'Please wait for the 60-second resend cooldown.'
            : lang === 'hi'
              ? 'कृपया सही 10-अंकों का भारतीय मोबाइल नंबर डालें।'
              : 'Enter a valid 10-digit Indian mobile number.'
        );
        return;
      }
      setOtpSent(true);
      setResendSeconds(60);
      if (data.devCode) setDevOtpHint(data.devCode);
    } catch {
      setError(lang === 'hi' ? 'नेटवर्क त्रुटि। कृपया पुनः प्रयास करें।' : 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth?mode=verify_otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          code: otpCode,
          roleIntent: tab === 'professional' ? 'professional' : 'customer',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(
          lang === 'hi'
            ? `गलत या समाप्त OTP (${data.error ?? 'INVALID_OTP'})`
            : `Invalid or expired OTP (${data.error ?? 'INVALID_OTP'})`
        );
        return;
      }
      window.location.href = tab === 'professional' ? '/pro' : '/';
    } catch {
      setError(lang === 'hi' ? 'नेटवर्क त्रुटि। कृपया पुनः प्रयास करें।' : 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleStaffLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth?mode=staff_login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, totpCode }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(
          lang === 'hi'
            ? `एडमिन लॉगिन विफल: ${data.error ?? 'INVALID_CREDENTIALS'}`
            : `Staff login failed: ${data.error ?? 'INVALID_CREDENTIALS'}`
        );
        return;
      }
      window.location.href = '/admin';
    } catch {
      setError(lang === 'hi' ? 'नेटवर्क त्रुटि। कृपया पुनः प्रयास करें।' : 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="text-center space-y-1">
        <h1 className="text-2xl font-bold text-slate-900">
          {lang === 'hi' ? 'लोकलट्रस्ट में लॉगिन करें' : 'Sign in to LocalTrust'}
        </h1>
        <p className="text-sm text-slate-600">
          {lang === 'hi'
            ? 'अपनी भूमिका चुनें — ग्राहक, कारीगर या आंतरिक एडमिन'
            : 'Choose your portal — Customer, Professional, or Internal Admin'}
        </p>
      </div>

      {/* 3-Role Selector Tabs */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-200/70 p-1.5" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'customer'}
          onClick={() => switchTab('customer')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-2 text-sm font-semibold transition ${
            tab === 'customer' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Smartphone className="w-4 h-4" aria-hidden="true" />
          <span>{lang === 'hi' ? 'ग्राहक' : 'Customer'}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'professional'}
          onClick={() => switchTab('professional')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-2 text-sm font-semibold transition ${
            tab === 'professional' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Wrench className="w-4 h-4" aria-hidden="true" />
          <span>{lang === 'hi' ? 'कारीगर' : 'Professional'}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'admin'}
          onClick={() => switchTab('admin')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-2 text-sm font-semibold transition ${
            tab === 'admin' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Lock className="w-4 h-4" aria-hidden="true" />
          <span>{lang === 'hi' ? 'एडमिन' : 'Admin'}</span>
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        {error && (
          <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        {tab !== 'admin' ? (
          <>
            <div className="rounded-xl bg-teal-50 border border-teal-200 p-3.5 text-xs text-teal-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-teal-700" aria-hidden="true" />
                {tab === 'customer'
                  ? lang === 'hi'
                    ? 'ग्राहक फ़ोन OTP लॉगिन'
                    : 'Customer Phone OTP Login'
                  : lang === 'hi'
                    ? 'कारीगर फ़ोन OTP लॉगिन'
                    : 'Professional Phone OTP Login'}
              </div>
              <p>
                {tab === 'professional'
                  ? lang === 'hi'
                    ? 'लॉगिन के बाद केवल सत्यापित कारीगर ही काम ले सकते हैं। हमारा स्टाफ कभी आपका लॉगिन OTP नहीं मांगता।'
                    : 'Only verified professionals can accept jobs. Staff will never ask for your login OTP.'
                  : lang === 'hi'
                    ? '6-अंकों का OTP 5 मिनट के लिए मान्य है। बुकिंग के लिए कोई दस्तावेज़ अपलोड नहीं चाहिए।'
                    : '6-digit OTP expires in 5 minutes. No identity documents required for customers.'}
              </p>
            </div>

            {!otpSent ? (
              <form onSubmit={handleRequestOtp} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="phoneInput" className="block text-sm font-semibold">
                    {lang === 'hi' ? 'मोबाइल नंबर (+91)' : 'Mobile Number (+91)'}
                  </label>
                  <input
                    id="phoneInput"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9845000001"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base min-h-[44px]"
                  />
                  <p className="text-xs text-slate-500">
                    {lang === 'hi'
                      ? 'डेमो नंबर: ग्राहक 9845000001 • कारीगर 9845011111'
                      : 'Demo phones: Customer 9845000001 • Pro 9845011111'}
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 text-white font-bold px-5 py-3 hover:bg-teal-800 disabled:opacity-50"
                >
                  {loading
                    ? lang === 'hi'
                      ? 'OTP भेजा जा रहा है...'
                      : 'Sending OTP...'
                    : lang === 'hi'
                      ? '6-अंकों का OTP भेजें'
                      : 'Send 6-digit OTP'}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                {devOtpHint && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-950">
                    {lang === 'hi' ? 'लोकल डेव OTP कोड:' : 'Local dev OTP code:'}{' '}
                    <strong className="font-mono text-sm tracking-widest">{devOtpHint}</strong>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="otpInput" className="block text-sm font-semibold">
                    {lang === 'hi' ? '6-अंकों का OTP दर्ज करें' : 'Enter 6-digit OTP'}
                  </label>
                  <input
                    id="otpInput"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="123456"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xl font-mono tracking-widest min-h-[44px]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || otpCode.length !== 6}
                  className="w-full rounded-xl bg-teal-700 text-white font-bold px-5 py-3 hover:bg-teal-800 disabled:opacity-50"
                >
                  {loading
                    ? lang === 'hi'
                      ? 'सत्यापन हो रहा है...'
                      : 'Verifying...'
                    : lang === 'hi'
                      ? 'सत्यापित करें और आगे बढ़ें'
                      : 'Verify & Continue'}
                </button>

                <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setOtpCode('');
                    }}
                    className="underline hover:text-slate-900"
                  >
                    {lang === 'hi' ? 'नंबर बदलें' : 'Change number'}
                  </button>
                  <button
                    type="button"
                    disabled={resendSeconds > 0}
                    onClick={handleRequestOtp}
                    className="inline-flex items-center gap-1 font-semibold text-teal-700 disabled:text-slate-400"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    {resendSeconds > 0
                      ? lang === 'hi'
                        ? `${resendSeconds} सेकंड में पुनः भेजें`
                        : `Resend in ${resendSeconds}s`
                      : lang === 'hi'
                        ? 'OTP पुनः भेजें'
                        : 'Resend OTP'}
                  </button>
                </div>
              </form>
            )}
          </>
        ) : (
          <form onSubmit={handleStaffLogin} className="space-y-4">
            <div className="rounded-xl bg-slate-100 border border-slate-200 p-3.5 text-xs text-slate-700 space-y-1">
              <div className="font-bold text-slate-900">
                {lang === 'hi' ? 'आंतरिक स्टाफ लॉगिन (MFA आवश्यक)' : 'Privately Provisioned Staff Login (MFA Required)'}
              </div>
              <p>
                {lang === 'hi'
                  ? 'एडमिन भूमिकाएं सार्वजनिक रूप से नहीं बनाई जा सकतीं। ईमेल, पासवर्ड और TOTP कोड (aal2) आवश्यक है।'
                  : 'Admin roles cannot be self-registered. Email, password, and Authenticator TOTP (aal2) are required.'}
              </p>
              <p className="text-[11px] text-slate-500">
                Demo: <code>admin@localtrust.in</code> / <code>verifier@localtrust.in</code> / <code>support@localtrust.in</code> • Pass: <code>LocalTrust#2026</code> • TOTP: <code>123456</code>
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="staffEmail" className="block text-sm font-semibold">
                {lang === 'hi' ? 'स्टाफ ईमेल' : 'Staff Email'}
              </label>
              <input
                id="staffEmail"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="staffPass" className="block text-sm font-semibold">
                {lang === 'hi' ? 'पासवर्ड' : 'Password'}
              </label>
              <input
                id="staffPass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="staffTotp" className="block text-sm font-semibold">
                {lang === 'hi' ? 'ऑथेंटिकेटर TOTP कोड (6 अंक)' : 'Authenticator TOTP Code (6 digits)'}
              </label>
              <input
                id="staffTotp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="123456"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-lg font-mono tracking-widest min-h-[44px]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-slate-900 text-white font-bold px-5 py-3 hover:bg-slate-800 disabled:opacity-50"
            >
              {loading
                ? lang === 'hi'
                  ? 'लॉगिन हो रहा है...'
                  : 'Signing in...'
                : lang === 'hi'
                  ? 'स्टाफ कंसोल में लॉगिन करें'
                  : 'Sign in to Admin Console'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
