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
      <div className="lt-card p-7 space-y-4">
        <h1 className="text-xl font-medium text-[var(--lt-ink)]">
          {lang === 'hi' ? 'यह सेवा अभी उपलब्ध नहीं है' : 'Category not yet available'}
        </h1>
        <Link href="/" className="lt-btn-secondary px-5 py-2 text-sm">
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
