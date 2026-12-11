'use client';

import React, { useState } from 'react';
import { CheckCircle2, Star } from 'lucide-react';
import type { Language, Review } from '@/modules/types';
import { formatIstDateTime } from '@/lib/i18n';

export function ProReviewsList({
  reviews,
  totalRatingsCount,
  lang,
}: {
  reviews: Review[];
  totalRatingsCount: number;
  lang: Language;
}) {
  const [showAll, setShowAll] = useState(false);
  const starOnlyCount = Math.max(0, totalRatingsCount - reviews.length);
  const visibleReviews = showAll ? reviews : reviews.slice(0, 3);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--lt-ink-muted)]">
        <span>
          {lang === 'hi'
            ? `${reviews.length} लिखित समीक्षाएं${starOnlyCount > 0 ? ` • ${starOnlyCount} केवल स्टार रेटिंग (बिना टिप्पणी)` : ''}`
            : `${reviews.length} written ${reviews.length === 1 ? 'review' : 'reviews'}${
                starOnlyCount > 0 ? ` • ${starOnlyCount} star-only ratings without written text` : ''
              }`}
        </span>
      </div>

      {reviews.length === 0 ? (
        <p className="text-sm text-[var(--lt-ink-muted)]">
          {lang === 'hi' ? 'अभी कोई लिखित समीक्षा नहीं है।' : 'No written reviews yet.'}
        </p>
      ) : (
        <div className="space-y-3">
          {visibleReviews.map((rev) => (
            <div
              key={rev.id}
              className="rounded-[16px] border border-[var(--lt-border)] bg-[var(--lt-surface-muted)] p-4 space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-[var(--lt-ink)]">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--lt-warn-bg)] border border-[var(--lt-warn-border)] px-2.5 py-0.5 text-xs font-semibold text-[var(--lt-warn-fg)] lt-tabular">
                    <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    {rev.rating} / 5
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-[var(--lt-verified-fg)]">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    {rev.reviewerLabel ?? (lang === 'hi' ? 'सत्यापित ग्राहक' : 'Verified Customer')}
                  </span>
                  {rev.serviceName && (
                    <span className="rounded-full bg-[var(--lt-surface)] border border-[var(--lt-border)] px-2.5 py-0.5 text-[11px] text-[var(--lt-ink-secondary)]">
                      {rev.serviceName}
                    </span>
                  )}
                </div>
                <span className="text-xs text-[var(--lt-ink-muted)] lt-tabular">
                  {formatIstDateTime(rev.createdAt)}
                </span>
              </div>
              <p className="text-sm text-[var(--lt-ink-secondary)] leading-relaxed">{rev.comment}</p>
            </div>
          ))}

          {reviews.length > 3 && (
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="lt-btn-secondary px-4 py-2 text-xs sm:text-sm min-h-[40px]"
            >
              {showAll
                ? lang === 'hi'
                  ? 'कम समीक्षाएं दिखाएं'
                  : 'Show fewer reviews'
                : lang === 'hi'
                  ? `सभी ${reviews.length} लिखित समीक्षाएं देखें`
                  : `Show all ${reviews.length} written reviews`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
