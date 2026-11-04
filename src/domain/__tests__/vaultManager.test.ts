import { describe, it, expect } from 'vitest';
import { VaultItem } from '../types';
import {
  filterVaultItems,
  sortVaultItems,
  formatWifiCopyString,
  formatAccessCodeCopyString,
  formatVaultItemShareSnippet,
} from '../vaultManager';

const SAMPLE_ITEMS: VaultItem[] = [
  {
    id: 'v1',
    tripId: 'trip-1',
    title: 'Готель Дністер',
    category: 'lodging',
    provider: 'Booking.com',
    confirmationNumber: 'BK-100',
    address: 'м. Львів, вул. Матейка 6',
    accessCode: 'Код дверей: 1234',
    isPinned: false,
    createdAt: '2026-05-01T10:00:00Z',
    updatedAt: '2026-05-01T10:00:00Z',
  },
  {
    id: 'v2',
    tripId: 'trip-1',
    title: 'Wi-Fi готелю',
    category: 'access',
    wifiNetwork: 'Dnister_Hotel',
    wifiPassword: 'secretpassword',
    accessCode: '#9988',
    isPinned: true,
    createdAt: '2026-05-02T10:00:00Z',
    updatedAt: '2026-05-02T10:00:00Z',
  },
  {
    id: 'v3',
    tripId: 'trip-1',
    title: 'Потяг Інтерсіті',
    category: 'transport',
    provider: 'УЗ',
    seatDetails: 'Вагон 2, місця 11, 12',
    isPinned: false,
    createdAt: '2026-05-03T10:00:00Z',
    updatedAt: '2026-05-03T10:00:00Z',
  },
];

describe('vaultManager', () => {
  it('sorts pinned items to the top', () => {
    const sorted = sortVaultItems(SAMPLE_ITEMS);
    expect(sorted[0].id).toBe('v2'); // Pinned item
  });

  it('filters items by category', () => {
    const transport = filterVaultItems(SAMPLE_ITEMS, 'transport');
    expect(transport).toHaveLength(1);
    expect(transport[0].title).toBe('Потяг Інтерсіті');
  });

  it('filters items by search query across fields', () => {
    const result = filterVaultItems(SAMPLE_ITEMS, 'all', 'Матейка');
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('v1');

    const wifiResult = filterVaultItems(SAMPLE_ITEMS, 'all', 'secretpassword');
    expect(wifiResult).toHaveLength(1);
    expect(wifiResult[0].id).toBe('v2');
  });

  it('formats Wi-Fi copy string properly', () => {
    const str = formatWifiCopyString(SAMPLE_ITEMS[1]);
    expect(str).toBe('Wi-Fi: Dnister_Hotel | Пароль: secretpassword');
  });

  it('formats access code properly', () => {
    const code = formatAccessCodeCopyString(SAMPLE_ITEMS[0]);
    expect(code).toBe('Код дверей: 1234');
  });

  it('builds formatted share snippet', () => {
    const snippet = formatVaultItemShareSnippet(SAMPLE_ITEMS[0]);
    expect(snippet).toContain('📌 Готель Дністер');
    expect(snippet).toContain('Сервіс: Booking.com');
    expect(snippet).toContain('Адреса: м. Львів, вул. Матейка 6');
  });
});

