import { describe, it, expect } from 'vitest';
import { generateAiTrip } from '../aiTripGenerator';

describe('aiTripGenerator', () => {
  it('generates a mountain trip with correct currency, coordinates and budget', () => {
    const trip = generateAiTrip({
      locationType: 'mountains',
      budgetTier: 'standard',
      durationDays: 4,
      partySize: 4,
      vibe: 'active',
    });

    expect(trip.baseCurrency).toBe('UAH');
    expect(trip.participants).toHaveLength(4);
    expect(trip.itinerary.length).toBeGreaterThanOrEqual(4);
    expect(trip.budget).toBeDefined();
    expect(trip.budget!.totalBudget).toBeGreaterThan(0);
    expect(trip.budget!.dailyBudgetLimit).toBeGreaterThan(0);
    // Every itinerary item has coordinates
    trip.itinerary.forEach((item) => {
      expect(item.lat).toBeDefined();
      expect(item.lng).toBeDefined();
    });
    // Has packing list tailored to mountains
    expect(trip.packingList.length).toBeGreaterThan(0);
    expect(trip.packingList.some((p) => p.title.includes('Трекінгове'))).toBe(true);
  });

  it('generates a European abroad trip with EUR currency and passports in gear', () => {
    const trip = generateAiTrip({
      locationType: 'abroad',
      budgetTier: 'standard',
      durationDays: 3,
      partySize: 3,
      vibe: 'culture_food',
    });

    expect(trip.baseCurrency).toBe('EUR');
    expect(trip.participants).toHaveLength(3);
    expect(trip.packingList.some((p) => p.title.toLowerCase().includes('паспорт'))).toBe(true);
    // Has realistic initial expenses
    expect(trip.expenses.length).toBeGreaterThan(0);
    expect(trip.expenses[0].currency).toBe('EUR');
  });

  it('supports custom location and custom budget', () => {
    const trip = generateAiTrip({
      locationType: 'mountains',
      customLocation: 'Швейцарські Альпи, Церматт',
      budgetTier: 'premium',
      customBudget: 80000,
      durationDays: 5,
      partySize: 2,
      vibe: 'relax',
    });

    expect(trip.destination).toBe('Швейцарські Альпи, Церматт');
    expect(trip.budget!.totalBudget).toBe(80000);
    expect(trip.budget!.dailyBudgetLimit).toBe(16000);
    expect(trip.participants).toHaveLength(2);
  });
});
