import { describe, it, expect } from 'vitest';
import {
  cleanCardNumber,
  formatCardNumber,
  maskCardNumber,
  isValidCardNumber,
  getBankConfig,
} from '../calculator/paymentHelper';

describe('Payment Helper', () => {
  it('cleanCardNumber strips spaces and non-digits', () => {
    expect(cleanCardNumber('4441 1144 8920 3110')).toBe('4441114489203110');
    expect(cleanCardNumber('4441-1144-8920-3110 extra')).toBe('4441114489203110');
    expect(cleanCardNumber('12345678901234567890')).toBe('1234567890123456'); // capped at 16
  });

  it('formatCardNumber groups into blocks of 4 digits', () => {
    expect(formatCardNumber('4441114489203110')).toBe('4441 1144 8920 3110');
    expect(formatCardNumber('44411144')).toBe('4441 1144');
    expect(formatCardNumber('4441')).toBe('4441');
  });

  it('maskCardNumber produces readable last 4 digits', () => {
    expect(maskCardNumber('4441 1144 8920 3110')).toBe('•••• 3110');
    expect(maskCardNumber('12')).toBe('12');
  });

  it('isValidCardNumber checks for exactly 16 digits', () => {
    expect(isValidCardNumber('4441 1144 8920 3110')).toBe(true);
    expect(isValidCardNumber('4441114489203110')).toBe(true);
    expect(isValidCardNumber('4441 1144')).toBe(false);
    expect(isValidCardNumber('')).toBe(false);
  });

  it('getBankConfig returns configuration for known and unknown banks', () => {
    const mono = getBankConfig('Monobank');
    expect(mono.name).toBe('Monobank');

    const privat = getBankConfig('ПриватБанк');
    expect(privat.name).toBe('ПриватБанк');

    const custom = getBankConfig('OTP Bank');
    expect(custom.name).toBe('OTP Bank');

    const fallback = getBankConfig();
    expect(fallback.name).toBe('Картка');
  });
});

