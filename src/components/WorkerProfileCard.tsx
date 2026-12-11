'use client';

import React from 'react';
import Link from 'next/link';
import {
  Phone,
  MessageSquare,
  MapPin,
  Star,
  ShieldCheck,
  ArrowRight,
  Briefcase,
  CheckCircle2,
} from 'lucide-react';
import type { BookingKind, Language, ProfessionalProfile, ProfessionalService } from '@/modules/types';
import { formatDistanceKm } from '@/lib/geo';
import { formatInrFromPaise, t } from '@/lib/i18n';
import { StatusBadge } from '@/components/AppShell';

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function WorkerProfileCard({
  professional,
  serviceOffering,
  distanceM,
  estimatedTravelMin,
  isNewWorker,
  bookingKind,
  selectedSlotIso,
  lang,
  onCall,
  onChat,
}: {
  professional: ProfessionalProfile;
  serviceOffering: ProfessionalService;
  distanceM: number;
  estimatedTravelMin: number;
  isNewWorker: boolean;
  bookingKind: BookingKind;
  selectedSlotIso: string;
  lang: Language;
  onCall: () => void;
  onChat: () => void;
}) {
  const initials = getInitials(professional.displayName);

  return (
    <article className="lt-card rounded-[22px] p-5 sm:p-7 hover:border-[var(--lt-border-strong)] transition-colors duration-200 space-y-5">
      {/* Header: Avatar + Identity + Rating */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4 min-w-0">
          <div className="relative shrink-0">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-[18px] bg-[var(--lt-accent)] text-[var(--lt-accent-fg)] font-medium text-lg sm:text-xl flex items-center justify-center">
              {initials}
            </div>
            <span
              title={t(lang, 'identityChecked')}
              className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[var(--lt-verified-solid)] text-[#FAF7F2] border-2 border-[var(--lt-surface)] flex items-center justify-center"
            >
              <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            </span>
          </div>

          <div className="min-w-0 space-y-1.5">
            <h2 className="text-lg sm:text-xl font-medium tracking-[-0.015em] text-[var(--lt-ink)] truncate">
              {professional.displayName}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--lt-ink-muted)] flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>{professional.locality}</span>
              <span aria-hidden="true">•</span>
              <span>{professional.languages.map((l) => l.toUpperCase()).join(' / ')}</span>
            </p>
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <StatusBadge label={t(lang, 'identityChecked')} tone="success" />
              {isNewWorker && <StatusBadge label={t(lang, 'newPro')} tone="warn" />}
            </div>
          </div>
        </div>

        <div className="shrink-0 flex flex-col items-end gap-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--lt-warn-bg)] border border-[var(--lt-warn-border)] px-3 py-1 text-sm font-medium text-[var(--lt-warn-fg)] lt-tabular">
            <Star className="w-4 h-4 fill-current" strokeWidth={1.5} aria-hidden="true" />
            <span>{professional.ratingCount > 0 ? professional.ratingAvg : t(lang, 'newPro')}</span>
          </div>
          <span className="text-xs text-[var(--lt-ink-muted)] inline-flex items-center gap-1 lt-tabular">
            <Briefcase className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
            {professional.completedJobsCount} {lang === 'hi' ? 'काम' : 'jobs'}
          </span>
        </div>
      </div>

      {/* Bio + Task Scope */}
      <div className="lt-card-muted rounded-[16px] p-4 space-y-1.5">
        <p className="text-sm text-[var(--lt-ink-secondary)] leading-relaxed">{professional.bio}</p>
        <p className="text-xs sm:text-sm font-medium text-[var(--lt-ink)]">{serviceOffering.taskScope}</p>
      </div>

      {/* Key Metrics Strip: Distance / Visit Fee / Price */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3 text-center">
        <div className="rounded-[16px] border border-[var(--lt-border)] bg-[var(--lt-surface-muted)] p-3">
          <div className="text-[11px] text-[var(--lt-ink-muted)] flex items-center justify-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[var(--lt-ink-secondary)]" strokeWidth={1.6} aria-hidden="true" />
            <span>{lang === 'hi' ? 'दूरी' : 'Distance'}</span>
          </div>
          <div className="font-medium text-sm sm:text-base text-[var(--lt-ink)] mt-0.5 lt-tabular">
            {formatDistanceKm(distanceM)}
          </div>
          <div className="text-[11px] text-[var(--lt-ink-muted)] lt-tabular">
            ~{estimatedTravelMin} {lang === 'hi' ? 'मि' : 'min'}
          </div>
        </div>

        <div className="rounded-[16px] border border-[var(--lt-border)] bg-[var(--lt-surface-muted)] p-3">
          <div className="text-[11px] text-[var(--lt-ink-muted)]">{t(lang, 'visitFee')}</div>
          <div className="font-medium text-sm sm:text-base text-[var(--lt-ink)] mt-0.5 lt-tabular">
            {formatInrFromPaise(serviceOffering.visitFeePaise)}
          </div>
          <div className="text-[11px] text-[var(--lt-verified-fg)]">
            {serviceOffering.visitFeeCredited
              ? lang === 'hi'
                ? 'बिल में घटेगा'
                : 'Credited'
              : lang === 'hi'
                ? 'न्यूनतम'
                : 'Base fee'}
          </div>
        </div>

        <div className="lt-card-dark rounded-[16px] p-3">
          <div className="text-[11px] text-[var(--lt-card-contrast-muted)]">
            {serviceOffering.fixedPricePaise !== null
              ? t(lang, 'fixedPrice')
              : lang === 'hi'
                ? 'कोटेशन'
                : 'Quote'}
          </div>
          <div className="font-medium text-sm sm:text-base text-[var(--lt-card-contrast-fg)] mt-0.5 lt-tabular">
            {serviceOffering.fixedPricePaise !== null
              ? formatInrFromPaise(serviceOffering.fixedPricePaise)
              : lang === 'hi'
                ? 'जांच के बाद'
                : 'On inspect'}
          </div>
          <div className="text-[11px] text-[var(--lt-card-contrast-muted)]">
            {lang === 'hi' ? 'तय काम' : 'Clear scope'}
          </div>
        </div>
      </div>

      {/* Mobile-Friendly Actions */}
      <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
        <div className="grid grid-cols-2 sm:flex gap-2.5">
          <button
            type="button"
            onClick={onCall}
            className="lt-btn-secondary min-h-[48px] px-4 py-2.5 text-sm"
          >
            <Phone className="w-4 h-4 text-[var(--lt-ink-secondary)]" strokeWidth={1.6} aria-hidden="true" />
            {t(lang, 'callPro')}
          </button>
          <button
            type="button"
            onClick={onChat}
            className="lt-btn-secondary min-h-[48px] px-4 py-2.5 text-sm"
          >
            <MessageSquare className="w-4 h-4 text-[var(--lt-ink-secondary)]" strokeWidth={1.6} aria-hidden="true" />
            {t(lang, 'chatPro')}
          </button>
        </div>

        <div className="flex flex-col-reverse sm:flex-row gap-2.5 sm:ml-auto">
          <Link
            href={`/pros/${professional.userId}`}
            className="min-h-[48px] inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--lt-border-strong)] bg-[var(--lt-surface-muted)] px-4 py-2.5 text-sm font-medium text-[var(--lt-ink)] hover:bg-[var(--lt-surface-raised)] transition-colors"
          >
            <ShieldCheck className="w-4 h-4 text-[var(--lt-ink-secondary)]" strokeWidth={1.6} aria-hidden="true" />
            {t(lang, 'viewProfile')}
          </Link>
          <Link
            href={`/book?proId=${professional.userId}&serviceId=${serviceOffering.serviceId}&kind=${bookingKind}&slot=${encodeURIComponent(selectedSlotIso)}`}
            className="lt-btn-primary min-h-[48px] pl-5 pr-2 py-2 text-sm sm:text-base"
          >
            <span>
              {bookingKind === 'scheduled'
                ? lang === 'hi'
                  ? 'समय बुक करें'
                  : 'Schedule Slot'
                : t(lang, 'selectPro')}
            </span>
            <span className="w-8 h-8 rounded-full bg-[var(--lt-accent-fg)] text-[var(--lt-accent)] inline-flex items-center justify-center">
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
          </Link>
        </div>
      </div>
    </article>
  );
}
