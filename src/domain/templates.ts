export interface TripTemplate {
  id: string;
  title: string;
  destination: string;
  duration: string;
  type: 'mountains' | 'city' | 'lake_nature' | 'budget';
  budgetEstimate: string;
  imageEmoji: string;
  description: string;
  suggestedPacking: string[];
  suggestedHighlights: string[];
}

export const TRIP_TEMPLATES: TripTemplate[] = [
  {
    id: 'tmpl-karpaty',
    title: 'Карпати Weekend: Драгобрат & Гори',
    destination: 'Ясіня - Драгобрат, Україна',
    duration: '3-4 дні',
    type: 'mountains',
    budgetEstimate: '~4 500 - 6 000 ₴ / чол',
    imageEmoji: '🏔️',
    description: 'Гірське шале, сходження на вершину, карпатські гарячі чани з травами та вечірнє барбекю.',
    suggestedPacking: ['Трекінгове взуття', 'Мембранна куртка', 'Аптечка', 'Термос', 'Павербанки'],
    suggestedHighlights: ['Схід сонця на Близниці', 'Чани під зорями', 'Справжній гуцульський банош'],
  },
  {
    id: 'tmpl-krakow',
    title: 'Євро-тур: Вікенд у Кракові',
    destination: 'Краків, Польща',
    duration: '3 дні',
    type: 'city',
    budgetEstimate: '~150 - 200 € / чол',
    imageEmoji: '🏰',
    description: 'Старовинне королівське місто, замок Вавель, єврейський квартал Казімєж та затишні кавʼярні.',
    suggestedPacking: ['Закордонний паспорт', 'Страховка', 'Зручні кеди для бруківки', 'Картка євро/злоті'],
    suggestedHighlights: ['Панорама з кургану Костюшка', 'Запеканки на Новій площі', 'Підземелля Ринку'],
  },
  {
    id: 'tmpl-shatsk',
    title: 'Шацькі Озера: Літо, каяки та кемпінг',
    destination: 'Озеро Світязь, Волинь',
    duration: '3-5 днів',
    type: 'lake_nature',
    budgetEstimate: '~3 000 - 4 500 ₴ / чол',
    imageEmoji: '🌲',
    description: 'Кришталево чиста вода Світязя, пончики з чорницею, сапи/каяки та нічні розмови біля намету.',
    suggestedPacking: ['Намет і спальники', 'Спрей від комарів', 'Пляжний рушник', 'Мангал і казан'],
    suggestedHighlights: ['Захід сонця на Світязі на SUP-борді', 'Легендарні шацькі пончики', 'Велопрогулянка лісом'],
  },
  {
    id: 'tmpl-chornohora',
    title: 'Справжній трекінг: Вершинами Чорногори',
    destination: 'Ворохта - Піп Іван, Карпати',
    duration: '3 дні',
    type: 'mountains',
    budgetEstimate: '~2 500 ₴ / чол',
    imageEmoji: '⛺',
    description: 'Автономний гірський похід: ночівлі в наметах, обсерваторія "Білий Слон", чай на пальнику.',
    suggestedPacking: ['Рюкзак 65+ л', 'Пальник та газ', 'Каремат', 'Штормівка', 'Сублімати'],
    suggestedHighlights: ['Ночівля біля озера Марічейка', 'Світанок на 2028 м', 'Повна тиша без звʼязку'],
  },
];

