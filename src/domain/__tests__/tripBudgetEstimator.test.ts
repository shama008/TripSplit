import { describe, it, expect } from 'vitest';
import { estimateTripBudget } from '../tripBudgetEstimator';

describe('tripBudgetEstimator', () => {
  it('calculates standard UAH budget with 4 pillars', () => {
    const result = estimateTripBudget({
      durationDays: 3,
      partySize: 4,
      currency: 'UAH',
      comfortLevel: 'standard',
    });

    expect(result.accommodation).toBeGreaterThan(0);
    expect(result.transport).toBeGreaterThan(0);
    expect(result.food_drinks).toBeGreaterThan(0);
    expect(result.entertainment).toBeGreaterThan(0);
    expect(result.total).toBe(
      result.accommodation + result.transport + result.food_drinks + result.entertainment
    );
    expect(result.perPerson).toBe(Math.round(result.total / 4));
    expect(result.perPersonPerDay).toBe(Math.round(result.perPerson / 3));
  });

  it('calculates budget in foreign currencies (EUR)', () => {
    const result = estimateTripBudget({
      durationDays: 4,
      partySize: 2,
      currency: 'EUR',
      comfortLevel: 'standard',
    });

    expect(result.total).toBeGreaterThan(100);
    expect(result.total).toBeLessThan(10000);
    expect(result.perPerson).toBe(Math.round(result.total / 2));
  });

  it('reflects comfort levels properly (economy < standard < comfort)', () => {
    const eco = estimateTripBudget({
      durationDays: 3,
      partySize: 2,
      currency: 'UAH',
      comfortLevel: 'economy',
    });
    const std = estimateTripBudget({
      durationDays: 3,
      partySize: 2,
      currency: 'UAH',
      comfortLevel: 'standard',
    });
    const com = estimateTripBudget({
      durationDays: 3,
      partySize: 2,
      currency: 'UAH',
      comfortLevel: 'comfort',
    });

    expect(eco.total).toBeLessThan(std.total);
    expect(std.total).toBeLessThan(com.total);
  });

  it('correctly incorporates custom user-added expenses', () => {
    const base = estimateTripBudget({
      durationDays: 3,
      partySize: 2,
      currency: 'UAH',
      comfortLevel: 'standard',
    });

    const withCustom = estimateTripBudget({
      durationDays: 3,
      partySize: 2,
      currency: 'UAH',
      comfortLevel: 'standard',
      customExpenses: [
        { id: '1', title: 'Оренда спорядження', category: 'gear' as any, amount: 2500 },
        { id: '2', title: 'Екскурсія з гідом', category: 'services' as any, amount: 1500 },
      ],
    });

    expect(withCustom.customTotal).toBe(4000);
    expect(withCustom.total).toBe(base.total + 4000);
    expect(withCustom.customExpenses.length).toBe(2);
  });

  it('allows manual overrides for any category', () => {
    const result = estimateTripBudget({
      durationDays: 3,
      partySize: 2,
      currency: 'UAH',
      manualOverrides: {
        accommodation: 5000,
        transport: 1200,
      },
    });

    expect(result.accommodation).toBe(5000);
    expect(result.transport).toBe(1200);
  });
});

