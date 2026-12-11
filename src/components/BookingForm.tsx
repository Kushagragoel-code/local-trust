'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Video, Trash2, ArrowRight } from 'lucide-react';
import type { Language } from '@/modules/types';
import { formatErrorMessage, formatInrFromPaise, t } from '@/lib/i18n';

function createFormSchema(lang: Language) {
  return z.object({
    jobDescription: z
      .string()
      .min(5, lang === 'hi' ? 'कृपया काम का कम से कम 5 अक्षरों में विवरण लिखें।' : 'Describe the job in at least 5 characters.'),
    localitySnapshot: z
      .string()
      .min(2, lang === 'hi' ? 'कृपया अपना क्षेत्र दर्ज करें।' : 'Enter your locality.'),
    exactAddressSnapshot: z
      .string()
      .min(5, lang === 'hi' ? 'कृपया पूरा मकान/फ्लैट पता दर्ज करें।' : 'Enter exact flat/house address.'),
    bookingKind: z.enum(['same_day', 'scheduled']),
    scheduledStartIso: z.string().min(1, lang === 'hi' ? 'कृपया दिनांक और समय चुनें।' : 'Select a date and time.'),
  });
}

type FormValues = z.infer<ReturnType<typeof createFormSchema>>;

function toIstInputValue(date: Date): string {
  // IST is UTC+5:30 (330 minutes)
  const istMs = date.getTime() + 330 * 60_000;
  return new Date(istMs).toISOString().slice(0, 16);
}

export function BookingForm(props: {
  professionalId: string;
  professionalName: string;
  serviceId: string;
  serviceName: string;
  zoneId: string;
  defaultKind: 'same_day' | 'scheduled';
  defaultSlotIso?: string;
  visitFeePaise: number;
  fixedPricePaise: number | null;
  visitFeeCredited: boolean;
  cancellationRule: string;
  lang: Language;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const { lang } = props;
  const schema = useMemo(() => createFormSchema(lang), [lang]);
  const parsedDefault =
    props.defaultSlotIso && !Number.isNaN(Date.parse(props.defaultSlotIso))
      ? new Date(props.defaultSlotIso)
      : new Date(Date.now() + 2 * 3600_000);
  const defaultSlot = toIstInputValue(parsedDefault);

  const [videoId, setVideoId] = useState<string | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    };
  }, [videoPreviewUrl]);

  async function handleVideoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoError(null);

    if (!['video/mp4', 'video/webm', 'video/quicktime'].includes(file.type)) {
      setVideoError(lang === 'hi' ? 'केवल MP4, WebM या MOV वीडियो मान्य हैं।' : 'Only MP4, WebM, or MOV videos are supported.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setVideoError(lang === 'hi' ? 'वीडियो 25 MB से छोटा होना चाहिए।' : 'Video must be under 25 MB.');
      return;
    }

    setUploadingVideo(true);
    try {
      const form = new FormData();
      form.append('video', file);
      const res = await fetch('/api/uploads/video', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setVideoError(formatErrorMessage(lang, data?.error));
        return;
      }
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
      setVideoId(data.videoId);
      setVideoPreviewUrl(URL.createObjectURL(file));
    } catch {
      setVideoError(formatErrorMessage(lang, 'NETWORK_ERROR'));
    } finally {
      setUploadingVideo(false);
    }
  }

  function removeVideo() {
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    setVideoId(null);
    setVideoPreviewUrl(null);
    setVideoError(null);
  }

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      localitySnapshot: 'Indiranagar 12th Main',
      exactAddressSnapshot: 'Flat 302, Palm Grove Apartments, 12th Main, Indiranagar, Bengaluru',
      bookingKind: props.defaultKind,
      scheduledStartIso: defaultSlot,
    },
  });

  async function onSubmit(values: FormValues) {
    setServerError(null);
    const parsedTime = Date.parse(`${values.scheduledStartIso}:00+05:30`);
    const fallbackParsed = Date.parse(values.scheduledStartIso);
    const startMs = Number.isFinite(parsedTime) ? parsedTime : fallbackParsed;
    if (!Number.isFinite(startMs)) {
      setServerError(formatErrorMessage(lang, 'INVALID_SCHEDULE_TIME'));
      return;
    }

    try {
      const idempotencyKey = `req-${props.professionalId}-${props.serviceId}-${Date.now()}`;
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey,
          professionalId: props.professionalId,
          serviceId: props.serviceId,
          zoneId: props.zoneId,
          bookingKind: values.bookingKind,
          jobDescription: values.jobDescription,
          localitySnapshot: values.localitySnapshot,
          exactAddressSnapshot: values.exactAddressSnapshot,
          lat: 12.9709,
          lng: 77.6408,
          scheduledStartIso: new Date(startMs).toISOString(),
          problemVideoId: videoId ?? undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setServerError(formatErrorMessage(lang, data?.error));
        return;
      }
      router.push(`/bookings/${data.booking.id}`);
      router.refresh();
    } catch {
      setServerError(formatErrorMessage(lang, 'NETWORK_ERROR'));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div className="lt-card-muted p-4 sm:p-5 text-sm space-y-1.5">
        <div className="font-medium text-[var(--lt-ink)]">
          {props.professionalName} • {props.serviceName}
        </div>
        <div className="text-[var(--lt-ink-secondary)] lt-tabular">
          {t(lang, 'visitFee')}: <strong className="font-medium text-[var(--lt-ink)]">{formatInrFromPaise(props.visitFeePaise)}</strong>
          {props.visitFeeCredited ? (lang === 'hi' ? ' (काम होने पर बिल में घटेगा)' : ' (credited if work proceeds)') : ''}
          {props.fixedPricePaise !== null && ` • ${t(lang, 'fixedPrice')}: ${formatInrFromPaise(props.fixedPricePaise)}`}
        </div>
        <div className="text-xs text-[var(--lt-ink-muted)]">
          {lang === 'hi' ? 'स्वीकृति से पहले आपका पूरा पता गुप्त रहेगा।' : 'Exact address stays hidden until accepted.'}
        </div>
      </div>

      {serverError && (
        <div role="alert" className="rounded-[16px] bg-[var(--lt-danger-bg)] border border-[var(--lt-danger-border)] p-3.5 text-sm text-[var(--lt-danger-fg)]">
          {serverError}
        </div>
      )}

      <div className="space-y-1.5">
        <label htmlFor="jobDescription" className="block text-sm font-medium text-[var(--lt-ink)]">
          {lang === 'hi' ? 'समस्या का विवरण लिखें' : 'Describe the problem'}
        </label>
        <textarea
          id="jobDescription"
          rows={3}
          {...register('jobDescription')}
          placeholder={lang === 'hi' ? 'जैसे: किचन सिंक का नल टपक रहा है; स्विच बोर्ड में स्पार्क है' : 'Kitchen sink angle valve dripping; switchboard spark'}
          className="lt-input w-full px-4 py-2.5 text-base"
        />
        {errors.jobDescription && <p className="text-xs text-[var(--lt-danger-fg)]">{errors.jobDescription.message}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="bookingKind" className="block text-sm font-medium text-[var(--lt-ink)]">
            {lang === 'hi' ? 'विज़िट का प्रकार' : 'Visit type'}
          </label>
          <select
            id="bookingKind"
            {...register('bookingKind')}
            className="lt-input w-full px-3.5 py-2 text-base"
          >
            <option value="scheduled">{lang === 'hi' ? 'शेड्यूल्ड (30 मिनट जवाब समय)' : 'Scheduled (30-min response window)'}</option>
            <option value="same_day">{lang === 'hi' ? 'आज ही (3 मिनट जवाब समय)' : 'Same-day (3-min response window)'}</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="scheduledStartIso" className="block text-sm font-medium text-[var(--lt-ink)]">
            {lang === 'hi' ? 'पसंदीदा समय (IST)' : 'Preferred arrival slot (IST)'}
          </label>
          <input
            id="scheduledStartIso"
            type="datetime-local"
            {...register('scheduledStartIso')}
            className="lt-input w-full px-3.5 py-2 text-base min-h-[44px] lt-tabular"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="localitySnapshot" className="block text-sm font-medium text-[var(--lt-ink)]">
          {lang === 'hi' ? 'इलाका (स्वीकृति से पहले दिखाई देगा)' : 'Locality (visible before acceptance)'}
        </label>
        <input
          id="localitySnapshot"
          type="text"
          {...register('localitySnapshot')}
          className="lt-input w-full px-3.5 py-2 text-base min-h-[44px]"
        />
        {errors.localitySnapshot && <p className="text-xs text-[var(--lt-danger-fg)]">{errors.localitySnapshot.message}</p>}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="exactAddressSnapshot" className="block text-sm font-medium text-[var(--lt-ink)]">
          {lang === 'hi' ? 'पूरा घर का पता (केवल स्वीकृति के बाद साझा होगा)' : 'Exact home address (shared only after worker accepts)'}
        </label>
        <input
          id="exactAddressSnapshot"
          type="text"
          {...register('exactAddressSnapshot')}
          className="lt-input w-full px-3.5 py-2 text-base min-h-[44px]"
        />
        {errors.exactAddressSnapshot && <p className="text-xs text-[var(--lt-danger-fg)]">{errors.exactAddressSnapshot.message}</p>}
      </div>

      {/* Recorded Problem Video Upload */}
      <div className="lt-card-muted p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="problemVideo" className="text-sm font-medium flex items-center gap-2 text-[var(--lt-ink)]">
            <Video className="w-4 h-4 text-[var(--lt-ink-secondary)]" strokeWidth={1.6} aria-hidden="true" />
            {lang === 'hi' ? 'समस्या का रिकॉर्ड किया गया वीडियो अपलोड करें (वैकल्पिक)' : 'Upload a recorded video of the problem (optional)'}
          </label>
          <span className="text-xs text-[var(--lt-ink-muted)]">
            MP4 / WebM / MOV • {lang === 'hi' ? 'अधिकतम 25 MB' : 'Max 25 MB'}
          </span>
        </div>

        {!videoPreviewUrl ? (
          <input
            id="problemVideo"
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            capture="environment"
            disabled={uploadingVideo}
            onChange={handleVideoChange}
            className="block w-full text-sm text-[var(--lt-ink-secondary)] file:mr-3 file:rounded-full file:border-0 file:bg-[var(--lt-accent)] file:px-4 file:py-2 file:text-xs file:font-medium file:text-[var(--lt-accent-fg)] hover:file:bg-[var(--lt-accent-hover)]"
          />
        ) : (
          <div className="space-y-2.5">
            <video src={videoPreviewUrl} controls className="w-full max-h-60 rounded-[14px] bg-black" />
            <button
              type="button"
              onClick={removeVideo}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--lt-danger-border)] bg-[var(--lt-danger-bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--lt-danger-fg)] hover:opacity-90"
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.6} aria-hidden="true" />
              {lang === 'hi' ? 'वीडियो हटाएं' : 'Remove video'}
            </button>
          </div>
        )}

        {uploadingVideo && (
          <p className="text-xs text-[var(--lt-ink-secondary)] font-medium">
            {lang === 'hi' ? 'वीडियो अपलोड हो रहा है' : 'Uploading video'}
          </p>
        )}
        {videoError && <p className="text-xs text-[var(--lt-danger-fg)]">{videoError}</p>}
      </div>

      <button
        type="submit"
        disabled={isSubmitting || uploadingVideo}
        className="lt-btn-primary w-full sm:w-auto pl-6 pr-2.5 py-2.5 text-sm sm:text-base disabled:opacity-50"
      >
        <span>
          {isSubmitting ? (lang === 'hi' ? 'अनुरोध भेजा जा रहा है' : 'Sending request') : t(lang, 'selectPro')}
        </span>
        <span className="w-8 h-8 rounded-full bg-[var(--lt-accent-fg)] text-[var(--lt-accent)] inline-flex items-center justify-center">
          <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
        </span>
      </button>
    </form>
  );
}
