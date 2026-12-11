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
    <article className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs hover:border-teal-500 transition space-y-4">
      {/* Header: Avatar + Identity + Rating */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="relative shrink-0">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-teal-700 to-emerald-800 text-white font-bold text-lg sm:text-xl flex items-center justify-center shadow-sm">
              {initials}
            </div>
            <span
              title={t(lang, 'identityChecked')}
              className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-600 text-white border-2 border-white flex items-center justify-center"
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </div>

          <div className="min-w-0 space-y-1">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 truncate">
              {professional.displayName}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-0.5">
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

        <div className="shrink-0 flex flex-col items-end gap-1">
          <div className="inline-flex items-center gap-1 rounded-xl bg-amber-50 border border-amber-200 px-2.5 py-1 text-sm font-bold text-amber-900">
            <Star className="w-4 h-4 text-amber-500 fill-amber-500" aria-hidden="true" />
            <span>{professional.ratingCount > 0 ? professional.ratingAvg : t(lang, 'newPro')}</span>
          </div>
          <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
            <Briefcase className="w-3 h-3" aria-hidden="true" />
            {professional.completedJobsCount} {lang === 'hi' ? 'काम' : 'jobs'}
          </span>
        </div>
      </div>

      {/* Bio + Task Scope */}
      <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5 space-y-1">
        <p className="text-sm text-slate-700 leading-relaxed">{professional.bio}</p>
        <p className="text-xs sm:text-sm font-medium text-slate-900">{serviceOffering.taskScope}</p>
      </div>

      {/* Key Metrics Strip: Distance / Visit Fee / Price */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3 text-center">
        <div className="rounded-xl border border-slate-200 bg-white p-2.5 sm:p-3">
          <div className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
            <span>{lang === 'hi' ? 'दूरी' : 'Distance'}</span>
          </div>
          <div className="font-bold text-sm sm:text-base text-slate-900 mt-0.5">
            {formatDistanceKm(distanceM)}
          </div>
          <div className="text-[11px] text-slate-500">
            ~{estimatedTravelMin} {lang === 'hi' ? 'मि' : 'min'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-2.5 sm:p-3">
          <div className="text-[11px] text-slate-500">{t(lang, 'visitFee')}</div>
          <div className="font-bold text-sm sm:text-base text-slate-900 mt-0.5">
            {formatInrFromPaise(serviceOffering.visitFeePaise)}
          </div>
          <div className="text-[11px] text-emerald-700">
            {serviceOffering.visitFeeCredited
              ? lang === 'hi'
                ? 'बिल में घटेगा'
                : 'Credited'
              : lang === 'hi'
                ? 'न्यूनतम'
                : 'Base fee'}
          </div>
        </div>

        <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-2.5 sm:p-3">
          <div className="text-[11px] text-teal-800">
            {serviceOffering.fixedPricePaise !== null
              ? t(lang, 'fixedPrice')
              : lang === 'hi'
                ? 'कोटेशन'
                : 'Quote'}
          </div>
          <div className="font-bold text-sm sm:text-base text-teal-900 mt-0.5">
            {serviceOffering.fixedPricePaise !== null
              ? formatInrFromPaise(serviceOffering.fixedPricePaise)
              : lang === 'hi'
                ? 'जांच के बाद'
                : 'On inspect'}
          </div>
          <div className="text-[11px] text-teal-700">
            {lang === 'hi' ? 'तय काम' : 'Clear scope'}
          </div>
        </div>
      </div>

      {/* Android Mobile-Friendly Actions */}
      <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
        <div className="grid grid-cols-2 sm:flex gap-2.5">
          <button
            type="button"
            onClick={onCall}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 active:scale-[0.98] transition"
          >
            <Phone className="w-4 h-4 text-teal-700" aria-hidden="true" />
            {t(lang, 'callPro')}
          </button>
          <button
            type="button"
            onClick={onChat}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 active:scale-[0.98] transition"
          >
            <MessageSquare className="w-4 h-4 text-teal-700" aria-hidden="true" />
            {t(lang, 'chatPro')}
          </button>
        </div>

        <div className="flex flex-col-reverse sm:flex-row gap-2.5 sm:ml-auto">
          <Link
            href={`/pros/${professional.userId}`}
            className="min-h-[48px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            <ShieldCheck className="w-4 h-4 text-teal-700" aria-hidden="true" />
            {t(lang, 'viewProfile')}
          </Link>
          <Link
            href={`/book?proId=${professional.userId}&serviceId=${serviceOffering.serviceId}&kind=${bookingKind}&slot=${encodeURIComponent(selectedSlotIso)}`}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm sm:text-base font-bold text-white hover:bg-teal-800 active:scale-[0.98] transition shadow-xs"
          >
            {bookingKind === 'scheduled'
              ? lang === 'hi'
                ? 'समय बुक करें'
                : 'Schedule Slot'
              : t(lang, 'selectPro')}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
