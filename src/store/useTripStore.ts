import { useState, useEffect, useMemo } from 'react';
import { Trip, SettlementPayment, Expense, ItineraryItem, PackingItem, Participant, GroupKitty } from '../domain/types';
import { DEMO_TRIP } from '../domain/demoData';
import { calculateBalances, calculateTotalTripSpending } from '../domain/calculator/balanceEngine';
import { simplifyDebts } from '../domain/calculator/settlementOptimizer';
import { calculateKittySummary } from '../domain/calculator/kittyEngine';

const STORAGE_KEY = 'tripsplit_active_trip_v1';

const AVATAR_COLORS = [
  '#10b981', // emerald
  '#8b5cf6', // violet
  '#0ea5e9', // sky
  '#f59e0b', // amber
  '#ec4899', // pink
  '#6366f1', // indigo
  '#14b8a6', // teal
  '#f97316', // orange
];

export function useTripStore() {
  const [trip, setTrip] = useState<Trip>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Ensure groupKitty is always initialized and enabled
        if (!parsed.groupKitty) {
          parsed.groupKitty = DEMO_TRIP.groupKitty || {
            isEnabled: true,
            contributions: [
              {
                id: 'contrib-demo-1',
                date: parsed.startDate || new Date().toISOString().split('T')[0],
                amountPerPerson: 1000,
                notes: 'Стартовий спільний банк (по 1 000 ₴ з кожного)',
              },
            ],
          };
        }
        if (!parsed.expenses?.some((e: Expense) => e.paidById === 'kitty')) {
          const demoKittyExp = DEMO_TRIP.expenses.find((e) => e.paidById === 'kitty');
          if (demoKittyExp) {
            parsed.expenses = [...(parsed.expenses || []), demoKittyExp];
          }
        }
        // Populate card details from demo trip if missing on existing participants
        if (parsed.participants) {
          parsed.participants = parsed.participants.map((p: Participant) => {
            if (!p.cardNumber) {
              const demoP = DEMO_TRIP.participants.find((dp) => dp.id === p.id);
              if (demoP?.cardNumber) {
                return {
                  ...p,
                  cardNumber: demoP.cardNumber,
                  bankName: demoP.bankName,
                  paymentLink: demoP.paymentLink,
                };
              }
            }
            return p;
          });
        }
        return parsed;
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

  // Switch or load new trip from template
  const loadTrip = (newTrip: Trip) => {
    setTrip(newTrip);
  };

  // Update participant name
  const updateParticipantName = (id: string, newName: string) => {
    if (!newName.trim()) return;
    setTrip((prev) => ({
      ...prev,
      participants: prev.participants.map((p) =>
        p.id === id ? { ...p, name: newName.trim() } : p
      ),
      updatedAt: new Date().toISOString(),
    }));
  };

  // Update participant payment details
  const updateParticipantPaymentDetails = (
    id: string,
    details: { cardNumber?: string; bankName?: string; paymentLink?: string; iban?: string }
  ) => {
    setTrip((prev) => ({
      ...prev,
      participants: prev.participants.map((p) =>
        p.id === id
          ? {
              ...p,
              cardNumber: details.cardNumber !== undefined ? details.cardNumber.trim() : p.cardNumber,
              bankName: details.bankName !== undefined ? details.bankName.trim() : p.bankName,
              paymentLink: details.paymentLink !== undefined ? details.paymentLink.trim() : p.paymentLink,
              iban: details.iban !== undefined ? details.iban.trim() : p.iban,
            }
          : p
      ),
      updatedAt: new Date().toISOString(),
    }));
  };

  // Add new participant
  const addParticipant = (name: string) => {
    if (!name.trim()) return;
    const newParticipant: Participant = {
      id: `p-${Date.now()}`,
      name: name.trim(),
      avatarColor: AVATAR_COLORS[trip.participants.length % AVATAR_COLORS.length],
    };
    setTrip((prev) => ({
      ...prev,
      participants: [...prev.participants, newParticipant],
      updatedAt: new Date().toISOString(),
    }));
  };

  // Remove participant
  const removeParticipant = (id: string) => {
    if (trip.participants.length <= 2) {
      alert('У подорожі має бути щонайменше 2 учасники!');
      return;
    }
    setTrip((prev) => ({
      ...prev,
      participants: prev.participants.filter((p) => p.id !== id),
      updatedAt: new Date().toISOString(),
    }));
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

  // Group Kitty: Enable or update kitty
  const enableGroupKitty = (amountPerPerson: number) => {
    const newKitty: GroupKitty = {
      isEnabled: true,
      contributions: [
        {
          id: `contrib-${Date.now()}`,
          date: new Date().toISOString().split('T')[0],
          amountPerPerson,
          notes: 'Початковий внесок у касу',
        },
      ],
    };
    setTrip((prev) => ({
      ...prev,
      groupKitty: newKitty,
      updatedAt: new Date().toISOString(),
    }));
  };

  const addKittyContribution = (amountPerPerson: number, notes?: string) => {
    setTrip((prev) => {
      const currentKitty = prev.groupKitty || { isEnabled: true, contributions: [] };
      return {
        ...prev,
        groupKitty: {
          isEnabled: true,
          contributions: [
            ...currentKitty.contributions,
            {
              id: `contrib-${Date.now()}`,
              date: new Date().toISOString().split('T')[0],
              amountPerPerson,
              notes: notes || 'Поповнення спільної каси',
            },
          ],
        },
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const toggleGroupKitty = (enabled: boolean) => {
    setTrip((prev) => ({
      ...prev,
      groupKitty: prev.groupKitty ? { ...prev.groupKitty, isEnabled: enabled } : undefined,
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

  const kittySummary = useMemo(() => {
    return calculateKittySummary(trip);
  }, [trip]);

  return {
    trip,
    setTrip,
    resetToDemo,
    loadTrip,
    updateParticipantName,
    updateParticipantPaymentDetails,
    addParticipant,
    removeParticipant,
    addExpense,
    deleteExpense,
    addPackingItem,
    togglePackingItem,
    deletePackingItem,
    addItineraryItem,
    toggleItineraryStatus,
    deleteItineraryItem,
    settleDebt,
    enableGroupKitty,
    addKittyContribution,
    toggleGroupKitty,
    balances,
    simplifiedDebts,
    totalSpending,
    packingProgress,
    kittySummary,
  };
}
