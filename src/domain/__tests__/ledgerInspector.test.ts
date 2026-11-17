import { describe, it, expect } from 'vitest';
import { buildParticipantLedger, computePairwiseRawDebts } from '../calculator/ledgerInspector';
import { Trip, KITTY_PAYER_ID } from '../types';

function makeLedgerTrip(): Trip {
  return {
    id: 't-ledger',
    name: 'Test Trip',
    destination: 'Львів',
    baseCurrency: 'UAH',
    participants: [
      { id: 'p1', name: 'Тарас', avatarColor: '#10b981' },
      { id: 'p2', name: 'Оля', avatarColor: '#6366f1' },
      { id: 'p3', name: 'Максим', avatarColor: '#f59e0b' },
    ],
    expenses: [
      {
        id: 'e1',
        tripId: 't-ledger',
        title: 'Вечеря',
        category: 'food_drinks',
        amount: 900,
        currency: 'UAH',
        exchangeRateToBase: 1,
        paidById: 'p1',
        splitType: 'equal',
        splits: [
          { participantId: 'p1', amount: 300 },
          { participantId: 'p2', amount: 300 },
          { participantId: 'p3', amount: 300 },
        ],
        date: '2026-07-02',
        createdAt: '2026-07-02T19:00:00Z',
      },
      {
        id: 'e2',
        tripId: 't-ledger',
        title: 'Сніданок з каси',
        category: 'food_drinks',
        amount: 450,
        currency: 'UAH',
        exchangeRateToBase: 1,
        paidById: KITTY_PAYER_ID,
        splitType: 'equal',
        splits: [
          { participantId: 'p1', amount: 150 },
          { participantId: 'p2', amount: 150 },
          { participantId: 'p3', amount: 150 },
        ],
        date: '2026-07-03',
        createdAt: '2026-07-03T09:00:00Z',
      },
    ],
    settlements: [
      {
        id: 's1',
        tripId: 't-ledger',
        fromParticipantId: 'p2',
        toParticipantId: 'p1',
        amount: 300,
        currency: 'UAH',
        date: '2026-07-04',
      },
    ],
    itinerary: [],
    packingList: [],
    createdAt: '2026-07-01T10:00:00Z',
    updatedAt: '2026-07-04T10:00:00Z',
  };
}

describe('ledgerInspector', () => {
  it('breaks down paid, share, settlements, and ignores kitty expenses', () => {
    const trip = makeLedgerTrip();
    const taras = buildParticipantLedger(trip, 'p1');
    // Paid 900, owed 300, received 300 settlement -> net +300 (Максим still owes Тарас 300)
    expect(taras.totalPaid).toBe(900);
    expect(taras.totalOwed).toBe(600);
    expect(taras.netBalance).toBe(300);
    expect(taras.entries).toHaveLength(2);

    const olya = buildParticipantLedger(trip, 'p2');
    expect(olya.netBalance).toBe(0);
  });

  it('computes raw pairwise debts accurately after netting settlements', () => {
    const trip = makeLedgerTrip();
    const raw = computePairwiseRawDebts(trip);
    expect(raw).toHaveLength(1);
    expect(raw[0]).toEqual({
      fromParticipantId: 'p3',
      toParticipantId: 'p1',
      amount: 300,
    });
  });
});
