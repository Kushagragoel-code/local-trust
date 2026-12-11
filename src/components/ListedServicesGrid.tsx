'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Wrench, Zap, MapPin, Search } from 'lucide-react';
import type { Language } from '@/modules/types';
import { t } from '@/lib/i18n';
import { StatusBadge } from '@/components/AppShell';

interface ListedServiceCard {
  id: string;
  categorySlug: string;
  categoryName: string;
  name: string;
  priceMode: 'fixed' | 'inspection';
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
      s.categorySlug.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
        <input
          id="service-search"
          name="serviceSearch"
          type="search"
          aria-label={t(lang, 'searchPlaceholder')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t(lang, 'searchPlaceholder')}
          className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm min-h-[44px] focus:border-teal-600 focus:outline-none"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          {lang === 'hi' ? 'कोई मेल खाती सेवा नहीं मिली।' : 'No matching listed service found.'}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((svc) => {
            const isElec = svc.categorySlug === 'electrician';
            const Icon = isElec ? Zap : Wrench;
            return (
              <Link
                key={svc.id}
                href={`/services/${svc.categorySlug}?serviceId=${svc.id}`}
                className="group rounded-2xl border border-slate-200 bg-white p-5 hover:border-teal-600 hover:shadow-md transition flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-800 flex items-center justify-center group-hover:bg-teal-700 group-hover:text-white transition">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <StatusBadge
                      label={
                        svc.priceMode === 'fixed'
                          ? lang === 'hi'
                            ? 'तय शुल्क'
                            : 'Fixed Price'
                          : lang === 'hi'
                            ? 'जांच आधारित'
                            : 'Inspection Quote'
                      }
                      tone={svc.priceMode === 'fixed' ? 'success' : 'warn'}
                    />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-teal-700">{svc.categoryName}</div>
                    <h3 className="font-bold text-lg text-slate-900 mt-0.5">{svc.name}</h3>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-sm font-semibold text-teal-700">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4" aria-hidden="true" />
                    {lang === 'hi' ? 'कारीगर व समय देखें' : 'View pros & schedule'}
                  </span>
                  <span>&rarr;</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
