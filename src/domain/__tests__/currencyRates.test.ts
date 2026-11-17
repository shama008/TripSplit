import { describe, it, expect } from 'vitest';
import {
  getDefaultRateToBase,
  getTripExchangeRate,
  convertAmount,
  formatCurrencyAmount,
  getCurrencySymbol,
} from '../currencyRates';

describe('currencyRates engine', () => {
  it('returns 1 for same currency to same base currency', () => {
    expect(getDefaultRateToBase('UAH', 'UAH')).toBe(1);
    expect(getDefaultRateToBase('EUR', 'EUR')).toBe(1);
    expect(getDefaultRateToBase('USD', 'USD')).toBe(1);
  });

  it('calculates sensible market defaults to UAH base', () => {
    const usdToUah = getDefaultRateToBase('USD', 'UAH');
    const eurToUah = getDefaultRateToBase('EUR', 'UAH');
    const plnToUah = getDefaultRateToBase('PLN', 'UAH');

    expect(usdToUah).toBe(41.5);
    expect(eurToUah).toBeGreaterThan(44);
    expect(eurToUah).toBeLessThan(46);
    expect(plnToUah).toBeGreaterThan(9.5);
    expect(plnToUah).toBeLessThan(11.5);
  });

  it('calculates cross-rates for non-UAH base (e.g. EUR base)', () => {
    const plnToEur = getDefaultRateToBase('PLN', 'EUR');
    expect(plnToEur).toBeGreaterThan(0.2);
    expect(plnToEur).toBeLessThan(0.25);
  });

  it('prefers customExchangeRates on trip when available', () => {
    const mockTrip = {
      baseCurrency: 'UAH' as const,
      customExchangeRates: {
        EUR: 45.2,
        USD: 42.0,
      },
    };

    expect(getTripExchangeRate(mockTrip, 'EUR')).toBe(45.2);
    expect(getTripExchangeRate(mockTrip, 'USD')).toBe(42.0);
    // PLN not customized, falls back to default
    expect(getTripExchangeRate(mockTrip, 'PLN')).toBe(getDefaultRateToBase('PLN', 'UAH'));
    // Base currency is always 1
    expect(getTripExchangeRate(mockTrip, 'UAH')).toBe(1);
  });

  it('formats currency amount with symbol correctly', () => {
    const formatted = formatCurrencyAmount(1250.5, 'UAH');
    expect(formatted).toContain('₴');
    expect(formatted).toContain('1');
  });

  it('converts amounts using custom rates', () => {
    const converted = convertAmount(100, 'EUR', 'UAH', { EUR: 45 }, 'UAH');
    expect(converted).toBe(4500);
  });

  it('converts cross-currency pairs accurately using a unified baseCurrency', () => {
    // 100 EUR -> USD when baseCurrency is UAH and rates are 1 EUR = 45 UAH, 1 USD = 40 UAH -> 4500 / 40 = 112.5 USD
    const converted = convertAmount(100, 'EUR', 'USD', { EUR: 45, USD: 40 }, 'UAH');
    expect(converted).toBe(112.5);
  });

  it('returns correct short symbols for supported currencies', () => {
    expect(getCurrencySymbol('UAH')).toBe('₴');
    expect(getCurrencySymbol('EUR')).toBe('€');
    expect(getCurrencySymbol('USD')).toBe('$');
    expect(getCurrencySymbol('PLN')).toBe('zł');
    expect(getCurrencySymbol('GBP')).toBe('£');
  });
});
