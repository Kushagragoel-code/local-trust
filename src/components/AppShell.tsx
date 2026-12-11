'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldCheck, Globe, LogIn, LogOut } from 'lucide-react';
import type { Language, User } from '@/modules/types';
import { t } from '@/lib/i18n';

interface AppShellProps {
  user: User | null;
  lang: Language;
  children: React.ReactNode;
}

export function StatusBadge({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'success' | 'warn' | 'danger' }) {
  const styles = {
    neutral: 'bg-slate-100 text-slate-800 border-slate-300',
    success: 'bg-emerald-50 text-emerald-900 border-emerald-300',
    warn: 'bg-amber-50 text-amber-900 border-amber-300',
    danger: 'bg-rose-50 text-rose-900 border-rose-300',
  }[tone];

  return (
    <span className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-semibold ${styles}`}>
      {label}
    </span>
  );
}

export function AppShell({ user, lang, children }: AppShellProps) {
  const pathname = usePathname();
  const [switchingLang, setSwitchingLang] = useState(false);

  const isPro = pathname === '/pro' || pathname.startsWith('/pro/');
  const isAdmin = pathname.startsWith('/admin');

  const navItems = !user
    ? [
        { href: '/', label: t(lang, 'customerNavHome') },
        { href: '/help', label: t(lang, 'customerNavHelp') },
      ]
    : isAdmin
      ? [
          { href: '/admin', label: t(lang, 'adminNavOverview') },
          { href: '/admin/verifications', label: t(lang, 'adminNavVerifications') },
          { href: '/admin/bookings', label: t(lang, 'adminNavBookings') },
          { href: '/admin/cases', label: t(lang, 'adminNavCases') },
          { href: '/admin/users', label: t(lang, 'adminNavUsers') },
          { href: '/admin/settings', label: t(lang, 'adminNavSettings') },
          { href: '/admin/audit', label: t(lang, 'adminNavAudit') },
        ]
      : isPro
        ? [
            { href: '/pro', label: t(lang, 'proNavToday') },
            { href: '/pro/availability', label: t(lang, 'proNavAvailability') },
            { href: '/pro/earnings', label: t(lang, 'proNavEarnings') },
            { href: '/pro/profile', label: t(lang, 'proNavProfile') },
          ]
        : [
            { href: '/', label: t(lang, 'customerNavHome') },
            { href: '/bookings', label: t(lang, 'customerNavBookings') },
            { href: '/account', label: t(lang, 'customerNavAccount') },
            { href: '/help', label: t(lang, 'customerNavHelp') },
          ];

  async function toggleLang() {
    if (switchingLang) return;
    setSwitchingLang(true);
    try {
      const nextLang = lang === 'en' ? 'hi' : 'en';
      await fetch('/api/auth?mode=set_lang', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang: nextLang }),
      });
      window.location.reload();
    } finally {
      setSwitchingLang(false);
    }
  }

  async function handleLogout() {
    try {
      await fetch('/api/auth?mode=logout', { method: 'POST' });
    } finally {
      window.location.href = '/login';
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white sticky top-0 z-30 shadow-2xs">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2 font-bold text-lg text-teal-800">
              <ShieldCheck className="w-6 h-6 text-teal-700" aria-hidden="true" />
              <span>{t(lang, 'brand')}</span>
            </Link>
            {user && (
              <span className="hidden sm:inline text-xs text-slate-500 border-l pl-3 border-slate-200">
                {isAdmin ? t(lang, 'adminDashboard') : isPro ? t(lang, 'proDashboard') : t(lang, 'customerDashboard')}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user && (
              <span className="text-xs text-slate-600 mr-1">
                {t(lang, 'signedIn')}: <strong className="text-slate-900">{user.displayName}</strong>
              </span>
            )}
            {!user ? (
              <Link
                href={`/login?role=${isAdmin ? 'admin' : isPro ? 'professional' : 'customer'}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 text-white px-4 py-2 text-sm font-semibold hover:bg-teal-800 min-h-[44px]"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                {lang === 'hi' ? 'लॉगिन करें' : 'Login'}
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white text-slate-700 px-3.5 py-2 text-sm font-semibold hover:bg-slate-50"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                {lang === 'hi' ? 'लॉग आउट' : 'Logout'}
              </button>
            )}

            <button
              type="button"
              onClick={toggleLang}
              disabled={switchingLang}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 text-teal-900 px-3.5 py-2 text-sm font-semibold hover:bg-teal-100 disabled:opacity-50"
            >
              <Globe className="w-4 h-4 text-teal-700" aria-hidden="true" />
              {lang === 'en' ? 'हिंदी में देखें' : 'View in English'}
            </button>
          </div>
        </div>

        <nav aria-label="Primary" className="border-t border-slate-100 bg-white">
          <div className="max-w-6xl mx-auto px-4 flex flex-wrap gap-1.5 sm:gap-2 py-2">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium min-h-[44px] inline-flex items-center ${
                    active ? 'bg-teal-700 text-white shadow-2xs' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            {!user && (
              <span className="ml-auto text-xs text-slate-600 self-center whitespace-nowrap pl-2">
                {lang === 'hi' ? 'लॉगिन नहीं है (अतिथि)' : 'Not signed in (Guest)'}
              </span>
            )}
          </div>
        </nav>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">{children}</main>

      <footer className="border-t border-slate-200 bg-white py-4 text-xs text-slate-500">
        <div className="max-w-6xl mx-auto px-4 flex flex-wrap justify-between gap-2">
          <span>{t(lang, 'footerPilot')}</span>
          <span>{t(lang, 'footerPay')}</span>
        </div>
      </footer>
    </div>
  );
}
