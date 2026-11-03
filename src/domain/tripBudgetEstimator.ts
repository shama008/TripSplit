/**
 * Smart Travel Budget Estimator
 *
 * Automatically estimates a realistic, itemized travel budget:
 * - 🏨 Проживання (Accommodation)
 * - 🚆 Добирання / Транспорт (Transport)
 * - 🍕 Харчування (Food & Drinks)
 * - 🎟️ Розваги та екскурсії (Entertainment)
 * + Можливість додавати власні статті витрат.
 *
 * Calculates totals, per-person costs, and daily limits in any supported currency.
 */

import { CurrencyCode, ExpenseCategory } from './types';
import { getDefaultRateToBase } from './currencyRates';

export type BudgetComfortLevel = 'economy' | 'standard' | 'comfort';

export interface CustomExpenseItem {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
}

export interface EstimatedBudgetBreakdown {
  accommodation: number;
  transport: number;
  food_drinks: number;
  entertainment: number;
  customExpenses: CustomExpenseItem[];
  customTotal: number;
  total: number;
  perPerson: number;
  perPersonPerDay: number;
  dailyTotal: number;
}

// Daily baseline rates per person in UAH
const DAILY_RATES_UAH: Record<
  BudgetComfortLevel,
  {
    accommodation: number;
    transport: number;
    food_drinks: number;
    entertainment: number;
  }
> = {
  economy: {
    accommodation: 550,
    transport: 250,
    food_drinks: 450,
    entertainment: 200,
  },
  standard: {
    accommodation: 1100,
    transport: 450,
    food_drinks: 800,
    entertainment: 450,
  },
  comfort: {
    accommodation: 2200,
    transport: 900,
    food_drinks: 1500,
    entertainment: 900,
  },
};

export interface EstimateOptions {
  durationDays: number;
  partySize: number;
  currency: CurrencyCode;
  comfortLevel?: BudgetComfortLevel;
  destination?: string;
  customExpenses?: CustomExpenseItem[];
  // Direct overrides if user modified an input
  manualOverrides?: Partial<Record<'accommodation' | 'transport' | 'food_drinks' | 'entertainment', number>>;
}

/**
 * Calculates a complete itemized budget estimation
 */
export function estimateTripBudget(options: EstimateOptions): EstimatedBudgetBreakdown {
  const days = Math.max(1, options.durationDays || 3);
  const people = Math.max(1, options.partySize || 2);
  const currency = options.currency || 'UAH';
  const comfort = options.comfortLevel || 'standard';

  // Multiplier to convert baseline UAH to target currency
  const rateFromUah = currency === 'UAH' ? 1 : getDefaultRateToBase('UAH', currency);

  // Check if destination is abroad (EUR/USD default pricing multiplier)
  const isAbroad = currency !== 'UAH' || /євро|польщ|краків|рим|париж|праг|варшав|віден|берлін|штат|сша|лондон|барселон/i.test(options.destination || '');
  const abroadMultiplier = isAbroad && currency === 'UAH' ? 1.6 : 1.0;

  const baseRates = DAILY_RATES_UAH[comfort];

  const roundNicely = (val: number): number => {
    if (currency === 'UAH') {
      return Math.round(val / 50) * 50; // round to nearest 50 ₴
    }
    if (currency === 'PLN') {
      return Math.round(val / 10) * 10;
    }
    // EUR / USD / GBP
    return Math.max(10, Math.round(val / 5) * 5);
  };

  // Accommodation is usually (days - 1) nights, minimum 1
  const nights = Math.max(1, days > 1 ? days - 1 : 1);

  // Calculate each core category
  const rawAccommodation = baseRates.accommodation * nights * people * rateFromUah * abroadMultiplier;
  const rawTransport = baseRates.transport * days * people * rateFromUah * abroadMultiplier;
  const rawFood = baseRates.food_drinks * days * people * rateFromUah * abroadMultiplier;
  const rawEntertainment = baseRates.entertainment * days * people * rateFromUah * abroadMultiplier;

  // Apply manual user overrides if present, otherwise use auto-calculated
  const accommodation = options.manualOverrides?.accommodation !== undefined
    ? Math.max(0, options.manualOverrides.accommodation)
    : roundNicely(rawAccommodation);

  const transport = options.manualOverrides?.transport !== undefined
    ? Math.max(0, options.manualOverrides.transport)
    : roundNicely(rawTransport);

  const food_drinks = options.manualOverrides?.food_drinks !== undefined
    ? Math.max(0, options.manualOverrides.food_drinks)
    : roundNicely(rawFood);

  const entertainment = options.manualOverrides?.entertainment !== undefined
    ? Math.max(0, options.manualOverrides.entertainment)
    : roundNicely(rawEntertainment);

  // Custom expenses sum
  const customExpenses = options.customExpenses || [];
  const customTotal = customExpenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

  const total = accommodation + transport + food_drinks + entertainment + customTotal;
  const perPerson = Math.round(total / people);
  const perPersonPerDay = Math.round(perPerson / days);
  const dailyTotal = Math.round(total / days);

  return {
    accommodation,
    transport,
    food_drinks,
    entertainment,
    customExpenses,
    customTotal,
    total,
    perPerson,
    perPersonPerDay,
    dailyTotal,
  };
}

