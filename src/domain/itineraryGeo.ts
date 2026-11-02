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

  // Shatsk Lakes (precise land coordinates on shores, villages and campgrounds)
  'гряда': { lat: 51.5205, lng: 23.8825 }, // Урочище Гряда, кемпінг на березі (суша)
  'урочище гряда': { lat: 51.5205, lng: 23.8825 },
  'світязь пляж': { lat: 51.4878, lng: 23.8475 },
  'центральний пляж': { lat: 51.4878, lng: 23.8475 }, // Центральний пляж с. Світязь (суша)
  'пляж': { lat: 51.4878, lng: 23.8475 },
  'світязь': { lat: 51.4878, lng: 23.8475 }, // Набережна с. Світязь (суша)
  'шацьк': { lat: 51.4880, lng: 23.9315 }, // смт Шацьк (суша)
  'шацькі озера': { lat: 51.4878, lng: 23.8475 },
  'пісочне': { lat: 51.5720, lng: 23.9140 }, // Озеро Пісочне, санаторій Лісова Пісня (берег)
  'бакота': { lat: 48.5830, lng: 26.9980 }, // Оглядовий майданчик Бакоти (суша)
  'драгобрат': { lat: 48.2490, lng: 24.2430 }, // Курорт Драгобрат
  'ясіня': { lat: 48.2720, lng: 24.3600 },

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
      // Very tiny micro-offset (max ~40m) so multiple markers on the same street don't completely overlap
      const microStep = ((item.id.charCodeAt(item.id.length - 1) % 3) - 1) * 0.0003;
      return {
        lat: Number((point.lat + microStep).toFixed(5)),
        lng: Number((point.lng + microStep).toFixed(5)),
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

