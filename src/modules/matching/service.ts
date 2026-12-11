import { estimateTravelMinutes, haversineDistanceM } from '@/lib/geo';
import { getStore } from '@/lib/store';
import type { BookingKind, LatLng, ProfessionalProfile, ProfessionalService } from '@/modules/types';

export interface EligibleProfessionalMatch {
  professional: ProfessionalProfile;
  phoneE164: string | null;
  serviceOffering: ProfessionalService;
  distanceM: number;
  estimatedTravelMin: number;
  isNewWorker: boolean;
}

/**
 * Eligibility first, ranking second (blueprint p.14-15):
 * 1. Customer point inside an active zone
 * 2. Active user account + approved profile + not paused + online if same_day
 * 3. Approved service offering for requested category/service
 * 4. Distance <= min(worker chosenRadiusM, zone pilotRadiusCapM, category defaultRadiusCapM)
 */
export function findEligibleProfessionals(params: {
  categoryId: string;
  serviceId?: string;
  zoneId: string;
  customerPoint: LatLng;
  bookingKind: BookingKind;
  preferredRadiusM?: number;
}): { ok: true; matches: EligibleProfessionalMatch[]; searchRadiusUsedM: number } | { ok: false; error: string } {
  const store = getStore();
  const zone = store.zones.get(params.zoneId);
  if (!zone || !zone.isActive) {
    return { ok: false, error: 'OUTSIDE_ACTIVE_ZONE' };
  }

  const category = store.categories.get(params.categoryId);
  if (!category || !category.isActive) {
    return { ok: false, error: 'CATEGORY_UNAVAILABLE' };
  }

  const platformCapM = Math.min(zone.pilotRadiusCapM, category.defaultRadiusCapM);
  const searchCapM = params.preferredRadiusM ? Math.min(params.preferredRadiusM, platformCapM) : platformCapM;

  // Dense launch neighbourhood rule: search 3 km first, expand to 5 km cap if insufficient
  const runSearch = (radiusLimitM: number): EligibleProfessionalMatch[] => {
    const results: EligibleProfessionalMatch[] = [];

    for (const pro of store.professionals.values()) {
      const user = store.users.get(pro.userId);
      if (!user || user.accountStatus !== 'active') continue;
      if (pro.profileStatus !== 'approved' || pro.isPaused) continue;
      if (pro.zoneId !== zone.id) continue;
      if (params.bookingKind === 'same_day' && !pro.isOnline) continue;

      const offering = pro.services.find(
        (s) =>
          s.categoryId === category.id &&
          s.isApproved &&
          (!params.serviceId || s.serviceId === params.serviceId)
      );
      if (!offering) continue;

      const effectiveRadiusM = Math.min(pro.chosenRadiusM, radiusLimitM, platformCapM);
      const distanceM = haversineDistanceM(pro.basePoint, params.customerPoint);
      if (distanceM > effectiveRadiusM) continue;

      const estimatedTravelMin = estimateTravelMinutes(distanceM);
      if (params.bookingKind === 'same_day' && estimatedTravelMin > 30) continue;

      results.push({
        professional: pro,
        phoneE164: user.phoneE164,
        serviceOffering: offering,
        distanceM,
        estimatedTravelMin,
        isNewWorker: pro.ratingCount < 3,
      });
    }

    // Ranking: distance + travel feasibility + reliability; new workers get fair exposure
    results.sort((a, b) => {
      const scoreA = a.distanceM / 1000 - (a.isNewWorker ? 0.5 : a.professional.ratingAvg * 0.2);
      const scoreB = b.distanceM / 1000 - (b.isNewWorker ? 0.5 : b.professional.ratingAvg * 0.2);
      return scoreA - scoreB;
    });

    return results;
  };

  const initial3Km = runSearch(Math.min(3000, searchCapM));
  if (initial3Km.length >= 2 || searchCapM <= 3000) {
    return { ok: true, matches: initial3Km, searchRadiusUsedM: Math.min(3000, searchCapM) };
  }

  const expanded = runSearch(searchCapM);
  return { ok: true, matches: expanded, searchRadiusUsedM: searchCapM };
}
