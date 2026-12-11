import { getStore } from '@/lib/store';
import { getCurrentLanguage } from '@/lib/session';
import { t } from '@/lib/i18n';
import { NexDo } from '@/components/ui/goride';
import { ListedServicesGrid, type ListedServiceCard } from '@/components/ListedServicesGrid';

const SERVICE_DESCRIPTIONS_HI: Record<string, string> = {
  'svc-switch': '2 तक मॉड्यूलर स्विच या सॉकेट बदलना (पुर्ज़े MRP पर अलग)।',
  'svc-fan': 'सीलिंग फैन लगाना, वायर जोड़ना और बैलेंस जांच।',
  'svc-elec-inspect': 'एमसीबी ट्रिपिंग, लोड जांच और छोटे वायरिंग दोष की जांच।',
  'svc-tap': 'किचन या बाथरूम नल / मिक्सर खोलकर नया लगाना।',
  'svc-leak': 'पाइप, एंगल वाल्व और सिंक रिसाव की जांच व कोटेशन।',
};

const SERVICE_DESCRIPTIONS_EN: Record<string, string> = {
  'svc-switch': 'Replace up to 2 modular switches or sockets cleanly with safety check.',
  'svc-fan': 'Mount ceiling fan, connect regulator wiring, and check balance.',
  'svc-elec-inspect': 'Diagnose MCB tripping, loose connections, and minor wiring faults.',
  'svc-tap': 'Remove old tap or mixer and fit replacement with leak test.',
  'svc-leak': 'Inspect angle valves, traps, and joints with itemised repair quote.',
};

export default async function HomePage() {
  const lang = await getCurrentLanguage();
  const store = getStore();

  const approvedPros = Array.from(store.professionals.values()).filter(
    (p) => p.profileStatus === 'approved'
  );
  const activeProsCount = approvedPros.filter((p) => p.isOnline).length;

  const activeServices: ListedServiceCard[] = Array.from(store.services.values())
    .filter((s) => s.isActive)
    .map((svc) => {
      const cat = store.categories.get(svc.categoryId);
      const offerings = approvedPros.flatMap((pro) =>
        pro.services.filter((off) => off.serviceId === svc.id && off.isApproved)
      );
      const minVisitFeePaise =
        offerings.length > 0
          ? Math.min(...offerings.map((o) => o.visitFeePaise))
          : 10000;
      const fixedOfferings = offerings
        .map((o) => o.fixedPricePaise)
        .filter((v): v is number => v !== null);
      const minFixedPricePaise =
        fixedOfferings.length > 0 ? Math.min(...fixedOfferings) : null;

      return {
        id: svc.id,
        categorySlug: cat?.slug ?? 'electrician',
        categoryName: lang === 'hi' ? (cat?.nameHi ?? '') : (cat?.nameEn ?? ''),
        name: lang === 'hi' ? svc.nameHi : svc.nameEn,
        description:
          (lang === 'hi'
            ? SERVICE_DESCRIPTIONS_HI[svc.id]
            : SERVICE_DESCRIPTIONS_EN[svc.id]) ??
          offerings[0]?.taskScope ??
          '',
        priceMode: svc.priceMode,
        durationMin: svc.defaultDurationMin,
        prosCount: offerings.length,
        minVisitFeePaise,
        minFixedPricePaise: null,
        imageSrc: `/images/services/${svc.id}.jpg`,
      };
    });

  const isHi = lang === 'hi';

  return (
    <div className="space-y-10 sm:space-y-12">
      <NexDo
        embedded
        brand={{ name: 'NexDo', href: '/' }}
        copy={
          isHi
            ? {
                headline: 'भरोसेमंद कारीगर,',
                phrases: ['आपके दरवाज़े पर', '15 मिनट में', 'स्पष्ट तय शुल्क पर', 'आधार सत्यापित'],
                phraseEvery: 2.8,
                lede: 'नक्शे पर अपना क्षेत्र चुनें, इलेक्ट्रीशियन या प्लंबर बुलाएं और तय नकद या UPI शुल्क के साथ काम करवाएं।',
                primary: { label: 'सेवा बुक करें', hover: 'पास का कारीगर देखें', href: '/book' },
                secondary: { label: 'सभी सेवाएं देखें', href: '#listed-services' },
                stores: [
                  { id: 'electrician', label: 'इलेक्ट्रीशियन', href: '/services/electrician' },
                  { id: 'plumber', label: 'प्लंबर', href: '/services/plumber' },
                ],
                rating: '4.8 औसत रेटिंग',
                ratingNote: 'आधार-सत्यापित स्थानीय कारीगर',
                stat: { value: '3–5 किमी', label: 'पायलट दायरा' },
                riders: [],
              }
            : {
                headline: 'Verified local pros,',
                phrases: ['at your door', 'within 15 min', 'upfront pricing', 'Aadhaar checked'],
                phraseEvery: 2.8,
                lede: 'Pin your street, pick an Aadhaar-verified electrician or plumber within 3–5 km, and pay directly via Cash or UPI.',
                primary: { label: 'Book a Service', hover: 'Find Nearby Pro', href: '/book' },
                secondary: { label: 'Browse Services', href: '#listed-services' },
                stores: [
                  { id: 'electrician', label: 'Electricians', href: '/services/electrician' },
                  { id: 'plumber', label: 'Plumbers', href: '/services/plumber' },
                ],
                rating: '4.8 avg rating',
                ratingNote: 'Aadhaar-verified local trades',
                stat: { value: '3–5 km', label: 'Pilot radius' },
                riders: [],
              }
        }
        live={{
          cities: [
            { name: 'Indiranagar', rides: Math.max(4, activeProsCount * 3) },
            { name: 'Koramangala', rides: Math.max(4, activeProsCount * 2) },
            { name: 'Domlur', rides: Math.max(3, activeProsCount * 2) },
            { name: 'HAL 2nd Stage', rides: Math.max(2, activeProsCount) },
          ],
          every: 3.2,
        }}
        driver={{
          name: 'Rajesh Kumar',
          initials: 'RK',
          rating: '4.8',
          trips: '38 jobs',
          plate: isHi ? 'आधार सत्यापित' : 'Aadhaar verified',
          pin: '4829',
        }}
        payment={{
          method: isHi ? 'UPI / नकद' : 'UPI / Cash',
          note: isHi ? 'काम के बाद सीधे भुगतान' : 'Cash or UPI after job',
        }}
        labels={
          isHi
            ? {
                liveVerb: 'सत्यापित कारीगर सक्रिय — ',
                liveVerbShort: 'सक्रिय — ',
                quickLinksPrefix: 'तुरंत चुनें:',
                pickupLabel: 'सेवा क्षेत्र',
                tapHint: 'अपना घर पिन करने के लिए नक्शा टैप करें',
                chooseTitle: 'सेवा चुनें',
                visitToPrefix: 'सेवा स्थान: ',
                prosNearbySuffix: ' कारीगर पास में',
                nearestPrefix: 'सबसे पास ',
                minTripSuffix: ' मिनट अनुमान',
                minLabel: 'मिनट',
                payBadge: 'UPI / नकद',
                holdPrefix: 'दबाए रखें: ',
                findingText: 'पास के कारीगर खोज रहे हैं',
                arrivedText: 'कारीगर दरवाज़े पर हैं',
                arrivingPrefix: 'आने में ',
                onJobLabel: 'काम जारी है',
                minRemainingSuffix: ' मिनट का काम — ',
                completedPrefix: 'काम पूरा हुआ — ',
                paidPrefix: 'भुगतान ',
                paidWith: 'माध्यम:',
                supportNote: '7-दिन सहायता',
                ratePrefix: 'रेटिंग दें: ',
                thanksText: 'धन्यवाद',
                pinLabel: 'OTP',
                cursorPrefix: 'पिन करें: ',
                hereLabel: 'पहुँचे',
                serviceLabels: {
                  electrician: 'इलेक्ट्रीशियन',
                  plumber: 'प्लंबर',
                  inspection: 'जांच',
                },
              }
            : undefined
        }
      />

      <section id="listed-services" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div className="space-y-1">
            <h2 className="text-2xl sm:text-[28px] font-medium tracking-[-0.025em] text-[var(--lt-ink)]">
              {t(lang, 'listedWorksTitle')}
            </h2>
            <p className="text-sm text-[var(--lt-ink-muted)]">{t(lang, 'listedWorksHint')}</p>
          </div>
        </div>

        <ListedServicesGrid services={activeServices} lang={lang} />
      </section>
    </div>
  );
}
