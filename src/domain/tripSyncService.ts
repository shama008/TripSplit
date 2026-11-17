/**
 * Trip Sync Service (Supabase PostgreSQL + Realtime)
 *
 * Забезпечує:
 * - Детеміністичний та безпечний мапінг локальних ID -> PostgreSQL UUID
 * - Атомарне збереження поїздки через RPC `upsert_full_trip`
 * - Завантаження спільних та власних поїздок користувача під захистом RLS
 * - Realtime-підписку на зміни від інших учасників подорожі
 */

import { getSupabaseClient, isSupabaseConnected } from '../lib/supabase';
import { isValidUuid, sanitizeExternalUrl } from '../lib/sanitize';
import {
  CurrencyCode,
  Expense,
  ExpenseCategory,
  GroupKitty,
  ItineraryItem,
  KITTY_PAYER_ID,
  PackingCategory,
  PackingItem,
  Participant,
  SettlementPayment,
  SplitAllocation,
  SplitType,
  Trip,
  TripBudget,
  VaultCategory,
  VaultItem,
} from './types';

export type CloudSyncStatus = 'local' | 'syncing' | 'synced' | 'offline_error';

export function generateUuid(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  // RFC4122 v4 fallback for older JS environments
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Повертає копію Trip, де всі ID (trip, participants, expenses, itinerary, packing, vault, settlements)
 * гарантовано є валідними UUID для PostgreSQL, зберігаючи всі зв'язки між сутностями.
 */
export function ensureTripHasUuidIds(trip: Trip, currentUserId?: string): Trip {
  const idMap = new Map<string, string>();
  const mapId = (rawId?: string): string => {
    if (rawId && isValidUuid(rawId)) return rawId;
    if (rawId && idMap.has(rawId)) return idMap.get(rawId)!;
    const fresh = generateUuid();
    if (rawId) idMap.set(rawId, fresh);
    return fresh;
  };

  const tripId = mapId(trip.id);

  const participants: Participant[] = trip.participants.map((p, idx) => {
    const mappedId = mapId(p.id);
    const linkedUserId =
      p.userId && isValidUuid(p.userId)
        ? p.userId
        : idx === 0 && currentUserId && isValidUuid(currentUserId)
        ? currentUserId
        : p.userId;
    return {
      ...p,
      id: mappedId,
      userId: linkedUserId,
    };
  });

  const validMemberIds = new Set(participants.map((p) => p.id));

  const expenses: Expense[] = (trip.expenses || []).map((e) => {
    const paidById =
      e.paidById === KITTY_PAYER_ID
        ? KITTY_PAYER_ID
        : mapId(e.paidById);
    const safePaidById =
      paidById === KITTY_PAYER_ID || validMemberIds.has(paidById)
        ? paidById
        : participants[0]?.id || paidById;

    return {
      ...e,
      id: mapId(e.id),
      tripId,
      paidById: safePaidById,
      splits: (e.splits || []).map((s) => ({
        ...s,
        participantId: mapId(s.participantId),
      })),
    };
  });

  const itinerary: ItineraryItem[] = (trip.itinerary || []).map((it) => ({
    ...it,
    id: mapId(it.id),
    tripId,
  }));

  const packingList: PackingItem[] = (trip.packingList || []).map((pk) => ({
    ...pk,
    id: mapId(pk.id),
    tripId,
    assignedToParticipantId: pk.assignedToParticipantId
      ? mapId(pk.assignedToParticipantId)
      : undefined,
  }));

  const vaultItems: VaultItem[] = (trip.vaultItems || []).map((v) => ({
    ...v,
    id: mapId(v.id),
    tripId,
  }));

  const settlements: SettlementPayment[] = (trip.settlements || []).map((s) => ({
    ...s,
    id: mapId(s.id),
    tripId,
    fromParticipantId: mapId(s.fromParticipantId),
    toParticipantId: mapId(s.toParticipantId),
  }));

  return {
    ...trip,
    id: tripId,
    participants,
    expenses,
    itinerary,
    packingList,
    vaultItems,
    settlements,
  };
}

/**
 * Конвертує запис із Supabase PostgREST (з вкладеними зв'язками) у доменний тип Trip.
 */
export function mapDbRowToTrip(row: Record<string, unknown>): Trip {
  const tripId = String(row.id ?? '');
  const baseCurrency = (String(row.base_currency ?? 'UAH') as CurrencyCode) || 'UAH';
  const now = new Date().toISOString();

  const rawMembers = Array.isArray(row.trip_members)
    ? (row.trip_members as Record<string, unknown>[])
    : [];

  const participants: Participant[] = rawMembers
    .sort((a, b) => String(a.joined_at ?? '').localeCompare(String(b.joined_at ?? '')))
    .map((m) => ({
      id: String(m.id ?? ''),
      userId: m.user_id ? String(m.user_id) : undefined,
      name: String(m.display_name ?? 'Учасник'),
      avatarColor: String(m.avatar_color ?? '#8b5cf6'),
      cardNumber: m.card_number ? String(m.card_number) : undefined,
      bankName: m.bank_name ? String(m.bank_name) : undefined,
      paymentLink: sanitizeExternalUrl(m.payment_link ? String(m.payment_link) : undefined) ?? undefined,
      iban: m.iban ? String(m.iban) : undefined,
    }));

  const rawExpenses = Array.isArray(row.expenses)
    ? (row.expenses as Record<string, unknown>[])
    : [];

  const expenses: Expense[] = rawExpenses
    .sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? '')))
    .map((e) => ({
      id: String(e.id ?? ''),
      tripId,
      title: String(e.title ?? 'Витрата'),
      category: (String(e.category ?? 'other') as ExpenseCategory) || 'other',
      amount: Number(e.amount ?? 0),
      currency: (String(e.currency ?? baseCurrency) as CurrencyCode) || baseCurrency,
      exchangeRateToBase: Number(e.exchange_rate_to_base ?? 1) || 1,
      paidById: e.paid_by_kitty
        ? KITTY_PAYER_ID
        : String(e.paid_by_member_id ?? participants[0]?.id ?? ''),
      splitType: (String(e.split_type ?? 'equal') as SplitType) || 'equal',
      splits: Array.isArray(e.splits) ? (e.splits as SplitAllocation[]) : [],
      date: String(e.date ?? now.split('T')[0]),
      notes: e.notes ? String(e.notes) : undefined,
      createdAt: String(e.created_at ?? now),
    }));

  const rawItinerary = Array.isArray(row.itinerary_items)
    ? (row.itinerary_items as Record<string, unknown>[])
    : [];

  const itinerary: ItineraryItem[] = rawItinerary
    .sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0))
    .map((it) => ({
      id: String(it.id ?? ''),
      tripId,
      dayNumber: Number(it.day_number ?? 1),
      time: it.time ? String(it.time) : undefined,
      title: String(it.title ?? 'Активність'),
      location: it.location ? String(it.location) : undefined,
      lat: typeof it.lat === 'number' ? it.lat : undefined,
      lng: typeof it.lng === 'number' ? it.lng : undefined,
      notes: it.notes ? String(it.notes) : undefined,
      status: (it.status === 'visited' || it.status === 'skipped' ? it.status : 'planned') as ItineraryItem['status'],
      costEstimate: typeof it.cost_estimate === 'number' || typeof it.cost_estimate === 'string'
        ? Number(it.cost_estimate) || undefined
        : undefined,
    }));

  const rawPacking = Array.isArray(row.packing_items)
    ? (row.packing_items as Record<string, unknown>[])
    : [];

  const packingList: PackingItem[] = rawPacking.map((pk) => ({
    id: String(pk.id ?? ''),
    tripId,
    title: String(pk.title ?? 'Річ'),
    category: (String(pk.category ?? 'other') as PackingCategory) || 'other',
    isGroupItem: Boolean(pk.is_group_item),
    assignedToParticipantId: pk.assigned_to_member_id ? String(pk.assigned_to_member_id) : undefined,
    isPacked: Boolean(pk.is_packed),
  }));

  const rawVault = Array.isArray(row.vault_items)
    ? (row.vault_items as Record<string, unknown>[])
    : [];

  const vaultItems: VaultItem[] = rawVault.map((v) => ({
    id: String(v.id ?? ''),
    tripId,
    title: String(v.title ?? 'Документ'),
    category: (String(v.category ?? 'links') as VaultCategory) || 'links',
    provider: v.provider ? String(v.provider) : undefined,
    confirmationNumber: v.confirmation_number ? String(v.confirmation_number) : undefined,
    accessCode: v.access_code ? String(v.access_code) : undefined,
    wifiNetwork: v.wifi_network ? String(v.wifi_network) : undefined,
    wifiPassword: v.wifi_password ? String(v.wifi_password) : undefined,
    checkInTime: v.check_in_time ? String(v.check_in_time) : undefined,
    checkOutTime: v.check_out_time ? String(v.check_out_time) : undefined,
    seatDetails: v.seat_details ? String(v.seat_details) : undefined,
    address: v.address ? String(v.address) : undefined,
    url: sanitizeExternalUrl(v.url ? String(v.url) : undefined) ?? undefined,
    contactPhone: v.contact_phone ? String(v.contact_phone) : undefined,
    notes: v.notes ? String(v.notes) : undefined,
    isPinned: Boolean(v.is_pinned),
    createdAt: String(v.created_at ?? now),
    updatedAt: String(v.updated_at ?? now),
  }));

  const rawSettlements = Array.isArray(row.settlements)
    ? (row.settlements as Record<string, unknown>[])
    : [];

  const settlements: SettlementPayment[] = rawSettlements.map((s) => ({
    id: String(s.id ?? ''),
    tripId,
    fromParticipantId: String(s.from_member_id ?? ''),
    toParticipantId: String(s.to_member_id ?? ''),
    amount: Number(s.amount ?? 0),
    currency: (String(s.currency ?? baseCurrency) as CurrencyCode) || baseCurrency,
    date: String(s.date ?? now.split('T')[0]),
    notes: s.notes ? String(s.notes) : undefined,
  }));

  const rawBudget = row.budget as TripBudget | null | undefined;
  const budget =
    rawBudget && typeof rawBudget.totalBudget === 'number' && rawBudget.totalBudget > 0
      ? rawBudget
      : undefined;

  const rawKitty = row.group_kitty as GroupKitty | null | undefined;
  const groupKitty: GroupKitty =
    rawKitty && typeof rawKitty.isEnabled === 'boolean'
      ? rawKitty
      : { isEnabled: false, contributions: [] };

  const customExchangeRates =
    row.custom_exchange_rates && typeof row.custom_exchange_rates === 'object'
      ? (row.custom_exchange_rates as Trip['customExchangeRates'])
      : undefined;

  return {
    id: tripId,
    name: String(row.name ?? 'Подорож'),
    destination: String(row.destination ?? 'Україна'),
    description: row.description ? String(row.description) : undefined,
    baseCurrency,
    startDate: row.start_date ? String(row.start_date) : undefined,
    endDate: row.end_date ? String(row.end_date) : undefined,
    budget,
    groupKitty,
    customExchangeRates,
    participants,
    expenses,
    settlements,
    itinerary,
    packingList,
    vaultItems,
    createdAt: String(row.created_at ?? now),
    updatedAt: String(row.updated_at ?? now),
  };
}

export async function fetchCloudTrips(): Promise<{ trips: Trip[]; error?: string }> {
  if (!isSupabaseConnected()) return { trips: [] };
  const client = await getSupabaseClient();
  if (!client) return { trips: [] };

  const { data, error } = await client
    .from('trips')
    .select(
      `
      *,
      trip_members(*),
      expenses(*),
      itinerary_items(*),
      packing_items(*),
      vault_items(*),
      settlements(*)
    `
    )
    .order('updated_at', { ascending: false });

  if (error) {
    return { trips: [], error: error.message };
  }

  const trips = ((data || []) as Record<string, unknown>[]).map(mapDbRowToTrip);
  return { trips };
}

export async function syncTripToCloud(
  trip: Trip,
  currentUserId?: string
): Promise<{ syncedTrip: Trip; error?: string }> {
  const prepared = ensureTripHasUuidIds(trip, currentUserId);
  if (!isSupabaseConnected()) {
    return { syncedTrip: prepared };
  }

  const client = await getSupabaseClient();
  if (!client) {
    return { syncedTrip: prepared };
  }

  const { error } = await client.rpc('upsert_full_trip', { p_trip: prepared });
  if (error) {
    return { syncedTrip: prepared, error: error.message };
  }

  return { syncedTrip: prepared };
}

export async function deleteCloudTrip(tripId: string): Promise<{ error?: string }> {
  if (!isSupabaseConnected() || !isValidUuid(tripId)) return {};
  const client = await getSupabaseClient();
  if (!client) return {};

  const { error } = await client.from('trips').delete().eq('id', tripId);
  if (error) return { error: error.message };
  return {};
}

export function mergeTripsWithCloud(
  localTrips: Trip[],
  cloudTrips: Trip[],
  demoTrip: Trip
): { merged: Trip[]; tripsToUpload: Trip[] } {
  const mergedMap = new Map<string, Trip>();
  const tripsToUpload: Trip[] = [];

  for (const cloudTrip of cloudTrips) {
    mergedMap.set(cloudTrip.id, cloudTrip);
  }

  for (const localTrip of localTrips) {
    const isUntouchedDemo =
      localTrip.id === demoTrip.id && localTrip.updatedAt === demoTrip.updatedAt;

    if (cloudTrips.length > 0 && isUntouchedDemo) {
      continue;
    }

    const existingCloud = mergedMap.get(localTrip.id);
    if (existingCloud) {
      const localTime = Date.parse(localTrip.updatedAt || '') || 0;
      const cloudTime = Date.parse(existingCloud.updatedAt || '') || 0;
      if (localTime > cloudTime) {
        mergedMap.set(localTrip.id, localTrip);
        tripsToUpload.push(localTrip);
      }
    } else {
      mergedMap.set(localTrip.id, localTrip);
      if (!isUntouchedDemo) {
        tripsToUpload.push(localTrip);
      }
    }
  }

  const merged = Array.from(mergedMap.values()).sort(
    (a, b) => (Date.parse(b.updatedAt || '') || 0) - (Date.parse(a.updatedAt || '') || 0)
  );

  return {
    merged: merged.length > 0 ? merged : [demoTrip],
    tripsToUpload,
  };
}

export async function subscribeToCloudTrips(
  onRemoteChange: () => void
): Promise<() => void> {
  if (!isSupabaseConnected()) return () => {};
  const client = await getSupabaseClient();
  if (!client) return () => {};

  const channel = client
    .channel('tripsplit-cloud-sync')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'trips' }, onRemoteChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses' }, onRemoteChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'itinerary_items' }, onRemoteChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'packing_items' }, onRemoteChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'vault_items' }, onRemoteChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'settlements' }, onRemoteChange)
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}
