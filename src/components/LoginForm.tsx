'use client';

import React, { useEffect, useState } from 'react';
import { ShieldCheck, Smartphone, Wrench, Lock, ArrowRight, RefreshCw, Mail } from 'lucide-react';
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

  // Customer / Pro auth method & email state
  const [authMethod, setAuthMethod] = useState<'email' | 'phone'>('email');
  const [emailMode, setEmailMode] = useState<'signup' | 'login'>('signup');
  const [displayName, setDisplayName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userPassword, setUserPassword] = useState('');

  // Customer / Pro OTP state
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [resendSeconds, setResendSeconds] = useState(0);

  // Admin email + password + TOTP state
  const [email, setEmail] = useState('admin@nexdo.in');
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

  async function handleEmailAuth(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const mode = emailMode === 'signup' ? 'email_signup' : 'email_login';
      const payload =
        emailMode === 'signup'
          ? {
              email: userEmail,
              password: userPassword,
              displayName,
              roleIntent: tab === 'professional' ? 'professional' : 'customer',
            }
          : {
              email: userEmail,
              password: userPassword,
              roleIntent: tab === 'professional' ? 'professional' : 'customer',
            };
      const res = await fetch(`/api/auth?mode=${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        if (data.error === 'EMAIL_ALREADY_EXISTS') {
          setError(lang === 'hi' ? 'यह ईमेल पहले से पंजीकृत है। कृपया लॉगिन करें।' : 'Email already registered. Please sign in.');
        } else if (data.error === 'INVALID_CREDENTIALS') {
          setError(lang === 'hi' ? 'गलत ईमेल या पासवर्ड।' : 'Invalid email or password.');
        } else {
          setError(data.message ?? data.error ?? (lang === 'hi' ? 'प्रमाणीकरण विफल रहा।' : 'Authentication failed.'));
        }
        return;
      }
      window.location.href = tab === 'professional' ? '/pro' : '/';
    } catch {
      setError(lang === 'hi' ? 'नेटवर्क त्रुटि। कृपया पुनः प्रयास करें।' : 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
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
      <div className="text-center space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[var(--lt-ink)]">
          {lang === 'hi' ? 'NexDo में लॉगिन करें' : 'Sign in to NexDo'}
        </h1>
        <p className="text-sm text-[var(--lt-ink-muted)]">
          {lang === 'hi'
            ? 'अपनी भूमिका चुनें — ग्राहक, कारीगर या आंतरिक एडमिन'
            : 'Choose your portal — Customer, Professional, or Internal Admin'}
        </p>
      </div>

      {/* 3-Role Selector Tabs */}
      <div className="grid grid-cols-3 gap-1.5 rounded-full bg-[var(--lt-surface-muted)] border border-[var(--lt-border)] p-1.5" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'customer'}
          onClick={() => switchTab('customer')}
          className={`flex items-center justify-center gap-1.5 rounded-full py-2.5 px-2 text-sm font-medium transition-[background-color,color] duration-200 ${
            tab === 'customer'
              ? 'bg-[var(--lt-accent)] text-[var(--lt-accent-fg)]'
              : 'text-[var(--lt-ink-secondary)] hover:text-[var(--lt-ink)]'
          }`}
        >
          <Smartphone className="w-4 h-4" strokeWidth={1.6} aria-hidden="true" />
          <span>{lang === 'hi' ? 'ग्राहक' : 'Customer'}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'professional'}
          onClick={() => switchTab('professional')}
          className={`flex items-center justify-center gap-1.5 rounded-full py-2.5 px-2 text-sm font-medium transition-[background-color,color] duration-200 ${
            tab === 'professional'
              ? 'bg-[var(--lt-accent)] text-[var(--lt-accent-fg)]'
              : 'text-[var(--lt-ink-secondary)] hover:text-[var(--lt-ink)]'
          }`}
        >
          <Wrench className="w-4 h-4" strokeWidth={1.6} aria-hidden="true" />
          <span>{lang === 'hi' ? 'कारीगर' : 'Professional'}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'admin'}
          onClick={() => switchTab('admin')}
          className={`flex items-center justify-center gap-1.5 rounded-full py-2.5 px-2 text-sm font-medium transition-[background-color,color] duration-200 ${
            tab === 'admin'
              ? 'bg-[var(--lt-accent)] text-[var(--lt-accent-fg)]'
              : 'text-[var(--lt-ink-secondary)] hover:text-[var(--lt-ink)]'
          }`}
        >
          <Lock className="w-4 h-4" strokeWidth={1.6} aria-hidden="true" />
          <span>{lang === 'hi' ? 'एडमिन' : 'Admin'}</span>
        </button>
      </div>

      <div className="lt-card p-6 sm:p-7 space-y-5">
        {error && (
          <div role="alert" className="rounded-[16px] bg-[var(--lt-danger-bg)] border border-[var(--lt-danger-border)] p-3.5 text-sm text-[var(--lt-danger-fg)]">
            {error}
          </div>
        )}

        {tab !== 'admin' ? (
          <>
            {/* Email vs Phone OTP Toggle */}
            <div className="grid grid-cols-2 gap-1.5 rounded-full bg-[var(--lt-surface-muted)] border border-[var(--lt-border)] p-1">
              <button
                type="button"
                onClick={() => {
                  setAuthMethod('email');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-full py-2 px-3 text-xs font-medium transition ${
                  authMethod === 'email'
                    ? 'bg-[var(--lt-surface)] text-[var(--lt-ink)] shadow-xs'
                    : 'text-[var(--lt-ink-muted)] hover:text-[var(--lt-ink)]'
                }`}
              >
                <Mail className="w-3.5 h-3.5" strokeWidth={1.6} aria-hidden="true" />
                <span>{lang === 'hi' ? 'ईमेल से' : 'Email'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMethod('phone');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-full py-2 px-3 text-xs font-medium transition ${
                  authMethod === 'phone'
                    ? 'bg-[var(--lt-surface)] text-[var(--lt-ink)] shadow-xs'
                    : 'text-[var(--lt-ink-muted)] hover:text-[var(--lt-ink)]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" strokeWidth={1.6} aria-hidden="true" />
                <span>{lang === 'hi' ? 'फ़ोन OTP' : 'Phone OTP'}</span>
              </button>
            </div>

            {authMethod === 'email' ? (
              <form onSubmit={handleEmailAuth} className="space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--lt-ink)]">
                    {emailMode === 'signup'
                      ? lang === 'hi'
                        ? 'नया खाता बनाएं'
                        : 'Create new account'
                      : lang === 'hi'
                        ? 'मौजूदा खाते में लॉगिन करें'
                        : 'Sign in with email'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEmailMode(emailMode === 'signup' ? 'login' : 'signup');
                      setError(null);
                    }}
                    className="underline text-[var(--lt-ink-secondary)] hover:text-[var(--lt-ink)]"
                  >
                    {emailMode === 'signup'
                      ? lang === 'hi'
                        ? 'पहले से खाता है? लॉगिन करें'
                        : 'Already have an account? Sign in'
                      : lang === 'hi'
                        ? 'नया खाता बनाएं'
                        : 'Need an account? Sign up'}
                  </button>
                </div>

                {emailMode === 'signup' && (
                  <div className="space-y-1.5">
                    <label htmlFor="displayNameInput" className="block text-sm font-medium text-[var(--lt-ink)]">
                      {lang === 'hi' ? 'पूरा नाम' : 'Full Name'}
                    </label>
                    <input
                      id="displayNameInput"
                      type="text"
                      required
                      minLength={2}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder={lang === 'hi' ? 'राहुल शर्मा' : 'Aarav Sharma'}
                      className="lt-input w-full px-4 py-2.5 text-sm min-h-[46px]"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="userEmailInput" className="block text-sm font-medium text-[var(--lt-ink)]">
                    {lang === 'hi' ? 'ईमेल पता' : 'Email Address'}
                  </label>
                  <input
                    id="userEmailInput"
                    type="email"
                    required
                    value={userEmail}
                    onChange={(e) => setUserEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="lt-input w-full px-4 py-2.5 text-sm min-h-[46px]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="userPasswordInput" className="block text-sm font-medium text-[var(--lt-ink)]">
                    {lang === 'hi' ? 'पासवर्ड (कम से कम 6 अक्षर)' : 'Password (min 6 chars)'}
                  </label>
                  <input
                    id="userPasswordInput"
                    type="password"
                    required
                    minLength={6}
                    value={userPassword}
                    onChange={(e) => setUserPassword(e.target.value)}
                    placeholder="••••••••"
                    className="lt-input w-full px-4 py-2.5 text-sm min-h-[46px]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="lt-btn-primary w-full pl-6 pr-2.5 py-2.5 text-sm disabled:opacity-50"
                >
                  <span className="flex-1 text-center">
                    {loading
                      ? lang === 'hi'
                        ? 'प्रतीक्षा करें...'
                        : 'Please wait...'
                      : emailMode === 'signup'
                        ? lang === 'hi'
                          ? 'खाता बनाएं'
                          : 'Create Account'
                        : lang === 'hi'
                          ? 'लॉगिन करें'
                          : 'Sign In'}
                  </span>
                  <span className="w-8 h-8 rounded-full bg-[var(--lt-accent-fg)] text-[var(--lt-accent)] inline-flex items-center justify-center">
                    <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                </button>
              </form>
            ) : (
              <>
                <div className="lt-card-muted rounded-[16px] p-4 text-xs text-[var(--lt-ink-secondary)] space-y-1">
              <div className="font-medium text-[var(--lt-ink)] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[var(--lt-verified-fg)]" strokeWidth={1.6} aria-hidden="true" />
                {tab === 'customer'
                  ? lang === 'hi'
                    ? 'ग्राहक फ़ोन OTP लॉगिन'
                    : 'Customer Phone OTP Login'
                  : lang === 'hi'
                    ? 'कारीगर फ़ोन OTP लॉगिन'
                    : 'Professional Phone OTP Login'}
              </div>
              <p className="leading-relaxed">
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
                  <label htmlFor="phoneInput" className="block text-sm font-medium text-[var(--lt-ink)]">
                    {lang === 'hi' ? 'मोबाइल नंबर (+91)' : 'Mobile Number (+91)'}
                  </label>
                  <input
                    id="phoneInput"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9845000001"
                    className="lt-input w-full px-4 py-2.5 text-base min-h-[46px] lt-tabular"
                  />
                  <p className="text-xs text-[var(--lt-ink-muted)]">
                    {lang === 'hi'
                      ? 'डेमो नंबर: ग्राहक 9845000001 • कारीगर 9845011111'
                      : 'Demo phones: Customer 9845000001 • Pro 9845011111'}
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="lt-btn-primary w-full pl-6 pr-2.5 py-2.5 text-sm disabled:opacity-50"
                >
                  <span className="flex-1 text-center">
                    {loading
                      ? lang === 'hi'
                        ? 'OTP भेजा जा रहा है'
                        : 'Sending OTP'
                      : lang === 'hi'
                        ? '6-अंकों का OTP भेजें'
                        : 'Send 6-digit OTP'}
                  </span>
                  <span className="w-8 h-8 rounded-full bg-[var(--lt-accent-fg)] text-[var(--lt-accent)] inline-flex items-center justify-center">
                    <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                {devOtpHint && (
                  <div className="rounded-[16px] bg-[var(--lt-warn-bg)] border border-[var(--lt-warn-border)] p-3.5 text-xs text-[var(--lt-warn-fg)]">
                    {lang === 'hi' ? 'लोकल डेव OTP कोड:' : 'Local dev OTP code:'}{' '}
                    <strong className="font-mono text-sm tracking-widest lt-tabular">{devOtpHint}</strong>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="otpInput" className="block text-sm font-medium text-[var(--lt-ink)]">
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
                    className="lt-input w-full px-4 py-2.5 text-xl font-mono tracking-widest min-h-[46px] lt-tabular"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || otpCode.length !== 6}
                  className="lt-btn-primary w-full px-5 py-3 text-sm disabled:opacity-50"
                >
                  {loading
                    ? lang === 'hi'
                      ? 'सत्यापन हो रहा है'
                      : 'Verifying'
                    : lang === 'hi'
                      ? 'सत्यापित करें और आगे बढ़ें'
                      : 'Verify & Continue'}
                </button>

                <div className="flex items-center justify-between text-xs text-[var(--lt-ink-muted)] pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setOtpCode('');
                    }}
                    className="underline hover:text-[var(--lt-ink)]"
                  >
                    {lang === 'hi' ? 'नंबर बदलें' : 'Change number'}
                  </button>
                  <button
                    type="button"
                    disabled={resendSeconds > 0}
                    onClick={handleRequestOtp}
                    className="inline-flex items-center gap-1.5 font-medium text-[var(--lt-ink)] disabled:text-[var(--lt-ink-muted)]"
                  >
                    <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.6} aria-hidden="true" />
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
            )}
          </>
        ) : (
          <form onSubmit={handleStaffLogin} className="space-y-4">
            <div className="lt-card-muted rounded-[16px] p-4 text-xs text-[var(--lt-ink-secondary)] space-y-1">
              <div className="font-medium text-[var(--lt-ink)]">
                {lang === 'hi' ? 'आंतरिक स्टाफ लॉगिन (MFA आवश्यक)' : 'Privately Provisioned Staff Login (MFA Required)'}
              </div>
              <p className="leading-relaxed">
                {lang === 'hi'
                  ? 'एडमिन भूमिकाएं सार्वजनिक रूप से नहीं बनाई जा सकतीं। ईमेल, पासवर्ड और TOTP कोड (aal2) आवश्यक है।'
                  : 'Admin roles cannot be self-registered. Email, password, and Authenticator TOTP (aal2) are required.'}
              </p>
              <p className="text-[11px] text-[var(--lt-ink-muted)]">
                Demo: <code>admin@nexdo.in</code> / <code>verifier@nexdo.in</code> / <code>support@nexdo.in</code> • Pass: <code>NexDo#2026</code> • TOTP: <code>123456</code>
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="staffEmail" className="block text-sm font-medium text-[var(--lt-ink)]">
                {lang === 'hi' ? 'स्टाफ ईमेल' : 'Staff Email'}
              </label>
              <input
                id="staffEmail"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="lt-input w-full px-4 py-2.5 text-sm min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="staffPass" className="block text-sm font-medium text-[var(--lt-ink)]">
                {lang === 'hi' ? 'पासवर्ड' : 'Password'}
              </label>
              <input
                id="staffPass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="lt-input w-full px-4 py-2.5 text-sm min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="staffTotp" className="block text-sm font-medium text-[var(--lt-ink)]">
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
                className="lt-input w-full px-4 py-2.5 text-lg font-mono tracking-widest min-h-[44px] lt-tabular"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="lt-btn-primary w-full px-5 py-3 text-sm disabled:opacity-50"
            >
              {loading
                ? lang === 'hi'
                  ? 'लॉगिन हो रहा है'
                  : 'Signing in'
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
