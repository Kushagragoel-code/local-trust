import { getCurrentLanguage } from '@/lib/session';
import { LoginForm } from '@/components/LoginForm';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const [sp, lang] = await Promise.all([searchParams, getCurrentLanguage()]);
  const initialTab =
    sp.role === 'professional' ? 'professional' : sp.role === 'admin' ? 'admin' : 'customer';

  return (
    <div className="py-4">
      <LoginForm initialTab={initialTab} lang={lang} />
    </div>
  );
}
