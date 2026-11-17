import { describe, it, expect } from 'vitest';
import { Trip } from '../types';
import {
  exportExpensesToCsv,
  exportTripToJson,
  serializeTripBackup,
  importTripFromJson,
} from '../dataPortability';

function makeMiniTrip(overrides?: Partial<Trip>): Trip {
  return {
    id: 'test-trip-1',
    name: 'Карпати 2026',
    destination: 'Яремче',
    description: 'Гірська пригода',
    baseCurrency: 'UAH',
    startDate: '2026-07-01',
    endDate: '2026-07-05',
    participants: [
      { id: 'p1', name: 'Тарас', avatarColor: '#10b981' },
      { id: 'p2', name: 'Оля', avatarColor: '#8b5cf6' },
    ],
    expenses: [
      {
        id: 'e1',
        tripId: 'test-trip-1',
        title: 'Готель',
        category: 'accommodation',
        amount: 2400,
        currency: 'UAH',
        exchangeRateToBase: 1,
        paidById: 'p1',
        splitType: 'equal',
        splits: [
          { participantId: 'p1', amount: 1200 },
          { participantId: 'p2', amount: 1200 },
        ],
        date: '2026-07-01',
        notes: 'Два ліжка',
        createdAt: '2026-07-01T10:00:00Z',
      },
      {
        id: 'e2',
        tripId: 'test-trip-1',
        title: 'Обід, кафе "Сонце"',
        category: 'food_drinks',
        amount: 50,
        currency: 'EUR',
        exchangeRateToBase: 45.2,
        paidById: 'p2',
        splitType: 'equal',
        splits: [
          { participantId: 'p1', amount: 25 },
          { participantId: 'p2', amount: 25 },
        ],
        date: '2026-07-02',
        createdAt: '2026-07-02T12:00:00Z',
      },
    ],
    settlements: [],
    itinerary: [],
    packingList: [],
    createdAt: '2026-06-15T08:00:00Z',
    updatedAt: '2026-07-02T12:00:00Z',
    ...overrides,
  };
}

describe('dataPortability', () => {
  describe('exportExpensesToCsv', () => {
    it('generates valid CSV with headers, rows and summary', () => {
      const trip = makeMiniTrip();
      const csv = exportExpensesToCsv(trip);
      const lines = csv.split('\n');

      // Header row
      expect(lines[0]).toContain('Дата');
      expect(lines[0]).toContain('Категорія');
      expect(lines[0]).toContain('Хто заплатив');

      // Two expense rows (newest first)
      expect(lines[1]).toContain('2026-07-02');
      expect(lines[1]).toContain('EUR');
      expect(lines[2]).toContain('2026-07-01');
      expect(lines[2]).toContain('Готель');

      // Summary
      expect(csv).toContain('Всього витрат (UAH):');
      expect(csv).toContain('Кількість чеків:,2');
    });

    it('escapes commas and quotes in CSV fields', () => {
      const trip = makeMiniTrip({
        expenses: [
          {
            id: 'e-esc',
            tripId: 'test-trip-1',
            title: 'Обід, кафе "Сонце"',
            category: 'food_drinks',
            amount: 100,
            currency: 'UAH',
            exchangeRateToBase: 1,
            paidById: 'p1',
            splitType: 'equal',
            splits: [],
            date: '2026-07-01',
            createdAt: '2026-07-01T10:00:00Z',
          },
        ],
      });
      const csv = exportExpensesToCsv(trip);
      // Title with comma and quotes should be properly escaped
      expect(csv).toContain('"Обід, кафе ""Сонце"""');
    });

    it('neutralizes CSV formula injection payloads (CWE-1236)', () => {
      const trip = makeMiniTrip({
        expenses: [
          {
            id: 'e-formula',
            tripId: 'test-trip-1',
            title: '=CMD("calc")',
            category: 'other',
            amount: 50,
            currency: 'UAH',
            exchangeRateToBase: 1,
            paidById: 'p1',
            splitType: 'equal',
            splits: [],
            date: '2026-07-01',
            notes: '+123-evil',
            createdAt: '2026-07-01T10:00:00Z',
          },
        ],
      });
      const csv = exportExpensesToCsv(trip);
      expect(csv).toContain(`"'=CMD(""calc"")"`);
      expect(csv).toContain(`'+123-evil`);
    });
  });

  describe('exportTripToJson / serializeTripBackup', () => {
    it('creates a valid backup wrapper and serialises', () => {
      const trip = makeMiniTrip();
      const backup = exportTripToJson(trip);

      expect(backup.version).toBe(2);
      expect(backup.appName).toBe('TripSplit');
      expect(backup.trip.id).toBe('test-trip-1');

      const json = serializeTripBackup(backup);
      const reparsed = JSON.parse(json);
      expect(reparsed.appName).toBe('TripSplit');
      expect(reparsed.trip.name).toBe('Карпати 2026');
    });
  });

  describe('importTripFromJson', () => {
    it('imports a valid TripSplit backup', () => {
      const trip = makeMiniTrip();
      const backup = exportTripToJson(trip);
      const json = serializeTripBackup(backup);

      const result = importTripFromJson(json);
      expect(result.success).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.trip).toBeDefined();
      expect(result.trip!.name).toBe('Карпати 2026');
      expect(result.trip!.participants).toHaveLength(2);
      expect(result.trip!.expenses).toHaveLength(2);
      // ID should be regenerated to avoid collisions
      expect(result.trip!.id).not.toBe('test-trip-1');
      expect(result.trip!.id).toMatch(/^imported-/);
    });

    it('rejects invalid JSON', () => {
      const result = importTripFromJson('not valid json {{');
      expect(result.success).toBe(false);
      expect(result.errors[0]).toContain('JSON');
    });

    it('rejects trip with missing required fields', () => {
      const result = importTripFromJson(JSON.stringify({ id: 'x', participants: [] }));
      expect(result.success).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('imports raw Trip object (without backup wrapper) with a warning', () => {
      const trip = makeMiniTrip();
      const json = JSON.stringify(trip);
      const result = importTripFromJson(json);
      expect(result.success).toBe(true);
      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.warnings[0]).toContain('обгортки');
    });

    it('sanitizes dangerous URLs, clamps invalid coordinates and unifies tripId on import', () => {
      const maliciousTrip = makeMiniTrip({
        participants: [
          {
            id: 'p1',
            name: 'Тарас',
            avatarColor: '#10b981',
            paymentLink: 'javascript:alert(1)',
          },
          { id: 'p2', name: 'Оля', avatarColor: '#8b5cf6' },
        ],
        itinerary: [
          {
            id: 'it-1',
            tripId: 'wrong-id',
            dayNumber: 1,
            title: 'Точка',
            lat: 999,
            lng: 24.5,
            status: 'planned',
          },
        ],
        vaultItems: [
          {
            id: 'v1',
            tripId: 'wrong-id',
            title: 'Фішинг',
            category: 'links',
            url: 'javascript:alert(document.cookie)',
            createdAt: '2026-07-01T10:00:00Z',
            updatedAt: '2026-07-01T10:00:00Z',
          },
        ],
      });

      const result = importTripFromJson(JSON.stringify(maliciousTrip));
      expect(result.success).toBe(true);
      const imported = result.trip!;
      expect(imported.participants[0].paymentLink).toBeUndefined();
      expect(imported.vaultItems?.[0].url).toBeUndefined();
      expect(imported.itinerary[0].tripId).toBe(imported.id);
      expect(imported.itinerary[0].lat).toBeUndefined();
      expect(imported.itinerary[0].lng).toBeUndefined();
    });
  });
});

