'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Phone, Calendar, Clock, Navigation, X } from 'lucide-react';
import type { BookingKind, Language, ProfessionalProfile, ProfessionalService } from '@/modules/types';
import { formatDistanceKm } from '@/lib/geo';
import { formatErrorMessage, t } from '@/lib/i18n';
import { ChatDrawer } from '@/components/ChatDrawer';
import { WorkerProfileCard } from '@/components/WorkerProfileCard';

interface MatchItem {
  professional: ProfessionalProfile;
  phoneE164?: string | null;
  serviceOffering: ProfessionalService;
  distanceM: number;
  estimatedTravelMin: number;
  isNewWorker: boolean;
}

function formatPhoneDisplay(phone?: string | null): string {
  if (!phone) return '+91 98450 11111';
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return phone;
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
        timeZone: 'Asia/Kolkata',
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
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [radiusUsedM, setRadiusUsedM] = useState(3000);
  const [activeChatPro, setActiveChatPro] = useState<ProfessionalProfile | null>(null);
  const [callTarget, setCallTarget] = useState<{ pro: ProfessionalProfile; phone?: string | null } | null>(null);
  const callDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = callDialogRef.current;
    if (!dialog) return;
    if (callTarget && !dialog.open) {
      dialog.showModal();
    } else if (!callTarget && dialog.open) {
      dialog.close();
    }
  }, [callTarget]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFetchError(null);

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
          setFetchError(formatErrorMessage(lang, data?.error));
        }
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setMatches([]);
        setFetchError(formatErrorMessage(lang, 'NETWORK_ERROR'));
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [categoryId, serviceId, bookingKind, lang]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{serviceName ?? categoryName}</h1>
          <p className="text-sm text-slate-600">
            {lang === 'hi'
              ? `इंदिरानगर क्षेत्र • ${formatDistanceKm(radiusUsedM)} दायरे में सत्यापित कारीगर`
              : `Indiranagar Cluster • Verified pros within ${formatDistanceKm(radiusUsedM)}`}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex gap-2">
          <button
            type="button"
            onClick={() => setBookingKind('scheduled')}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold border transition inline-flex items-center justify-center gap-1.5 ${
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
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold border transition inline-flex items-center justify-center gap-1.5 ${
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
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
            {slots.map((slot) => {
              const active = selectedSlotIso === slot.iso;
              return (
                <button
                  key={slot.iso}
                  type="button"
                  onClick={() => setSelectedSlotIso(slot.iso)}
                  className={`min-h-[44px] rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold border transition ${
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

      {fetchError && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {fetchError}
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
          {matches.map(({ professional, phoneE164, serviceOffering, distanceM, estimatedTravelMin, isNewWorker }) => (
            <WorkerProfileCard
              key={`${professional.userId}-${serviceOffering.id}`}
              professional={professional}
              serviceOffering={serviceOffering}
              distanceM={distanceM}
              estimatedTravelMin={estimatedTravelMin}
              isNewWorker={isNewWorker}
              bookingKind={bookingKind}
              selectedSlotIso={selectedSlotIso}
              lang={lang}
              onCall={() => setCallTarget({ pro: professional, phone: phoneE164 })}
              onChat={() => {
                if (!currentUserId) {
                  window.location.href = '/login?role=customer';
                  return;
                }
                setActiveChatPro(professional);
              }}
            />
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

      <dialog
        ref={callDialogRef}
        aria-labelledby="call-modal-title"
        onClose={() => setCallTarget(null)}
        {...({ closedby: 'any' } as Record<string, string>)}
        className="m-auto w-full max-w-sm rounded-2xl bg-white p-0 shadow-2xl border border-slate-200 text-slate-900"
      >
        {callTarget && (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 id="call-modal-title" className="font-bold text-lg">
                {t(lang, 'callModalTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setCallTarget(null)}
                aria-label={lang === 'hi' ? 'कॉल विंडो बंद करें' : 'Close call dialog'}
                className="p-2 rounded-lg hover:bg-slate-100 min-h-[44px] min-w-[44px] inline-flex items-center justify-center"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="rounded-xl bg-teal-50 border border-teal-200 p-4 space-y-1">
              <div className="font-bold text-teal-950">{callTarget.pro.displayName}</div>
              <div className="text-sm text-teal-800">{callTarget.pro.locality}</div>
            </div>
            <p className="text-xs text-slate-600">{t(lang, 'callModalNote')}</p>
            <a
              href={`tel:${callTarget.phone ?? '+919845011111'}`}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 text-white font-semibold px-4 py-3 text-sm hover:bg-emerald-800 min-h-[48px]"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
              {formatPhoneDisplay(callTarget.phone)}
            </a>
          </div>
        )}
      </dialog>
    </div>
  );
}
