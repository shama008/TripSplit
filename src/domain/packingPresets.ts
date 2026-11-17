import { PackingCategory, PackingItem } from './types';

export interface PackingPreset {
  id: string;
  label: string;
  description: string;
  items: Array<{
    title: string;
    category: PackingCategory;
    isGroupItem: boolean;
  }>;
}

export const PACKING_PRESETS: PackingPreset[] = [
  {
    id: 'mountains',
    label: 'Похід у гори',
    description: 'Трекінг, дощовик, пальник, ліхтарик і теплий шар',
    items: [
      { title: 'Трекінгові черевики / кросівки', category: 'clothing', isGroupItem: false },
      { title: 'Дощовик або мембранна куртка', category: 'clothing', isGroupItem: false },
      { title: 'Флісова кофта та термобілизна', category: 'clothing', isGroupItem: false },
      { title: 'Налобний ліхтарик + батарейки', category: 'electronics', isGroupItem: false },
      { title: 'Термос та пляшка для води', category: 'gear', isGroupItem: false },
      { title: 'Газовий пальник + балон', category: 'gear', isGroupItem: true },
      { title: 'Каремати та сидушки', category: 'gear', isGroupItem: true },
    ],
  },
  {
    id: 'city_carryon',
    label: 'Міський вікенд (ручна поклажа)',
    description: 'Паспорт, павербанк, зручне взуття, адаптер',
    items: [
      { title: 'Паспорт / ID-картка + закордонний паспорт', category: 'documents', isGroupItem: false },
      { title: 'Повербанк + кабель Type-C / Lightning', category: 'electronics', isGroupItem: false },
      { title: 'Навушники та перехідник для розеток', category: 'electronics', isGroupItem: false },
      { title: 'Зручне взуття для прогулянок', category: 'clothing', isGroupItem: false },
      { title: 'Компактна парасоля', category: 'other', isGroupItem: false },
      { title: 'Маленький міський рюкзак', category: 'gear', isGroupItem: false },
    ],
  },
  {
    id: 'beach_lake',
    label: 'Озеро / Море та кемпінг',
    description: 'Крем SPF, рушник, репелент, настільні ігри',
    items: [
      { title: 'Сонцезахисний крем (SPF 50)', category: 'first_aid', isGroupItem: true },
      { title: 'Засіб від комарів та кліщів', category: 'first_aid', isGroupItem: true },
      { title: 'Швидкосохнучий рушник з мікрофібри', category: 'clothing', isGroupItem: false },
      { title: 'Сонцезахисні окуляри та головний убір', category: 'clothing', isGroupItem: false },
      { title: 'Колонка Bluetooth + подовжувач', category: 'electronics', isGroupItem: true },
      { title: 'Карти або настільні ігри на вечір', category: 'other', isGroupItem: true },
    ],
  },
  {
    id: 'first_aid_kit',
    label: 'Базова аптечка компанії',
    description: 'Знеболювальне, пластирі, антисептик, сорбенти',
    items: [
      { title: 'Пластирі різних розмірів (від мозолів)', category: 'first_aid', isGroupItem: true },
      { title: 'Антисептик / Хлоргексидин + бинт', category: 'first_aid', isGroupItem: true },
      { title: 'Ібупрофен / Парацетамол', category: 'first_aid', isGroupItem: true },
      { title: 'Сорбенти та ліки для шлунку', category: 'first_aid', isGroupItem: true },
      { title: 'Антигістамінний препарат (від алергії)', category: 'first_aid', isGroupItem: true },
      { title: 'Еластичний бинт', category: 'first_aid', isGroupItem: true },
    ],
  },
];

export function getMissingPresetItems(
  existing: PackingItem[],
  presetId: string,
  defaultAssigneeId?: string
): Array<Omit<PackingItem, 'id' | 'tripId'>> {
  const preset = PACKING_PRESETS.find((p) => p.id === presetId);
  if (!preset) return [];

  const existingTitles = new Set(existing.map((i) => i.title.trim().toLowerCase()));

  return preset.items
    .filter((item) => !existingTitles.has(item.title.trim().toLowerCase()))
    .map((item) => ({
      title: item.title,
      category: item.category,
      isGroupItem: item.isGroupItem,
      assignedToParticipantId: item.isGroupItem ? defaultAssigneeId : undefined,
      isPacked: false,
    }));
}
