import type { Metadata } from 'next';
import { Manrope, Geist } from 'next/font/google';
import './globals.css';
import { getCurrentLanguage, getCurrentUser } from '@/lib/session';
import { AppShell } from '@/components/AppShell';
import { cn } from '@/lib/utils';

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' });

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-manrope',
  display: 'swap',
});

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'NexDo — Verified Neighbourhood Trades',
  description: 'Choose a nearby Aadhaar-verified electrician or plumber, agree on scope and price, and pay directly via Cash or UPI.',
};

const THEME_INIT_SCRIPT = `(function(){try{var k='nexdo-theme';var s=localStorage.getItem(k);var d=s?s==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [user, lang] = await Promise.all([getCurrentUser(), getCurrentLanguage()]);

  return (
    <html
      lang={lang}
      suppressHydrationWarning
      className={cn('font-sans', manrope.variable, geist.variable)}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <AppShell user={user} lang={lang}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
