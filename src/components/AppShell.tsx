'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldCheck, Globe, LogIn, LogOut, ArrowRight, Sun, Moon } from 'lucide-react';
import type { Language, User } from '@/modules/types';
import { t } from '@/lib/i18n';

interface AppShellProps {
  user: User | null;
  lang: Language;
  children: React.ReactNode;
}

export function StatusBadge({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'success' | 'warn' | 'danger' }) {
  const styles = {
    neutral: 'bg-[var(--lt-surface-muted)] text-[var(--lt-ink-secondary)] border-[var(--lt-border-strong)]',
    success: 'bg-[var(--lt-verified-bg)] text-[var(--lt-verified-fg)] border-[var(--lt-verified-border)]',
    warn: 'bg-[var(--lt-warn-bg)] text-[var(--lt-warn-fg)] border-[var(--lt-warn-border)]',
    danger: 'bg-[var(--lt-danger-bg)] text-[var(--lt-danger-fg)] border-[var(--lt-danger-border)]',
  }[tone];

  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium leading-none ${styles}`}>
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

  function toggleTheme() {
    const root = document.documentElement;
    const nextDark = !root.classList.contains('dark');
    root.classList.toggle('dark', nextDark);
    try {
      localStorage.setItem('nexdo-theme', nextDark ? 'dark' : 'light');
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }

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
    <div className="min-h-screen p-2 sm:p-4 md:p-6 lg:p-8">
      <div className="max-w-[1380px] mx-auto min-h-[calc(100vh-1rem)] sm:min-h-[calc(100vh-2rem)] md:min-h-[calc(100vh-4rem)] rounded-[20px] sm:rounded-[26px] md:rounded-[28px] bg-[var(--lt-bg-canvas)] border border-[var(--lt-border)] shadow-[var(--lt-shadow-canvas)] flex flex-col">
        <header className="relative z-30 border-b border-[var(--lt-border)] px-3 sm:px-6 lg:px-8 py-3">
          <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-2.5">
            {/* Left: Brand logo & context */}
            <div className="flex items-center gap-3 min-w-0 shrink-0">
              <Link
                href="/"
                className="inline-flex items-center gap-2.5 text-[var(--lt-ink)] hover:opacity-85 transition-opacity min-h-[44px]"
              >
                <span className="w-9 h-9 rounded-[10px] bg-[var(--lt-accent)] text-[var(--lt-accent-fg)] inline-flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-[18px] h-[18px]" strokeWidth={1.6} aria-hidden="true" />
                </span>
                <span className="font-semibold text-base sm:text-lg tracking-[-0.02em] text-[var(--lt-ink)]">
                  {t(lang, 'brand')}
                </span>
              </Link>
              {user && (
                <span className="hidden 2xl:inline-flex items-center text-xs text-[var(--lt-ink-muted)] border-l border-[var(--lt-border-strong)] pl-3">
                  {isAdmin ? t(lang, 'adminDashboard') : isPro ? t(lang, 'proDashboard') : t(lang, 'customerDashboard')}
                </span>
              )}
            </div>

            {/* Center: Pill navigation */}
            <nav
              aria-label="Primary"
              className="order-3 lg:order-2 w-full lg:w-auto flex justify-start lg:justify-center overflow-x-auto pb-1 lg:pb-0"
            >
              <div className="lt-glass inline-flex items-center gap-1 rounded-full p-1 min-h-[44px]">
                {navItems.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`whitespace-nowrap rounded-full px-3.5 sm:px-4 py-1.5 text-[13px] sm:text-sm font-medium min-h-[36px] inline-flex items-center transition-[background-color,color] duration-150 ${
                        active
                          ? 'bg-[var(--lt-accent)] text-[var(--lt-accent-fg)]'
                          : 'text-[var(--lt-ink-secondary)] hover:bg-[var(--lt-surface-muted)] hover:text-[var(--lt-ink)]'
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </nav>

            {/* Right: User state, Theme switch, Language switch, Auth action */}
            <div className="order-2 lg:order-3 flex items-center gap-2 ml-auto lg:ml-0 shrink-0">
              {user && (
                <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full bg-[var(--lt-surface)] border border-[var(--lt-border)] px-3 py-1.5 text-xs text-[var(--lt-ink-muted)]">
                  {t(lang, 'signedIn')}: <strong className="font-medium text-[var(--lt-ink)]">{user.displayName}</strong>
                </span>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={lang === 'hi' ? 'थीम बदलें' : 'Toggle color theme'}
                title={lang === 'hi' ? 'लाइट / डार्क थीम बदलें' : 'Switch light / dark theme'}
                className="lt-glass inline-flex items-center justify-center rounded-full w-11 h-11 text-[var(--lt-ink)] hover:bg-[var(--lt-surface-raised)] transition-colors cursor-pointer"
              >
                <Sun className="w-[17px] h-[17px] hidden dark:block" strokeWidth={1.6} aria-hidden="true" />
                <Moon className="w-[17px] h-[17px] dark:hidden" strokeWidth={1.6} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={toggleLang}
                disabled={switchingLang}
                className="lt-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs sm:text-sm font-medium text-[var(--lt-ink)] hover:bg-[var(--lt-surface-raised)] transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Globe className="w-4 h-4 text-[var(--lt-ink-secondary)]" strokeWidth={1.6} aria-hidden="true" />
                <span>{lang === 'en' ? 'हिंदी' : 'English'}</span>
              </button>

              {!user ? (
                <Link
                  href={`/login?role=${isAdmin ? 'admin' : isPro ? 'professional' : 'customer'}`}
                  className="lt-btn-primary pl-4 pr-2 py-1.5 text-xs sm:text-sm"
                >
                  <LogIn className="w-4 h-4" strokeWidth={1.6} aria-hidden="true" />
                  <span>{lang === 'hi' ? 'लॉगिन' : 'Login'}</span>
                  <span className="w-7 h-7 rounded-full bg-[var(--lt-accent-fg)] text-[var(--lt-accent)] inline-flex items-center justify-center">
                    <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="lt-btn-secondary px-3.5 py-2 text-xs sm:text-sm cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-[var(--lt-ink-secondary)]" strokeWidth={1.6} aria-hidden="true" />
                  <span>{lang === 'hi' ? 'लॉग आउट' : 'Logout'}</span>
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1220px] mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>

        <footer className="mt-auto border-t border-[var(--lt-border)] px-4 sm:px-8 py-5 text-xs text-[var(--lt-ink-muted)]">
          <div className="max-w-[1220px] mx-auto flex flex-wrap items-center justify-between gap-3">
            <span>{t(lang, 'footerPilot')}</span>
            <span>{t(lang, 'footerPay')}</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
