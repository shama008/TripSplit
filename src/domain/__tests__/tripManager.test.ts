import { describe, it, expect } from 'vitest';
import { getInitialTrips, duplicateTrip, deleteTripFromList } from '../tripManager';
import { DEMO_TRIP } from '../demoData';

describe('Trip Manager', () => {
  it('getInitialTrips returns at least 3 starter trips', () => {
    const trips = getInitialTrips();
    expect(trips.length).toBeGreaterThanOrEqual(3);
    expect(trips[0].id).toBe(DEMO_TRIP.id);
  });

  it('duplicateTrip creates a clone with new IDs and maps relations correctly', () => {
    const clone = duplicateTrip(DEMO_TRIP);
    expect(clone.id).not.toBe(DEMO_TRIP.id);
    expect(clone.name).toBe(`${DEMO_TRIP.name} (Копія)`);
    expect(clone.participants.length).toBe(DEMO_TRIP.participants.length);
    expect(clone.participants[0].id).not.toBe(DEMO_TRIP.participants[0].id);

    // Verify expense paidById matches new participant ID
    const origP1Id = DEMO_TRIP.participants[0].id;
    const origExpPaidByP1 = DEMO_TRIP.expenses.find((e) => e.paidById === origP1Id);
    if (origExpPaidByP1) {
      const cloneExp = clone.expenses.find((e) => e.title === origExpPaidByP1.title);
      expect(cloneExp?.paidById).toBe(clone.participants[0].id);
    }
  });

  it('deleteTripFromList switches active trip when active trip is deleted', () => {
    const trips = getInitialTrips();
    const toDeleteId = trips[0].id;
    const result = deleteTripFromList(trips, toDeleteId, toDeleteId, DEMO_TRIP);

    expect(result.updatedTrips.length).toBe(trips.length - 1);
    expect(result.updatedTrips.some((t) => t.id === toDeleteId)).toBe(false);
    expect(result.nextActiveId).toBe(trips[1].id);
  });

  it('deleteTripFromList falls back to default trip when last trip is deleted', () => {
    const trips = [DEMO_TRIP];
    const result = deleteTripFromList(trips, DEMO_TRIP.id, DEMO_TRIP.id, DEMO_TRIP);

    expect(result.updatedTrips.length).toBe(1);
    expect(result.nextActiveId).toBe(DEMO_TRIP.id);
  });
});

