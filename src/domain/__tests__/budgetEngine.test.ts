import { describe, it, expect } from 'vitest';
import {
  calculateTripDurationDays,
  calculateBudgetSummary,
} from '../calculator/budgetEngine';
import { DEMO_TRIP } from '../demoData';
import { Trip } from '../types';

describe('budgetEngine', () => {
  it('calculates trip duration correctly from date strings', () => {
    const mockTrip: Trip = {
      ...DEMO_TRIP,
      startDate: '2026-06-01',
      endDate: '2026-06-05', // 5 days inclusive
    };
    expect(calculateTripDurationDays(mockTrip)).toBe(5);
  });

  it('falls back to max itinerary day when dates are missing', () => {
    const mockTrip: Trip = {
      ...DEMO_TRIP,
      startDate: undefined,
      endDate: undefined,
      itinerary: [
        { id: '1', tripId: 't', dayNumber: 1, title: 'A', status: 'planned' },
        { id: '2', tripId: 't', dayNumber: 4, title: 'B', status: 'planned' },
      ],
    };
    expect(calculateTripDurationDays(mockTrip)).toBe(4);
  });

  it('computes budget summary and burn-down points correctly', () => {
    const summary = calculateBudgetSummary(DEMO_TRIP);
    expect(summary.hasBudget).toBe(true);
    expect(summary.totalBudget).toBe(35000);
    expect(summary.totalSpent).toBeGreaterThan(0);
    expect(summary.remainingBudget).toBe(35000 - summary.totalSpent);
    expect(summary.burnDownChartPoints.length).toBeGreaterThan(1);
    expect(summary.burnDownChartPoints[0].idealRemaining).toBe(35000);
  });

  it('detects critical burn pace when spend exceeds budget', () => {
    const mockTrip: Trip = {
      ...DEMO_TRIP,
      budget: {
        totalBudget: 5000, // Very low budget
      },
    };
    const summary = calculateBudgetSummary(mockTrip);
    expect(summary.burnStatus).toBe('critical');
    expect(summary.remainingBudget).toBeLessThan(0);
  });

  it('analyzes per-category budgets when configured', () => {
    const summary = calculateBudgetSummary(DEMO_TRIP);
    expect(summary.categoryAnalysis.length).toBeGreaterThan(0);
    const foodCat = summary.categoryAnalysis.find((c) => c.category === 'food_drinks');
    expect(foodCat).toBeDefined();
    expect(foodCat?.budgetCap).toBe(10000);
  });
});
