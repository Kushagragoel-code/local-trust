import { getStore } from '@/lib/store';
import { getCurrentLanguage, getCurrentUser } from '@/lib/session';
import { ProOnlineToggle } from '@/components/ProActions';
import { RequireAuthCard } from '@/components/RequireAuthCard';

export default async function ProAvailabilityPage() {
  const [user, lang] = await Promise.all([getCurrentUser(), getCurrentLanguage()]);
  if (!user || !user.roles.includes('professional')) return <RequireAuthCard role="professional" lang={lang} />;
  const pro = getStore().professionals.get(user.id);
  if (!pro) {
    return (
      <div className="p-6 bg-white rounded-xl border border-slate-200 text-sm text-slate-700">
        {lang === 'hi' ? 'कारीगर प्रोफ़ाइल नहीं मिली।' : 'Professional profile not found.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{lang === 'hi' ? 'उपलब्धता और दूरी सीमा' : 'Availability & Service Radius'}</h1>
      <div className="rounded-2xl bg-slate-900 text-white p-6 space-y-4">
        <p className="text-sm text-slate-300">
          {lang === 'hi'
            ? 'अपनी सेवा का दायरा (अधिकतम 5 किमी पायलट सीमा) चुनें और आज की उपलब्धता चालू/बंद करें।'
            : 'Choose your travel radius (up to the 5 km pilot cap) and toggle same-day availability.'}
        </p>
        <ProOnlineToggle isOnline={pro.isOnline} chosenRadiusM={pro.chosenRadiusM} lang={lang} />
      </div>
    </div>
  );
}
