import { CurrencyCode } from './types';

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  name: string;
  flag: string;
}

export const CURRENCY_METAS: Record<CurrencyCode, CurrencyMeta> = {
  UAH: { code: 'UAH', symbol: '₴', name: 'Українська гривня', flag: '🇺🇦' },
  EUR: { code: 'EUR', symbol: '€', name: 'Євро', flag: '🇪🇺' },
  USD: { code: 'USD', symbol: '$', name: 'Долар США', flag: '🇺🇸' },
  PLN: { code: 'PLN', symbol: 'zł', name: 'Польський злотий', flag: '🇵🇱' },
  GBP: { code: 'GBP', symbol: '£', name: 'Британський фунт', flag: '🇬🇧' },
};

export const SUPPORTED_CURRENCIES: CurrencyCode[] = ['UAH', 'EUR', 'USD', 'PLN', 'GBP'];

/**
 * Value of 1 unit of currency in USD (reference anchor)
 */
export const USD_BENCHMARK: Record<CurrencyCode, number> = {
  USD: 1.0,
  EUR: 1.08,
  GBP: 1.28,
  PLN: 0.245,
  UAH: 1 / 41.5, // 1 USD = 41.50 UAH
};

/**
 * Calculates standard cross exchange rate: 1 unit of `from` = X units of `toBase`.
 */
export function getDefaultRateToBase(from: CurrencyCode, toBase: CurrencyCode): number {
  if (from === toBase) return 1;
  const fromInUsd = USD_BENCHMARK[from] || 1;
  const toBaseInUsd = USD_BENCHMARK[toBase] || 1;
  const rawRate = fromInUsd / toBaseInUsd;
  
  // Format for clean display: 4 decimal places if small, 2 if >= 1
  return rawRate >= 1 ? Number(rawRate.toFixed(2)) : Number(rawRate.toFixed(4));
}

/**
 * Returns effective exchange rate for a trip:
 * uses trip.customExchangeRates[from] if specified (> 0),
 * otherwise falls back to getDefaultRateToBase.
 */
export function getTripExchangeRate(trip: { baseCurrency: CurrencyCode; customExchangeRates?: Partial<Record<CurrencyCode, number>> }, from: CurrencyCode): number {
  if (from === trip.baseCurrency) return 1;
  const customRate = trip.customExchangeRates?.[from];
  if (typeof customRate === 'number' && customRate > 0) {
    return customRate;
  }
  return getDefaultRateToBase(from, trip.baseCurrency);
}

/**
 * Повертає короткий символ валюти (₴, €, $, zł, £)
 */
export function getCurrencySymbol(currency: CurrencyCode): string {
  return CURRENCY_METAS[currency]?.symbol || currency;
}

/**
 * Formats a currency amount with symbol
 */
export function formatCurrencyAmount(amount: number, currency: CurrencyCode): string {
  const symbol = getCurrencySymbol(currency);
  const formattedNum = Number(amount.toFixed(2)).toLocaleString('uk-UA');
  return `${formattedNum} ${symbol}`;
}

/**
 * Converts an amount from one currency to another using trip's rates or defaults
 */
export function convertAmount(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  customRates?: Partial<Record<CurrencyCode, number>>,
  baseCurrency?: CurrencyCode
): number {
  if (from === to) return amount;

  // If `to` is the base currency and we have custom rate for `from`
  if (baseCurrency && to === baseCurrency && customRates?.[from] && customRates[from]! > 0) {
    return amount * customRates[from]!;
  }

  // If `from` is the base currency and we have custom rate for `to`
  if (baseCurrency && from === baseCurrency && customRates?.[to] && customRates[to]! > 0) {
    return amount / customRates[to]!;
  }

  // Cross-rate through a unified base currency (either trip.baseCurrency or USD)
  if (baseCurrency) {
    const fromToBase = getTripExchangeRate({ baseCurrency, customExchangeRates: customRates }, from);
    const toToBase = getTripExchangeRate({ baseCurrency, customExchangeRates: customRates }, to);
    if (toToBase > 0) {
      return (amount * fromToBase) / toToBase;
    }
  }

  const fromRateInUsd = getDefaultRateToBase(from, 'USD');
  const toRateInUsd = getDefaultRateToBase(to, 'USD');
  return (amount * fromRateInUsd) / (toRateInUsd > 0 ? toRateInUsd : 1);
}
