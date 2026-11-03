import { describe, it, expect } from 'vitest';
import {
  parseReceiptText,
  extractAmount,
  extractCurrency,
  detectCategory,
  extractDate,
} from '../receiptParser';

describe('receiptParser', () => {
  describe('Monobank notifications', () => {
    it('parses typical Monobank supermarket push notification', () => {
      const text = 'Сільпо, 1 450.50 ₴. Баланс: 12 340.00 ₴';
      const result = parseReceiptText(text);

      expect(result.amount).toBe(1450.5);
      expect(result.currency).toBe('UAH');
      expect(result.category).toBe('food_drinks');
      expect(result.title).toBe('Сільпо');
      expect(result.confidence.amount).toBe(true);
      expect(result.confidence.category).toBe(true);
    });

    it('parses Monobank cafe push with date and time', () => {
      const text = 'Кафе Львів, 350 грн, 02.11 о 14:30';
      const result = parseReceiptText(text);

      expect(result.amount).toBe(350);
      expect(result.currency).toBe('UAH');
      expect(result.category).toBe('food_drinks');
      expect(result.date).toContain('-11-02');
    });

    it('parses Monobank gas station with masked card', () => {
      const text = 'WOG: 1 200.00 ₴, картка *1234';
      const result = parseReceiptText(text);

      expect(result.amount).toBe(1200);
      expect(result.currency).toBe('UAH');
      expect(result.category).toBe('transport');
      expect(result.title).toBe('WOG');
    });
  });

  describe('Privat24 notifications', () => {
    it('parses Privat24 latin translit SMS', () => {
      const text = 'Pokupka: Silpo, 680.50 UAH. 03.11.2026. Balans: 5430 UAH';
      const result = parseReceiptText(text);

      expect(result.amount).toBe(680.5);
      expect(result.currency).toBe('UAH');
      expect(result.category).toBe('food_drinks');
      expect(result.date).toBe('2026-11-03');
    });

    it('parses UkrZaliznytsia train ticket purchase', () => {
      const text = 'PrivatBank: 820 UAH, UkrZaliznytsia, 02.11.2026';
      const result = parseReceiptText(text);

      expect(result.amount).toBe(820);
      expect(result.currency).toBe('UAH');
      expect(result.category).toBe('transport');
      expect(result.date).toBe('2026-11-02');
    });
  });

  describe('European & Multicurrency notifications', () => {
    it('parses Polish Biedronka in PLN', () => {
      const text = 'Biedronka Krakow 64.50 PLN';
      const result = parseReceiptText(text);

      expect(result.amount).toBe(64.5);
      expect(result.currency).toBe('PLN');
      expect(result.category).toBe('food_drinks');
      expect(result.title).toBe('Biedronka');
    });

    it('parses European Uber in EUR', () => {
      const text = 'Uber BV Amsterdam 18.50 EUR';
      const result = parseReceiptText(text);

      expect(result.amount).toBe(18.5);
      expect(result.currency).toBe('EUR');
      expect(result.category).toBe('transport');
      expect(result.title).toBe('Uber');
    });
  });

  describe('Casual human shorthand', () => {
    it('parses "піца і пиво 450 грн"', () => {
      const text = 'піца і пиво 450 грн';
      const result = parseReceiptText(text);

      expect(result.amount).toBe(450);
      expect(result.currency).toBe('UAH');
      expect(result.category).toBe('food_drinks');
    });

    it('parses "готель карпати 3500 ₴"', () => {
      const text = 'готель карпати 3500 ₴';
      const result = parseReceiptText(text);

      expect(result.amount).toBe(3500);
      expect(result.currency).toBe('UAH');
      expect(result.category).toBe('accommodation');
    });

    it('parses "бензин окко 1500"', () => {
      const text = 'бензин окко 1500';
      const result = parseReceiptText(text, 'UAH');

      expect(result.amount).toBe(1500);
      expect(result.category).toBe('transport');
      expect(result.title).toBe('ОККО');
    });
  });

  describe('extractDate helper', () => {
    it('extracts named Ukrainian month', () => {
      const res = extractDate('Замовлення від 5 листопада 2026');
      expect(res.found).toBe(true);
      expect(res.date).toBe('2026-11-05');
    });

    it('extracts relative "вчора"', () => {
      const res = extractDate('Оплата вчора в кафе');
      expect(res.found).toBe(true);
    });
  });

  describe('extractAmount helper', () => {
    it('ignores bank balance at the end', () => {
      const text = 'Чек 250 ₴. Залишок на рахунку 14 500 ₴';
      expect(extractAmount(text)).toBe(250);
    });
  });

  describe('extractCurrency helper', () => {
    it('detects symbols and codes correctly', () => {
      expect(extractCurrency('Рахунок: 450 грн', 'UAH')).toBe('UAH');
      expect(extractCurrency('Kawiarnia 25 zł', 'UAH')).toBe('PLN');
      expect(extractCurrency('Hostel 120 €', 'UAH')).toBe('EUR');
      expect(extractCurrency('Ticket 85 $', 'UAH')).toBe('USD');
    });
  });

  describe('detectCategory helper', () => {
    it('categorizes various merchants accurately', () => {
      expect(detectCategory('OKKO gas station')).toBe('transport');
      expect(detectCategory('Сільпо продукти')).toBe('food_drinks');
      expect(detectCategory('Booking hotel reservation')).toBe('accommodation');
      expect(detectCategory('Аптека низьких цін')).toBe('services');
      expect(detectCategory('Скіпас Буковель')).toBe('entertainment');
    });
  });
});
