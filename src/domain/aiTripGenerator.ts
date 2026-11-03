/**
 * AI Trip Generator Engine
 * Generates comprehensive, realistic travel itineraries with rich coordinates,
 * tailored packing lists, starter expenses, and budget limits.
 */

import { Trip, CurrencyCode, Participant, ItineraryItem, PackingItem, Expense, ExpenseCategory } from './types';

export type TripLocationCategory =
  | 'mountains'
  | 'sea_lake'
  | 'abroad'
  | 'city_culture'
  | 'nature_camp';

export type BudgetTier = 'economy' | 'standard' | 'premium';
export type TripVibe = 'active' | 'relax' | 'culture_food';

export interface AiTripOptions {
  locationType: TripLocationCategory;
  customLocation?: string;
  budgetTier: BudgetTier;
  customBudget?: number;
  categoryBudgets?: Partial<Record<string, number>>;
  durationDays: number; // 2 to 7 days
  partySize: number; // 2 to 8 people
  vibe: TripVibe;
  startDate?: string;
}

const AVATAR_COLORS = [
  '#10b981', // emerald
  '#6366f1', // indigo
  '#f59e0b', // amber
  '#ec4899', // pink
  '#0ea5e9', // sky
  '#8b5cf6', // violet
  '#14b8a6', // teal
  '#f97316', // orange
];

const DEFAULT_NAMES = [
  'Я (Організатор)',
  'Тарас',
  'Оля',
  'Максим',
  'Дарина',
  'Андрій',
  'Юля',
  'Богдан',
];

interface DestinationBlueprint {
  name: string;
  destination: string;
  currency: CurrencyCode;
  description: string;
  center: { lat: number; lng: number };
  dailyBudgetDefault: Record<BudgetTier, number>;
  landmarks: Array<{
    title: string;
    location: string;
    lat: number;
    lng: number;
    time: string;
    notes: string;
    cost: number;
  }>;
  gear: Array<{
    title: string;
    category: PackingItem['category'];
    isGroup: boolean;
  }>;
}

const BLUEPRINTS: Record<TripLocationCategory, DestinationBlueprint> = {
  mountains: {
    name: 'Карпатська експедиція: Вершини, Чорногора & Релакс',
    destination: 'Яремче - Буковель, Карпати',
    currency: 'UAH',
    description: 'Гірські хребти, підйом до хмар, автентичні карпатські колиби, гарячі чани на дровах та вечірня ватра під зоряним небом.',
    center: { lat: 48.446, lng: 24.552 },
    dailyBudgetDefault: {
      economy: 1200,
      standard: 2400,
      premium: 4500,
    },
    landmarks: [
      {
        title: 'Прибуття, поселення в шале та карпатський банош',
        location: 'Яремче, центр',
        lat: 48.446,
        lng: 24.552,
        time: '11:00',
        notes: 'Заселення, обід у колибі з видом на річку Прут',
        cost: 650,
      },
      {
        title: 'Водоспад Пробій та сувенірний ярмарок',
        location: 'Водоспад Пробій, Яремче',
        lat: 48.439,
        lng: 24.540,
        time: '15:30',
        notes: 'Підвісний міст над бурхливими порогами, овечий сир та карпатський чай',
        cost: 200,
      },
      {
        title: 'Сходження до підніжжя Говерли (база Заросляк)',
        location: 'Спортивна база Заросляк',
        lat: 48.182,
        lng: 24.536,
        time: '08:30',
        notes: 'Ранковий старт зеленим або синім маршрутом, перекус на полонині',
        cost: 300,
      },
      {
        title: 'Штурм вершини Говерли (2061 м)',
        location: 'Гора Говерла, Чорногірський хребет',
        lat: 48.160,
        lng: 24.500,
        time: '12:00',
        notes: 'Найвища точка України, панорама 360 градусів на всі Карпати',
        cost: 0,
      },
      {
        title: 'Карпатські чани з травами та джерельною водою',
        location: 'Буковель, Поляниця',
        lat: 48.358,
        lng: 24.413,
        time: '19:00',
        notes: 'Гарячий чан на смерекових дровах для зняття крепатури після походу',
        cost: 1800,
      },
      {
        title: 'Панорамний підйомник та оглядовий майданчик Буковелю',
        location: 'Буковель, витяг 2R',
        lat: 48.355,
        lng: 24.410,
        time: '11:00',
        notes: 'Кава на вершині гори, краєвиди на Горґани та Довбушанку',
        cost: 450,
      },
      {
        title: 'Австрійський віадук у Ворохті та форелеве господарство',
        location: 'Ворохта, віадук',
        lat: 48.293,
        lng: 24.563,
        time: '15:00',
        notes: 'Сторічний камʼяний арковий міст та смажена карпатська форель',
        cost: 550,
      },
    ],
    gear: [
      { title: 'Трекінгове мембранне взуття', category: 'clothing', isGroup: false },
      { title: 'Вітрозахисна та водонепроникна куртка', category: 'clothing', isGroup: false },
      { title: 'Аптечка першої допомоги (еластичний бинт, пластирі)', category: 'first_aid', isGroup: true },
      { title: 'Налобні ліхтарики та батарейки', category: 'gear', isGroup: true },
      { title: 'Трекінгові палиці', category: 'gear', isGroup: false },
      { title: 'Потужні павербанки (від 20 000 mAh)', category: 'electronics', isGroup: true },
      { title: 'Термос для гарячого чаю з ягодами', category: 'food', isGroup: true },
    ],
  },

  sea_lake: {
    name: 'Озерний Релакс: Шацькі озера, Світязь & Каяки',
    destination: 'Озеро Світязь, Шацький національний парк',
    currency: 'UAH',
    description: 'Найглибше озеро України з кришталевою лікувальною водою, заходи сонця на сапбордах, смачні чорничні пончики та затишні вечори з барбекю.',
    center: { lat: 51.5050, lng: 23.8650 },
    dailyBudgetDefault: {
      economy: 1000,
      standard: 2000,
      premium: 3800,
    },
    landmarks: [
      {
        title: 'Приїзд та поселення в котедж на березі',
        location: 'Урочище Гряда, Світязь',
        lat: 51.5129,
        lng: 23.8905,
        time: '12:00',
        notes: 'Перше знайомство з озером, купання та оренда лежаків',
        cost: 400,
      },
      {
        title: 'Легендарні шацькі пончики з ожиною та згущенкою',
        location: 'Центральний пляж Світязя',
        lat: 51.4969,
        lng: 23.8389,
        time: '16:00',
        notes: 'Справжній гастрономічний символ Волині прямо з рук місцевих господинь',
        cost: 180,
      },
      {
        title: 'Сплав на каяках та SUP-бордах вздовж набережної',
        location: 'Набережна с. Світязь, причал каяків',
        lat: 51.4980,
        lng: 23.8420,
        time: '10:00',
        notes: 'Заплив уздовж мальовничої берегової лінії, чиста вода',
        cost: 800,
      },
      {
        title: 'Веломаршрут довкола озера Пісочне через хвойні бори',
        location: 'Озеро Пісочне, санаторій Лісова Пісня',
        lat: 51.5678,
        lng: 23.9143,
        time: '15:00',
        notes: 'Смарагдова прозора вода зі сріблом та гліцерином, цілюще соснове повітря',
        cost: 350,
      },
      {
        title: 'Вечірнє барбекю та ватра на березі',
        location: 'Котеджне містечко Шацьк',
        lat: 51.4909,
        lng: 23.9219,
        time: '19:30',
        notes: 'Спільна вечеря, свіжа запечена риба, гітара біля вогню',
        cost: 950,
      },
    ],
    gear: [
      { title: 'Сонцезахисний крем (SPF 50) та пантенол', category: 'first_aid', isGroup: true },
      { title: 'Репеленти та спреї від комарів', category: 'gear', isGroup: true },
      { title: 'Швидкосохнучі пляжні рушники', category: 'clothing', isGroup: false },
      { title: 'Водонепроникний чохол для телефону', category: 'electronics', isGroup: false },
      { title: 'Мангал, шампури та решітка', category: 'gear', isGroup: true },
      { title: 'Пляжні капелюхи та сонцезахисні окуляри', category: 'clothing', isGroup: false },
    ],
  },

  abroad: {
    name: 'Євротур: Королівський Краків, Замок Вавель & Казімєж',
    destination: 'Краків, Малопольське воєводство, Польща',
    currency: 'EUR',
    description: 'Бруківка Старого Міста, величний королівський замок над Віслою, богемні дворики єврейського кварталу та вечірні запеканки.',
    center: { lat: 50.061, lng: 19.938 },
    dailyBudgetDefault: {
      economy: 45,
      standard: 85,
      premium: 160,
    },
    landmarks: [
      {
        title: 'Прибуття на Dworzec Główny та поселення в Stare Miasto',
        location: 'Kraków Główny',
        lat: 50.066,
        lng: 19.948,
        time: '11:00',
        notes: 'Купівля проїзних квитків та кава з круасаном',
        cost: 25,
      },
      {
        title: 'Головна площа Rynek Główny, Сукенниці та Маріацький костел',
        location: 'Rynek Główny, Kraków',
        lat: 50.061,
        lng: 19.937,
        time: '14:00',
        notes: 'Слухаємо хейнал сурмача на вежі о 15:00, фото біля памʼятника Міцкевичу',
        cost: 30,
      },
      {
        title: 'Королівський замок Вавель та печера Вавельського Дракона',
        location: 'Wawel Royal Castle',
        lat: 50.054,
        lng: 19.936,
        time: '10:00',
        notes: 'Внутрішній ренесансний дворик, вид на набережну Вісли',
        cost: 45,
      },
      {
        title: 'Богемний вечір у кварталі Казімєж & запеканка на Plac Nowy',
        location: 'Plac Nowy, Kazimierz',
        lat: 50.051,
        lng: 19.945,
        time: '18:30',
        notes: 'Культові гарячі запеканки в Округляку, затишні свічкові кавʼярні',
        cost: 40,
      },
      {
        title: 'Панорама Кракова з кургану Костюшка',
        location: 'Kopiec Kościuszki',
        lat: 50.054,
        lng: 19.893,
        time: '12:00',
        notes: 'Найкраща висотна панорама на все місто та долину Вісли',
        cost: 20,
      },
    ],
    gear: [
      { title: 'Біометричні паспорти та броні житла', category: 'documents', isGroup: false },
      { title: 'Туристичне медичне страхування', category: 'documents', isGroup: false },
      { title: 'Банківські картки в EUR або мультивалютні (Monobank/Revolut)', category: 'other', isGroup: false },
      { title: 'Зручні міські кросівки для бруківки (15-20 тис. кроків на день)', category: 'clothing', isGroup: false },
      { title: 'Портативний акумулятор та євро-адаптер', category: 'electronics', isGroup: true },
    ],
  },

  city_culture: {
    name: 'Культурний Сіті-Брейк: Легенди Львова, Дахи & Аромат Кави',
    destination: 'Львів, Старе Місто, Україна',
    currency: 'UAH',
    description: 'Атмосфера львівських двориків, найкращі спешелті-кавʼярні, панорами з Високого Замку, класична опера та авторські деруни.',
    center: { lat: 49.842, lng: 24.031 },
    dailyBudgetDefault: {
      economy: 900,
      standard: 1800,
      premium: 3500,
    },
    landmarks: [
      {
        title: 'Зустріч на площі Ринок та підйом на Ратушу',
        location: 'Площа Ринок, 1, Львів',
        lat: 49.842,
        lng: 24.031,
        time: '10:30',
        notes: '408 сходинок на вежу заради 360-градусної панорами черепичних дахів',
        cost: 150,
      },
      {
        title: 'Кавова дегустація та запаяна кава в копальні',
        location: 'Львівська копальня кави',
        lat: 49.841,
        lng: 24.033,
        time: '14:00',
        notes: 'Шоу з вогнем у підземеллі та свіжообсмажена арабіка',
        cost: 320,
      },
      {
        title: 'Захід сонця на оглядовому майданчику Високого Замку',
        location: 'Парк Високий Замок',
        lat: 49.848,
        lng: 24.039,
        time: '18:00',
        notes: 'Золота година над містом, вид на собори святого Юра та Домініканський',
        cost: 0,
      },
      {
        title: 'Екскурсія Вірменським кварталом та двориками',
        location: 'Вірменський кафедральний собор',
        lat: 49.843,
        lng: 24.031,
        time: '11:00',
        notes: 'Старовинні фрески Розена, камʼяні колони XIV століття',
        cost: 100,
      },
      {
        title: 'Вечеря в авторському ресторані галицької кухні',
        location: 'вул. Лесі Українки, Львів',
        lat: 49.844,
        lng: 24.029,
        time: '19:30',
        notes: 'Зупа з білих грибів, палюшки з бринзою, наливки',
        cost: 950,
      },
    ],
    gear: [
      { title: 'Зручне взуття для львівської камʼяниці', category: 'clothing', isGroup: false },
      { title: 'Стильна парасолька або дощовик', category: 'clothing', isGroup: false },
      { title: 'Бездротові навушники для аудіогідів', category: 'electronics', isGroup: false },
      { title: 'Міні-аптечка від головного болю', category: 'first_aid', isGroup: true },
    ],
  },

  nature_camp: {
    name: 'Дика Природа: Дністровський Каньйон, Бакота & Кемпінг',
    destination: 'Бакота - Дністровський каньйон, Поділля',
    currency: 'UAH',
    description: 'Українська Атлантида, затоплене село, білосніжні скелі над велетенським водосховищем, нічне вогнище біля намету та ранковий туман.',
    center: { lat: 48.583, lng: 26.998 },
    dailyBudgetDefault: {
      economy: 800,
      standard: 1500,
      premium: 2800,
    },
    landmarks: [
      {
        title: 'Прибуття на оглядовий майданчик Бакоти',
        location: 'Бакотська затока, Хмельниччина',
        lat: 48.583,
        lng: 26.998,
        time: '12:00',
        notes: 'Грандіозна панорама затоки, встановлення наметового табору',
        cost: 200,
      },
      {
        title: 'Спуск до скельно-печерного монастиря XI століття',
        location: 'Бакотський скельний монастир',
        lat: 48.585,
        lng: 27.001,
        time: '15:30',
        notes: 'Цілющі джерела з кремнієвою водою, стародавні печери ченців',
        cost: 100,
      },
      {
        title: 'Водна прогулянка на катері каньйоном Дністра',
        location: 'Причал Бакота',
        lat: 48.580,
        lng: 26.992,
        time: '10:00',
        notes: 'Височенні скелі стіною понад 100 метрів над водною гладдю',
        cost: 1200,
      },
      {
        title: 'Зустріч світанку над каньйоном та ранкова кава на пальнику',
        location: 'Біла скеля Бакоти',
        lat: 48.587,
        lng: 26.995,
        time: '05:45',
        notes: 'Неймовірне сходження сонця крізь вранішній туман над водою',
        cost: 0,
      },
    ],
    gear: [
      { title: 'Двошаровий намет та кілочки', category: 'gear', isGroup: true },
      { title: 'Спальні мішки (комфорт +5°C) та каремати', category: 'gear', isGroup: false },
      { title: 'Газовий пальник, балон та туристичний казанок', category: 'gear', isGroup: true },
      { title: 'Запас питної води (бутель 10л)', category: 'food', isGroup: true },
      { title: 'Сміттєві мішки високої щільності (Leave No Trace)', category: 'gear', isGroup: true },
      { title: 'Теплі фліси на вечір біля води', category: 'clothing', isGroup: false },
    ],
  },
};

/**
 * Generates a context-aware description that adapts to the actual destination
 * instead of using the blueprint's hardcoded one.
 */
function buildDescription(
  customLocation: string | undefined,
  locationType: TripLocationCategory,
  blueprintDescription: string,
): string {
  const loc = customLocation?.trim();
  if (!loc) return blueprintDescription;

  // Known city descriptions — iconic & recognizable
  const CITY_DESCRIPTIONS: Record<string, string> = {
    // World
    'нью-йорк': 'Хмарочоси Мангеттену, Статуя Свободи, Центральний парк, Бродвейські шоу та легендарна нью-йоркська піца.',
    'new york': 'Хмарочоси Мангеттену, Статуя Свободи, Центральний парк, Бродвейські шоу та легендарна нью-йоркська піца.',
    'париж': 'Ейфелева вежа, Лувр, романтичні набережні Сени, круасани в затишних кафе та прогулянки Монмартром.',
    'paris': 'Ейфелева вежа, Лувр, романтичні набережні Сени, круасани в затишних кафе та прогулянки Монмартром.',
    'лондон': 'Біг-Бен, Тауерський міст, Букінгемський палац, пінта ельну в пабі та Камден-маркет.',
    'london': 'Біг-Бен, Тауерський міст, Букінгемський палац, пінта ельну в пабі та Камден-маркет.',
    'рим': 'Колізей, фонтан Тревi, Ватикан, справжня неаполітанська піца та прогулянки вузькими вуличками Трастевере.',
    'rome': 'Колізей, фонтан Тревi, Ватикан, справжня неаполітанська піца та прогулянки вузькими вуличками Трастевере.',
    'барселона': 'Саграда Фамілія, парк Гуель, пляж Барселонета, тапас-бари на Ла Рамблі та архітектура Гауді.',
    'barcelona': 'Саграда Фамілія, парк Гуель, пляж Барселонета, тапас-бари на Ла Рамблі та архітектура Гауді.',
    'стамбул': 'Айя-Софія, Блакитна мечеть, Гранд-Базар, круїз по Босфору та турецький сніданок на терасі.',
    'istanbul': 'Айя-Софія, Блакитна мечеть, Гранд-Базар, круїз по Босфору та турецький сніданок на терасі.',
    'токіо': 'Неонові вулиці Сібуї, храм Сенсо-дзі, суші-бари, парк Уено, вид на Фудзі та японська гостинність.',
    'tokyo': 'Неонові вулиці Сібуї, храм Сенсо-дзі, суші-бари, парк Уено, вид на Фудзі та японська гостинність.',
    'відень': 'Шенбрунн, Собор Святого Стефана, віденська кава з тортом Захер та вечір у Штаатсопер.',
    'vienna': 'Шенбрунн, Собор Святого Стефана, віденська кава з тортом Захер та вечір у Штаатсопер.',
    'прага': 'Карлів міст, Староміська площа, Празький Град, чеське пиво у затишних пивницях та вечірній вид з Петржіна.',
    'prague': 'Карлів міст, Староміська площа, Празький Град, чеське пиво у затишних пивницях та вечірній вид з Петржіна.',
    'амстердам': 'Канали, музей Ван Гога, Рейксмюсеум, велосипедні прогулянки та яскраві квіткові ринки.',
    'amsterdam': 'Канали, музей Ван Гога, Рейксмюсеум, велосипедні прогулянки та яскраві квіткові ринки.',
    'берлін': 'Бранденбурзькі ворота, Музейний острів, Берлінська стіна, стріт-арт та кебаб-культура.',
    'berlin': 'Бранденбурзькі ворота, Музейний острів, Берлінська стіна, стріт-арт та кебаб-культура.',
    'варшава': 'Відбудоване Старе Місто, палац культури, польські пєроґи, парк Лазєнки та нічне життя.',
    'warsaw': 'Відбудоване Старе Місто, палац культури, польські пєроґи, парк Лазєнки та нічне життя.',
    'будапешт': 'Парламент на Дунаї, купальні Сечені, руїн-бари, Рибацький бастіон та угорський гуляш.',
    'budapest': 'Парламент на Дунаї, купальні Сечені, руїн-бари, Рибацький бастіон та угорський гуляш.',
    'дубай': 'Бурдж Халіфа, Palm Jumeirah, золоті пустелі, шопінг-моли та фонтанне шоу під зорями.',
    'dubai': 'Бурдж Халіфа, Palm Jumeirah, золоті пустелі, шопінг-моли та фонтанне шоу під зорями.',
    'лісабон': 'Жовті трамваї, мостеці Белен, пастейш-де-ната, фаду-бари та панорами з мірадорів.',
    'lisbon': 'Жовті трамваї, мостеці Белен, пастейш-де-ната, фаду-бари та панорами з мірадорів.',
    'мадрид': 'Музей Прадо, Ретіро-парк, тапас-культура, Пуерта-дель-Соль та вечірній Гран-Віа.',
    'madrid': 'Музей Прадо, Ретіро-парк, тапас-культура, Пуерта-дель-Соль та вечірній Гран-Віа.',
    'мюнхен': 'Марієнплац, Англійський сад, баварські пивні зали, Альянц Арена та альпійські панорами.',
    'munich': 'Марієнплац, Англійський сад, баварські пивні зали, Альянц Арена та альпійські панорами.',
    // Ukraine
    'одеса': 'Потьомкінські сходи, Дерибасівська, морські прогулянки, одеський гумор та свіжі мідії на Ланжероні.',
    'київ': 'Золоті куполи Лаври, Андріївський узвіз, фунікулер, краєвиди Дніпра та вечірній Поділ.',
    'харків': 'Площа Свободи, Шевченківський гай, парк Горького, стріт-арт та динамічна кавова сцена.',
    'дніпро': 'Набережна Дніпра, Монастирський острів, парк Шевченка, індустріальний шарм та вечірні мости.',
    'запоріжжя': 'Острів Хортиця, козацькі легенди, Дніпрогес, запорізькі степи та вечір на набережній.',
  };

  const locLower = loc.toLowerCase();
  const matched = CITY_DESCRIPTIONS[locLower];
  if (matched) return matched;

  // Generic context-aware fallback based on location category
  const CATEGORY_FALLBACKS: Record<TripLocationCategory, string> = {
    mountains: `Гірські пейзажі ${loc}, свіже повітря, трекінгові стежки та затишні вечори з видом на вершини.`,
    sea_lake: `Кришталева вода ${loc}, пляжний відпочинок, водні розваги та захід сонця над водою.`,
    abroad: `Відкрийте ${loc}: архітектура, місцева кухня, культурні пам'ятки та незабутні враження.`,
    city_culture: `Культурне серце ${loc}: архітектура, музеї, найкращі ресторани та атмосфера живого міста.`,
    nature_camp: `Дика природа ${loc}: кемпінг під зорями, пішохідні маршрути та єднання з природою.`,
  };

  return CATEGORY_FALLBACKS[locationType] || `Подорож до ${loc} — нові місця, враження та спогади.`;
}

/**
 * Procedural AI Generator function:
 * Synthesizes a completely customized Trip object from user criteria.
 */
export function generateAiTrip(options: AiTripOptions): Trip {
  const {
    locationType,
    customLocation,
    budgetTier,
    customBudget,
    durationDays = 3,
    partySize = 4,
    vibe,
    startDate,
  } = options;

  const blueprint = BLUEPRINTS[locationType] || BLUEPRINTS.mountains;
  const tripStart = startDate ? new Date(startDate) : new Date(Date.now() + 86400000 * 3); // 3 days from now
  const tripEnd = new Date(tripStart.getTime() + (durationDays - 1) * 86400000);

  const startIso = tripStart.toISOString().split('T')[0];
  const endIso = tripEnd.toISOString().split('T')[0];

  const destination = customLocation?.trim() || blueprint.destination;
  const currency = blueprint.currency;

  // Generate participants
  const participantsCount = Math.min(Math.max(partySize, 2), 8);
  const participants: Participant[] = [];
  for (let i = 0; i < participantsCount; i++) {
    participants.push({
      id: `p-${Date.now()}-${i + 1}`,
      name: DEFAULT_NAMES[i] || `Друг ${i + 1}`,
      avatarColor: AVATAR_COLORS[i % AVATAR_COLORS.length],
    });
  }

  // Calculate budget
  const perPersonDaily = blueprint.dailyBudgetDefault[budgetTier];
  const totalCalculated = customBudget && customBudget > 0
    ? customBudget
    : perPersonDaily * participantsCount * durationDays;

  const dailyBudgetLimit = Math.round(totalCalculated / durationDays);

  const tripId = `trip-ai-${Date.now()}`;

  // Generate day-by-day itinerary
  const itinerary: ItineraryItem[] = [];
  const landmarks = [...blueprint.landmarks];

  // Distribute landmarks across the days
  for (let day = 1; day <= durationDays; day++) {
    // Pick 1-2 landmarks for this day
    const landmarkIndex = (day - 1) % landmarks.length;
    const l1 = landmarks[landmarkIndex];
    if (l1) {
      itinerary.push({
        id: `it-${Date.now()}-d${day}-1`,
        tripId,
        dayNumber: day,
        time: l1.time,
        title: l1.title,
        location: l1.location,
        lat: l1.lat,
        lng: l1.lng,
        notes: l1.notes,
        costEstimate: l1.cost,
        status: day === 1 ? 'visited' : 'planned',
      });
    }

    // Add evening or secondary landmark if available
    const nextIndex = (day * 2) % landmarks.length;
    if (nextIndex !== landmarkIndex && landmarks[nextIndex]) {
      const l2 = landmarks[nextIndex];
      itinerary.push({
        id: `it-${Date.now()}-d${day}-2`,
        tripId,
        dayNumber: day,
        time: '17:00',
        title: l2.title,
        location: l2.location,
        lat: Number((l2.lat + 0.005).toFixed(4)),
        lng: Number((l2.lng + 0.005).toFixed(4)),
        notes: l2.notes,
        costEstimate: l2.cost,
        status: 'planned',
      });
    }
  }

  // Generate packing list
  const packingList: PackingItem[] = blueprint.gear.map((item, index) => ({
    id: `pk-${Date.now()}-${index + 1}`,
    tripId,
    title: item.title,
    category: item.category,
    isGroupItem: item.isGroup,
    assignedToParticipantId: item.isGroup ? participants[index % participants.length]?.id : undefined,
    isPacked: index < 2,
  }));

  // New AI trips start with 0 recorded expenses so users log receipts in real-time
  const expenses: Expense[] = [];

  // Title refinement based on vibe
  let tripTitle = blueprint.name;
  if (customLocation?.trim()) {
    tripTitle = `Подорож: ${customLocation.trim()} (${durationDays} дн.)`;
  } else if (vibe === 'active') {
    tripTitle = `${blueprint.name} [Активний тур]`;
  } else if (vibe === 'relax') {
    tripTitle = `${blueprint.name} [Relax & Spa]`;
  }

  return {
    id: tripId,
    name: tripTitle,
    destination,
    description: `${buildDescription(customLocation, locationType, blueprint.description)} Згенеровано AI TripSplit під бюджет ${totalCalculated.toLocaleString('uk-UA')} ${currency} для ${participants.length} друзів.`,
    baseCurrency: currency,
    startDate: startIso,
    endDate: endIso,
    budget: {
      totalBudget: totalCalculated,
      dailyBudgetLimit,
      categoryBudgets: (options.categoryBudgets as Partial<Record<ExpenseCategory, number>>) || {
        accommodation: Math.round(totalCalculated * 0.40),
        transport: Math.round(totalCalculated * 0.20),
        food_drinks: Math.round(totalCalculated * 0.25),
        entertainment: Math.round(totalCalculated * 0.15),
      },
    },
    participants,
    expenses,
    settlements: [],
    itinerary,
    packingList,
    groupKitty: {
      isEnabled: false,
      contributions: [],
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}
