'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import type { Language } from '@/modules/types';
import { formatInrFromPaise, t } from '@/lib/i18n';

export interface ListedServiceCard {
  id: string;
  categorySlug: string;
  categoryName: string;
  name: string;
  description: string;
  priceMode: 'fixed' | 'inspection';
  durationMin: number;
  prosCount: number;
  minVisitFeePaise: number;
  minFixedPricePaise: number | null;
  imageSrc: string;
}

export function ListedServicesGrid({
  services,
  lang,
}: {
  services: ListedServiceCard[];
  lang: Language;
}) {
  const [query, setQuery] = useState('');

  const filtered = services.filter((s) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.categoryName.toLowerCase().includes(q) ||
      s.categorySlug.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q)
    );
  });

  const actionLabel = lang === 'hi' ? 'कारीगर देखें' : 'View pros';

  return (
    <div className="space-y-6">
      <div className="relative max-w-md">
        <Search
          className="w-[18px] h-[18px] text-[var(--lt-ink-muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <input
          id="service-search"
          name="serviceSearch"
          type="search"
          aria-label={t(lang, 'searchPlaceholder')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t(lang, 'searchPlaceholder')}
          className="lt-glass w-full rounded-full pl-11 pr-5 py-2.5 text-sm text-[var(--lt-ink)] placeholder:text-[var(--lt-ink-muted)] min-h-[44px] focus:outline-none focus:ring-2 focus:ring-[var(--lt-accent)]/30"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="lt-card p-6 text-sm text-[var(--lt-ink-muted)]">
          {lang === 'hi' ? 'कोई मेल खाती सेवा नहीं मिली।' : 'No matching listed service found.'}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((svc) => {
            const isFixed = svc.priceMode === 'fixed' && svc.minFixedPricePaise !== null;
            const primaryPrice = isFixed
              ? formatInrFromPaise(svc.minFixedPricePaise!)
              : formatInrFromPaise(svc.minVisitFeePaise);
            const priceLabel = isFixed
              ? lang === 'hi'
                ? 'तय शुल्क'
                : 'Fixed price'
              : lang === 'hi'
                ? 'जांच शुल्क'
                : 'Visit fee';
            const durationText = lang === 'hi' ? `${svc.durationMin} मि` : `${svc.durationMin} min`;
            const prosText =
              lang === 'hi'
                ? `${svc.prosCount} सक्रिय`
                : svc.prosCount === 1
                  ? '1 pro'
                  : `${svc.prosCount} pros`;

            return (
              <Link
                key={svc.id}
                href={`/services/${svc.categorySlug}?serviceId=${svc.id}`}
                className="group lt-svc-card focus-visible:outline-2 focus-visible:outline-[var(--lt-accent)] focus-visible:outline-offset-2"
              >
                {/* Shared visual layer morphing from full-bleed cover into framed top window */}
                <div className="lt-svc-media" aria-hidden="true">
                  <img
                    src={svc.imageSrc}
                    alt={svc.name}
                    className="lt-svc-img"
                  />
                  <div className="lt-svc-scrim" />
                </div>
                <span aria-hidden="true" className="lt-svc-frame" />

                {/* Resting overlay (before hover on pointer devices) */}
                <div
                  className="pointer-events-none absolute inset-0 z-[2] flex flex-col justify-between p-5"
                  aria-hidden="true"
                >
                  <div className="lt-svc-cover-top flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-[18px] font-medium leading-[1.22] tracking-[-0.015em] text-[#F7F3EC] line-clamp-2">
                        {svc.name}
                      </h3>
                      <p className="text-[13px] text-[#D8D0C4] mt-1 truncate">{svc.categoryName}</p>
                    </div>
                    <span className="shrink-0 rounded-full border border-white/25 bg-black/25 backdrop-blur-md px-3.5 py-1.5 text-xs font-medium text-[#F7F3EC] whitespace-nowrap">
                      {actionLabel}
                    </span>
                  </div>

                  <div className="lt-svc-cover-bottom grid grid-cols-3 divide-x divide-white/20 pt-3 lt-tabular">
                    <div className="pr-3">
                      <div className="text-[18px] font-medium leading-tight text-[#F7F3EC]">{primaryPrice}</div>
                      <div className="text-[11px] text-[#CFC7BA] mt-0.5">{priceLabel}</div>
                    </div>
                    <div className="px-3">
                      <div className="text-[18px] font-medium leading-tight text-[#F7F3EC]">{durationText}</div>
                      <div className="text-[11px] text-[#CFC7BA] mt-0.5">{lang === 'hi' ? 'औसत समय' : 'Avg. visit'}</div>
                    </div>
                    <div className="pl-3">
                      <div className="text-[18px] font-medium leading-tight text-[#F7F3EC]">{svc.prosCount}</div>
                      <div className="text-[11px] text-[#CFC7BA] mt-0.5">{lang === 'hi' ? 'सत्यापित' : 'Verified pros'}</div>
                    </div>
                  </div>
                </div>

                {/* Expanded editorial body (after hover/focus on pointer devices, default on touch) */}
                <div className="lt-svc-body absolute inset-x-0 top-[194px] bottom-0 z-[2] flex flex-col justify-between px-5 pt-3 pb-4 min-h-0">
                  <div className="min-w-0">
                    <h3 className="text-[17px] font-medium leading-[1.22] tracking-[-0.015em] text-[var(--lt-ink)] line-clamp-2">
                      {svc.name}
                    </h3>
                    <p className="text-[12.5px] text-[var(--lt-ink-muted)] mt-0.5 truncate">
                      {svc.categoryName} · {priceLabel}
                    </p>
                    <p className="text-[13px] leading-[1.45] text-[var(--lt-ink-secondary)] mt-1.5 line-clamp-2">
                      {svc.description}
                    </p>
                  </div>

                  <div className="flex items-end justify-between gap-3 pt-3 mt-auto border-t border-[var(--lt-border)]">
                    <div className="grid grid-cols-2 divide-x divide-[var(--lt-border-strong)] lt-tabular">
                      <div className="pr-3">
                        <div className="text-[15px] font-medium leading-tight text-[var(--lt-ink)]">
                          {primaryPrice}
                        </div>
                        <div className="text-[11px] text-[var(--lt-ink-muted)] mt-0.5">
                          {priceLabel}
                        </div>
                      </div>
                      <div className="pl-3">
                        <div className="text-[15px] font-medium leading-tight text-[var(--lt-ink)]">
                          {durationText}
                        </div>
                        <div className="text-[11px] text-[var(--lt-ink-muted)] mt-0.5">
                          {prosText}
                        </div>
                      </div>
                    </div>

                    <span className="lt-pill-cta shrink-0">
                      {actionLabel}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
