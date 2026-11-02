import { describe, it, expect } from 'vitest';
import {
  resolveItemCoordinates,
  haversineDistanceKm,
  calculateRouteDistanceKm,
  KNOWN_DESTINATIONS,
} from '../itineraryGeo';
import { ItineraryItem } from '../types';

describe('itineraryGeo engine', () => {
  it('returns explicit lat and lng if provided', () => {
    const item: ItineraryItem = {
      id: 'test-1',
      tripId: 'trip-1',
      dayNumber: 1,
      title: 'Custom spot',
      status: 'planned',
      lat: 48.5,
      lng: 24.6,
    };

    const resolved = resolveItemCoordinates(item, 'Карпати');
    expect(resolved.lat).toBe(48.5);
    expect(resolved.lng).toBe(24.6);
  });

  it('matches known landmark names in location/title (e.g. Говерла)', () => {
    const item: ItineraryItem = {
      id: 'test-goverla',
      tripId: 'trip-1',
      dayNumber: 2,
      title: 'Сходження на Говерлу',
      location: 'база Заросляк',
      status: 'planned',
    };

    const resolved = resolveItemCoordinates(item, 'Карпати');
    const knownGoverla = KNOWN_DESTINATIONS['говерла'];
    // Distance should be within 10 km
    expect(haversineDistanceKm(resolved, knownGoverla)).toBeLessThan(10);
  });

  it('calculates realistic distances between points', () => {
    const yaremche = KNOWN_DESTINATIONS['яремче'];
    const goverla = KNOWN_DESTINATIONS['говерла'];
    const distance = haversineDistanceKm(yaremche, goverla);

    // Distance between Yaremche and Hoverla is ~32-35 km direct
    expect(distance).toBeGreaterThan(25);
    expect(distance).toBeLessThan(45);
  });

  it('calculates total route distance for points', () => {
    const p1 = { lat: 48.446, lng: 24.552 };
    const p2 = { lat: 48.450, lng: 24.560 };
    const p3 = { lat: 48.460, lng: 24.570 };

    const total = calculateRouteDistanceKm([p1, p2, p3]);
    expect(total).toBeGreaterThan(0);
  });
});

