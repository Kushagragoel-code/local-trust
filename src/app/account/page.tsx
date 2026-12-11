import { getStore } from '@/lib/store';
import { getCurrentLanguage, getCurrentUser } from '@/lib/session';
import { t } from '@/lib/i18n';
import { RequireAuthCard } from '@/components/RequireAuthCard';

export default async function AccountPage() {
  const [user, lang] = await Promise.all([getCurrentUser(), getCurrentLanguage()]);
  if (!user) return <RequireAuthCard role="customer" lang={lang} />;
  const store = getStore();
  const addresses = Array.from(store.customerAddresses.values()).filter(
    (a) => a.customerId === user.id
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[var(--lt-ink)]">
        {t(lang, 'accountTitle')}
      </h1>
      <div className="lt-card p-6 space-y-2.5 text-sm">
        <div className="text-[var(--lt-ink-muted)]">{lang === 'hi' ? 'नाम' : 'Name'}: <strong className="font-medium text-[var(--lt-ink)]">{user?.displayName}</strong></div>
        <div className="text-[var(--lt-ink-muted)] lt-tabular">{lang === 'hi' ? 'फ़ोन' : 'Phone'}: <strong className="font-medium text-[var(--lt-ink)]">{user?.phoneE164 ?? 'N/A'}</strong></div>
        <div className="text-[var(--lt-ink-muted)]">{lang === 'hi' ? 'खाता स्थिति' : 'Account status'}: <strong className="font-medium text-[var(--lt-ink)]">{user?.accountStatus}</strong></div>
      </div>

      <div className="lt-card p-6 space-y-3">
        <h2 className="font-medium text-lg text-[var(--lt-ink)]">{t(lang, 'savedAddresses')}</h2>
        {addresses.length === 0 ? (
          <p className="text-sm text-[var(--lt-ink-muted)]">
            {lang === 'hi' ? 'अभी कोई पता सहेजा नहीं गया है।' : 'No saved addresses yet.'}
          </p>
        ) : (
          addresses.map((addr) => (
            <div key={addr.id} className="border-t border-[var(--lt-border)] pt-3 first:border-t-0 first:pt-0 text-sm text-[var(--lt-ink-secondary)]">
              <strong className="font-medium text-[var(--lt-ink)]">{addr.label}</strong> ({addr.locality}) — {addr.exactAddress}
            </div>
          ))
        )}
      </div>

      <div className="lt-card-muted p-6 space-y-2 text-sm text-[var(--lt-ink-secondary)]">
        <h2 className="font-medium text-base text-[var(--lt-ink)]">
          {lang === 'hi' ? 'DPDP गोपनीयता और डेटा अधिकार' : 'DPDP Privacy & Data Requests'}
        </h2>
        <p className="leading-relaxed">
          {lang === 'hi'
            ? 'आपका पूरा पता केवल काम स्वीकार होने के बाद कारीगर को दिखता है। आप सहायता टीम से डेटा सुधार या हटाने का अनुरोध कर सकते हैं।'
            : 'Your exact address is shared with an assigned worker only after acceptance. You may request correction or deletion via Support.'}
        </p>
      </div>
    </div>
  );
}
