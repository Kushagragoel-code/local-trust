import Link from 'next/link';
import { Lock, ArrowRight } from 'lucide-react';
import type { Language } from '@/modules/types';

export function RequireAuthCard({
  role,
  lang,
}: {
  role: 'customer' | 'professional' | 'admin';
  lang: Language;
}) {
  const title =
    role === 'admin'
      ? lang === 'hi'
        ? 'एडमिन कंसोल के लिए लॉगिन आवश्यक है'
        : 'Staff MFA login required'
      : role === 'professional'
        ? lang === 'hi'
          ? 'कारीगर डैशबोर्ड के लिए लॉगिन करें'
          : 'Sign in as a Professional'
        : lang === 'hi'
          ? 'आगे बढ़ने के लिए फ़ोन OTP से लॉगिन करें'
          : 'Sign in with Phone OTP to continue';

  return (
    <div className="max-w-md mx-auto lt-card p-7 sm:p-8 text-center space-y-5">
      <div className="w-12 h-12 rounded-2xl bg-[var(--lt-surface-muted)] border border-[var(--lt-border)] text-[var(--lt-ink)] flex items-center justify-center mx-auto">
        <Lock className="w-5 h-5" strokeWidth={1.6} aria-hidden="true" />
      </div>
      <h1 className="text-xl font-medium tracking-[-0.02em] text-[var(--lt-ink)]">{title}</h1>
      <Link
        href={`/login?role=${role}`}
        className="lt-btn-primary pl-6 pr-2.5 py-2 text-sm"
      >
        <span>{lang === 'hi' ? 'लॉगिन पेज पर जाएं' : 'Go to Login'}</span>
        <span className="w-7 h-7 rounded-full bg-[var(--lt-accent-fg)] text-[var(--lt-accent)] inline-flex items-center justify-center">
          <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
        </span>
      </Link>
    </div>
  );
}
