import type { Metadata } from 'next';
import './globals.css';
import { getCurrentLanguage, getCurrentUser } from '@/lib/session';
import { AppShell } from '@/components/AppShell';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'LocalTrust Services — Verified Neighbourhood Trades',
  description: 'Choose a nearby verified professional, agree on the work and price, and manage the visit in one place.',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [user, lang] = await Promise.all([getCurrentUser(), getCurrentLanguage()]);

  return (
    <html lang={lang}>
      <body>
        <AppShell user={user} lang={lang}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
