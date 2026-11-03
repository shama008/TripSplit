import { useEffect } from 'react';

export interface KeyboardShortcutsHandlers {
  onOpenAddExpense: () => void;
  onOpenCreateTrip: () => void;
  onOpenParticipants: () => void;
  onOpenExportReport: () => void;
  onOpenShortcuts: () => void;
  onOpenTripSwitcher?: () => void;
  onOpenCurrencyRates?: () => void;
  onOpenSetBudget?: () => void;
  onOpenDataPortability?: () => void;
  onCloseModals: () => void;
  onTabChange: (tabId: string) => void;
  hasOpenModal: boolean;
}

export interface KeyMatchEvent {
  code?: string;
  key?: string;
  shiftKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
}

export const DIGIT_CODE_MAP: Record<string, string> = {
  Digit1: 'landing',
  Digit2: 'overview',
  Digit3: 'itinerary',
  Digit4: 'packing',
  Digit5: 'expenses',
  Digit6: 'kitty',
  Digit7: 'settlements',
  Digit8: 'ideas',
  Digit9: 'vault',
  Numpad1: 'landing',
  Numpad2: 'overview',
  Numpad3: 'itinerary',
  Numpad4: 'packing',
  Numpad5: 'expenses',
  Numpad6: 'kitty',
  Numpad7: 'settlements',
  Numpad8: 'ideas',
  Numpad9: 'vault',
};

export const TAB_INDEX_MAP: Record<string, string> = {
  '1': 'landing',
  '2': 'overview',
  '3': 'itinerary',
  '4': 'packing',
  '5': 'expenses',
  '6': 'kitty',
  '7': 'settlements',
  '8': 'ideas',
  '9': 'vault',
};

/**
 * Universal shortcut matcher supporting physical key positions (code)
 * and logical characters (key) in any keyboard layout (EN, UA, PL, DE, etc.)
 */
export function isShortcutMatch(
  e: KeyMatchEvent,
  physicalCode: string,
  ...logicalKeys: string[]
): boolean {
  if (e.code && e.code === physicalCode) return true;
  if (!e.key) return false;
  const lower = e.key.toLowerCase();
  return logicalKeys.some((k) => k.toLowerCase() === lower);
}

/**
 * Universal matcher for the Help / Shortcuts cheat sheet '?'
 * Supports:
 * - Direct '?' character (any layout)
 * - Shift + Slash (US/EN keyboard)
 * - Shift + 7 (Ukrainian / Cyrillic keyboard)
 * - Shift + Comma / period on alternate keyboards
 */
export function isHelpShortcut(e: KeyMatchEvent): boolean {
  if (e.key === '?') return true;
  if (e.shiftKey) {
    if (e.code === 'Slash' || e.code === 'Digit7' || e.key === '/') {
      return true;
    }
  }
  return false;
}

export function resolveTabShortcut(e: KeyMatchEvent): string | undefined {
  if (e.code && DIGIT_CODE_MAP[e.code]) {
    return DIGIT_CODE_MAP[e.code];
  }
  if (e.key && TAB_INDEX_MAP[e.key]) {
    return TAB_INDEX_MAP[e.key];
  }
  return undefined;
}

export function useKeyboardShortcuts({
  onOpenAddExpense,
  onOpenCreateTrip,
  onOpenParticipants,
  onOpenExportReport,
  onOpenShortcuts,
  onOpenTripSwitcher,
  onOpenCurrencyRates,
  onOpenSetBudget,
  onOpenDataPortability,
  onCloseModals,
  onTabChange,
  hasOpenModal,
}: KeyboardShortcutsHandlers) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInputFocused =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      // Escape always closes any open modal, even if input was focused
      if (e.key === 'Escape' || e.code === 'Escape') {
        if (hasOpenModal) {
          e.preventDefault();
          onCloseModals();
        }
        return;
      }

      // If user is currently typing in an input field, do not trigger shortcuts
      if (isInputFocused) {
        return;
      }

      // Ignore when system modifier keys are pressed (Cmd/Ctrl/Alt) to preserve OS/browser shortcuts
      if (e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

      // Help Guide (?) - works across all keyboard layouts
      if (isHelpShortcut(e)) {
        e.preventDefault();
        onOpenShortcuts();
        return;
      }

      // Tab switcher: physical numbers 1-8 or numpad
      const targetTab = resolveTabShortcut(e);
      if (targetTab) {
        e.preventDefault();
        onTabChange(targetTab);
        return;
      }

      // N / Т -> New Expense
      if (isShortcutMatch(e, 'KeyN', 'n', 'т')) {
        e.preventDefault();
        onOpenAddExpense();
        return;
      }

      // T / Е -> New Trip
      if (isShortcutMatch(e, 'KeyT', 't', 'е')) {
        e.preventDefault();
        onOpenCreateTrip();
        return;
      }

      // P / З -> Participants
      if (isShortcutMatch(e, 'KeyP', 'p', 'з')) {
        e.preventDefault();
        onOpenParticipants();
        return;
      }

      // R / К -> Report (previously missing 'к')
      if (isShortcutMatch(e, 'KeyR', 'r', 'к')) {
        e.preventDefault();
        onOpenExportReport();
        return;
      }

      // K / Л -> Group Kitty
      if (isShortcutMatch(e, 'KeyK', 'k', 'л')) {
        e.preventDefault();
        onTabChange('kitty');
        return;
      }

      // V / М -> Vault (Сейф & Квитки)
      if (isShortcutMatch(e, 'KeyV', 'v', 'м')) {
        e.preventDefault();
        onTabChange('vault');
        return;
      }

      // M / Ь -> Trip Switcher (Мої подорожі)
      if (isShortcutMatch(e, 'KeyM', 'm', 'ь')) {
        if (onOpenTripSwitcher) {
          e.preventDefault();
          onOpenTripSwitcher();
          return;
        }
      }

      // C / С -> Currency Rates (Курси валют)
      if (isShortcutMatch(e, 'KeyC', 'c', 'с')) {
        if (onOpenCurrencyRates) {
          e.preventDefault();
          onOpenCurrencyRates();
          return;
        }
      }

      // B / И -> Budget & Burn-Rate (Бюджет)
      if (isShortcutMatch(e, 'KeyB', 'b', 'и')) {
        if (onOpenSetBudget) {
          e.preventDefault();
          onOpenSetBudget();
          return;
        }
      }

      // D / В -> Data Portability (Експорт/Імпорт)
      if (isShortcutMatch(e, 'KeyD', 'd', 'в')) {
        if (onOpenDataPortability) {
          e.preventDefault();
          onOpenDataPortability();
          return;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    onOpenAddExpense,
    onOpenCreateTrip,
    onOpenParticipants,
    onOpenExportReport,
    onOpenShortcuts,
    onOpenTripSwitcher,
    onOpenCurrencyRates,
    onOpenSetBudget,
    onOpenDataPortability,
    onCloseModals,
    onTabChange,
    hasOpenModal,
  ]);
}
