export type CurrencyCode = 'USD' | 'EUR' | 'UAH' | 'PLN' | 'GBP';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  name: string;
  rateToBase: number; // multiplier to base currency
}

export interface Participant {
  id: string;
  userId?: string; // Optional linked Supabase profile ID
  name: string;
  email?: string;
  avatarColor: string;
  cardNumber?: string;
  bankName?: string;
  paymentLink?: string;
  iban?: string;
}

export type ExpenseCategory =
  | 'accommodation'
  | 'food_drinks'
  | 'transport'
  | 'entertainment'
  | 'shopping'
  | 'services'
  | 'other';

export type SplitType = 'equal' | 'exact' | 'percentage' | 'shares';

export interface SplitAllocation {
  participantId: string;
  amount: number;          // Allocated amount in the expense currency
  specifiedValue?: number; // Raw entered value (percentage %, share weight, or exact amount)
}

export interface Expense {
  id: string;
  tripId: string;
  title: string;
  category: ExpenseCategory;
  amount: number;              // Total expense amount in expense currency
  currency: CurrencyCode;
  exchangeRateToBase: number;  // Multiplier: amountInBase = amount * exchangeRateToBase
  paidById: string;            // ID of participant who paid
  splitType: SplitType;
  splits: SplitAllocation[];
  date: string;                // ISO string YYYY-MM-DD
  notes?: string;
  createdAt: string;
}

export interface SettlementPayment {
  id: string;
  tripId: string;
  fromParticipantId: string;
  toParticipantId: string;
  amount: number;              // Amount in trip base currency
  currency: CurrencyCode;
  date: string;
  notes?: string;
}

export interface ItineraryItem {
  id: string;
  tripId: string;
  dayNumber: number;           // e.g. Day 1, Day 2
  time?: string;               // e.g. "09:00"
  title: string;
  location?: string;
  lat?: number;                // Geographic latitude
  lng?: number;                // Geographic longitude
  notes?: string;
  status: 'planned' | 'visited' | 'skipped';
  costEstimate?: number;
}

export type PackingCategory =
  | 'documents'
  | 'clothing'
  | 'gear'
  | 'first_aid'
  | 'food'
  | 'electronics'
  | 'other';

export interface PackingItem {
  id: string;
  tripId: string;
  title: string;
  category: PackingCategory;
  isGroupItem: boolean;        // true = shared group gear, false = personal item
  assignedToParticipantId?: string; // Who is responsible for bringing it
  isPacked: boolean;
}

export const KITTY_PAYER_ID = 'kitty';

export interface KittyContribution {
  id: string;
  date: string;
  amountPerPerson: number;     // Amount collected from each participant in base currency
  notes?: string;
}

export interface GroupKitty {
  isEnabled: boolean;
  contributions: KittyContribution[];
}

export interface TripBudget {
  totalBudget: number; // Total planned budget in trip's baseCurrency
  dailyBudgetLimit?: number; // Optional custom daily spending cap
  categoryBudgets?: Partial<Record<ExpenseCategory, number>>; // Optional caps by category
}

export type VaultCategory =
  | 'lodging'     // Житло / Апартаменти / Готель
  | 'transport'   // Квитки на потяг, літак, автобус
  | 'access'      // Wi-Fi, домофони, кейбокси, коди дверей
  | 'activity'    // Екскурсії, музеї, скіпаси, оренда
  | 'links'       // Корисні посилання, Spotify плейлист
  | 'emergency';  // Страховий поліс, екстрені контакти

export interface VaultItem {
  id: string;
  tripId: string;
  title: string;
  category: VaultCategory;
  provider?: string;          // e.g. "Booking.com", "Airbnb", "Укрзалізниця", "WizzAir"
  confirmationNumber?: string;// Номер броні або квитка
  accessCode?: string;        // Код домофона, PIN або кейбокс
  wifiNetwork?: string;       // Назва Wi-Fi
  wifiPassword?: string;      // Пароль Wi-Fi
  checkInTime?: string;       // "14:00" або "14.07 14:00"
  checkOutTime?: string;      // "11:00" або "18.07 11:00"
  seatDetails?: string;       // "Вагон 3, місця 15-18"
  address?: string;           // Адреса житла
  url?: string;               // Лінк на сайт або бронювання
  contactPhone?: string;      // Телефон господаря або підтримки
  notes?: string;             // Додаткові нотатки
  isPinned?: boolean;         // Закріплено вгорі
  createdAt: string;
  updatedAt: string;
}

export interface Trip {
  id: string;
  name: string;
  destination: string;
  description?: string;
  baseCurrency: CurrencyCode;
  customExchangeRates?: Partial<Record<CurrencyCode, number>>; // Multiplier: 1 unit of foreign currency = X units of baseCurrency
  budget?: TripBudget;
  startDate?: string;
  endDate?: string;
  participants: Participant[];
  expenses: Expense[];
  settlements: SettlementPayment[];
  itinerary: ItineraryItem[];
  packingList: PackingItem[];
  groupKitty?: GroupKitty;
  vaultItems?: VaultItem[];
  createdAt: string;
  updatedAt: string;
}

/**
 * Result of debt minimization algorithm
 */
export interface SimplifiedDebt {
  fromParticipantId: string;
  toParticipantId: string;
  amount: number; // in base currency
}

/**
 * Net summary for an individual participant
 */
export interface ParticipantSummary {
  participantId: string;
  totalPaid: number;      // in base currency
  totalOwed: number;      // in base currency
  netBalance: number;     // totalPaid - totalOwed (positive: is owed money; negative: owes money)
}
