import { describe, it, expect } from 'vitest';
import {
  optimizeDayRoute,
  buildGoogleMapsDirectionsUrl,
  exportItineraryToIcs,
} from '../itineraryTools';
import { Trip } from '../types';

describe('itineraryTools', () => {
  it('reorders zig-zag stops to minimize total distance', () => {
    const items = [
      { id: '1', tripId: 't', dayNumber: 1, title: 'Старт (Львів)', lat: 49.84, lng: 24.03, status: 'planned' as const },
      { id: '2', tripId: 't', dayNumber: 1, title: 'Далека точка (Говерла)', lat: 48.16, lng: 24.5, status: 'planned' as const },
      { id: '3', tripId: 't', dayNumber: 1, title: 'По дорозі (Яремче)', lat: 48.44, lng: 24.55, status: 'planned' as const },
    ];

    const res = optimizeDayRoute(items, 1, 'Карпати');
    expect(res.changedOrder).toBe(true);
    expect(res.optimizedItems.map((i) => i.id)).toEqual(['1', '3', '2']);
    expect(res.optimizedDistanceKm).toBeLessThanOrEqual(res.originalDistanceKm);
  });

  it('builds Google Maps multi-stop URLs cleanly', () => {
    const single = buildGoogleMapsDirectionsUrl(
      [{ id: '1', tripId: 't', dayNumber: 1, title: 'Вавель', location: 'Вавель', status: 'planned' }],
      'Краків'
    );
    expect(single).toContain('google.com/maps/search/');

    const multi = buildGoogleMapsDirectionsUrl(
      [
        { id: '1', tripId: 't', dayNumber: 1, title: 'А', lat: 50.06, lng: 19.93, status: 'planned' },
        { id: '2', tripId: 't', dayNumber: 1, title: 'Б', lat: 50.05, lng: 19.94, status: 'planned' },
        { id: '3', tripId: 't', dayNumber: 1, title: 'В', lat: 50.04, lng: 19.95, status: 'planned' },
      ],
      'Краків'
    );
    expect(multi).toContain('google.com/maps/dir/');
    expect(multi).toContain('waypoints=');
  });

  it('exports RFC 5545 valid ICS schedule with escaped punctuation', () => {
    const trip: Trip = {
      id: 't1',
      name: 'Вікенд, Карпати',
      destination: 'Яремче',
      baseCurrency: 'UAH',
      startDate: '2026-08-10',
      participants: [{ id: 'p1', name: 'Оля', avatarColor: '#10b981' }],
      expenses: [],
      settlements: [],
      itinerary: [
        {
          id: 'it-1',
          tripId: 't1',
          dayNumber: 2,
          time: '09:30',
          title: 'Похід; Говерла',
          location: 'Заросляк',
          notes: 'Взяти чай, воду',
          status: 'planned',
        },
      ],
      packingList: [],
      createdAt: '2026-08-01T10:00:00Z',
      updatedAt: '2026-08-01T10:00:00Z',
    };

    const ics = exportItineraryToIcs(trip);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('DTSTART:20260811T093000');
    expect(ics).toContain('SUMMARY:День 2: Похід\\; Говерла');
    expect(ics).toContain('DESCRIPTION:Взяти чай\\, воду');
    expect(ics).toContain('END:VCALENDAR');
  });
});
