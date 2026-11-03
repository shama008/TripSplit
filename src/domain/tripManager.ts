import { Trip, Expense, ItineraryItem, PackingItem, Participant } from './types';
import { DEMO_TRIP } from './demoData';
import { createTripFromTemplate } from './templates';

/**
 * Initial set of trips for multi-trip workspace
 */
export function getInitialTrips(): Trip[] {
  const krakow = createTripFromTemplate('tmpl-krakow');
  const shatsk = createTripFromTemplate('tmpl-shatsk');

  return [
    DEMO_TRIP,
    {
      ...krakow,
      groupKitty: {
        isEnabled: false,
        contributions: [],
      },
    },
    {
      ...shatsk,
      groupKitty: {
        isEnabled: false,
        contributions: [],
      },
    },
  ];
}

/**
 * Pure function to duplicate a trip with unique identifiers
 */
export function duplicateTrip(trip: Trip): Trip {
  const timestamp = Date.now();
  const newTripId = `trip-${timestamp}`;

  // Map participant IDs to new IDs
  const participantIdMap: Record<string, string> = {};
  const newParticipants: Participant[] = trip.participants.map((p, idx) => {
    const newId = `p-${timestamp}-${idx + 1}`;
    participantIdMap[p.id] = newId;
    return {
      ...p,
      id: newId,
    };
  });

  // Re-map expenses
  const newExpenses: Expense[] = trip.expenses.map((e, idx) => {
    const newExpenseId = `exp-${timestamp}-${idx + 1}`;
    const newPaidById = e.paidById === 'kitty' ? 'kitty' : participantIdMap[e.paidById] || e.paidById;

    const newSplits = e.splits.map((s) => ({
      ...s,
      participantId: participantIdMap[s.participantId] || s.participantId,
    }));

    return {
      ...e,
      id: newExpenseId,
      tripId: newTripId,
      paidById: newPaidById,
      splits: newSplits,
    };
  });

  // Re-map itinerary
  const newItinerary: ItineraryItem[] = trip.itinerary.map((item, idx) => ({
    ...item,
    id: `it-${timestamp}-${idx + 1}`,
    tripId: newTripId,
  }));

  // Re-map packing list
  const newPackingList: PackingItem[] = trip.packingList.map((item, idx) => ({
    ...item,
    id: `pk-${timestamp}-${idx + 1}`,
    tripId: newTripId,
    assignedToParticipantId: item.assignedToParticipantId
      ? participantIdMap[item.assignedToParticipantId] || item.assignedToParticipantId
      : undefined,
  }));

  // Re-map vault items
  const newVaultItems = trip.vaultItems?.map((item, idx) => ({
    ...item,
    id: `vault-${timestamp}-${idx + 1}`,
    tripId: newTripId,
  })) || [];

  return {
    ...trip,
    id: newTripId,
    name: `${trip.name} (Копія)`,
    participants: newParticipants,
    expenses: newExpenses,
    settlements: [],
    itinerary: newItinerary,
    packingList: newPackingList,
    vaultItems: newVaultItems,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Delete a trip from the list with graceful fallback
 */
export function deleteTripFromList(
  trips: Trip[],
  tripIdToDelete: string,
  currentActiveId: string,
  fallbackTrip: Trip
): { updatedTrips: Trip[]; nextActiveId: string } {
  const filtered = trips.filter((t) => t.id !== tripIdToDelete);

  if (filtered.length === 0) {
    return {
      updatedTrips: [fallbackTrip],
      nextActiveId: fallbackTrip.id,
    };
  }

  // If deleted trip was active, switch to the first available trip
  const nextActiveId =
    currentActiveId === tripIdToDelete ? filtered[0].id : currentActiveId;

  return {
    updatedTrips: filtered,
    nextActiveId,
  };
}

