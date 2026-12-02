/**
 * Travel Vault Manager
 * 
 * Logic and helpers for organizing travel documents, booking confirmations,
 * Wi-Fi passwords, door/keybox codes, transport tickets, and emergency contacts.
 */
/* Test */
import { VaultCategory, VaultItem } from './types';

export interface VaultCategoryMeta {
  id: VaultCategory;
  label: string;
  shortLabel: string;
  description: string;
  badgeColor: string;
}

export const VAULT_CATEGORIES: Record<VaultCategory, VaultCategoryMeta> = {
  lodging: {
    id: 'lodging',
    label: 'Житло & Готелі',
    shortLabel: 'Житло',
    description: 'Апартаменти, готелі, котеджі, заселення та кейбокси',
    badgeColor: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  },
  transport: {
    id: 'transport',
    label: 'Квитки & Транспорт',
    shortLabel: 'Транспорт',
    description: 'Потяги, авіарейси, автобуси, вагон і місця',
    badgeColor: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
  },
  access: {
    id: 'access',
    label: 'Wi-Fi & Коди доступу',
    shortLabel: 'Wi-Fi & Коди',
    description: 'Паролі від мереж, домофони, PIN-коди дверей, сейфи',
    badgeColor: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  },
  activity: {
    id: 'activity',
    label: 'Розваги & Скіпаси',
    shortLabel: 'Розваги',
    description: 'Квитки в музеї, екскурсії, скіпаси, оренда спорядження',
    badgeColor: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20',
  },
  links: {
    id: 'links',
    label: 'Посилання & Медіа',
    shortLabel: 'Лінки',
    description: 'Spotify-плейлисти, спільні папки Google Drive, геолокації',
    badgeColor: 'bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/20',
  },
  emergency: {
    id: 'emergency',
    label: 'Страховка & Екстрене',
    shortLabel: 'Страховка',
    description: 'Туристичні поліси, гарячі лінії асистансу, ДСНС',
    badgeColor: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
  },
};

/**
 * Filters items by category and query string
 */
export function filterVaultItems(
  items: VaultItem[],
  selectedCategory: VaultCategory | 'all' = 'all',
  searchQuery: string = ''
): VaultItem[] {
  let filtered = [...items];

  if (selectedCategory !== 'all') {
    filtered = filtered.filter((item) => item.category === selectedCategory);
  }

  const query = searchQuery.trim().toLowerCase();
  if (query) {
    filtered = filtered.filter((item) => {
      const matchTitle = item.title.toLowerCase().includes(query);
      const matchProvider = item.provider?.toLowerCase().includes(query) ?? false;
      const matchNotes = item.notes?.toLowerCase().includes(query) ?? false;
      const matchConf = item.confirmationNumber?.toLowerCase().includes(query) ?? false;
      const matchAddress = item.address?.toLowerCase().includes(query) ?? false;
      const matchWifi =
        (item.wifiNetwork?.toLowerCase().includes(query) ?? false) ||
        (item.wifiPassword?.toLowerCase().includes(query) ?? false);
      const matchAccess = item.accessCode?.toLowerCase().includes(query) ?? false;
      const matchSeats = item.seatDetails?.toLowerCase().includes(query) ?? false;
      return (
        matchTitle ||
        matchProvider ||
        matchNotes ||
        matchConf ||
        matchAddress ||
        matchWifi ||
        matchAccess ||
        matchSeats
      );
    });
  }

  return sortVaultItems(filtered);
}

/**
 * Sorts vault items: pinned items first, then by date descending
 */
export function sortVaultItems(items: VaultItem[]): VaultItem[] {
  return [...items].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime();
  });
}

/**
 * Formats Wi-Fi credentials for 1-click clipboard copy
 */
export function formatWifiCopyString(item: VaultItem): string {
  if (item.wifiNetwork && item.wifiPassword) {
    return `Wi-Fi: ${item.wifiNetwork} | Пароль: ${item.wifiPassword}`;
  }
  return item.wifiPassword || item.wifiNetwork || '';
}

/**
 * Formats access/keybox code for quick copy
 */
export function formatAccessCodeCopyString(item: VaultItem): string {
  return item.accessCode || '';
}

/**
 * Creates a concise shareable snippet for a vault item to paste into chat
 */
export function formatVaultItemShareSnippet(item: VaultItem): string {
  const parts: string[] = [`📌 ${item.title}`];

  if (item.provider) parts.push(`Сервіс: ${item.provider}`);
  if (item.confirmationNumber) parts.push(`Номер броні: ${item.confirmationNumber}`);
  if (item.address) parts.push(`Адреса: ${item.address}`);
  if (item.checkInTime) parts.push(`Заселення / Виїзд: ${item.checkInTime}`);
  if (item.checkOutTime) parts.push(`Виселення: ${item.checkOutTime}`);
  if (item.seatDetails) parts.push(`Місця: ${item.seatDetails}`);
  if (item.wifiNetwork || item.wifiPassword) {
    parts.push(`Wi-Fi: ${item.wifiNetwork || '—'} (Пароль: ${item.wifiPassword || '—'})`);
  }
  if (item.accessCode) parts.push(`Код доступу / Кейбокс: ${item.accessCode}`);
  if (item.contactPhone) parts.push(`Телефон: ${item.contactPhone}`);
  if (item.url) parts.push(`Посилання: ${item.url}`);
  if (item.notes) parts.push(`Нотатки: ${item.notes}`);

  return parts.join('\n');
}
