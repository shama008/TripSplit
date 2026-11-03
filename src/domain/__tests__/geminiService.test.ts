import { describe, it, expect, beforeEach } from 'vitest';
import {
  getGeminiApiKey,
  setGeminiApiKey,
  removeGeminiApiKey,
  generateTripWithGemini,
} from '../geminiService';

describe('Gemini AI Service', () => {
  const store: Record<string, string> = {};

  beforeEach(() => {
    Object.keys(store).forEach((k) => delete store[k]);

    // Simple localStorage mock for Node test environment
    const localStorageMock = {
      getItem: (key: string) => store[key] || null,
      setItem: (key: string, value: string) => {
        store[key] = value;
      },
      removeItem: (key: string) => {
        delete store[key];
      },
      clear: () => {
        Object.keys(store).forEach((k) => delete store[k]);
      },
      length: 0,
      key: () => null,
    };

    Object.defineProperty(globalThis, 'localStorage', {
      value: localStorageMock,
      writable: true,
      configurable: true,
    });
  });

  describe('API Key management', () => {
    it('returns null when no key is set', () => {
      expect(getGeminiApiKey()).toBeNull();
    });

    it('sets and retrieves API key from localStorage', () => {
      setGeminiApiKey('AIzaSyTestKey12345');
      expect(getGeminiApiKey()).toBe('AIzaSyTestKey12345');
    });

    it('trims whitespace when setting key', () => {
      setGeminiApiKey('   AIzaSyTrimmedKey   ');
      expect(getGeminiApiKey()).toBe('AIzaSyTrimmedKey');
    });

    it('removes API key properly', () => {
      setGeminiApiKey('AIzaSyKeyToRemove');
      removeGeminiApiKey();
      expect(getGeminiApiKey()).toBeNull();
    });
  });

  describe('generateTripWithGemini validation', () => {
    it('throws error when no API key is provided', async () => {
      removeGeminiApiKey();
      await expect(
        generateTripWithGemini({ prompt: 'Поїздка в Рим' })
      ).rejects.toThrow('API ключ Gemini не налаштований');
    });
  });
});
