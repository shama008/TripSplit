/**
 * Payment Helper: Utilities for banking cards, IBAN, and payment links
 */

export interface BankConfig {
  name: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
}

export const POPULAR_BANKS: BankConfig[] = [
  {
    name: 'Monobank',
    badgeBg: 'bg-neutral-900 dark:bg-white',
    badgeText: 'text-white dark:text-neutral-900',
    badgeBorder: 'border-neutral-900 dark:border-white',
  },
  {
    name: 'ПриватБанк',
    badgeBg: 'bg-emerald-500/15',
    badgeText: 'text-emerald-700 dark:text-emerald-400',
    badgeBorder: 'border-emerald-500/30',
  },
  {
    name: 'Sense Bank',
    badgeBg: 'bg-blue-500/15',
    badgeText: 'text-blue-700 dark:text-blue-400',
    badgeBorder: 'border-blue-500/30',
  },
  {
    name: 'ПУМБ',
    badgeBg: 'bg-rose-500/15',
    badgeText: 'text-rose-700 dark:text-rose-400',
    badgeBorder: 'border-rose-500/30',
  },
  {
    name: 'Райффайзен',
    badgeBg: 'bg-amber-500/15',
    badgeText: 'text-amber-800 dark:text-amber-400',
    badgeBorder: 'border-amber-500/30',
  },
  {
    name: 'IBAN',
    badgeBg: 'bg-neutral-500/15',
    badgeText: 'text-neutral-700 dark:text-neutral-300',
    badgeBorder: 'border-neutral-500/30',
  },
];

/**
 * Clean card string of non-digits
 */
export function cleanCardNumber(input: string): string {
  return input.replace(/\D/g, '').slice(0, 16);
}

/**
 * Format 16-digit card number with spaces: 4441 1144 8920 3110
 */
export function formatCardNumber(input: string): string {
  const digits = cleanCardNumber(input);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
}

/**
 * Mask card number: •••• 3110
 */
export function maskCardNumber(cardNumber: string): string {
  const digits = cleanCardNumber(cardNumber);
  if (digits.length <= 4) return digits;
  return `•••• ${digits.slice(-4)}`;
}

/**
 * Validate standard 16-digit Ukrainian payment card
 */
export function isValidCardNumber(cardNumber: string): boolean {
  const digits = cleanCardNumber(cardNumber);
  return digits.length === 16;
}

/**
 * Match bank styling config by bank name string
 */
export function getBankConfig(bankName?: string): BankConfig {
  if (!bankName) {
    return {
      name: 'Картка',
      badgeBg: 'bg-neutral-100 dark:bg-neutral-800',
      badgeText: 'text-neutral-700 dark:text-neutral-300',
      badgeBorder: 'border-neutral-200 dark:border-neutral-700',
    };
  }

  const match = POPULAR_BANKS.find(
    (b) => b.name.toLowerCase() === bankName.toLowerCase()
  );

  return (
    match || {
      name: bankName,
      badgeBg: 'bg-neutral-100 dark:bg-neutral-800',
      badgeText: 'text-neutral-700 dark:text-neutral-300',
      badgeBorder: 'border-neutral-200 dark:border-neutral-700',
    }
  );
}

