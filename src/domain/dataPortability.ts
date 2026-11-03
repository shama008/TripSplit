/**
 * Data Portability Engine — CSV/JSON export and JSON import with validation.
 *
 * Provides:
 * - CSV export of the expenses table
 * - JSON full trip backup export
 * - JSON import with schema validation
 */

import {
  Trip,
  Expense,
  ExpenseCategory,
  SplitType,
  CurrencyCode,
  Participant,
} from './types';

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

function escapeCsvField(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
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
    const baseAmount = exp.amount * exp.exchangeRateToBase;
    const row = [
      exp.date,
      exp.title,
      CATEGORY_LABELS[exp.category] || exp.category,
      exp.amount.toFixed(2),
      exp.currency,
      exp.exchangeRateToBase.toFixed(4),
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
    (sum: number, e: Expense) => sum + e.amount * e.exchangeRateToBase,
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

const VALID_SPLIT_TYPES: SplitType[] = ['equal', 'exact', 'percentage', 'shares'];

function isNonEmptyString(val: unknown): val is string {
  return typeof val === 'string' && val.trim().length > 0;
}

function isValidDate(val: unknown): boolean {
  if (typeof val !== 'string') return false;
  return !isNaN(Date.parse(val));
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
  if (typeof obj.amount !== 'number' || obj.amount < 0)
    errors.push(`Витрата #${index + 1}: некоректна сума`);
  if (!VALID_CURRENCIES.includes(obj.currency as CurrencyCode))
    errors.push(`Витрата #${index + 1}: невідома валюта "${String(obj.currency)}"`);
  if (!VALID_CATEGORIES.includes(obj.category as ExpenseCategory))
    errors.push(`Витрата #${index + 1}: невідома категорія "${String(obj.category)}"`);
  if (!VALID_SPLIT_TYPES.includes(obj.splitType as SplitType))
    errors.push(`Витрата #${index + 1}: невідомий тип розподілу "${String(obj.splitType)}"`);
  if (
    typeof obj.paidById === 'string' &&
    obj.paidById !== 'kitty' &&
    !participantIds.has(obj.paidById)
  )
    errors.push(
      `Витрата #${index + 1}: платник "${obj.paidById}" не знайдений серед учасників`
    );
  return errors;
}

export function importTripFromJson(raw: string): ImportResult {
  const errors: string[] = [];
  const warnings: string[] = [];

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
    // Raw Trip object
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
  if (!VALID_CURRENCIES.includes(tripData.baseCurrency as CurrencyCode))
    errors.push(`Невідома базова валюта "${String(tripData.baseCurrency)}"`);

  // 4. Validate participants
  if (!Array.isArray(tripData.participants) || tripData.participants.length === 0) {
    errors.push('Список учасників порожній або відсутній.');
  } else {
    (tripData.participants as unknown[]).forEach((p: unknown, i: number) => {
      errors.push(...validateParticipant(p, i));
    });
  }

  // Early bail if critical errors
  if (errors.length > 0) {
    return { success: false, errors, warnings };
  }

  const participantIds = new Set(
    (tripData.participants as Array<{ id: string }>).map((p) => p.id)
  );

  // 5. Validate expenses
  if (Array.isArray(tripData.expenses)) {
    (tripData.expenses as unknown[]).forEach((e: unknown, i: number) => {
      errors.push(...validateExpense(e, i, participantIds));
    });
  }

  if (errors.length > 0) {
    return { success: false, errors, warnings };
  }

  // 6. Build sanitized Trip
  const now = new Date().toISOString();
  const trip: Trip = {
    id: `imported-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: String(tripData.name),
    destination: String(tripData.destination),
    description: typeof tripData.description === 'string' ? tripData.description : undefined,
    baseCurrency: tripData.baseCurrency as CurrencyCode,
    startDate: isValidDate(tripData.startDate) ? String(tripData.startDate) : undefined,
    endDate: isValidDate(tripData.endDate) ? String(tripData.endDate) : undefined,
    participants: (tripData.participants as Participant[]).map((p) => ({
      id: p.id,
      name: p.name,
      email: p.email,
      avatarColor: p.avatarColor || '#6366f1',
      cardNumber: p.cardNumber,
      bankName: p.bankName,
      paymentLink: p.paymentLink,
      iban: p.iban,
    })),
    expenses: Array.isArray(tripData.expenses)
      ? (tripData.expenses as Expense[]).map((e) => ({
          ...e,
          tripId: `imported-${Date.now()}`,
        }))
      : [],
    settlements: Array.isArray(tripData.settlements)
      ? (tripData.settlements as Trip['settlements'])
      : [],
    itinerary: Array.isArray(tripData.itinerary)
      ? (tripData.itinerary as Trip['itinerary'])
      : [],
    packingList: Array.isArray(tripData.packingList)
      ? (tripData.packingList as Trip['packingList'])
      : [],
    vaultItems: Array.isArray(tripData.vaultItems)
      ? (tripData.vaultItems as Trip['vaultItems'])
      : [],
    groupKitty: typeof tripData.groupKitty === 'object' && tripData.groupKitty !== null
      ? (tripData.groupKitty as Trip['groupKitty'])
      : undefined,
    customExchangeRates: typeof tripData.customExchangeRates === 'object' && tripData.customExchangeRates !== null
      ? (tripData.customExchangeRates as Trip['customExchangeRates'])
      : undefined,
    budget: typeof tripData.budget === 'object' && tripData.budget !== null
      ? (tripData.budget as Trip['budget'])
      : undefined,
    createdAt: isValidDate(tripData.createdAt) ? String(tripData.createdAt) : now,
    updatedAt: now,
  };

  return { success: true, trip, errors: [], warnings };
}

// ─── File Download Helper ────────────────────────────────────────────────────

export function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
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
  return name
    .replace(/[^a-zA-Zа-яА-ЯіІїЇєЄґҐ0-9_\- ]/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 64);
}

