import { describe, it, expect } from 'vitest';
import {
  isShortcutMatch,
  isHelpShortcut,
  resolveTabShortcut,
} from '../useKeyboardShortcuts';

describe('useKeyboardShortcuts matcher', () => {
  describe('isShortcutMatch', () => {
    it('matches by physical hardware code (works on any keyboard layout)', () => {
      // In Ukrainian layout, physical KeyN produces 'т'
      expect(isShortcutMatch({ code: 'KeyN', key: 'т' }, 'KeyN', 'n', 'т')).toBe(true);
      // In German layout, physical KeyZ produces 'y'
      expect(isShortcutMatch({ code: 'KeyT', key: 'z' }, 'KeyT', 't', 'е')).toBe(true);
      // In Polish layout, physical KeyP produces 'p'
      expect(isShortcutMatch({ code: 'KeyP', key: 'p' }, 'KeyP', 'p', 'з')).toBe(true);
    });

    it('matches by logical key in uppercase or lowercase', () => {
      // Ukrainian uppercase / lowercase
      expect(isShortcutMatch({ key: 'Т' }, 'KeyN', 'n', 'т')).toBe(true);
      expect(isShortcutMatch({ key: 'т' }, 'KeyN', 'n', 'т')).toBe(true);
      expect(isShortcutMatch({ key: 'К' }, 'KeyR', 'r', 'к')).toBe(true);
      expect(isShortcutMatch({ key: 'к' }, 'KeyR', 'r', 'к')).toBe(true);

      // English uppercase / lowercase
      expect(isShortcutMatch({ key: 'N' }, 'KeyN', 'n', 'т')).toBe(true);
      expect(isShortcutMatch({ key: 'n' }, 'KeyN', 'n', 'т')).toBe(true);
      expect(isShortcutMatch({ key: 'R' }, 'KeyR', 'r', 'к')).toBe(true);
    });

    it('returns false for non-matching keys', () => {
      expect(isShortcutMatch({ code: 'KeyA', key: 'a' }, 'KeyN', 'n', 'т')).toBe(false);
      expect(isShortcutMatch({ code: 'KeyQ', key: 'й' }, 'KeyN', 'n', 'т')).toBe(false);
    });
  });

  describe('isHelpShortcut', () => {
    it('matches direct question mark', () => {
      expect(isHelpShortcut({ key: '?' })).toBe(true);
    });

    it('matches Shift + Slash (EN standard layout)', () => {
      expect(isHelpShortcut({ code: 'Slash', shiftKey: true })).toBe(true);
    });

    it('matches Shift + 7 (Ukrainian Windows standard layout for ?)', () => {
      expect(isHelpShortcut({ code: 'Digit7', shiftKey: true })).toBe(true);
    });

    it('rejects slash without shift', () => {
      expect(isHelpShortcut({ code: 'Slash', shiftKey: false, key: '/' })).toBe(false);
    });
  });

  describe('resolveTabShortcut', () => {
    it('resolves by physical digit code (Digit1 - Digit9)', () => {
      expect(resolveTabShortcut({ code: 'Digit1' })).toBe('landing');
      expect(resolveTabShortcut({ code: 'Digit2' })).toBe('overview');
      expect(resolveTabShortcut({ code: 'Digit3' })).toBe('itinerary');
      expect(resolveTabShortcut({ code: 'Digit5' })).toBe('vault');
      expect(resolveTabShortcut({ code: 'Digit6' })).toBe('expenses');
      expect(resolveTabShortcut({ code: 'Digit7' })).toBe('kitty');
      expect(resolveTabShortcut({ code: 'Digit8' })).toBe('settlements');
      expect(resolveTabShortcut({ code: 'Digit9' })).toBe('ideas');
    });

    it('resolves by numpad code', () => {
      expect(resolveTabShortcut({ code: 'Numpad2' })).toBe('overview');
    });

    it('resolves by logical string key', () => {
      expect(resolveTabShortcut({ key: '2' })).toBe('overview');
      expect(resolveTabShortcut({ key: '9' })).toBe('ideas');
      expect(resolveTabShortcut({ key: '0' })).toBeUndefined();
    });
  });
});

