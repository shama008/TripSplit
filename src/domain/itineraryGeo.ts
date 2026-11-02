import { ItineraryItem } from './types';

export interface GeoPoint {
  lat: number;
  lng: number;
}

/**
 * Common destinations and landmark presets
 */
export const KNOWN_DESTINATIONS: Record<string, GeoPoint> = {
  // Karpaty & Prykarpattia
  'яремче': { lat: 48.446, lng: 24.552 },
  'говерла': { lat: 48.160, lng: 24.500 },
  'заросляк': { lat: 48.182, lng: 24.536 },
  'буковель': { lat: 48.358, lng: 24.413 },
  'пробій': { lat: 48.439, lng: 24.540 },
  'ворохта': { lat: 48.293, lng: 24.563 },
  'карпати': { lat: 48.446, lng: 24.552 },

  // Krakow & Poland
  'краків': { lat: 50.061, lng: 19.938 },
  'kraków': { lat: 50.061, lng: 19.938 },
  'krakow': { lat: 50.061, lng: 19.938 },
  'вавель': { lat: 50.054, lng: 19.936 },
  'wawel': { lat: 50.054, lng: 19.936 },
  'ринок': { lat: 50.062, lng: 19.937 },
  'rynek': { lat: 50.062, lng: 19.937 },
  'казімєж': { lat: 50.051, lng: 19.945 },
  'kazimierz': { lat: 50.051, lng: 19.945 },
  'сукенниці': { lat: 50.061, lng: 19.937 },

  // Shatsk Lakes
  'шацьк': { lat: 51.498, lng: 23.931 },
  'світязь': { lat: 51.498, lng: 23.856 },
  'шацькі озера': { lat: 51.503, lng: 23.910 },

  // Major cities
  'львів': { lat: 49.842, lng: 24.031 },
  'київ': { lat: 50.450, lng: 30.523 },
  'одеса': { lat: 46.485, lng: 30.743 },
};

/**
 * Resolves or estimates coordinates for an itinerary item:
 * 1. If explicit item.lat & item.lng exist, returns them.
 * 2. Checks location/title text against known landmark keywords.
 * 3. Falls back to trip destination with a consistent procedural offset.
 */
export function resolveItemCoordinates(
  item: ItineraryItem,
  destination: string = 'Карпати'
): GeoPoint {
  if (typeof item.lat === 'number' && typeof item.lng === 'number' && !isNaN(item.lat) && !isNaN(item.lng)) {
    return { lat: item.lat, lng: item.lng };
  }

  const searchText = `${item.location || ''} ${item.title} ${destination}`.toLowerCase();

  // Search in known destinations dictionary
  for (const [key, point] of Object.entries(KNOWN_DESTINATIONS)) {
    if (searchText.includes(key)) {
      // Deterministic slight offset based on id/day so overlapping points separate cleanly
      const offsetSeed = (item.dayNumber * 7 + (item.title.length % 11)) / 1000;
      const angle = (item.dayNumber * 1.5 + (item.title.charCodeAt(0) % 5)) * Math.PI;
      const latOffset = Math.sin(angle) * offsetSeed * 0.4;
      const lngOffset = Math.cos(angle) * offsetSeed * 0.4;

      return {
        lat: Number((point.lat + latOffset).toFixed(5)),
        lng: Number((point.lng + lngOffset).toFixed(5)),
      };
    }
  }

  // Fallback anchor: Karpaty or Lviv
  const baseAnchor = KNOWN_DESTINATIONS['карпати'];
  const offsetLat = ((item.dayNumber - 1) * 0.04) + ((item.id.charCodeAt(item.id.length - 1) % 5) * 0.008);
  const offsetLng = ((item.dayNumber - 1) * 0.03) + ((item.id.charCodeAt(0) % 5) * 0.008);

  return {
    lat: Number((baseAnchor.lat + offsetLat).toFixed(5)),
    lng: Number((baseAnchor.lng + offsetLng).toFixed(5)),
  };
}

/**
 * Calculates distance in kilometers between two geo coordinates (Haversine formula)
 */
export function haversineDistanceKm(p1: GeoPoint, p2: GeoPoint): number {
  const R = 6371; // Earth radius in km
  const dLat = ((p2.lat - p1.lat) * Math.PI) / 180;
  const dLng = ((p2.lng - p1.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((p1.lat * Math.PI) / 180) *
      Math.cos((p2.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
}

/**
 * Calculates total route length in km for a sequence of points
 */
export function calculateRouteDistanceKm(points: GeoPoint[]): number {
  if (points.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    total += haversineDistanceKm(points[i], points[i + 1]);
  }
  return Number(total.toFixed(1));
}

