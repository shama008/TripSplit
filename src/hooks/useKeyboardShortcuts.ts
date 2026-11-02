import { useEffect } from 'react';

interface KeyboardShortcutsHandlers {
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

const TAB_INDEX_MAP: Record<string, string> = {
  '1': 'landing',
  '2': 'overview',
  '3': 'itinerary',
  '4': 'packing',
  '5': 'expenses',
  '6': 'kitty',
  '7': 'settlements',
  '8': 'ideas',
};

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
      if (e.key === 'Escape') {
        if (hasOpenModal) {
          e.preventDefault();
          onCloseModals();
        }
        return;
      }

      // If user is currently typing in an input field, do not trigger letter shortcuts
      if (isInputFocused) {
        return;
      }

      // Ignore if modifier keys are pressed (Cmd/Ctrl/Alt)
      if (e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

      // Shift + / or ? -> Open keyboard shortcuts guide
      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        onOpenShortcuts();
        return;
      }

      // N -> New Expense
      if (e.key === 'n' || e.key === 'N' || e.key === 'т' || e.key === 'Т') {
        e.preventDefault();
        onOpenAddExpense();
        return;
      }

      // T -> New Trip
      if (e.key === 't' || e.key === 'T' || e.key === 'е' || e.key === 'Е') {
        e.preventDefault();
        onOpenCreateTrip();
        return;
      }

      // P -> Participants
      if (e.key === 'p' || e.key === 'P' || e.key === 'з' || e.key === 'З') {
        e.preventDefault();
        onOpenParticipants();
        return;
      }

      // R -> Report
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        onOpenExportReport();
        return;
      }

      // K -> Group Kitty
      if (e.key === 'k' || e.key === 'K' || e.key === 'л' || e.key === 'Л') {
        e.preventDefault();
        onTabChange('kitty');
        return;
      }

      // M -> Trip Switcher (Мої подорожі)
      if (e.key === 'm' || e.key === 'M' || e.key === 'ь' || e.key === 'Ь') {
        if (onOpenTripSwitcher) {
          e.preventDefault();
          onOpenTripSwitcher();
          return;
        }
      }

      // C -> Currency Rates (Курси валют)
      if (e.key === 'c' || e.key === 'C' || e.key === 'с' || e.key === 'С') {
        if (onOpenCurrencyRates) {
          e.preventDefault();
          onOpenCurrencyRates();
          return;
        }
      }

      // B -> Budget & Burn-Rate (Бюджет)
      if (e.key === 'b' || e.key === 'B' || e.key === 'и' || e.key === 'И') {
        if (onOpenSetBudget) {
          e.preventDefault();
          onOpenSetBudget();
          return;
        }
      }

      // D -> Data Portability (Експорт/Імпорт)
      if (e.key === 'd' || e.key === 'D' || e.key === 'в' || e.key === 'В') {
        if (onOpenDataPortability) {
          e.preventDefault();
          onOpenDataPortability();
          return;
        }
      }

      // 1-7 -> Tab Switch
      if (TAB_INDEX_MAP[e.key]) {
        e.preventDefault();
        onTabChange(TAB_INDEX_MAP[e.key]);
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

