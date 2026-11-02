import { describe, it, expect } from 'vitest';
import { calculateKittySummary } from '../calculator/kittyEngine';
import { Trip, KITTY_PAYER_ID } from '../types';

describe('Group Kitty Engine - Shared Fund Calculations', () => {
  const baseTrip: Trip = {
    id: 'test-trip-1',
    name: 'Тестова поїздка',
    destination: 'Карпати',
    baseCurrency: 'UAH',
    participants: [
      { id: 'u1', name: 'Саша', avatarColor: '#10b981' },
      { id: 'u2', name: 'Андрій', avatarColor: '#6366f1' },
      { id: 'u3', name: 'Юля', avatarColor: '#f59e0b' },
      { id: 'u4', name: 'Максим', avatarColor: '#ec4899' },
    ],
    expenses: [],
    settlements: [],
    itinerary: [],
    packingList: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  it('correctly reports inactive kitty when not enabled', () => {
    const summary = calculateKittySummary(baseTrip);
    expect(summary.isEnabled).toBe(false);
    expect(summary.totalCollected).toBe(0);
    expect(summary.balance).toBe(0);
  });

  it('correctly calculates total collected and healthy balance on initialization', () => {
    const tripWithKitty: Trip = {
      ...baseTrip,
      groupKitty: {
        isEnabled: true,
        contributions: [
          {
            id: 'c1',
            date: '2026-11-01',
            amountPerPerson: 1000,
            notes: 'Початковий внесок',
          },
        ],
      },
    };

    const summary = calculateKittySummary(tripWithKitty);
    expect(summary.isEnabled).toBe(true);
    // 4 participants * 1000 = 4000
    expect(summary.totalCollected).toBe(4000);
    expect(summary.totalSpent).toBe(0);
    expect(summary.balance).toBe(4000);
    expect(summary.refundPerPerson).toBe(1000);
    expect(summary.status).toBe('healthy');
  });

  it('correctly subtracts expenses paid from kitty and calculates remaining refund', () => {
    const tripWithKitty: Trip = {
      ...baseTrip,
      groupKitty: {
        isEnabled: true,
        contributions: [
          {
            id: 'c1',
            date: '2026-11-01',
            amountPerPerson: 1000,
          },
        ],
      },
      expenses: [
        {
          id: 'exp-1',
          tripId: 'test-trip-1',
          title: 'Дрова та мангал',
          category: 'other',
          amount: 600,
          currency: 'UAH',
          exchangeRateToBase: 1,
          paidById: KITTY_PAYER_ID,
          splitType: 'equal',
          splits: [],
          date: '2026-11-01',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'exp-2',
          tripId: 'test-trip-1',
          title: 'Особиста кава Саші',
          category: 'food_drinks',
          amount: 200,
          currency: 'UAH',
          exchangeRateToBase: 1,
          paidById: 'u1', // Paid by user, NOT from kitty
          splitType: 'equal',
          splits: [],
          date: '2026-11-01',
          createdAt: new Date().toISOString(),
        },
      ],
    };

    const summary = calculateKittySummary(tripWithKitty);
    // Collected: 4000. Kitty spent: 600 (exp-2 is ignored). Balance: 3400.
    expect(summary.totalCollected).toBe(4000);
    expect(summary.totalSpent).toBe(600);
    expect(summary.balance).toBe(3400);
    // 3400 / 4 = 850 per person
    expect(summary.refundPerPerson).toBe(850);
    expect(summary.transactionsCount).toBe(1);
    expect(summary.status).toBe('healthy');
  });

  it('correctly handles top-up contributions and low balance status', () => {
    const tripWithKitty: Trip = {
      ...baseTrip,
      groupKitty: {
        isEnabled: true,
        contributions: [
          { id: 'c1', date: '2026-11-01', amountPerPerson: 500 },
          { id: 'c2', date: '2026-11-02', amountPerPerson: 200 }, // top-up
        ],
      },
      expenses: [
        {
          id: 'exp-big',
          tripId: 'test-trip-1',
          title: 'Велика закупка в Сільпо',
          category: 'food_drinks',
          amount: 2500,
          currency: 'UAH',
          exchangeRateToBase: 1,
          paidById: KITTY_PAYER_ID,
          splitType: 'equal',
          splits: [],
          date: '2026-11-02',
          createdAt: new Date().toISOString(),
        },
      ],
    };

    // Collected: (500 + 200) * 4 = 2800. Spent: 2500. Remaining: 300 (10.7% left => status 'low')
    const summary = calculateKittySummary(tripWithKitty);
    expect(summary.totalCollected).toBe(2800);
    expect(summary.totalSpent).toBe(2500);
    expect(summary.balance).toBe(300);
    expect(summary.refundPerPerson).toBe(75);
    expect(summary.status).toBe('low');
  });
});

