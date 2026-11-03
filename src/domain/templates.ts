import { Trip } from './types';
import { DEMO_TRIP } from './demoData';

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

export function createTripFromTemplate(templateId: string): Trip {
  if (templateId === 'tmpl-karpaty') {
    return DEMO_TRIP;
  }

  if (templateId === 'tmpl-krakow') {
    return {
      id: 'trip-krakow-2026',
      name: 'Євро-тур: Вікенд у Кракові',
      destination: 'Краків, Польща',
      description: 'Королівське місто, замок Вавель, затишні дворики Казімєжа та польські делікатеси.',
      baseCurrency: 'EUR',
      startDate: '2026-11-20',
      endDate: '2026-11-23',
      participants: [
        { id: 'p1', name: 'Олексій', email: 'oleksiy@example.com', avatarColor: '#10b981' },
        { id: 'p2', name: 'Дарина', email: 'daryna@example.com', avatarColor: '#8b5cf6' },
        { id: 'p3', name: 'Максим', email: 'maksym@example.com', avatarColor: '#0ea5e9' },
        { id: 'p4', name: 'Юля', email: 'yulia@example.com', avatarColor: '#f59e0b' },
      ],
      itinerary: [
        {
          id: 'k-it1',
          tripId: 'trip-krakow-2026',
          dayNumber: 1,
          time: '11:30',
          title: 'Прибуття потягом на вокзал Kraków Główny & поселення',
          location: 'Kraków Główny',
          lat: 50.0665,
          lng: 19.9485,
          notes: 'Код від дверей надіслано в Airbnb',
          status: 'visited',
          costEstimate: 160,
        },
        {
          id: 'k-it2',
          tripId: 'trip-krakow-2026',
          dayNumber: 1,
          time: '18:00',
          title: 'Вечірній єврейський квартал Казімєж & запеканки',
          location: 'Plac Nowy, Kazimierz',
          lat: 50.0514,
          lng: 19.9455,
          notes: 'Спробувати культові запеканки у старому Округляку',
          status: 'visited',
          costEstimate: 40,
        },
        {
          id: 'k-it3',
          tripId: 'trip-krakow-2026',
          dayNumber: 2,
          time: '10:00',
          title: 'Екскурсія до Королівського замку Вавель & Дракон',
          location: 'Wawel Royal Castle',
          lat: 50.0540,
          lng: 19.9354,
          notes: 'Купити квитки на оглядовий майданчик дзвіниці',
          status: 'planned',
          costEstimate: 45,
        },
        {
          id: 'k-it4',
          tripId: 'trip-krakow-2026',
          dayNumber: 3,
          time: '12:00',
          title: 'Прогулянка парком Планти та кава в затишній книгарні',
          location: 'Planty Krakowskie',
          lat: 50.0620,
          lng: 19.9390,
          notes: 'Купівля сувенірів та вафель на Ринку',
          status: 'planned',
          costEstimate: 30,
        },
      ],
      packingList: [
        {
          id: 'k-pk1',
          tripId: 'trip-krakow-2026',
          title: 'Біометричні паспорти та броні житла',
          category: 'documents',
          isGroupItem: false,
          isPacked: true,
        },
        {
          id: 'k-pk2',
          tripId: 'trip-krakow-2026',
          title: 'Європейська туристична медстраховка',
          category: 'documents',
          isGroupItem: false,
          isPacked: true,
        },
        {
          id: 'k-pk3',
          tripId: 'trip-krakow-2026',
          title: 'Готівкові злоті (PLN) для ярмарку',
          category: 'other',
          isGroupItem: true,
          assignedToParticipantId: 'p2', // Дарина
          isPacked: true,
        },
        {
          id: 'k-pk4',
          tripId: 'trip-krakow-2026',
          title: 'Похідна аптечка з пластирями від мозолів',
          category: 'first_aid',
          isGroupItem: true,
          assignedToParticipantId: 'p4', // Юля
          isPacked: true,
        },
        {
          id: 'k-pk5',
          tripId: 'trip-krakow-2026',
          title: 'Павербанки та Type-C кабелі',
          category: 'electronics',
          isGroupItem: true,
          assignedToParticipantId: 'p3', // Максим
          isPacked: false,
        },
      ],
      expenses: [],
      settlements: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  // tmpl-shatsk or default
  return {
    id: 'trip-shatsk-2026',
    name: 'Шацькі Озера: Світязь & Кемпінг',
    destination: 'Озеро Світязь, Волинь',
    description: 'Кемпінг у сосновому лісі, прозора вода Світязя, каяки та вечірня юшка на багатті.',
    baseCurrency: 'UAH',
    startDate: '2026-11-20',
    endDate: '2026-11-23',
    participants: [
      { id: 'p1', name: 'Олексій', email: 'oleksiy@example.com', avatarColor: '#10b981' },
      { id: 'p2', name: 'Дарина', email: 'daryna@example.com', avatarColor: '#8b5cf6' },
      { id: 'p3', name: 'Максим', email: 'maksym@example.com', avatarColor: '#0ea5e9' },
      { id: 'p4', name: 'Юля', email: 'yulia@example.com', avatarColor: '#f59e0b' },
    ],
    itinerary: [
      {
        id: 's-it1',
        tripId: 'trip-shatsk-2026',
        dayNumber: 1,
        time: '14:00',
        title: 'Заїзд на територію кемпінгу та розбиття наметів',
        location: 'Урочище Гряда, Світязь',
        lat: 51.5129,
        lng: 23.8905,
        notes: 'Вибрати місце в затінку сосен на березі',
        status: 'visited',
        costEstimate: 1200,
      },
      {
        id: 's-it2',
        tripId: 'trip-shatsk-2026',
        dayNumber: 2,
        time: '11:00',
        title: 'Оренда каяків та заплив вздовж набережної',
        location: 'Центральний пляж Світязя',
        lat: 51.4969,
        lng: 23.8389,
        notes: 'Взяти гермомішки для телефонів',
        status: 'planned',
        costEstimate: 1400,
      },
      {
        id: 's-it3',
        tripId: 'trip-shatsk-2026',
        dayNumber: 2,
        time: '19:30',
        title: 'Приготування свіжої озерної риби в казані на вогнищі',
        location: 'Зона барбекю кемпінгу Гряда',
        lat: 51.5081,
        lng: 23.8964,
        notes: 'Олексій варить авторську юшку',
        status: 'planned',
        costEstimate: 800,
      },
    ],
    packingList: [
      {
        id: 's-pk1',
        tripId: 'trip-shatsk-2026',
        title: 'Двошарові намети та надувні матраци',
        category: 'gear',
        isGroupItem: true,
        assignedToParticipantId: 'p3', // Максим
        isPacked: true,
      },
      {
        id: 's-pk2',
        tripId: 'trip-shatsk-2026',
        title: 'Потужний спрей від комарів та кліщів',
        category: 'gear',
        isGroupItem: true,
        assignedToParticipantId: 'p2', // Дарина
        isPacked: true,
      },
      {
        id: 's-pk3',
        tripId: 'trip-shatsk-2026',
        title: 'Чавунний казан, тринога та дрова',
        category: 'gear',
        isGroupItem: true,
        assignedToParticipantId: 'p1', // Олексій
        isPacked: true,
      },
      {
        id: 's-pk4',
        tripId: 'trip-shatsk-2026',
        title: 'Пляжні рушники та сонцезахисний крем',
        category: 'clothing',
        isGroupItem: false,
        isPacked: true,
      },
    ],
    expenses: [],
    settlements: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}
