import { ItineraryItem, Trip } from './types';
import { resolveItemCoordinates, haversineDistanceKm, GeoPoint } from './itineraryGeo';

export interface RouteOptimizationResult {
  dayNumber: number;
  optimizedItems: ItineraryItem[];
  originalDistanceKm: number;
  optimizedDistanceKm: number;
  savedKm: number;
  changedOrder: boolean;
}

function totalPathDistanceKm(points: GeoPoint[]): number {
  let sum = 0;
  for (let i = 0; i < points.length - 1; i++) {
    sum += haversineDistanceKm(points[i], points[i + 1]);
  }
  return Math.round(sum * 10) / 10;
}

/**
 * Nearest-neighbor route optimization for a single trip day.
 * Keeps the first stop fixed as the day's starting point and orders subsequent stops
 * to minimize travel distance.
 */
export function optimizeDayRoute(
  itinerary: ItineraryItem[],
  dayNumber: number,
  destination: string
): RouteOptimizationResult {
  const dayItems = itinerary.filter((i) => i.dayNumber === dayNumber);
  if (dayItems.length <= 2) {
    const pts = dayItems.map((i) => resolveItemCoordinates(i, destination));
    const dist = totalPathDistanceKm(pts);
    return {
      dayNumber,
      optimizedItems: dayItems,
      originalDistanceKm: dist,
      optimizedDistanceKm: dist,
      savedKm: 0,
      changedOrder: false,
    };
  }

  const coordsMap = new Map<string, GeoPoint>();
  dayItems.forEach((item) => {
    coordsMap.set(item.id, resolveItemCoordinates(item, destination));
  });

  const originalDistanceKm = totalPathDistanceKm(dayItems.map((i) => coordsMap.get(i.id)!));

  const remaining = dayItems.slice(1);
  const optimizedItems: ItineraryItem[] = [dayItems[0]];

  while (remaining.length > 0) {
    const currentCoord = coordsMap.get(optimizedItems[optimizedItems.length - 1].id)!;
    let bestIdx = 0;
    let bestDist = Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const candidateCoord = coordsMap.get(remaining[i].id)!;
      const d = haversineDistanceKm(currentCoord, candidateCoord);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }

    optimizedItems.push(remaining.splice(bestIdx, 1)[0]);
  }

  const optimizedDistanceKm = totalPathDistanceKm(
    optimizedItems.map((i) => coordsMap.get(i.id)!)
  );
  const savedKm = Math.max(0, Math.round((originalDistanceKm - optimizedDistanceKm) * 10) / 10);
  const changedOrder = optimizedItems.some((item, idx) => item.id !== dayItems[idx]?.id);

  return {
    dayNumber,
    optimizedItems,
    originalDistanceKm,
    optimizedDistanceKm,
    savedKm,
    changedOrder,
  };
}

/**
 * Builds a multi-stop Google Maps directions URL for a day's stops (max 9 stops).
 */
export function buildGoogleMapsDirectionsUrl(
  dayItems: ItineraryItem[],
  destination: string
): string | null {
  if (dayItems.length === 0) return null;
  const limited = dayItems.slice(0, 9);
  const stops = limited.map((item) => {
    if (typeof item.lat === 'number' && typeof item.lng === 'number') {
      return `${item.lat.toFixed(5)},${item.lng.toFixed(5)}`;
    }
    if (item.location?.trim()) {
      return `${item.location.trim()}, ${destination}`;
    }
    const resolved = resolveItemCoordinates(item, destination);
    return `${resolved.lat.toFixed(5)},${resolved.lng.toFixed(5)}`;
  });

  if (stops.length === 1) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(stops[0])}`;
  }

  const origin = encodeURIComponent(stops[0]);
  const dest = encodeURIComponent(stops[stops.length - 1]);
  const middle = stops.slice(1, -1).map(encodeURIComponent).join('|');
  const waypointsParam = middle ? `&waypoints=${middle}` : '';

  return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}${waypointsParam}&travelmode=driving`;
}

function escapeIcsText(val: string): string {
  return val
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function formatIcsDateTime(baseDateStr: string, dayOffset: number, timeStr?: string): { start: string; end: string } {
  const base = !isNaN(Date.parse(baseDateStr)) ? new Date(baseDateStr) : new Date();
  const target = new Date(base.getTime() + Math.max(0, dayOffset) * 86400000);
  const yyyy = target.getUTCFullYear();
  const mm = String(target.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(target.getUTCDate()).padStart(2, '0');

  const match = timeStr?.match(/^(\d{1,2}):(\d{2})$/);
  const hh = match ? Math.min(23, Number(match[1])) : 10;
  const min = match ? Math.min(59, Number(match[2])) : 0;

  const start = `${yyyy}${mm}${dd}T${String(hh).padStart(2, '0')}${String(min).padStart(2, '0')}00`;
  const endHour = Math.min(23, hh + 1);
  const end = `${yyyy}${mm}${dd}T${String(endHour).padStart(2, '0')}${String(min).padStart(2, '0')}00`;
  return { start, end };
}

/**
 * Generates an RFC 5545 iCalendar (.ics) file content for importing trip schedule into Google/Apple Calendar.
 */
export function exportItineraryToIcs(trip: Trip): string {
  const baseDate = trip.startDate || new Date().toISOString().split('T')[0];
  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TripSplit//Itinerary Exporter//UK',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${escapeIcsText(trip.name)}`,
  ];

  const sorted = [...trip.itinerary].sort(
    (a, b) => a.dayNumber - b.dayNumber || (a.time || '').localeCompare(b.time || '')
  );

  for (const item of sorted) {
    const { start, end } = formatIcsDateTime(baseDate, item.dayNumber - 1, item.time);
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${item.id}@tripsplit.app`);
    lines.push(`DTSTAMP:${dtStamp}`);
    lines.push(`DTSTART:${start}`);
    lines.push(`DTEND:${end}`);
    lines.push(`SUMMARY:${escapeIcsText(`День ${item.dayNumber}: ${item.title}`)}`);
    if (item.location) {
      lines.push(`LOCATION:${escapeIcsText(`${item.location}, ${trip.destination}`)}`);
    }
    if (item.notes) {
      lines.push(`DESCRIPTION:${escapeIcsText(item.notes)}`);
    }
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
