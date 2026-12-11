import { getCurrentLanguage, getCurrentUser } from '@/lib/session';
import { RequireAuthCard } from '@/components/RequireAuthCard';
import { ProVerificationForm } from '@/components/ProVerificationForm';

export default async function ProVerificationPage() {
  const [user, lang] = await Promise.all([getCurrentUser(), getCurrentLanguage()]);
  if (!user || !user.roles.includes('professional')) {
    return <RequireAuthCard role="professional" lang={lang} />;
  }

  return <ProVerificationForm lang={lang} />;
}
