'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Phone,
  MessageSquare,
  MapPin,
  Star,
  ShieldCheck,
  ArrowRight,
  Calendar,
  Clock,
  Navigation,
  X,
} from 'lucide-react';
import type { BookingKind, Language, ProfessionalProfile, ProfessionalService } from '@/modules/types';
import { formatDistanceKm } from '@/lib/geo';
import { formatInrFromPaise, t } from '@/lib/i18n';
import { StatusBadge } from '@/components/AppShell';
import { ChatDrawer } from '@/components/ChatDrawer';

interface MatchItem {
  professional: ProfessionalProfile;
  serviceOffering: ProfessionalService;
  distanceM: number;
  estimatedTravelMin: number;
  isNewWorker: boolean;
}

function buildScheduleSlots(lang: Language): Array<{ label: string; iso: string }> {
  const now = new Date();
  const baseHours = [10, 12, 14, 16, 18];
  const slots: Array<{ label: string; iso: string }> = [];

  for (const offsetDay of [0, 1]) {
    const dayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDay);
    const dayLabel =
      offsetDay === 0
        ? lang === 'hi'
          ? 'आज'
          : 'Today'
        : lang === 'hi'
          ? 'कल'
          : 'Tomorrow';
    for (const hr of baseHours) {
      const slotDate = new Date(dayDate.getFullYear(), dayDate.getMonth(), dayDate.getDate(), hr, 0, 0);
      if (slotDate.getTime() <= now.getTime() + 30 * 60_000) continue;
      const timeStr = slotDate.toLocaleTimeString('en-IN', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });
      slots.push({
        label: `${dayLabel}, ${timeStr}`,
        iso: slotDate.toISOString(),
      });
    }
  }
  return slots.slice(0, 6);
}

export function ServiceMatcher({
  categoryId,
  categoryName,
  serviceId,
  serviceName,
  initialKind,
  currentUserId,
  lang,
}: {
  categoryId: string;
  categoryName: string;
  serviceId?: string;
  serviceName?: string;
  initialKind: BookingKind;
  currentUserId: string | null;
  lang: Language;
}) {
  const slots = useMemo(() => buildScheduleSlots(lang), [lang]);
  const [bookingKind, setBookingKind] = useState<BookingKind>(initialKind);
  const [selectedSlotIso, setSelectedSlotIso] = useState<string>(
    slots[0]?.iso ?? new Date(Date.now() + 2 * 3600_000).toISOString()
  );
  const [loading, setLoading] = useState(true);
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [radiusUsedM, setRadiusUsedM] = useState(3000);
  const [activeChatPro, setActiveChatPro] = useState<ProfessionalProfile | null>(null);
  const [callPro, setCallPro] = useState<ProfessionalProfile | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    const params = new URLSearchParams({
      categoryId,
      zoneId: 'zone-blr-ind',
      bookingKind,
      lat: '12.9709',
      lng: '77.6408',
    });
    if (serviceId) params.set('serviceId', serviceId);

    fetch(`/api/bookings?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (data?.ok) {
          setMatches(data.matches ?? []);
          setRadiusUsedM(data.searchRadiusUsedM ?? 3000);
        } else {
          setMatches([]);
        }
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [categoryId, serviceId, bookingKind]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{serviceName ?? categoryName}</h1>
          <p className="text-sm text-slate-600">
            {lang === 'hi'
              ? `इंदिरानगर क्षेत्र • ${formatDistanceKm(radiusUsedM)} दायरे में सत्यापित कारीगर`
              : `Indiranagar Cluster • Verified pros within ${formatDistanceKm(radiusUsedM)}`}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setBookingKind('scheduled')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border transition inline-flex items-center gap-1.5 ${
              bookingKind === 'scheduled'
                ? 'bg-teal-700 text-white border-teal-700 shadow-sm'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Calendar className="w-4 h-4" aria-hidden="true" />
            {lang === 'hi' ? 'शेड्यूल करें' : 'Schedule Slot'}
          </button>
          <button
            type="button"
            onClick={() => setBookingKind('same_day')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border transition inline-flex items-center gap-1.5 ${
              bookingKind === 'same_day'
                ? 'bg-teal-700 text-white border-teal-700 shadow-sm'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Navigation className="w-4 h-4" aria-hidden="true" />
            {lang === 'hi' ? 'आज ही बुलाएं' : 'Same-day'}
          </button>
        </div>
      </div>

      {bookingKind === 'scheduled' && slots.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Clock className="w-4 h-4 text-teal-700" aria-hidden="true" />
            {lang === 'hi' ? 'अपनी पसंदीदा तारीख और समय चुनें' : 'Choose your preferred date & time slot'}
          </div>
          <div className="flex flex-wrap gap-2">
            {slots.map((slot) => {
              const active = selectedSlotIso === slot.iso;
              return (
                <button
                  key={slot.iso}
                  type="button"
                  onClick={() => setSelectedSlotIso(slot.iso)}
                  className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold border transition ${
                    active
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {slot.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
          {lang === 'hi' ? 'नज़दीकी कारीगर लोड हो रहे हैं...' : 'Loading nearby professionals...'}
        </div>
      ) : matches.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-3">
          <h2 className="text-lg font-bold text-slate-900">{t(lang, 'noProsFound')}</h2>
          {bookingKind === 'same_day' && (
            <button
              type="button"
              onClick={() => setBookingKind('scheduled')}
              className="rounded-xl bg-teal-700 text-white font-semibold px-5 py-2.5 text-sm hover:bg-teal-800"
            >
              {t(lang, 'tryScheduled')}
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4">
          {matches.map(({ professional, serviceOffering, distanceM, estimatedTravelMin, isNewWorker }) => (
            <div
              key={`${professional.userId}-${serviceOffering.id}`}
              className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-teal-500 transition flex flex-col gap-4 shadow-2xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900">{professional.displayName}</h2>
                    <StatusBadge label={t(lang, 'identityChecked')} tone="success" />
                    <StatusBadge label={t(lang, 'skillsAssessed')} tone="success" />
                    {isNewWorker && <StatusBadge label={t(lang, 'newPro')} tone="warn" />}
                  </div>
                  <div className="flex flex-wrap gap-3 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-4 h-4 text-teal-700" aria-hidden="true" />
                      {professional.locality} (~{formatDistanceKm(distanceM)}, ~{estimatedTravelMin} {t(lang, 'etaMin')})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-4 h-4 text-amber-500" aria-hidden="true" />
                      {professional.ratingCount > 0
                        ? `${professional.ratingAvg} (${professional.ratingCount})`
                        : t(lang, 'newPro')}
                    </span>
                  </div>
                </div>

                <div className="text-left sm:text-right bg-slate-50 rounded-xl px-3.5 py-2 border border-slate-200">
                  <div className="text-xs text-slate-500">
                    {serviceOffering.fixedPricePaise !== null ? t(lang, 'fixedPrice') : t(lang, 'visitFee')}
                  </div>
                  <div className="text-xl font-bold text-teal-800">
                    {formatInrFromPaise(serviceOffering.fixedPricePaise ?? serviceOffering.visitFeePaise)}
                  </div>
                </div>
              </div>

              <p className="text-sm text-slate-600">{serviceOffering.taskScope}</p>

              <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCallPro(professional)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <Phone className="w-4 h-4 text-teal-700" aria-hidden="true" />
                  {t(lang, 'callPro')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!currentUserId) {
                      window.location.href = '/login?role=customer';
                      return;
                    }
                    setActiveChatPro(professional);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <MessageSquare className="w-4 h-4 text-teal-700" aria-hidden="true" />
                  {t(lang, 'chatPro')}
                </button>
                <Link
                  href={`/pros/${professional.userId}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 min-h-[44px]"
                >
                  <ShieldCheck className="w-4 h-4 text-teal-700" aria-hidden="true" />
                  {t(lang, 'viewProfile')}
                </Link>
                <Link
                  href={`/book?proId=${professional.userId}&serviceId=${serviceOffering.serviceId}&kind=${bookingKind}&slot=${encodeURIComponent(selectedSlotIso)}`}
                  className="ml-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 min-h-[44px]"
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
          ))}
        </div>
      )}

      {activeChatPro && currentUserId && (
        <ChatDrawer
          threadId={`${currentUserId}:${activeChatPro.userId}`}
          peerName={activeChatPro.displayName}
          currentUserId={currentUserId}
          lang={lang}
          onClose={() => setActiveChatPro(null)}
        />
      )}

      {callPro && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg">{t(lang, 'callModalTitle')}</h3>
              <button
                type="button"
                onClick={() => setCallPro(null)}
                className="p-2 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="rounded-xl bg-teal-50 border border-teal-200 p-4 space-y-1">
              <div className="font-bold text-teal-950">{callPro.displayName}</div>
              <div className="text-sm text-teal-800">{callPro.locality}</div>
            </div>
            <p className="text-xs text-slate-600">{t(lang, 'callModalNote')}</p>
            <a
              href="tel:+919845011111"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 text-white font-semibold px-4 py-3 text-sm hover:bg-emerald-800 min-h-[44px]"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
              +91 98450 11111
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
