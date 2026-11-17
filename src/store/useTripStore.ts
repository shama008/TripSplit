import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Trip,
  SettlementPayment,
  Expense,
  ItineraryItem,
  PackingItem,
  Participant,
  GroupKitty,
  CurrencyCode,
  TripBudget,
  VaultItem,
} from '../domain/types';
import { sanitizeExternalUrl } from '../lib/sanitize';
import { DEMO_TRIP } from '../domain/demoData';
import {
  getInitialTrips,
  duplicateTrip as cloneTripDomain,
  deleteTripFromList,
} from '../domain/tripManager';
import { calculateBalances, calculateTotalTripSpending } from '../domain/calculator/balanceEngine';
import { simplifyDebts } from '../domain/calculator/settlementOptimizer';
import { calculateKittySummary } from '../domain/calculator/kittyEngine';
import { calculateBudgetSummary } from '../domain/calculator/budgetEngine';
import { getDefaultRateToBase } from '../domain/currencyRates';
import { useOptionalAuth } from '../context/AuthContext';
import {
  CloudSyncStatus,
  deleteCloudTrip,
  ensureTripHasUuidIds,
  fetchCloudTrips,
  mergeTripsWithCloud,
  subscribeToCloudTrips,
  syncTripToCloud,
} from '../domain/tripSyncService';

const TRIPS_COLLECTION_KEY = 'tripsplit_trips_collection_v2';
const ACTIVE_TRIP_ID_KEY = 'tripsplit_active_trip_id_v2';
const ACTIVE_PARTICIPANT_MAP_KEY = 'tripsplit_active_participant_v1';
const LEGACY_TRIP_KEY = 'tripsplit_active_trip_v1';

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

function sanitizeTripData(trip: Trip): Trip {
  const sanitized = { ...trip };

  // Ensure groupKitty is initialized (only demo trip has demo contributions)
  if (!sanitized.groupKitty) {
    if (sanitized.id === DEMO_TRIP.id) {
      sanitized.groupKitty = {
        isEnabled: true,
        contributions: [
          {
            id: 'contrib-demo-1',
            date: sanitized.startDate || new Date().toISOString().split('T')[0],
            amountPerPerson: 1000,
            notes: 'Стартовий спільний банк (по 1 000 ₴ з кожного)',
          },
        ],
      };
    } else {
      sanitized.groupKitty = {
        isEnabled: false,
        contributions: [],
      };
    }
  }

  // Ensure demo kitty expense exists if demo trip
  if (
    sanitized.id === DEMO_TRIP.id &&
    !sanitized.expenses?.some((e: Expense) => e.paidById === 'kitty')
  ) {
    const demoKittyExp = DEMO_TRIP.expenses.find((e) => e.paidById === 'kitty');
    if (demoKittyExp) {
      sanitized.expenses = [...(sanitized.expenses || []), demoKittyExp];
    }
  }

  // Ensure card details exist for demo trip participants
  if (sanitized.participants) {
    sanitized.participants = sanitized.participants.map((p: Participant) => {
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

  // Ensure vaultItems is initialized
  if (!sanitized.vaultItems) {
    if (sanitized.id === DEMO_TRIP.id && DEMO_TRIP.vaultItems) {
      sanitized.vaultItems = DEMO_TRIP.vaultItems;
    } else {
      sanitized.vaultItems = [];
    }
  }

  return sanitized;
}

export function useTripStore() {
  // Load collection of trips
  const [trips, setTrips] = useState<Trip[]>(() => {
    try {
      // 1. Check v2 collection
      const savedCollection = localStorage.getItem(TRIPS_COLLECTION_KEY);
      if (savedCollection) {
        const parsed = JSON.parse(savedCollection) as Trip[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map(sanitizeTripData);
        }
      }

      // 2. Migration from v1 single trip
      const savedLegacy = localStorage.getItem(LEGACY_TRIP_KEY);
      if (savedLegacy) {
        const parsedLegacy = JSON.parse(savedLegacy) as Trip;
        const initialTrips = getInitialTrips();
        const otherTrips = initialTrips.filter((t) => t.id !== parsedLegacy.id);
        return [sanitizeTripData(parsedLegacy), ...otherTrips];
      }
    } catch (e) {
      console.error('Failed to load trips collection from localStorage', e);
    }
    return getInitialTrips();
  });

  // Load active trip id
  const [activeTripId, setActiveTripId] = useState<string>(() => {
    try {
      const savedId = localStorage.getItem(ACTIVE_TRIP_ID_KEY);
      if (savedId && trips.some((t) => t.id === savedId)) {
        return savedId;
      }
    } catch (e) {
      console.error('Failed to load active trip ID', e);
    }
    return trips[0]?.id || DEMO_TRIP.id;
  });

  // Save trips collection to localStorage (debounced slightly & catch QuotaExceeded)
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  const [activeParticipantByTrip, setActiveParticipantByTrip] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem(ACTIVE_PARTICIPANT_MAP_KEY);
      return raw ? (JSON.parse(raw) as Record<string, string>) : {};
    } catch {
      return {};
    }
  });

  const latestTripsRef = useRef(trips);
  const hasPendingWriteRef = useRef(false);
  latestTripsRef.current = trips;

  const flushTripsToStorage = useCallback((data: Trip[]) => {
    try {
      localStorage.setItem(TRIPS_COLLECTION_KEY, JSON.stringify(data));
      hasPendingWriteRef.current = false;
      setStorageWarning(null);
    } catch (e) {
      console.error('Failed to save trips collection to localStorage', e);
      setStorageWarning('Сховище браузера переповнене — нові зміни можуть не зберегтися. Експортуйте бекап JSON.');
    }
  }, []);

  useEffect(() => {
    hasPendingWriteRef.current = true;
    const timer = setTimeout(() => {
      flushTripsToStorage(trips);
    }, 150);
    return () => clearTimeout(timer);
  }, [trips, flushTripsToStorage]);

  useEffect(() => {
    const flushOnHide = () => {
      if (hasPendingWriteRef.current) {
        flushTripsToStorage(latestTripsRef.current);
      }
    };
    window.addEventListener('pagehide', flushOnHide);
    window.addEventListener('beforeunload', flushOnHide);
    return () => {
      flushOnHide();
      window.removeEventListener('pagehide', flushOnHide);
      window.removeEventListener('beforeunload', flushOnHide);
    };
  }, [flushTripsToStorage]);

  // Save active trip id to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_TRIP_ID_KEY, activeTripId);
    } catch (e) {
      console.error('Failed to save active trip ID to localStorage', e);
    }
  }, [activeTripId]);

  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_PARTICIPANT_MAP_KEY, JSON.stringify(activeParticipantByTrip));
    } catch {
      // ignore
    }
  }, [activeParticipantByTrip]);

  // --- Supabase Cloud Sync (автоматично активується коли є підключення + вхід) ---
  const auth = useOptionalAuth();
  const cloudUserId = auth?.isCloud ? auth.user?.id : undefined;

  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>(() =>
    cloudUserId ? 'syncing' : 'local'
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const cloudUserIdRef = useRef(cloudUserId);
  cloudUserIdRef.current = cloudUserId;

  const activeTripIdRef = useRef(activeTripId);
  activeTripIdRef.current = activeTripId;

  const dirtyTripIdsRef = useRef<Set<string>>(new Set());
  const cloudSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSyncingCloudRef = useRef(false);
  const suppressRealtimeUntilRef = useRef(0);

  const flushDirtyTripsToCloud = useCallback(async () => {
    const uid = cloudUserIdRef.current;
    if (!uid) return;
    if (dirtyTripIdsRef.current.size === 0) return;
    if (isSyncingCloudRef.current) return;

    isSyncingCloudRef.current = true;
    setSyncStatus('syncing');

    const idsToSync = Array.from(dirtyTripIdsRef.current);
    dirtyTripIdsRef.current.clear();

    let hadError = false;
    try {
      for (const tripId of idsToSync) {
        const rawTrip = latestTripsRef.current.find((t) => t.id === tripId);
        if (!rawTrip) continue;

        const prepared = ensureTripHasUuidIds(rawTrip, uid);
        const idRemapped =
          prepared.id !== rawTrip.id ||
          prepared.participants.some((p, idx) => p.id !== rawTrip.participants[idx]?.id) ||
          prepared.expenses.some((e, idx) => e.id !== rawTrip.expenses[idx]?.id) ||
          prepared.itinerary.some((it, idx) => it.id !== rawTrip.itinerary[idx]?.id) ||
          prepared.packingList.some((pk, idx) => pk.id !== rawTrip.packingList[idx]?.id) ||
          (prepared.vaultItems || []).some((v, idx) => v.id !== rawTrip.vaultItems?.[idx]?.id) ||
          prepared.settlements.some((s, idx) => s.id !== rawTrip.settlements[idx]?.id);

        if (idRemapped) {
          setTrips((prev) => prev.map((t) => (t.id === rawTrip.id ? prepared : t)));
          if (prepared.id !== rawTrip.id && activeTripIdRef.current === rawTrip.id) {
            setActiveTripId(prepared.id);
          }
        }

        suppressRealtimeUntilRef.current = Date.now() + 2000;
        const { error } = await syncTripToCloud(prepared, uid);
        if (error) {
          console.error('Supabase sync error:', error);
          dirtyTripIdsRef.current.add(prepared.id);
          hadError = true;
        }
      }

      if (hadError) {
        setSyncStatus('offline_error');
      } else {
        setSyncStatus('synced');
        setLastSyncedAt(new Date().toISOString());
      }
    } finally {
      isSyncingCloudRef.current = false;
      if (!hadError && dirtyTripIdsRef.current.size > 0) {
        if (cloudSyncTimerRef.current) clearTimeout(cloudSyncTimerRef.current);
        cloudSyncTimerRef.current = setTimeout(() => {
          void flushDirtyTripsToCloud();
        }, 400);
      }
    }
  }, []);

  const queueTripSync = useCallback(
    (tripId: string) => {
      if (!cloudUserIdRef.current) return;
      dirtyTripIdsRef.current.add(tripId);
      setSyncStatus('syncing');

      if (cloudSyncTimerRef.current) {
        clearTimeout(cloudSyncTimerRef.current);
      }
      cloudSyncTimerRef.current = setTimeout(() => {
        void flushDirtyTripsToCloud();
      }, 800);
    },
    [flushDirtyTripsToCloud]
  );

  const pullAndMergeCloudTrips = useCallback(
    async (uploadLocalAdditions: boolean) => {
      const uid = cloudUserIdRef.current;
      if (!uid) return { ok: false, count: 0, error: 'Not signed in' };

      setSyncStatus('syncing');
      const { trips: cloudTrips, error } = await fetchCloudTrips();
      if (error) {
        console.error('Failed to fetch cloud trips:', error);
        setSyncStatus('offline_error');
        return { ok: false, count: 0, error };
      }

      const { merged, tripsToUpload } = mergeTripsWithCloud(
        latestTripsRef.current,
        cloudTrips,
        DEMO_TRIP
      );

      const sanitizedMerged = merged.map(sanitizeTripData);
      setTrips(sanitizedMerged);

      if (!sanitizedMerged.some((t) => t.id === activeTripIdRef.current)) {
        setActiveTripId(sanitizedMerged[0]?.id || DEMO_TRIP.id);
      }

      if (uploadLocalAdditions && tripsToUpload.length > 0) {
        for (const localTrip of tripsToUpload) {
          dirtyTripIdsRef.current.add(localTrip.id);
        }
        await flushDirtyTripsToCloud();
      } else {
        setSyncStatus('synced');
        setLastSyncedAt(new Date().toISOString());
      }

      return { ok: true, count: sanitizedMerged.length };
    },
    [flushDirtyTripsToCloud]
  );

  useEffect(() => {
    if (!cloudUserId) {
      if (cloudSyncTimerRef.current) {
        clearTimeout(cloudSyncTimerRef.current);
        cloudSyncTimerRef.current = null;
      }
      dirtyTripIdsRef.current.clear();
      setSyncStatus('local');
      setLastSyncedAt(null);
      return;
    }

    let cancelled = false;
    let cleanupRealtime: (() => void) | undefined;
    let realtimeDebounce: ReturnType<typeof setTimeout> | null = null;

    void pullAndMergeCloudTrips(true);

    void subscribeToCloudTrips(() => {
      if (cancelled) return;
      if (Date.now() < suppressRealtimeUntilRef.current) return;
      if (realtimeDebounce) clearTimeout(realtimeDebounce);
      realtimeDebounce = setTimeout(() => {
        if (!cancelled) {
          void pullAndMergeCloudTrips(false);
        }
      }, 700);
    }).then((unsub) => {
      if (cancelled) {
        unsub();
      } else {
        cleanupRealtime = unsub;
      }
    });

    return () => {
      cancelled = true;
      if (realtimeDebounce) clearTimeout(realtimeDebounce);
      if (cleanupRealtime) cleanupRealtime();
    };
  }, [cloudUserId, pullAndMergeCloudTrips]);

  const syncNow = useCallback(async (): Promise<{ ok: boolean; message: string }> => {
    if (!auth?.isCloud) {
      return {
        ok: false,
        message: 'Хмарна БД Supabase ще не підключена (перевірте .env та інструкцію).',
      };
    }
    if (!cloudUserIdRef.current) {
      return {
        ok: false,
        message: 'Увійдіть в акаунт, щоб увімкнути хмарну синхронізацію.',
      };
    }

    if (cloudSyncTimerRef.current) {
      clearTimeout(cloudSyncTimerRef.current);
      cloudSyncTimerRef.current = null;
    }

    await flushDirtyTripsToCloud();
    const result = await pullAndMergeCloudTrips(true);
    if (!result.ok) {
      return {
        ok: false,
        message: result.error || 'Помилка синхронізації з Supabase',
      };
    }

    return {
      ok: true,
      message: `Синхронізовано з хмарою (${result.count} поїзд.)`,
    };
  }, [auth?.isCloud, flushDirtyTripsToCloud, pullAndMergeCloudTrips]);

  // Cross-tab synchronization
  useEffect(() => {
    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === TRIPS_COLLECTION_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as Trip[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setTrips(parsed.map(sanitizeTripData));
          }
        } catch {
          // ignore malformed event
        }
      } else if (e.key === ACTIVE_TRIP_ID_KEY && e.newValue) {
        setActiveTripId(e.newValue);
      }
    };
    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, []);

  // Current active trip
  const trip = useMemo(() => {
    const found = trips.find((t) => t.id === activeTripId);
    return found || trips[0] || DEMO_TRIP;
  }, [trips, activeTripId]);

  const activeParticipantId = useMemo(() => {
    const stored = activeParticipantByTrip[trip.id];
    if (stored && trip.participants.some((p) => p.id === stored)) {
      return stored;
    }
    return trip.participants[0]?.id || '';
  }, [activeParticipantByTrip, trip]);

  const setActiveParticipantForTrip = useCallback(
    (participantId: string) => {
      setActiveParticipantByTrip((prev) => ({ ...prev, [trip.id]: participantId }));
    },
    [trip.id]
  );

  // Helper to mutate active trip
  const updateActiveTrip = (updater: (prev: Trip) => Trip) => {
    const targetId = trip.id;
    setTrips((prevTrips) =>
      prevTrips.map((t) => (t.id === targetId ? updater(t) : t))
    );
    queueTripSync(targetId);
  };

  // Switch active trip
  const switchTrip = (tripId: string) => {
    if (trips.some((t) => t.id === tripId)) {
      setActiveTripId(tripId);
    }
  };

  // Create new trip and set as active
  const createTrip = (newTrip: Trip) => {
    const sanitized = sanitizeTripData(newTrip);
    setTrips((prev) => [sanitized, ...prev]);
    setActiveTripId(sanitized.id);
    queueTripSync(sanitized.id);
  };

  // Duplicate an existing trip
  const duplicateTripById = (tripId: string) => {
    const tripToClone = trips.find((t) => t.id === tripId) || trip;
    const cloned = cloneTripDomain(tripToClone);
    setTrips((prev) => [cloned, ...prev]);
    setActiveTripId(cloned.id);
    queueTripSync(cloned.id);
  };

  // Delete a trip
  const deleteTripById = (tripId: string) => {
    dirtyTripIdsRef.current.delete(tripId);
    if (cloudUserIdRef.current) {
      suppressRealtimeUntilRef.current = Date.now() + 1500;
      void deleteCloudTrip(tripId).then(({ error }) => {
        if (error) {
          console.error('Failed to delete cloud trip:', error);
          setSyncStatus('offline_error');
        } else {
          setSyncStatus('synced');
          setLastSyncedAt(new Date().toISOString());
        }
      });
    }
    const { updatedTrips, nextActiveId } = deleteTripFromList(
      trips,
      tripId,
      activeTripId,
      DEMO_TRIP
    );
    setTrips(updatedTrips);
    setActiveTripId(nextActiveId);
  };

  // Reset entire workspace to initial demo trips
  const resetToDemo = () => {
    const initial = getInitialTrips();
    setTrips(initial);
    setActiveTripId(initial[0].id);
  };

  // Load / overwrite a trip
  const loadTrip = (newTrip: Trip) => {
    const sanitized = sanitizeTripData(newTrip);
    setTrips((prev) => {
      const exists = prev.some((t) => t.id === sanitized.id);
      if (exists) {
        return prev.map((t) => (t.id === sanitized.id ? sanitized : t));
      }
      return [sanitized, ...prev];
    });
    setActiveTripId(sanitized.id);
    queueTripSync(sanitized.id);
  };

  // Direct setTrip for full compatibility
  const setTrip = (valueOrUpdater: Trip | ((prev: Trip) => Trip)) => {
    if (typeof valueOrUpdater === 'function') {
      updateActiveTrip(valueOrUpdater);
    } else {
      updateActiveTrip(() => valueOrUpdater);
    }
  };

  // Update trip basic details (name, destination, dates, currency)
  const updateTripDetails = (details: {
    name?: string;
    destination?: string;
    description?: string;
    startDate?: string;
    endDate?: string;
    baseCurrency?: CurrencyCode;
  }) => {
    updateActiveTrip((prev) => ({
      ...prev,
      ...details,
      updatedAt: new Date().toISOString(),
    }));
  };

  // Update participant name
  const updateParticipantName = (id: string, newName: string) => {
    if (!newName.trim()) return;
    updateActiveTrip((prev) => ({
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
    const safeLink =
      details.paymentLink !== undefined
        ? details.paymentLink.trim()
          ? sanitizeExternalUrl(details.paymentLink.trim()) ?? undefined
          : undefined
        : undefined;

    updateActiveTrip((prev) => ({
      ...prev,
      participants: prev.participants.map((p) =>
        p.id === id
          ? {
              ...p,
              cardNumber: details.cardNumber !== undefined ? details.cardNumber.trim() || undefined : p.cardNumber,
              bankName: details.bankName !== undefined ? details.bankName.trim() || undefined : p.bankName,
              paymentLink: details.paymentLink !== undefined ? safeLink : p.paymentLink,
              iban: details.iban !== undefined ? details.iban.trim() || undefined : p.iban,
            }
          : p
      ),
      updatedAt: new Date().toISOString(),
    }));
  };

  // Add new participant (supports name string or rich friend profile)
  const addParticipant = (
    input: string | (Omit<Participant, 'id' | 'avatarColor'> & { avatarColor?: string })
  ) => {
    const rawName = typeof input === 'string' ? input : input.name;
    if (!rawName.trim()) return;

    const details: Partial<Omit<Participant, 'id'>> = typeof input === 'string' ? {} : input;
    const newParticipant: Participant = {
      id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      userId: details.userId,
      name: rawName.trim(),
      email: details.email,
      avatarColor:
        details.avatarColor || AVATAR_COLORS[trip.participants.length % AVATAR_COLORS.length],
      bankName: details.bankName,
      cardNumber: details.cardNumber,
      paymentLink: details.paymentLink ? sanitizeExternalUrl(details.paymentLink) ?? undefined : undefined,
      iban: details.iban,
    };
    updateActiveTrip((prev) => ({
      ...prev,
      participants: [...prev.participants, newParticipant],
      updatedAt: new Date().toISOString(),
    }));
  };

  // Remove participant (guards financial ledger invariant!)
  const removeParticipant = (id: string): { removed: boolean; reason?: string } => {
    if (trip.participants.length <= 2) {
      return { removed: false, reason: 'У подорожі має бути щонайменше 2 учасники!' };
    }

    const hasFinancialActivity =
      trip.expenses.some(
        (e) =>
          e.paidById === id ||
          e.splits.some((s) => s.participantId === id && s.amount > 0)
      ) ||
      trip.settlements.some(
        (s) => s.fromParticipantId === id || s.toParticipantId === id
      );

    if (hasFinancialActivity) {
      return {
        removed: false,
        reason: 'Неможливо видалити учасника, який бере участь у чеках або переказах — це зламає баланс групи.',
      };
    }

    updateActiveTrip((prev) => ({
      ...prev,
      participants: prev.participants.filter((p) => p.id !== id),
      packingList: prev.packingList.map((item) =>
        item.assignedToParticipantId === id
          ? { ...item, assignedToParticipantId: undefined }
          : item
      ),
      updatedAt: new Date().toISOString(),
    }));
    return { removed: true };
  };

  // Add new expense
  const addExpense = (newExpense: Expense) => {
    updateActiveTrip((prev) => ({
      ...prev,
      expenses: [newExpense, ...prev.expenses],
      updatedAt: new Date().toISOString(),
    }));
  };

  // Update existing expense
  const updateExpense = (updatedExpense: Expense) => {
    updateActiveTrip((prev) => ({
      ...prev,
      expenses: prev.expenses.map((e) => (e.id === updatedExpense.id ? updatedExpense : e)),
      updatedAt: new Date().toISOString(),
    }));
  };

  // Delete expense
  const deleteExpense = (expenseId: string) => {
    updateActiveTrip((prev) => ({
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
    updateActiveTrip((prev) => ({
      ...prev,
      packingList: [...prev.packingList, newItem],
      updatedAt: new Date().toISOString(),
    }));
  };

  // Add multiple packing items at once (for packing presets)
  const addPackingItemsBatch = (items: Array<Omit<PackingItem, 'id' | 'tripId'>>) => {
    if (items.length === 0) return;
    const baseTs = Date.now();
    const newItems: PackingItem[] = items.map((item, idx) => ({
      ...item,
      id: `pk-${baseTs}-${idx}`,
      tripId: trip.id,
    }));
    updateActiveTrip((prev) => ({
      ...prev,
      packingList: [...prev.packingList, ...newItems],
      updatedAt: new Date().toISOString(),
    }));
  };

  // Toggle packing item checkbox
  const togglePackingItem = (itemId: string) => {
    updateActiveTrip((prev) => ({
      ...prev,
      packingList: prev.packingList.map((item) =>
        item.id === itemId ? { ...item, isPacked: !item.isPacked } : item
      ),
      updatedAt: new Date().toISOString(),
    }));
  };

  // Delete packing item
  const deletePackingItem = (itemId: string) => {
    updateActiveTrip((prev) => ({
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
    updateActiveTrip((prev) => ({
      ...prev,
      itinerary: [...prev.itinerary, newItem],
      updatedAt: new Date().toISOString(),
    }));
  };

  // Toggle itinerary item status
  const toggleItineraryStatus = (itemId: string) => {
    updateActiveTrip((prev) => ({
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
    updateActiveTrip((prev) => ({
      ...prev,
      itinerary: prev.itinerary.filter((item) => item.id !== itemId),
      updatedAt: new Date().toISOString(),
    }));
  };

  // Reorder itinerary items within a single day (after route optimization)
  const reorderDayItinerary = (dayNumber: number, orderedDayItemIds: string[]) => {
    updateActiveTrip((prev) => {
      const dayMap = new Map(
        prev.itinerary.filter((i) => i.dayNumber === dayNumber).map((i) => [i.id, i])
      );
      const reorderedDay = orderedDayItemIds
        .map((id) => dayMap.get(id))
        .filter((i): i is ItineraryItem => Boolean(i));
      const others = prev.itinerary.filter((i) => i.dayNumber !== dayNumber);
      return {
        ...prev,
        itinerary: [...others, ...reorderedDay].sort((a, b) => a.dayNumber - b.dayNumber),
        updatedAt: new Date().toISOString(),
      };
    });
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
    updateActiveTrip((prev) => ({
      ...prev,
      groupKitty: newKitty,
      updatedAt: new Date().toISOString(),
    }));
  };

  const addKittyContribution = (amountPerPerson: number, notes?: string) => {
    updateActiveTrip((prev) => {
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
    updateActiveTrip((prev) => ({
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

    updateActiveTrip((prev) => ({
      ...prev,
      settlements: [...prev.settlements, newSettlement],
      updatedAt: new Date().toISOString(),
    }));
  };

  // Update trip custom exchange rates
  const updateExchangeRates = (
    rates: Partial<Record<CurrencyCode, number>>,
    recalculateExistingExpenses: boolean = false
  ) => {
    updateActiveTrip((prev) => {
      const updatedRates = {
        ...(prev.customExchangeRates || {}),
        ...rates,
      };

      let updatedExpenses = prev.expenses;
      if (recalculateExistingExpenses) {
        updatedExpenses = prev.expenses.map((exp) => {
          if (exp.currency === prev.baseCurrency) return exp;
          const newRate = updatedRates[exp.currency] || exp.exchangeRateToBase;
          return {
            ...exp,
            exchangeRateToBase: newRate,
          };
        });
      }

      return {
        ...prev,
        customExchangeRates: updatedRates,
        expenses: updatedExpenses,
        updatedAt: new Date().toISOString(),
      };
    });
  };

  // Reset exchange rates to standard default rates
  const resetExchangeRates = (recalculateExistingExpenses: boolean = false) => {
    updateActiveTrip((prev) => {
      let updatedExpenses = prev.expenses;
      if (recalculateExistingExpenses) {
        updatedExpenses = prev.expenses.map((exp) => {
          if (exp.currency === prev.baseCurrency) return exp;
          const defaultRate = getDefaultRateToBase(exp.currency, prev.baseCurrency);
          return {
            ...exp,
            exchangeRateToBase: defaultRate,
          };
        });
      }

      return {
        ...prev,
        customExchangeRates: {},
        expenses: updatedExpenses,
        updatedAt: new Date().toISOString(),
      };
    });
  };

  // Set or update trip budget configuration
  const setTripBudget = (budget: TripBudget | undefined) => {
    updateActiveTrip((prev) => ({
      ...prev,
      budget,
      updatedAt: new Date().toISOString(),
    }));
  };

  // Vault items management (documents, tickets, Wi-Fi, keybox codes)
  const addVaultItem = (item: Omit<VaultItem, 'id' | 'tripId' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const newItem: VaultItem = {
      ...item,
      url: item.url ? sanitizeExternalUrl(item.url) ?? undefined : undefined,
      id: `vault-${Date.now()}`,
      tripId: trip.id,
      createdAt: now,
      updatedAt: now,
    };
    updateActiveTrip((prev) => ({
      ...prev,
      vaultItems: [...(prev.vaultItems || []), newItem],
      updatedAt: now,
    }));
  };

  const updateVaultItem = (
    id: string,
    updates: Partial<Omit<VaultItem, 'id' | 'tripId' | 'createdAt'>>
  ) => {
    const now = new Date().toISOString();
    const safeUpdates =
      updates.url !== undefined
        ? { ...updates, url: updates.url ? sanitizeExternalUrl(updates.url) ?? undefined : undefined }
        : updates;
    updateActiveTrip((prev) => ({
      ...prev,
      vaultItems: (prev.vaultItems || []).map((item) =>
        item.id === id ? { ...item, ...safeUpdates, updatedAt: now } : item
      ),
      updatedAt: now,
    }));
  };

  const deleteVaultItem = (id: string) => {
    updateActiveTrip((prev) => ({
      ...prev,
      vaultItems: (prev.vaultItems || []).filter((item) => item.id !== id),
      updatedAt: new Date().toISOString(),
    }));
  };

  const togglePinVaultItem = (id: string) => {
    updateActiveTrip((prev) => ({
      ...prev,
      vaultItems: (prev.vaultItems || []).map((item) =>
        item.id === id ? { ...item, isPinned: !item.isPinned, updatedAt: new Date().toISOString() } : item
      ),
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

  const budgetSummary = useMemo(() => {
    return calculateBudgetSummary(trip);
  }, [trip]);

  return {
    trips,
    activeTripId,
    trip,
    activeParticipantId,
    setActiveParticipantForTrip,
    storageWarning,
    syncStatus,
    lastSyncedAt,
    syncNow,
    setTrip,
    switchTrip,
    createTrip,
    duplicateTrip: duplicateTripById,
    deleteTrip: deleteTripById,
    resetToDemo,
    loadTrip,
    updateTripDetails,
    updateParticipantName,
    updateParticipantPaymentDetails,
    addParticipant,
    removeParticipant,
    addExpense,
    updateExpense,
    deleteExpense,
    addPackingItem,
    addPackingItemsBatch,
    togglePackingItem,
    deletePackingItem,
    addItineraryItem,
    toggleItineraryStatus,
    deleteItineraryItem,
    reorderDayItinerary,
    settleDebt,
    enableGroupKitty,
    addKittyContribution,
    toggleGroupKitty,
    updateExchangeRates,
    resetExchangeRates,
    setTripBudget,
    addVaultItem,
    updateVaultItem,
    deleteVaultItem,
    togglePinVaultItem,
    balances,
    simplifiedDebts,
    totalSpending,
    packingProgress,
    kittySummary,
    budgetSummary,
  };
}
