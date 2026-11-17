/**
 * Data Portability Engine — CSV/JSON export and JSON import with strict validation.
 *
 * Security hardening:
 * - CWE-1236 CSV Formula Injection protection
 * - Strict schema, URL scheme, coordinate bounds & payload size validation on import
 * - Consistent regenerated tripId across all child entities
 */

import {
  Trip,
  Expense,
  ExpenseCategory,
  SplitType,
  CurrencyCode,
  Participant,
  ItineraryItem,
  PackingItem,
  PackingCategory,
  SettlementPayment,
  VaultItem,
  VaultCategory,
  TripBudget,
  GroupKitty,
} from './types';
import { sanitizeExternalUrl } from '../lib/sanitize';

const MAX_IMPORT_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_ARRAY_ITEMS = 2000;

// ─── CSV Export ──────────────────────────────────────────────────────────────

const CSV_HEADERS = [
  'Дата',
  'Назва',
  'Категорія',
  'Сума',
  'Валюта',
  'Курс до бази',
  'Сума (базова)',
  'Хто заплатив',
  'Тип розподілу',
  'Нотатки',
] as const;

const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  accommodation: 'Проживання',
  food_drinks: 'Їжа та напої',
  transport: 'Транспорт',
  entertainment: 'Розваги',
  shopping: 'Покупки',
  services: 'Послуги',
  other: 'Інше',
};

const SPLIT_TYPE_LABELS: Record<SplitType, string> = {
  equal: 'Порівну',
  exact: 'Точні суми',
  percentage: 'Відсотки',
  shares: 'Частки',
};

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

/**
 * Екранує поле CSV та нейтралізує формульні ін'єкції для Excel / Google Sheets (CWE-1236).
 */
export function escapeCsvField(value: string): string {
  const safe = FORMULA_PREFIX_RE.test(value) ? `'${value}` : value;
  if (safe.includes(',') || safe.includes('"') || safe.includes('\n') || safe.includes('\r')) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function getParticipantName(trip: Trip, participantId: string): string {
  if (participantId === 'kitty') return 'Спільна каса';
  const p = trip.participants.find((pp: Participant) => pp.id === participantId);
  return p?.name ?? participantId;
}

export function exportExpensesToCsv(trip: Trip): string {
  const rows: string[] = [];

  // Header
  rows.push(CSV_HEADERS.map(escapeCsvField).join(','));

  // Sort expenses by date, newest first
  const sorted = [...trip.expenses].sort(
    (a: Expense, b: Expense) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  for (const exp of sorted) {
    const rate = exp.exchangeRateToBase > 0 ? exp.exchangeRateToBase : 1;
    const baseAmount = exp.amount * rate;
    const row = [
      exp.date,
      exp.title,
      CATEGORY_LABELS[exp.category] || exp.category,
      exp.amount.toFixed(2),
      exp.currency,
      rate.toFixed(4),
      baseAmount.toFixed(2),
      getParticipantName(trip, exp.paidById),
      SPLIT_TYPE_LABELS[exp.splitType] || exp.splitType,
      exp.notes || '',
    ];
    rows.push(row.map(String).map(escapeCsvField).join(','));
  }

  // Summary footer
  rows.push('');
  const totalBase = sorted.reduce(
    (sum: number, e: Expense) => sum + e.amount * (e.exchangeRateToBase > 0 ? e.exchangeRateToBase : 1),
    0
  );
  rows.push(`Всього витрат (${trip.baseCurrency}):,${totalBase.toFixed(2)}`);
  rows.push(`Кількість чеків:,${sorted.length}`);
  rows.push(`Подорож:,${escapeCsvField(trip.name)}`);
  rows.push(`Напрямок:,${escapeCsvField(trip.destination)}`);

  return rows.join('\n');
}

// ─── JSON Export ──────────────────────────────────────────────────────────────

export interface TripBackup {
  version: 2;
  exportedAt: string;
  appName: 'TripSplit';
  trip: Trip;
}

export function exportTripToJson(trip: Trip): TripBackup {
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    appName: 'TripSplit',
    trip: { ...trip },
  };
}

export function serializeTripBackup(backup: TripBackup): string {
  return JSON.stringify(backup, null, 2);
}

// ─── JSON Import & Validation ─────────────────────────────────────────────────

export interface ImportResult {
  success: boolean;
  trip?: Trip;
  errors: string[];
  warnings: string[];
}

const VALID_CURRENCIES: CurrencyCode[] = ['UAH', 'EUR', 'USD', 'PLN', 'GBP'];

const VALID_CATEGORIES: ExpenseCategory[] = [
  'accommodation',
  'food_drinks',
  'transport',
  'entertainment',
  'shopping',
  'services',
  'other',
];

const VALID_PACKING_CATEGORIES: PackingCategory[] = [
  'documents',
  'clothing',
  'gear',
  'first_aid',
  'food',
  'electronics',
  'other',
];

const VALID_VAULT_CATEGORIES: VaultCategory[] = [
  'lodging',
  'transport',
  'access',
  'activity',
  'links',
  'emergency',
];

const VALID_SPLIT_TYPES: SplitType[] = ['equal', 'exact', 'percentage', 'shares'];

function isNonEmptyString(val: unknown): val is string {
  return typeof val === 'string' && val.trim().length > 0;
}

function clampString(val: unknown, maxLen = 300): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, maxLen) : undefined;
}

function isValidDate(val: unknown): boolean {
  if (typeof val !== 'string') return false;
  return !isNaN(Date.parse(val));
}

function isFiniteNonNeg(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0;
}

function validateParticipant(p: unknown, index: number): string[] {
  const errors: string[] = [];
  if (typeof p !== 'object' || p === null) {
    errors.push(`Учасник #${index + 1}: неправильний формат`);
    return errors;
  }
  const obj = p as Record<string, unknown>;
  if (!isNonEmptyString(obj.id)) errors.push(`Учасник #${index + 1}: відсутнє поле id`);
  if (!isNonEmptyString(obj.name)) errors.push(`Учасник #${index + 1}: відсутнє ім'я`);
  return errors;
}

function validateExpense(e: unknown, index: number, participantIds: Set<string>): string[] {
  const errors: string[] = [];
  if (typeof e !== 'object' || e === null) {
    errors.push(`Витрата #${index + 1}: неправильний формат`);
    return errors;
  }
  const obj = e as Record<string, unknown>;
  if (!isNonEmptyString(obj.id)) errors.push(`Витрата #${index + 1}: відсутнє поле id`);
  if (!isNonEmptyString(obj.title)) errors.push(`Витрата #${index + 1}: відсутня назва`);
  if (!isFiniteNonNeg(obj.amount)) {
    errors.push(`Витрата #${index + 1}: некоректна сума`);
  }
  if (!VALID_CURRENCIES.includes(obj.currency as CurrencyCode)) {
    errors.push(`Витрата #${index + 1}: невідома валюта "${String(obj.currency)}"`);
  }
  if (!VALID_CATEGORIES.includes(obj.category as ExpenseCategory)) {
    errors.push(`Витрата #${index + 1}: невідома категорія "${String(obj.category)}"`);
  }
  if (!VALID_SPLIT_TYPES.includes(obj.splitType as SplitType)) {
    errors.push(`Витрата #${index + 1}: невідомий тип розподілу "${String(obj.splitType)}"`);
  }
  if (
    typeof obj.paidById === 'string' &&
    obj.paidById !== 'kitty' &&
    !participantIds.has(obj.paidById)
  ) {
    errors.push(
      `Витрата #${index + 1}: платник "${obj.paidById}" не знайдений серед учасників`
    );
  }
  return errors;
}

function sanitizeItinerary(rawList: unknown, tripId: string): ItineraryItem[] {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .slice(0, MAX_ARRAY_ITEMS)
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null && isNonEmptyString((item as Record<string, unknown>).title))
    .map((obj, idx) => {
      const rawLat = typeof obj.lat === 'number' && Number.isFinite(obj.lat) && obj.lat >= -90 && obj.lat <= 90 ? obj.lat : undefined;
      const rawLng = typeof obj.lng === 'number' && Number.isFinite(obj.lng) && obj.lng >= -180 && obj.lng <= 180 ? obj.lng : undefined;
      const hasValidCoords = rawLat !== undefined && rawLng !== undefined;
      const status = obj.status === 'visited' || obj.status === 'skipped' ? obj.status : 'planned';
      return {
        id: clampString(obj.id, 80) || `it-imp-${idx + 1}`,
        tripId,
        dayNumber: typeof obj.dayNumber === 'number' && Number.isFinite(obj.dayNumber) && obj.dayNumber >= 1 ? Math.min(365, Math.floor(obj.dayNumber)) : 1,
        time: clampString(obj.time, 20),
        title: clampString(obj.title, 200) || 'Активність',
        location: clampString(obj.location, 200),
        lat: hasValidCoords ? rawLat : undefined,
        lng: hasValidCoords ? rawLng : undefined,
        notes: clampString(obj.notes, 1000),
        status,
        costEstimate: isFiniteNonNeg(obj.costEstimate) ? obj.costEstimate : undefined,
      };
    });
}

function sanitizePackingList(rawList: unknown, tripId: string, participantIds: Set<string>): PackingItem[] {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .slice(0, MAX_ARRAY_ITEMS)
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null && isNonEmptyString((item as Record<string, unknown>).title))
    .map((obj, idx) => {
      const cat = VALID_PACKING_CATEGORIES.includes(obj.category as PackingCategory) ? (obj.category as PackingCategory) : 'other';
      const assigned = typeof obj.assignedToParticipantId === 'string' && participantIds.has(obj.assignedToParticipantId)
        ? obj.assignedToParticipantId
        : undefined;
      return {
        id: clampString(obj.id, 80) || `pk-imp-${idx + 1}`,
        tripId,
        title: clampString(obj.title, 200) || 'Річ',
        category: cat,
        isGroupItem: Boolean(obj.isGroupItem),
        assignedToParticipantId: assigned,
        isPacked: Boolean(obj.isPacked),
      };
    });
}

function sanitizeVaultItems(rawList: unknown, tripId: string, now: string): VaultItem[] {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .slice(0, MAX_ARRAY_ITEMS)
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null && isNonEmptyString((item as Record<string, unknown>).title))
    .map((obj, idx) => {
      const cat = VALID_VAULT_CATEGORIES.includes(obj.category as VaultCategory) ? (obj.category as VaultCategory) : 'links';
      return {
        id: clampString(obj.id, 80) || `vault-imp-${idx + 1}`,
        tripId,
        title: clampString(obj.title, 200) || 'Документ',
        category: cat,
        provider: clampString(obj.provider, 120),
        confirmationNumber: clampString(obj.confirmationNumber, 120),
        accessCode: clampString(obj.accessCode, 120),
        wifiNetwork: clampString(obj.wifiNetwork, 120),
        wifiPassword: clampString(obj.wifiPassword, 120),
        checkInTime: clampString(obj.checkInTime, 80),
        checkOutTime: clampString(obj.checkOutTime, 80),
        seatDetails: clampString(obj.seatDetails, 160),
        address: clampString(obj.address, 300),
        url: sanitizeExternalUrl(typeof obj.url === 'string' ? obj.url : undefined) ?? undefined,
        contactPhone: clampString(obj.contactPhone, 40),
        notes: clampString(obj.notes, 1000),
        isPinned: Boolean(obj.isPinned),
        createdAt: isValidDate(obj.createdAt) ? String(obj.createdAt) : now,
        updatedAt: isValidDate(obj.updatedAt) ? String(obj.updatedAt) : now,
      };
    });
}

function sanitizeSettlements(rawList: unknown, tripId: string, participantIds: Set<string>, baseCurrency: CurrencyCode): SettlementPayment[] {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .slice(0, MAX_ARRAY_ITEMS)
    .filter((item): item is Record<string, unknown> => {
      if (typeof item !== 'object' || item === null) return false;
      const o = item as Record<string, unknown>;
      return (
        typeof o.fromParticipantId === 'string' &&
        participantIds.has(o.fromParticipantId) &&
        typeof o.toParticipantId === 'string' &&
        participantIds.has(o.toParticipantId) &&
        isFiniteNonNeg(o.amount)
      );
    })
    .map((obj, idx) => ({
      id: clampString(obj.id, 80) || `settle-imp-${idx + 1}`,
      tripId,
      fromParticipantId: String(obj.fromParticipantId),
      toParticipantId: String(obj.toParticipantId),
      amount: Number(obj.amount),
      currency: VALID_CURRENCIES.includes(obj.currency as CurrencyCode) ? (obj.currency as CurrencyCode) : baseCurrency,
      date: isValidDate(obj.date) ? String(obj.date) : new Date().toISOString().split('T')[0],
      notes: clampString(obj.notes, 300),
    }));
}

export function importTripFromJson(raw: string): ImportResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (typeof raw !== 'string' || raw.length > MAX_IMPORT_BYTES) {
    return {
      success: false,
      errors: ['Файл перевищує максимально допустимий розмір (2 МБ).'],
      warnings: [],
    };
  }

  // 1. Parse JSON
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { success: false, errors: ['Не вдалося розібрати JSON. Перевірте формат файлу.'], warnings: [] };
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return { success: false, errors: ['Файл не містить валідного JSON-об\'єкта.'], warnings: [] };
  }

  const data = parsed as Record<string, unknown>;

  // 2. Detect format: TripBackup wrapper or raw Trip
  let tripData: Record<string, unknown>;
  if (data.appName === 'TripSplit' && typeof data.trip === 'object' && data.trip !== null) {
    tripData = data.trip as Record<string, unknown>;
    if (data.version !== 2) {
      warnings.push(`Версія бекапу ${String(data.version)} — очікувалась 2. Спробуємо імпортувати.`);
    }
  } else if (isNonEmptyString(data.id) && Array.isArray(data.participants)) {
    tripData = data;
    warnings.push('Файл не має обгортки TripSplit Backup — імпортуємо як сирий Trip.');
  } else {
    return {
      success: false,
      errors: ['Файл не є бекапом TripSplit і не містить валідної подорожі.'],
      warnings: [],
    };
  }

  // 3. Validate required top-level fields
  if (!isNonEmptyString(tripData.id)) errors.push('Відсутнє поле trip.id');
  if (!isNonEmptyString(tripData.name)) errors.push('Відсутнє ім\'я подорожі (trip.name)');
  if (!isNonEmptyString(tripData.destination)) errors.push('Відсутній напрямок (trip.destination)');
  if (!VALID_CURRENCIES.includes(tripData.baseCurrency as CurrencyCode)) {
    errors.push(`Невідома базова валюта "${String(tripData.baseCurrency)}"`);
  }

  // 4. Validate participants
  if (!Array.isArray(tripData.participants) || tripData.participants.length === 0) {
    errors.push('Список учасників порожній або відсутній.');
  } else if (tripData.participants.length > 100) {
    errors.push('Занадто багато учасників (ліміт — 100).');
  } else {
    (tripData.participants as unknown[]).forEach((p: unknown, i: number) => {
      errors.push(...validateParticipant(p, i));
    });
  }

  if (errors.length > 0) {
    return { success: false, errors, warnings };
  }

  const participantIds = new Set(
    (tripData.participants as Array<{ id: string }>).map((p) => p.id)
  );

  // 5. Validate expenses
  if (Array.isArray(tripData.expenses)) {
    if (tripData.expenses.length > MAX_ARRAY_ITEMS) {
      errors.push(`Забагато витрат у файлі (ліміт — ${MAX_ARRAY_ITEMS}).`);
    } else {
      (tripData.expenses as unknown[]).forEach((e: unknown, i: number) => {
        errors.push(...validateExpense(e, i, participantIds));
      });
    }
  }

  if (errors.length > 0) {
    return { success: false, errors, warnings };
  }

  // 6. Build sanitized Trip with consistent ID across all child records
  const now = new Date().toISOString();
  const newTripId = `imported-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const baseCurrency = tripData.baseCurrency as CurrencyCode;

  const sanitizedBudget: TripBudget | undefined =
    typeof tripData.budget === 'object' &&
    tripData.budget !== null &&
    isFiniteNonNeg((tripData.budget as Record<string, unknown>).totalBudget)
      ? {
          totalBudget: Number((tripData.budget as Record<string, unknown>).totalBudget),
          dailyBudgetLimit: isFiniteNonNeg((tripData.budget as Record<string, unknown>).dailyBudgetLimit)
            ? Number((tripData.budget as Record<string, unknown>).dailyBudgetLimit)
            : undefined,
          categoryBudgets: (tripData.budget as TripBudget).categoryBudgets,
        }
      : undefined;

  const sanitizedKitty: GroupKitty | undefined =
    typeof tripData.groupKitty === 'object' && tripData.groupKitty !== null
      ? {
          isEnabled: Boolean((tripData.groupKitty as GroupKitty).isEnabled),
          contributions: Array.isArray((tripData.groupKitty as GroupKitty).contributions)
            ? (tripData.groupKitty as GroupKitty).contributions
                .slice(0, MAX_ARRAY_ITEMS)
                .filter((c) => c && isFiniteNonNeg(c.amountPerPerson))
            : [],
        }
      : undefined;

  const trip: Trip = {
    id: newTripId,
    name: clampString(tripData.name, 160) || 'Імпортована подорож',
    destination: clampString(tripData.destination, 160) || 'Україна',
    description: clampString(tripData.description, 1000),
    baseCurrency,
    startDate: isValidDate(tripData.startDate) ? String(tripData.startDate) : undefined,
    endDate: isValidDate(tripData.endDate) ? String(tripData.endDate) : undefined,
    participants: (tripData.participants as Participant[]).map((p) => ({
      id: p.id,
      name: clampString(p.name, 80) || 'Учасник',
      email: clampString(p.email, 160),
      avatarColor: typeof p.avatarColor === 'string' && /^#[0-9a-f]{3,8}$/i.test(p.avatarColor) ? p.avatarColor : '#6366f1',
      cardNumber: clampString(p.cardNumber, 32),
      bankName: clampString(p.bankName, 80),
      paymentLink: sanitizeExternalUrl(p.paymentLink) ?? undefined,
      iban: clampString(p.iban, 40),
    })),
    expenses: Array.isArray(tripData.expenses)
      ? (tripData.expenses as Expense[]).map((e) => ({
          ...e,
          tripId: newTripId,
          title: clampString(e.title, 200) || 'Витрата',
          notes: clampString(e.notes, 500),
          exchangeRateToBase:
            typeof e.exchangeRateToBase === 'number' && Number.isFinite(e.exchangeRateToBase) && e.exchangeRateToBase > 0
              ? e.exchangeRateToBase
              : 1,
          splits: Array.isArray(e.splits)
            ? e.splits.filter(
                (s) =>
                  s &&
                  typeof s.participantId === 'string' &&
                  participantIds.has(s.participantId) &&
                  isFiniteNonNeg(s.amount)
              )
            : [],
        }))
      : [],
    settlements: sanitizeSettlements(tripData.settlements, newTripId, participantIds, baseCurrency),
    itinerary: sanitizeItinerary(tripData.itinerary, newTripId),
    packingList: sanitizePackingList(tripData.packingList, newTripId, participantIds),
    vaultItems: sanitizeVaultItems(tripData.vaultItems, newTripId, now),
    groupKitty: sanitizedKitty,
    customExchangeRates:
      typeof tripData.customExchangeRates === 'object' && tripData.customExchangeRates !== null
        ? (Object.fromEntries(
            Object.entries(tripData.customExchangeRates as Record<string, unknown>).filter(
              ([code, rate]) =>
                VALID_CURRENCIES.includes(code as CurrencyCode) &&
                typeof rate === 'number' &&
                Number.isFinite(rate) &&
                rate > 0
            )
          ) as Trip['customExchangeRates'])
        : undefined,
    budget: sanitizedBudget,
    createdAt: isValidDate(tripData.createdAt) ? String(tripData.createdAt) : now,
    updatedAt: now,
  };

  return { success: true, trip, errors: [], warnings };
}

// ─── File Download Helper ────────────────────────────────────────────────────

export function downloadFile(content: string, filename: string, mimeType: string): void {
  const payload = mimeType.includes('csv') ? `\uFEFF${content}` : content;
  const blob = new Blob([payload], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function sanitizeFilename(name: string): string {
  return (
    name
      .replace(/[^a-zA-Zа-яА-ЯіІїЇєЄґҐ0-9_\- ]/g, '')
      .replace(/\s+/g, '_')
      .slice(0, 64) || 'tripsplit'
  );
}
