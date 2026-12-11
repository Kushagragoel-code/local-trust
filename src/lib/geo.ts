import type { LatLng } from '@/modules/types';

const EARTH_RADIUS_M = 6_371_000;

/**
 * Computes straight-line distance in metres (mirrors PostGIS ST_Distance on geography).
 */
export function haversineDistanceM(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);

  const h =
    sinDLat * sinDLat +
    Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Estimates urban road travel time in minutes from straight-line distance
 * when Google Routes API is unavailable (conservative 1.35x road factor at ~18 km/h).
 */
export function estimateTravelMinutes(distanceM: number): number {
  const roadDistanceKm = (distanceM * 1.35) / 1000;
  return Math.max(5, Math.ceil((roadDistanceKm / 18) * 60));
}

export function formatDistanceKm(distanceM: number): string {
  if (distanceM < 1000) return `${Math.round(distanceM)} m`;
  return `${(distanceM / 1000).toFixed(1)} km`;
}
