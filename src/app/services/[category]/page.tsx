import Link from 'next/link';
import { getStore } from '@/lib/store';
import { getCurrentLanguage, getCurrentUser } from '@/lib/session';
import { ServiceMatcher } from '@/components/ServiceMatcher';

export default async function CategoryResultsPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ kind?: string; serviceId?: string }>;
}) {
  const { category: slug } = await params;
  const sp = await searchParams;
  const [lang, user] = await Promise.all([getCurrentLanguage(), getCurrentUser()]);
  const bookingKind = sp.kind === 'same_day' ? 'same_day' : 'scheduled';

  const store = getStore();
  const category = Array.from(store.categories.values()).find((c) => c.slug === slug);
  const service = sp.serviceId ? store.services.get(sp.serviceId) : undefined;

  if (!category || !category.isActive) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
        <h1 className="text-xl font-bold">
          {lang === 'hi' ? 'यह सेवा अभी उपलब्ध नहीं है' : 'Category not yet available'}
        </h1>
        <Link href="/" className="inline-flex items-center text-teal-700 font-semibold">
          {lang === 'hi' ? 'होम पर वापस जाएं' : 'Back to Home'}
        </Link>
      </div>
    );
  }

  return (
    <ServiceMatcher
      categoryId={category.id}
      categoryName={lang === 'hi' ? category.nameHi : category.nameEn}
      serviceId={service?.id}
      serviceName={service ? (lang === 'hi' ? service.nameHi : service.nameEn) : undefined}
      initialKind={bookingKind}
      currentUserId={user?.id ?? null}
      lang={lang}
    />
  );
}

