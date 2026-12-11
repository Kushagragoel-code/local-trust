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
      <h1 className="text-2xl font-bold">{t(lang, 'accountTitle')}</h1>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2 text-sm">
        <div className="text-slate-600">{lang === 'hi' ? 'नाम' : 'Name'}: <strong className="text-slate-900">{user?.displayName}</strong></div>
        <div className="text-slate-600">{lang === 'hi' ? 'फ़ोन' : 'Phone'}: <strong className="text-slate-900">{user?.phoneE164 ?? 'N/A'}</strong></div>
        <div className="text-slate-600">{lang === 'hi' ? 'खाता स्थिति' : 'Account status'}: <strong className="text-slate-900">{user?.accountStatus}</strong></div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <h2 className="font-bold text-lg">{t(lang, 'savedAddresses')}</h2>
        {addresses.length === 0 ? (
          <p className="text-sm text-slate-600">
            {lang === 'hi' ? 'अभी कोई पता सहेजा नहीं गया है।' : 'No saved addresses yet.'}
          </p>
        ) : (
          addresses.map((addr) => (
            <div key={addr.id} className="border-t border-slate-100 pt-2 first:border-t-0 text-sm">
              <strong>{addr.label}</strong> ({addr.locality}) — {addr.exactAddress}
            </div>
          ))
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2 text-sm text-slate-600">
        <h2 className="font-bold text-base text-slate-900">
          {lang === 'hi' ? 'DPDP गोपनीयता और डेटा अधिकार' : 'DPDP Privacy & Data Requests'}
        </h2>
        <p>
          {lang === 'hi'
            ? 'आपका पूरा पता केवल काम स्वीकार होने के बाद कारीगर को दिखता है। आप सहायता टीम से डेटा सुधार या हटाने का अनुरोध कर सकते हैं।'
            : 'Your exact address is shared with an assigned worker only after acceptance. You may request correction or deletion via Support.'}
        </p>
      </div>
    </div>
  );
}
