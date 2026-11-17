import { describe, it, expect } from 'vitest';
import {
  sanitizeExternalUrl,
  sanitizePhoneHref,
  getSafeHostname,
  isMonobankLink,
  getPaymentLinkLabel,
  isValidUuid,
} from '../sanitize';

describe('sanitize helpers', () => {
  it('allows only http and https external URLs', () => {
    expect(sanitizeExternalUrl('https://send.monobank.ua/jar/abc')).toBe(
      'https://send.monobank.ua/jar/abc'
    );
    expect(sanitizeExternalUrl('http://example.com/booking')).toBe(
      'http://example.com/booking'
    );
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeExternalUrl('JAVASCRIPT:alert(1)')).toBeNull();
    expect(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(sanitizeExternalUrl('vbscript:msgbox(1)')).toBeNull();
    expect(sanitizeExternalUrl('//evil.com/phish')).toBeNull();
    expect(sanitizeExternalUrl('')).toBeNull();
    expect(sanitizeExternalUrl(null)).toBeNull();
  });

  it('validates Monobank links strictly by hostname, not substring', () => {
    expect(isMonobankLink('https://send.monobank.ua/jar/test')).toBe(true);
    expect(isMonobankLink('https://evil.com/?q=monobank.ua')).toBe(false);
    expect(getSafeHostname('https://send.monobank.ua/jar/test')).toBe('send.monobank.ua');
    expect(getPaymentLinkLabel('https://send.monobank.ua/jar/test')).toBe('Оплатити в Monobank');
    expect(getPaymentLinkLabel('https://privat24.ua/pay/123')).toBe('Оплатити (privat24.ua)');
  });

  it('sanitizes tel links to safe phone characters', () => {
    expect(sanitizePhoneHref('+380 67 123 45 67')).toBe('tel:+380671234567');
    expect(sanitizePhoneHref('abc')).toBeNull();
  });

  it('validates UUID format strictly', () => {
    expect(isValidUuid('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
    expect(isValidUuid('not-a-uuid,or.injection')).toBe(false);
  });
});
