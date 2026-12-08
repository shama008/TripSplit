import { describe, it, expect } from 'vitest';
import { simplifyDebts } from '../calculator/settlementOptimizer';
import { ParticipantSummary } from '../types';

function makeSummary(participantId: string, netBalance: number): ParticipantSummary {
  return {
    participantId,
    totalPaid: netBalance > 0 ? netBalance : 0,
    totalOwed: netBalance < 0 ? Math.abs(netBalance) : 0,
    netBalance,
  };
}

describe('settlementOptimizer — simplifyDebts (Min-Cash-Flow)', () => {
  // 1–4: Граничні випадки (Edge cases)
  it('returns an empty array when summaries object is empty', () => {
    expect(simplifyDebts({})).toEqual([]);
  });

  it('returns an empty array when all participants have zero balance', () => {
    const summaries = {
      p1: makeSummary('p1', 0),
      p2: makeSummary('p2', 0),
      p3: makeSummary('p3', 0),
    };
    expect(simplifyDebts(summaries)).toEqual([]);
  });

  it('returns an empty array for a single participant with zero balance', () => {
    const summaries = {
      p1: makeSummary('p1', 0),
    };
    expect(simplifyDebts(summaries)).toEqual([]);
  });

  it('ignores sub-cent rounding noise below 0.005', () => {
    const summaries = {
      p1: makeSummary('p1', 0.004),
      p2: makeSummary('p2', -0.004),
    };
    expect(simplifyDebts(summaries)).toEqual([]);
  });

  // 5–8: Прості сценарії (Simple scenarios)
  it('creates a single direct transfer between one debtor and one creditor', () => {
    const summaries = {
      alice: makeSummary('alice', 250),
      bob: makeSummary('bob', -250),
    };

    expect(simplifyDebts(summaries)).toEqual([
      {
        fromParticipantId: 'bob',
        toParticipantId: 'alice',
        amount: 250,
      },
    ]);
  });

  it('skips participants with zero balance in a mixed group', () => {
    const summaries = {
      alice: makeSummary('alice', 100),
      bob: makeSummary('bob', -100),
      charlie: makeSummary('charlie', 0),
    };

    const result = simplifyDebts(summaries);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      fromParticipantId: 'bob',
      toParticipantId: 'alice',
      amount: 100,
    });
  });

  it('settles one creditor owed by multiple debtors', () => {
    const summaries = {
      alice: makeSummary('alice', 300),
      bob: makeSummary('bob', -120),
      charlie: makeSummary('charlie', -180),
    };

    const result = simplifyDebts(summaries);
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({
      fromParticipantId: 'charlie',
      toParticipantId: 'alice',
      amount: 180,
    });
    expect(result[1]).toEqual({
      fromParticipantId: 'bob',
      toParticipantId: 'alice',
      amount: 120,
    });
  });

  it('settles one debtor owing multiple creditors', () => {
    const summaries = {
      alice: makeSummary('alice', 140),
      bob: makeSummary('bob', 60),
      charlie: makeSummary('charlie', -200),
    };

    const result = simplifyDebts(summaries);
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({
      fromParticipantId: 'charlie',
      toParticipantId: 'alice',
      amount: 140,
    });
    expect(result[1]).toEqual({
      fromParticipantId: 'charlie',
      toParticipantId: 'bob',
      amount: 60,
    });
  });

  // 9–13: Властивості алгоритму та точність копійок
  it('always produces positive transfer amounts', () => {
    const summaries = {
      p1: makeSummary('p1', 450.75),
      p2: makeSummary('p2', -150.25),
      p3: makeSummary('p3', -300.50),
    };

    const result = simplifyDebts(summaries);
    for (const tx of result) {
      expect(tx.amount).toBeGreaterThan(0);
    }
  });

  it('handles fractional cents accurately without floating-point drift', () => {
    const summaries = {
      p1: makeSummary('p1', 33.34),
      p2: makeSummary('p2', -16.67),
      p3: makeSummary('p3', -16.67),
    };

    const result = simplifyDebts(summaries);
    expect(result).toEqual([
      { fromParticipantId: 'p2', toParticipantId: 'p1', amount: 16.67 },
      { fromParticipantId: 'p3', toParticipantId: 'p1', amount: 16.67 },
    ]);
  });

  it('matches largest debtor with largest creditor first (greedy order)', () => {
    const summaries = {
      c1: makeSummary('c1', 100),
      c2: makeSummary('c2', 400),
      d1: makeSummary('d1', -200),
      d2: makeSummary('d2', -300),
    };

    const result = simplifyDebts(summaries);
    expect(result[0]).toEqual({
      fromParticipantId: 'd2',
      toParticipantId: 'c2',
      amount: 300,
    });
  });

  it('never generates self-transfers (fromParticipantId !== toParticipantId)', () => {
    const summaries = {
      p1: makeSummary('p1', 125.5),
      p2: makeSummary('p2', 74.5),
      p3: makeSummary('p3', -80),
      p4: makeSummary('p4', -120),
    };

    const result = simplifyDebts(summaries);
    for (const tx of result) {
      expect(tx.fromParticipantId).not.toBe(tx.toParticipantId);
    }
  });

  it('does not mutate the input summaries object', () => {
    const summaries = {
      p1: makeSummary('p1', 200),
      p2: makeSummary('p2', -200),
    };
    const snapshot = structuredClone(summaries);

    simplifyDebts(summaries);
    expect(summaries).toEqual(snapshot);
  });

  // 14: Власний тест пари (Віталій + Ліза) — 3 боржники та 2 кредитори
  it('settles 3 debtors and 2 creditors in at most N - 1 transfers with zero residual balances', () => {
    const summaries: Record<string, ParticipantSummary> = {
      debtor1: makeSummary('debtor1', -150),
      debtor2: makeSummary('debtor2', -250),
      debtor3: makeSummary('debtor3', -100),
      creditor1: makeSummary('creditor1', 320),
      creditor2: makeSummary('creditor2', 180),
    };

    const participantCount = Object.keys(summaries).length; // N = 5
    const transactions = simplifyDebts(summaries);

    // 1. Кількість транзакцій не перевищує N - 1 (тобто <= 4)
    expect(transactions.length).toBeLessThanOrEqual(participantCount - 1);

    // 2. Після виконання всіх переказів баланси всіх 5 учасників дорівнюють 0
    const balances = new Map<string, number>(
      Object.values(summaries).map((s) => [s.participantId, s.netBalance])
    );

    for (const tx of transactions) {
      balances.set(tx.fromParticipantId, (balances.get(tx.fromParticipantId) ?? 0) + tx.amount);
      balances.set(tx.toParticipantId, (balances.get(tx.toParticipantId) ?? 0) - tx.amount);
    }

    for (const remaining of balances.values()) {
      expect(Math.abs(remaining)).toBeLessThan(0.01);
    }
  });
});