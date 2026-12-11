import { getCurrentLanguage, getCurrentUser } from '@/lib/session';
import { RequireAuthCard } from '@/components/RequireAuthCard';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [user, lang] = await Promise.all([getCurrentUser(), getCurrentLanguage()]);
  const isStaff =
    user &&
    user.accountStatus === 'active' &&
    user.aal === 'aal2' &&
    user.roles.some((r) => ['verifier', 'support', 'finance_viewer', 'super_admin'].includes(r));

  if (!isStaff) {
    return <RequireAuthCard role="admin" lang={lang} />;
  }

  return <>{children}</>;
}
