import { describe, it, expect } from 'vitest';
import {
  ensureTripHasUuidIds,
  mapDbRowToTrip,
  mergeTripsWithCloud,
} from '../tripSyncService';
import { DEMO_TRIP } from '../demoData';
import { KITTY_PAYER_ID, Trip } from '../types';
import { isValidUuid } from '../../lib/sanitize';

const SAMPLE_USER_UUID = '11111111-1111-4111-8111-111111111111';

describe('Trip Sync Service', () => {
  it('ensureTripHasUuidIds remaps non-UUID IDs consistently while preserving kitty payer', () => {
    const legacyTrip: Trip = {
      id: 'demo-karpaty-2026',
      name: 'Карпати тест',
      destination: 'Яремче',
      baseCurrency: 'UAH',
      participants: [
        { id: 'p-1', name: 'Аліна', avatarColor: '#10b981' },
        { id: 'p-2', name: 'Богдан', avatarColor: '#8b5cf6' },
      ],
      expenses: [
        {
          id: 'exp-1',
          tripId: 'demo-karpaty-2026',
          title: 'Житло',
          category: 'accommodation',
          amount: 2000,
          currency: 'UAH',
          exchangeRateToBase: 1,
          paidById: 'p-1',
          splitType: 'equal',
          splits: [
            { participantId: 'p-1', amount: 1000 },
            { participantId: 'p-2', amount: 1000 },
          ],
          date: '2026-07-10',
          createdAt: '2026-07-10T10:00:00.000Z',
        },
        {
          id: 'exp-2',
          tripId: 'demo-karpaty-2026',
          title: 'Вода з каси',
          category: 'food_drinks',
          amount: 200,
          currency: 'UAH',
          exchangeRateToBase: 1,
          paidById: KITTY_PAYER_ID,
          splitType: 'equal',
          splits: [
            { participantId: 'p-1', amount: 100 },
            { participantId: 'p-2', amount: 100 },
          ],
          date: '2026-07-11',
          createdAt: '2026-07-11T10:00:00.000Z',
        },
      ],
      itinerary: [
        {
          id: 'it-1',
          tripId: 'demo-karpaty-2026',
          dayNumber: 1,
          title: 'Прогулянка',
          status: 'planned',
        },
      ],
      packingList: [
        {
          id: 'pk-1',
          tripId: 'demo-karpaty-2026',
          title: 'Термос',
          category: 'gear',
          isGroupItem: true,
          assignedToParticipantId: 'p-2',
          isPacked: false,
        },
      ],
      vaultItems: [
        {
          id: 'vault-1',
          tripId: 'demo-karpaty-2026',
          title: 'Бронь',
          category: 'lodging',
          createdAt: '2026-07-01T10:00:00.000Z',
          updatedAt: '2026-07-01T10:00:00.000Z',
        },
      ],
      settlements: [
        {
          id: 'set-1',
          tripId: 'demo-karpaty-2026',
          fromParticipantId: 'p-2',
          toParticipantId: 'p-1',
          amount: 500,
          currency: 'UAH',
          date: '2026-07-12',
        },
      ],
      groupKitty: { isEnabled: false, contributions: [] },
      createdAt: '2026-07-01T00:00:00.000Z',
      updatedAt: '2026-07-01T00:00:00.000Z',
    };

    const mapped = ensureTripHasUuidIds(legacyTrip, SAMPLE_USER_UUID);

    expect(isValidUuid(mapped.id)).toBe(true);
    expect(isValidUuid(mapped.participants[0].id)).toBe(true);
    expect(isValidUuid(mapped.participants[1].id)).toBe(true);
    expect(mapped.participants[0].userId).toBe(SAMPLE_USER_UUID);

    const p1Uuid = mapped.participants[0].id;
    const p2Uuid = mapped.participants[1].id;

    expect(mapped.expenses[0].tripId).toBe(mapped.id);
    expect(mapped.expenses[0].paidById).toBe(p1Uuid);
    expect(mapped.expenses[0].splits[0].participantId).toBe(p1Uuid);
    expect(mapped.expenses[0].splits[1].participantId).toBe(p2Uuid);

    expect(mapped.expenses[1].paidById).toBe(KITTY_PAYER_ID);
    expect(mapped.packingList[0].assignedToParticipantId).toBe(p2Uuid);
    expect(mapped.settlements[0].fromParticipantId).toBe(p2Uuid);
    expect(mapped.settlements[0].toParticipantId).toBe(p1Uuid);

    // Calling again should be idempotent on all UUIDs
    const mappedTwice = ensureTripHasUuidIds(mapped, SAMPLE_USER_UUID);
    expect(mappedTwice.id).toBe(mapped.id);
    expect(mappedTwice.participants[0].id).toBe(p1Uuid);
    expect(mappedTwice.expenses[0].id).toBe(mapped.expenses[0].id);
  });

  it('mapDbRowToTrip maps PostgREST snake_case rows, sorts itinerary, and strips unsafe URLs', () => {
    const tripUuid = '22222222-2222-4222-8222-222222222222';
    const member1Uuid = '33333333-3333-4333-8333-333333333333';
    const member2Uuid = '44444444-4444-4444-8444-444444444444';

    const row: Record<string, unknown> = {
      id: tripUuid,
      name: 'Гданськ Вікенд',
      destination: 'Гданськ, Польща',
      description: 'Подорож морем',
      base_currency: 'PLN',
      start_date: '2026-08-01',
      end_date: '2026-08-04',
      budget: { totalBudget: 3500 },
      group_kitty: { isEnabled: true, contributions: [] },
      custom_exchange_rates: { EUR: 4.3 },
      created_at: '2026-07-20T09:00:00.000Z',
      updated_at: '2026-07-21T12:00:00.000Z',
      trip_members: [
        {
          id: member2Uuid,
          display_name: 'Марко',
          avatar_color: '#0ea5e9',
          payment_link: 'javascript:alert(1)',
          joined_at: '2026-07-20T10:00:00.000Z',
        },
        {
          id: member1Uuid,
          user_id: SAMPLE_USER_UUID,
          display_name: 'Олена',
          avatar_color: '#10b981',
          payment_link: 'https://send.monobank.ua/jar/abc',
          joined_at: '2026-07-20T09:00:00.000Z',
        },
      ],
      expenses: [
        {
          id: '55555555-5555-4555-8555-555555555555',
          title: 'Кава з каси',
          category: 'food_drinks',
          amount: 45,
          currency: 'PLN',
          exchange_rate_to_base: 1,
          paid_by_kitty: true,
          split_type: 'equal',
          splits: [],
          date: '2026-08-01',
          created_at: '2026-08-01T10:00:00.000Z',
        },
      ],
      itinerary_items: [
        {
          id: '66666666-6666-4666-8666-666666666666',
          day_number: 1,
          title: 'Друга зупинка',
          status: 'planned',
          sort_order: 2,
        },
        {
          id: '77777777-7777-4777-8777-777777777777',
          day_number: 1,
          title: 'Перша зупинка',
          status: 'visited',
          sort_order: 1,
        },
      ],
      packing_items: [],
      vault_items: [
        {
          id: '88888888-8888-4888-8888-888888888888',
          title: 'Квиток',
          category: 'transport',
          url: 'data:text/html,<script>alert(1)</script>',
          is_pinned: true,
        },
      ],
      settlements: [],
    };

    const trip = mapDbRowToTrip(row);

    expect(trip.id).toBe(tripUuid);
    expect(trip.baseCurrency).toBe('PLN');
    expect(trip.participants[0].name).toBe('Олена');
    expect(trip.participants[0].paymentLink).toBe('https://send.monobank.ua/jar/abc');
    expect(trip.participants[1].paymentLink).toBeUndefined();
    expect(trip.expenses[0].paidById).toBe(KITTY_PAYER_ID);
    expect(trip.itinerary.map((i) => i.title)).toEqual(['Перша зупинка', 'Друга зупинка']);
    expect(trip.vaultItems?.[0].url).toBeUndefined();
    expect(trip.vaultItems?.[0].isPinned).toBe(true);
  });

  it('mergeTripsWithCloud drops untouched demo when cloud has trips and uploads newer local work', () => {
    const cloudTrip: Trip = {
      ...DEMO_TRIP,
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      name: 'Рим 2026',
      updatedAt: '2026-08-10T10:00:00.000Z',
    };

    const newerLocalShared: Trip = {
      ...cloudTrip,
      name: 'Рим 2026 (Оновлено офлайн)',
      updatedAt: '2026-08-10T12:00:00.000Z',
    };

    const offlineCustomTrip: Trip = {
      ...DEMO_TRIP,
      id: 'trip-custom-offline-1',
      name: 'Офлайн подорож',
      updatedAt: '2026-08-09T09:00:00.000Z',
    };

    const result = mergeTripsWithCloud(
      [DEMO_TRIP, newerLocalShared, offlineCustomTrip],
      [cloudTrip],
      DEMO_TRIP
    );

    expect(result.merged.some((t) => t.id === DEMO_TRIP.id)).toBe(false);
    expect(result.merged.find((t) => t.id === cloudTrip.id)?.name).toBe('Рим 2026 (Оновлено офлайн)');
    expect(result.tripsToUpload.map((t) => t.id)).toEqual([
      newerLocalShared.id,
      offlineCustomTrip.id,
    ]);
  });
});
