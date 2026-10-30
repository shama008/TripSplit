import { describe, it, expect } from 'vitest';
import {
  splitEqually,
  splitByPercentage,
  splitByShares,
  splitByExact,
} from '../calculator/splitEngine';
import { calculateBalances } from '../calculator/balanceEngine';
import { simplifyDebts } from '../calculator/settlementOptimizer';
import { Expense, SettlementPayment } from '../types';

describe('Split Engine - Penny Accuracy Tests', () => {
  it('correctly divides $100 equally among 3 participants with exact penny distribution', () => {
    const allocations = splitEqually(100, ['p1', 'p2', 'p3']);
    expect(allocations).toHaveLength(3);

    // Sum must equal exactly 100.00
    const sum = allocations.reduce((acc, a) => acc + a.amount, 0);
    expect(sum).toBe(100);

    // First person gets 33.34, next two get 33.33
    expect(allocations[0].amount).toBe(33.34);
    expect(allocations[1].amount).toBe(33.33);
    expect(allocations[2].amount).toBe(33.33);
  });

  it('handles small amount $0.02 split among 3 people', () => {
    const allocations = splitEqually(0.02, ['p1', 'p2', 'p3']);
    const sum = allocations.reduce((acc, a) => acc + a.amount, 0);
    expect(sum).toBe(0.02);
    expect(allocations[0].amount).toBe(0.01);
    expect(allocations[1].amount).toBe(0.01);
    expect(allocations[2].amount).toBe(0.0);
  });

  it('calculates percentage split and validates sum', () => {
    const result = splitByPercentage(150, [
      { participantId: 'p1', percentage: 50 },
      { participantId: 'p2', percentage: 30 },
      { participantId: 'p3', percentage: 20 },
    ]);

    expect(result.isValid).toBe(true);
    expect(result.totalPercentage).toBe(100);
    expect(result.allocations[0].amount).toBe(75.0);
    expect(result.allocations[1].amount).toBe(45.0);
    expect(result.allocations[2].amount).toBe(30.0);
  });

  it('calculates weighted shares split (e.g., nights stayed)', () => {
    // 100 split by 2 shares vs 1 share vs 1 share (total 4 shares => 50, 25, 25)
    const result = splitByShares(100, [
      { participantId: 'p1', shares: 2 },
      { participantId: 'p2', shares: 1 },
      { participantId: 'p3', shares: 1 },
    ]);

    expect(result.isValid).toBe(true);
    expect(result.allocations[0].amount).toBe(50.0);
    expect(result.allocations[1].amount).toBe(25.0);
    expect(result.allocations[2].amount).toBe(25.0);
  });

  it('validates exact split', () => {
    const valid = splitByExact(100, [
      { participantId: 'p1', amount: 60 },
      { participantId: 'p2', amount: 40 },
    ]);
    expect(valid.isValid).toBe(true);
    expect(valid.difference).toBe(0);

    const invalid = splitByExact(100, [
      { participantId: 'p1', amount: 50 },
      { participantId: 'p2', amount: 30 },
    ]);
    expect(invalid.isValid).toBe(false);
    expect(invalid.difference).toBe(20);
  });
});

describe('Balance Engine & Multi-Currency', () => {
  it('correctly calculates net balances for multi-currency expenses', () => {
    const participantIds = ['alice', 'bob'];

    // Alice pays 100 EUR for both. Base currency is USD. 1 EUR = 1.10 USD ($110 total)
    const expenses: Expense[] = [
      {
        id: 'exp1',
        tripId: 'trip1',
        title: 'Dinner in Paris',
        category: 'food_drinks',
        amount: 100,
        currency: 'EUR',
        exchangeRateToBase: 1.1,
        paidById: 'alice',
        splitType: 'equal',
        splits: [
          { participantId: 'alice', amount: 50 },
          { participantId: 'bob', amount: 50 },
        ],
        date: '2026-10-30',
        createdAt: '2026-10-30T10:00:00Z',
      },
    ];

    const balances = calculateBalances(participantIds, expenses);

    // Alice paid $110, owes $55 => net +$55
    expect(balances['alice'].totalPaid).toBe(110);
    expect(balances['alice'].totalOwed).toBe(55);
    expect(balances['alice'].netBalance).toBe(55);

    // Bob paid $0, owes $55 => net -$55
    expect(balances['bob'].totalPaid).toBe(0);
    expect(balances['bob'].totalOwed).toBe(55);
    expect(balances['bob'].netBalance).toBe(-55);
  });

  it('incorporates direct debt settlements into net balance', () => {
    const participantIds = ['alice', 'bob'];
    const expenses: Expense[] = [
      {
        id: 'exp1',
        tripId: 'trip1',
        title: 'Taxi',
        category: 'transport',
        amount: 40,
        currency: 'USD',
        exchangeRateToBase: 1,
        paidById: 'alice',
        splitType: 'equal',
        splits: [
          { participantId: 'alice', amount: 20 },
          { participantId: 'bob', amount: 20 },
        ],
        date: '2026-10-30',
        createdAt: '2026-10-30T10:00:00Z',
      },
    ];

    // Bob settles $20 to Alice
    const settlements: SettlementPayment[] = [
      {
        id: 'set1',
        tripId: 'trip1',
        fromParticipantId: 'bob',
        toParticipantId: 'alice',
        amount: 20,
        currency: 'USD',
        date: '2026-10-30',
      },
    ];

    const balances = calculateBalances(participantIds, expenses, settlements);

    // Both should now be fully settled (netBalance = 0)
    expect(balances['alice'].netBalance).toBe(0);
    expect(balances['bob'].netBalance).toBe(0);
  });
});

describe('Min-Cash-Flow Debt Simplification Algorithm', () => {
  it('simplifies circular debt (A owes B, B owes C => C is paid directly by A)', () => {
    // Net balances:
    // Alice owes 60 (net: -60)
    // Bob paid 60 and was owed 60 (net: 0)
    // Charlie is owed 60 (net: +60)
    const summaries = {
      alice: { participantId: 'alice', totalPaid: 0, totalOwed: 60, netBalance: -60 },
      bob: { participantId: 'bob', totalPaid: 60, totalOwed: 60, netBalance: 0 },
      charlie: { participantId: 'charlie', totalPaid: 60, totalOwed: 0, netBalance: 60 },
    };

    const simplified = simplifyDebts(summaries);

    // Instead of Bob being intermediary, Alice pays Charlie directly!
    expect(simplified).toHaveLength(1);
    expect(simplified[0]).toEqual({
      fromParticipantId: 'alice',
      toParticipantId: 'charlie',
      amount: 60,
    });
  });

  it('optimizes 4-way group trip debts into minimal transactions', () => {
    // 4 travelers:
    // A: +100
    // B: +50
    // C: -80
    // D: -70
    // Sum of net balances = 0
    const summaries = {
      a: { participantId: 'a', totalPaid: 100, totalOwed: 0, netBalance: 100 },
      b: { participantId: 'b', totalPaid: 50, totalOwed: 0, netBalance: 50 },
      c: { participantId: 'c', totalPaid: 0, totalOwed: 80, netBalance: -80 },
      d: { participantId: 'd', totalPaid: 0, totalOwed: 70, netBalance: -70 },
    };

    const simplified = simplifyDebts(summaries);

    // Total transfers should be at most N - 1 = 3 transactions
    expect(simplified.length).toBeLessThanOrEqual(3);

    // Total settled must match total positive balance (150)
    const totalSettled = simplified.reduce((sum, t) => sum + t.amount, 0);
    expect(totalSettled).toBe(150);
  });
});

