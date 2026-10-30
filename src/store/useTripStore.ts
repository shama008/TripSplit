import { useState, useEffect, useMemo } from 'react';
import { Trip, SettlementPayment, Expense, ItineraryItem, PackingItem } from '../domain/types';
import { DEMO_TRIP } from '../domain/demoData';
import { calculateBalances, calculateTotalTripSpending } from '../domain/calculator/balanceEngine';
import { simplifyDebts } from '../domain/calculator/settlementOptimizer';

const STORAGE_KEY = 'tripsplit_active_trip_v1';

export function useTripStore() {
  const [trip, setTrip] = useState<Trip>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to load trip from localStorage', e);
    }
    return DEMO_TRIP;
  });

  // Save to localStorage on change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trip));
    } catch (e) {
      console.error('Failed to save trip to localStorage', e);
    }
  }, [trip]);

  // Reset to initial demo data
  const resetToDemo = () => {
    setTrip(DEMO_TRIP);
  };

  // Add new expense
  const addExpense = (newExpense: Expense) => {
    setTrip((prev) => ({
      ...prev,
      expenses: [newExpense, ...prev.expenses],
      updatedAt: new Date().toISOString(),
    }));
  };

  // Delete expense
  const deleteExpense = (expenseId: string) => {
    setTrip((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== expenseId),
      updatedAt: new Date().toISOString(),
    }));
  };

  // Add packing item
  const addPackingItem = (item: Omit<PackingItem, 'id' | 'tripId'>) => {
    const newItem: PackingItem = {
      ...item,
      id: `pk-${Date.now()}`,
      tripId: trip.id,
    };
    setTrip((prev) => ({
      ...prev,
      packingList: [...prev.packingList, newItem],
      updatedAt: new Date().toISOString(),
    }));
  };

  // Toggle packing item checkbox
  const togglePackingItem = (itemId: string) => {
    setTrip((prev) => ({
      ...prev,
      packingList: prev.packingList.map((item) =>
        item.id === itemId ? { ...item, isPacked: !item.isPacked } : item
      ),
      updatedAt: new Date().toISOString(),
    }));
  };

  // Delete packing item
  const deletePackingItem = (itemId: string) => {
    setTrip((prev) => ({
      ...prev,
      packingList: prev.packingList.filter((item) => item.id !== itemId),
      updatedAt: new Date().toISOString(),
    }));
  };

  // Add itinerary item
  const addItineraryItem = (item: Omit<ItineraryItem, 'id' | 'tripId'>) => {
    const newItem: ItineraryItem = {
      ...item,
      id: `it-${Date.now()}`,
      tripId: trip.id,
    };
    setTrip((prev) => ({
      ...prev,
      itinerary: [...prev.itinerary, newItem],
      updatedAt: new Date().toISOString(),
    }));
  };

  // Toggle itinerary item status
  const toggleItineraryStatus = (itemId: string) => {
    setTrip((prev) => ({
      ...prev,
      itinerary: prev.itinerary.map((item) => {
        if (item.id === itemId) {
          const nextStatus = item.status === 'visited' ? 'planned' : 'visited';
          return { ...item, status: nextStatus };
        }
        return item;
      }),
      updatedAt: new Date().toISOString(),
    }));
  };

  // Delete itinerary item
  const deleteItineraryItem = (itemId: string) => {
    setTrip((prev) => ({
      ...prev,
      itinerary: prev.itinerary.filter((item) => item.id !== itemId),
      updatedAt: new Date().toISOString(),
    }));
  };

  // Settle a debt between two participants
  const settleDebt = (fromParticipantId: string, toParticipantId: string, amount: number) => {
    const newSettlement: SettlementPayment = {
      id: `settle-${Date.now()}`,
      tripId: trip.id,
      fromParticipantId,
      toParticipantId,
      amount,
      currency: trip.baseCurrency,
      date: new Date().toISOString().split('T')[0],
      notes: 'Сплачено через TripSplit Min-Cash-Flow Optimizer',
    };

    setTrip((prev) => ({
      ...prev,
      settlements: [...prev.settlements, newSettlement],
      updatedAt: new Date().toISOString(),
    }));
  };

  // Switch or load new trip
  const loadNewTrip = (newTrip: Trip) => {
    setTrip(newTrip);
  };

  // Computed financial figures
  const participantIds = useMemo(() => trip.participants.map((p) => p.id), [trip.participants]);

  const balances = useMemo(() => {
    return calculateBalances(participantIds, trip.expenses, trip.settlements);
  }, [participantIds, trip.expenses, trip.settlements]);

  const simplifiedDebts = useMemo(() => {
    return simplifyDebts(balances);
  }, [balances]);

  const totalSpending = useMemo(() => {
    return calculateTotalTripSpending(trip.expenses);
  }, [trip.expenses]);

  const packingProgress = useMemo(() => {
    if (trip.packingList.length === 0) return 0;
    const packedCount = trip.packingList.filter((i) => i.isPacked).length;
    return Math.round((packedCount / trip.packingList.length) * 100);
  }, [trip.packingList]);

  return {
    trip,
    setTrip,
    resetToDemo,
    addExpense,
    deleteExpense,
    addPackingItem,
    togglePackingItem,
    deletePackingItem,
    addItineraryItem,
    toggleItineraryStatus,
    deleteItineraryItem,
    settleDebt,
    loadNewTrip,
    balances,
    simplifiedDebts,
    totalSpending,
    packingProgress,
  };
}
