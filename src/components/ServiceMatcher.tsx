'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, Navigation } from 'lucide-react';
import type { BookingKind, Language, ProfessionalProfile, ProfessionalService } from '@/modules/types';
import { formatDistanceKm } from '@/lib/geo';
import { formatErrorMessage, t } from '@/lib/i18n';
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

interface DateOption {
  dateKey: string; // YYYY-MM-DD in local/IST
  dayShort: string;
  dateLabel: string;
}

interface TimeSlotOption {
  hour: number;
  label: string;
  period: 'morning' | 'afternoon' | 'evening';
  iso: string;
  disabled: boolean;
}

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function buildDateOptions(lang: Language): DateOption[] {
  const now = new Date();
  const opts: DateOption[] = [];
  for (let offset = 0; offset < 4; offset++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const dayShort =
      offset === 0
        ? lang === 'hi'
          ? 'आज'
          : 'Today'
        : offset === 1
          ? lang === 'hi'
            ? 'कल'
            : 'Tomorrow'
          : d.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'short' });
    const dateLabel = d.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
      day: 'numeric',
      month: 'short',
    });
    opts.push({ dateKey: toDateKey(d), dayShort, dateLabel });
  }
  return opts;
}

function buildTimeSlotsForDate(dateKey: string): TimeSlotOption[] {
  const [y, m, d] = dateKey.split('-').map(Number);
  const nowMs = Date.now();
  const hours: Array<{ hour: number; period: TimeSlotOption['period'] }> = [
    { hour: 9, period: 'morning' },
    { hour: 11, period: 'morning' },
    { hour: 13, period: 'afternoon' },
    { hour: 15, period: 'afternoon' },
    { hour: 17, period: 'evening' },
    { hour: 19, period: 'evening' },
  ];

  return hours.map(({ hour, period }) => {
    const dt = new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1, hour, 0, 0);
    const label = dt.toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    return {
      hour,
      label,
      period,
      iso: dt.toISOString(),
      disabled: dt.getTime() <= nowMs + 30 * 60_000,
    };
  });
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
  const dateOptions = useMemo(() => buildDateOptions(lang), [lang]);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(
    dateOptions[0]?.dateKey ?? toDateKey(new Date())
  );
  const timeSlots = useMemo(() => buildTimeSlotsForDate(selectedDateKey), [selectedDateKey]);
  const [bookingKind, setBookingKind] = useState<BookingKind>(initialKind);
  const [selectedSlotIso, setSelectedSlotIso] = useState<string>(
    () =>
      timeSlots.find((s) => !s.disabled)?.iso ??
      new Date(Date.now() + 2 * 3600_000).toISOString()
  );

  function handleSelectDate(dateKey: string) {
    setSelectedDateKey(dateKey);
    const nextSlots = buildTimeSlotsForDate(dateKey);
    const firstValid = nextSlots.find((s) => !s.disabled) ?? nextSlots[0];
    if (firstValid) setSelectedSlotIso(firstValid.iso);
  }
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [radiusUsedM, setRadiusUsedM] = useState(3000);
  void currentUserId;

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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[var(--lt-ink)]">
            {serviceName ?? categoryName}
          </h1>
          <p className="text-sm text-[var(--lt-ink-muted)]">
            {lang === 'hi'
              ? `इंदिरानगर क्षेत्र • ${formatDistanceKm(radiusUsedM)} दायरे में सत्यापित कारीगर`
              : `Indiranagar Cluster • Verified pros within ${formatDistanceKm(radiusUsedM)}`}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:inline-flex gap-1.5 rounded-full bg-[var(--lt-surface-muted)] border border-[var(--lt-border)] p-1.5">
          <button
            type="button"
            onClick={() => setBookingKind('scheduled')}
            className={`min-h-[40px] px-4 py-2 rounded-full text-sm font-medium transition-[background-color,color] duration-200 inline-flex items-center justify-center gap-1.5 ${
              bookingKind === 'scheduled'
                ? 'bg-[var(--lt-accent)] text-[var(--lt-accent-fg)]'
                : 'text-[var(--lt-ink-secondary)] hover:text-[var(--lt-ink)]'
            }`}
          >
            <Calendar className="w-4 h-4" strokeWidth={1.6} aria-hidden="true" />
            {lang === 'hi' ? 'तय समय विज़िट' : 'Scheduled Visit'}
          </button>
          <button
            type="button"
            onClick={() => setBookingKind('same_day')}
            className={`min-h-[40px] px-4 py-2 rounded-full text-sm font-medium transition-[background-color,color] duration-200 inline-flex items-center justify-center gap-1.5 ${
              bookingKind === 'same_day'
                ? 'bg-[var(--lt-accent)] text-[var(--lt-accent-fg)]'
                : 'text-[var(--lt-ink-secondary)] hover:text-[var(--lt-ink)]'
            }`}
          >
            <Navigation className="w-4 h-4" strokeWidth={1.6} aria-hidden="true" />
            {lang === 'hi' ? 'आज ही बुलाएं' : 'Same-day'}
          </button>
        </div>
      </div>

      {bookingKind === 'scheduled' && (
        <div className="lt-card p-5 space-y-5">
          {/* Step 1: Explicit Date Cards + Calendar Picker */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-medium text-[var(--lt-ink)]">
                <Calendar className="w-4 h-4 text-[var(--lt-ink-secondary)]" strokeWidth={1.6} aria-hidden="true" />
                {lang === 'hi' ? '1. तारीख चुनें' : '1. Choose Date'}
              </span>
              <label className="inline-flex items-center gap-2 text-xs text-[var(--lt-ink-muted)]">
                <span>{lang === 'hi' ? 'कैलेंडर:' : 'Calendar:'}</span>
                <input
                  type="date"
                  min={toDateKey(new Date())}
                  value={selectedDateKey}
                  onChange={(e) => e.target.value && handleSelectDate(e.target.value)}
                  className="rounded-xl border border-[var(--lt-border)] bg-[var(--lt-surface-muted)] px-2.5 py-1 text-xs text-[var(--lt-ink)] min-h-[36px]"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {dateOptions.map((dOpt) => {
                const active = selectedDateKey === dOpt.dateKey;
                return (
                  <button
                    key={dOpt.dateKey}
                    type="button"
                    onClick={() => handleSelectDate(dOpt.dateKey)}
                    className={`min-h-[54px] rounded-[14px] px-3.5 py-2 text-left border transition-colors ${
                      active
                        ? 'bg-[var(--lt-accent)] text-[var(--lt-accent-fg)] border-transparent'
                        : 'bg-[var(--lt-surface-muted)] text-[var(--lt-ink)] border-[var(--lt-border)] hover:border-[var(--lt-border-strong)]'
                    }`}
                  >
                    <div className="text-xs opacity-80">{dOpt.dayShort}</div>
                    <div className="text-sm font-medium lt-tabular">{dOpt.dateLabel}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Grouped Time Slots (Morning / Afternoon / Evening) */}
          <div className="space-y-3 pt-3 border-t border-[var(--lt-border)]">
            <div className="flex items-center gap-2 text-sm font-medium text-[var(--lt-ink)]">
              <Clock className="w-4 h-4 text-[var(--lt-ink-secondary)]" strokeWidth={1.6} aria-hidden="true" />
              {lang === 'hi' ? '2. समय चुनें' : '2. Choose Time Slot'}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {(['morning', 'afternoon', 'evening'] as const).map((period) => {
                const periodLabel =
                  period === 'morning'
                    ? lang === 'hi'
                      ? 'सुबह'
                      : 'Morning'
                    : period === 'afternoon'
                      ? lang === 'hi'
                        ? 'दोपहर'
                        : 'Afternoon'
                      : lang === 'hi'
                        ? 'शाम'
                        : 'Evening';
                const periodSlots = timeSlots.filter((s) => s.period === period);
                return (
                  <div key={period} className="space-y-1.5">
                    <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--lt-ink-muted)]">
                      {periodLabel}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {periodSlots.map((slot) => {
                        const active = selectedSlotIso === slot.iso && !slot.disabled;
                        return (
                          <button
                            key={slot.iso}
                            type="button"
                            disabled={slot.disabled}
                            onClick={() => setSelectedSlotIso(slot.iso)}
                            className={`min-h-[42px] rounded-full px-3 py-1.5 text-xs font-medium border transition-colors lt-tabular ${
                              slot.disabled
                                ? 'bg-[var(--lt-surface)] text-[var(--lt-ink-muted)] border-[var(--lt-border)] opacity-45 cursor-not-allowed line-through'
                                : active
                                  ? 'bg-[var(--lt-accent)] text-[var(--lt-accent-fg)] border-transparent'
                                  : 'bg-[var(--lt-surface-muted)] text-[var(--lt-ink-secondary)] border-[var(--lt-border)] hover:text-[var(--lt-ink)]'
                            }`}
                          >
                            {slot.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {fetchError && (
        <div role="alert" className="rounded-[18px] border border-[var(--lt-danger-border)] bg-[var(--lt-danger-bg)] px-4 py-3 text-sm text-[var(--lt-danger-fg)]">
          {fetchError}
        </div>
      )}

      {loading ? (
        <div className="lt-card p-8 text-center text-sm text-[var(--lt-ink-muted)]">
          {lang === 'hi' ? 'नज़दीकी कारीगर लोड हो रहे हैं' : 'Loading nearby professionals'}
        </div>
      ) : matches.length === 0 ? (
        <div className="lt-card p-8 text-center space-y-4">
          <h2 className="text-lg font-medium text-[var(--lt-ink)]">{t(lang, 'noProsFound')}</h2>
          {bookingKind === 'same_day' && (
            <button
              type="button"
              onClick={() => setBookingKind('scheduled')}
              className="lt-btn-primary px-6 py-2.5 text-sm"
            >
              {t(lang, 'tryScheduled')}
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-5">
          {matches.map(({ professional, serviceOffering, distanceM, estimatedTravelMin, isNewWorker }) => (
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
            />
          ))}
        </div>
      )}
    </div>
  );
}
