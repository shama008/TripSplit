/**
 * Smart Receipt and Bank Statement Parser for TripSplit
 *
 * Extracts clean expense title, amount, currency, category, and date from:
 * - Monobank push notifications / statement text
 * - Privat24 SMS & push messages
 * - European banking notifications (Revolut, Millennium, Santander, PKO)
 * - Raw supermarket/cafe printed receipt copy-paste
 * - Casual human shorthand notes (e.g. "вечеря в колибі 850 грн 02.11")
 */

import { CurrencyCode, ExpenseCategory } from './types';

export interface ParsedReceipt {
  rawText: string;
  title: string;
  amount: number | null;
  currency: CurrencyCode;
  category: ExpenseCategory;
  date: string; // ISO date YYYY-MM-DD
  confidence: {
    amount: boolean;
    title: boolean;
    category: boolean;
    date: boolean;
  };
  detectedMerchant?: string;
  notes?: string;
}

// ─── Dictionaries for Category & Merchant Detection ──────────────────────────

interface KeywordCategoryRule {
  category: ExpenseCategory;
  keywords: string[];
}

const CATEGORY_RULES: KeywordCategoryRule[] = [
  {
    category: 'food_drinks',
    keywords: [
      // Supermarkets & Grocery
      'сільпо', 'silpo', 'атб', 'atb', 'новус', 'novus', 'ашан', 'auchan', 'варус', 'varus',
      'фора', 'fora', 'метро', 'metro', 'eko', 'еко-маркет', 'biedronka', 'бедронка', 'zabka',
      'жабка', 'lidl', 'лідл', 'carrefour', 'kaufland', 'aldi', 'tesco', 'супермаркет', 'маркет',
      'гастроном', 'продукти', 'магазин', 'базар', 'ринок', 'смаколик', 'ярмарок',
      // Dining & Cafes
      'ресторан', 'restaurant', 'кафе', 'cafe', 'кавʼярня', 'кав\'ярня', 'coffee', 'копальня',
      'кнайпа', 'бар', 'bar', 'паб', 'pub', 'піца', 'pizza', 'піцерія', 'суші', 'sushi',
      'макдональдз', 'mcdonalds', "mcdonald's", 'kfc', 'бургер', 'burger', 'шаурма', 'пекарня',
      'bakery', 'пончики', 'десерти', 'банош', 'обід', 'вечеря', 'сніданок', 'їжа', 'напої',
      'пиво', 'вино', 'ланч', 'коктейль', 'шашлик', 'стейк', 'кава', 'круасан', 'запеканка',
      'запіканка', 'форель', 'гриль', 'їдальня', 'столова',
    ],
  },
  {
    category: 'transport',
    keywords: [
      // Fuel & Gas stations
      'wog', 'вог', 'окко', 'okko', 'брсм', 'brsm', 'кло', 'klo', 'socar', 'сокар', 'shell',
      'шелл', 'авіас', 'avias', 'укрнафта', 'petrol', 'азс', 'пальне', 'бензин', 'дизель', 'газ',
      // Transit & Rides
      'укрзалізниця', 'ukrzaliznytsia', 'ukrzaliznytsya', 'uz', 'pkp', 'intercity', 'інтерсіті', 'потяг', 'train', 'квитки', 'tickets',
      'uber', 'убер', 'bolt', 'болт', 'uklon', 'уклон', 'таксі', 'taxi', 'парковка', 'parking',
      'паркінг', 'автобус', 'bus', 'маршрутка', 'метро', 'трамвай', 'проїзд', 'мито', 'авіа',
      'ryanair', 'wizzair', 'flight', 'паром', 'трансфер', 'блаблакар', 'blablacar',
    ],
  },
  {
    category: 'accommodation',
    keywords: [
      'booking', 'букінг', 'airbnb', 'еірбнб', 'готель', 'hotel', 'шале', 'chalet', 'котедж',
      'cottage', 'хостел', 'hostel', 'кемпінг', 'camping', 'намет', 'апартаменти', 'apartments',
      'житло', 'проживання', 'доба', 'подобово', 'номер', 'заїзд', 'вілла', 'садиба',
    ],
  },
  {
    category: 'entertainment',
    keywords: [
      'скіпас', 'skipass', 'підйомник', 'витяг', 'лижі', 'ski', 'сноуборд', 'прокат', 'чан',
      'чани', 'сауна', 'баня', 'лазня', 'спа', 'spa', 'термальні', 'каяк', 'каяки', 'сап', 'sup',
      'байдарки', 'музей', 'museum', 'екскурсія', 'tour', 'замок', 'фортеця', 'печера', 'аквапарк',
      'боулінг', 'кіно', 'театр', 'концерт', 'квест', 'фестиваль', 'оглядовий майданчик',
    ],
  },
  {
    category: 'shopping',
    keywords: [
      'трц', 'молл', 'mall', 'zara', 'h&m', 'reserved', 'сувеніри', 'souvenirs', 'одяг', 'взуття',
      'спортмастер', 'decathlon', 'декатлон', 'подарунки', 'магазин одягу', 'вишиванка',
    ],
  },
  {
    category: 'services',
    keywords: [
      'аптека', 'pharmacy', 'ліки', 'страховка', 'insurance', 'послуги', 'гід', 'екскурсовод',
      'пральня', 'сімка', 'sim', 'звʼязок', 'kyivstar', 'vodafone', 'lifecell', 'роумінг',
    ],
  },
];

// Common cleanup patterns (prefixes/suffixes in SMS & banking notifications)
const BANK_NOISE_REGEX = [
  /баланс[\s\S]*$/i,
  /balance[\s\S]*$/i,
  /залишок[\s\S]*$/i,
  /доступно[\s\S]*$/i,
  /картка\s*[*xX\d]+/gi,
  /karta\s*[*xX\d]+/gi,
  /\b\d{4}\s*[*xX]{4}\s*[*xX]{4}\s*\d{4}\b/g, // card numbers
  /успішна оплата/gi,
  /оплата товару/gi,
  /оплата послуг/gi,
  /покупка/gi,
  /pokupka/gi,
  /oplata/gi,
  /transaktsiya/gi,
  /monobank:?/gi,
  /privatbank:?/gi,
  /приватбанк:?/gi,
  /чек\s*№?\s*\d+/gi,
  /фіскальний чек/gi,
  /термінал\s*№?\s*\w+/gi,
  /код авторизації:?\s*\w+/gi,
];

// ─── Helper Functions ────────────────────────────────────────────────────────

const UKRAINIAN_MONTHS: Record<string, string> = {
  січ: '01', січень: '01', січня: '01',
  лют: '02', лютий: '02', лютого: '02',
  бер: '03', березень: '03', березня: '03',
  квіт: '04', квітень: '04', квітня: '04',
  трав: '05', травень: '05', травня: '05',
  черв: '06', червень: '06', червня: '06',
  лип: '07', липень: '07', липня: '07',
  серп: '08', серпень: '08', серпня: '08',
  вер: '09', вересень: '09', вересня: '09',
  жовт: '10', жовтень: '10', жовтня: '10',
  лист: '11', листопад: '11', листопада: '11',
  груд: '12', грудень: '12', грудня: '12',
};

function normalizeWhitespace(str: string): string {
  return str.replace(/\s+/g, ' ').trim();
}

/**
 * Extracts CurrencyCode from text, defaulting to baseCurrency.
 */
export function extractCurrency(text: string, baseCurrency: CurrencyCode = 'UAH'): CurrencyCode {
  const lower = text.toLowerCase();

  if (/[₴]|грн|uah/i.test(lower)) return 'UAH';
  if (/[€]|eur|євро|euro/i.test(lower)) return 'EUR';
  if (/[$]|usd|долар/i.test(lower)) return 'USD';
  if (/zł|pln|зл|злотих/i.test(lower)) return 'PLN';
  if (/[£]|gbp|фунт/i.test(lower)) return 'GBP';

  return baseCurrency;
}

/**
 * Extracts the monetary amount from transaction text.
 * Filters out card numbers, dates, times, and post-transaction balance.
 */
export function extractAmount(text: string): number | null {
  // First, strip out balance section so we don't accidentally pick the remaining bank balance
  let cleanText = text;
  const balanceMatch = text.search(/баланс|balance|залишок|доступно/i);
  if (balanceMatch !== -1) {
    cleanText = text.slice(0, balanceMatch);
  }

  // Look for amount explicitly attached to currency symbols or currency words
  // e.g. "1 450.50 ₴", "350 грн", "14.20 EUR", "45 PLN", "€ 18.50", "285.00 UAH"
  const currencyAmountPatterns = [
    /([0-9]{1,3}(?:[ '\u00A0][0-9]{3})*(?:[.,][0-9]{1,2})?|[0-9]+(?:[.,][0-9]{1,2})?)\s*(?:₴|грн|uah|€|eur|zł|pln|usd|\$|gbp|£)/i,
    /(?:₴|грн|uah|€|eur|zł|pln|usd|\$|gbp|£)\s*([0-9]{1,3}(?:[ '\u00A0][0-9]{3})*(?:[.,][0-9]{1,2})?|[0-9]+(?:[.,][0-9]{1,2})?)/i,
    /(?:сума|разом|до оплати|oplata|suma|total):?\s*([0-9]{1,3}(?:[ '\u00A0][0-9]{3})*(?:[.,][0-9]{1,2})?|[0-9]+(?:[.,][0-9]{1,2})?)/i,
  ];

  for (const regex of currencyAmountPatterns) {
    const match = cleanText.match(regex);
    if (match && match[1]) {
      const parsed = parseNumberString(match[1]);
      if (parsed !== null && parsed > 0 && parsed < 10000000) {
        return parsed;
      }
    }
  }

  // Fallback: look for generic floating point numbers (avoiding years like 2026, times like 14:30)
  // Split tokens and test
  const lines = cleanText.split('\n');
  for (const line of lines) {
    const tokens = line.split(/[,\s]+/);
    for (const token of tokens) {
      if (/^\d{4}$/.test(token) && Number(token) >= 2020 && Number(token) <= 2035) {
        continue; // skip year
      }
      if (/^\d{1,2}:\d{2}$/.test(token)) {
        continue; // skip time
      }
      const num = parseNumberString(token);
      if (num !== null && num > 0 && num < 10000000) {
        return num;
      }
    }
  }

  return null;
}

function parseNumberString(str: string): number | null {
  if (!str) return null;
  // Clean whitespace and thousand separators (spaces, apostrophes)
  const cleaned = str.replace(/[' \u00A0]/g, '').replace(',', '.');
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
}

/**
 * Extracts date in ISO format YYYY-MM-DD.
 * Defaults to current date if not specified.
 */
export function extractDate(text: string): { date: string; found: boolean } {
  const today = new Date().toISOString().split('T')[0];
  const currentYear = new Date().getFullYear();

  // 1. Check relative words: "вчора", "сьогодні"
  if (/вчора|yesterday/i.test(text)) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    return { date: yesterday, found: true };
  }
  if (/сьогодні|today/i.test(text)) {
    return { date: today, found: true };
  }

  // 2. YYYY-MM-DD
  const isoMatch = text.match(/\b(202\d)-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b/);
  if (isoMatch) {
    return { date: isoMatch[0], found: true };
  }

  // 3. DD.MM.YYYY or DD/MM/YYYY
  const dmyMatch = text.match(/\b(0?[1-9]|[12]\d|3[01])[./](0?[1-9]|1[0-2])[./](202\d)\b/);
  if (dmyMatch) {
    const d = dmyMatch[1].padStart(2, '0');
    const m = dmyMatch[2].padStart(2, '0');
    const y = dmyMatch[3];
    return { date: `${y}-${m}-${d}`, found: true };
  }

  // 4. DD.MM (without year, assume current year)
  const dmMatch = text.match(/\b(0?[1-9]|[12]\d|3[01])[./](0?[1-9]|1[0-2])\b/);
  if (dmMatch) {
    const d = dmMatch[1].padStart(2, '0');
    const m = dmMatch[2].padStart(2, '0');
    return { date: `${currentYear}-${m}-${d}`, found: true };
  }

  // 5. Named months: "2 листопада", "14 травня 2026"
  const monthMatch = text.match(
    /\b(0?[1-9]|[12]\d|3[01])\s+([а-яіїєґa-z]{3,10})(?:\s+(202\d))?\b/i
  );
  if (monthMatch) {
    const day = monthMatch[1].padStart(2, '0');
    const monthWord = monthMatch[2].toLowerCase();
    const year = monthMatch[3] || String(currentYear);

    for (const [key, val] of Object.entries(UKRAINIAN_MONTHS)) {
      if (monthWord.startsWith(key)) {
        return { date: `${year}-${val}-${day}`, found: true };
      }
    }
  }

  return { date: today, found: false };
}

/**
 * Detects expense category based on keywords, brand names and context.
 */
export function detectCategory(text: string): ExpenseCategory {
  const lower = text.toLowerCase();

  for (const rule of CATEGORY_RULES) {
    for (const kw of rule.keywords) {
      // Word boundary check or substring match for distinct brands
      const regex = new RegExp(`(^|[^а-яіїєґa-z0-9])${kw}([^а-яіїєґa-z0-9]|$)`, 'i');
      if (regex.test(lower)) {
        return rule.category;
      }
    }
  }

  return 'other';
}

/**
 * Extracts a clean, user-friendly merchant / expense title from messy notification text.
 */
export function extractTitle(text: string, category: ExpenseCategory): string {
  // 1. Remove noise patterns
  let clean = text;
  for (const pattern of BANK_NOISE_REGEX) {
    clean = clean.replace(pattern, ' ');
  }

  // 2. Remove amount tokens and currency signs
  clean = clean.replace(
    /\b\d{1,3}(?:[ '\u00A0]\d{3})*(?:[.,]\d{1,2})?\s*(?:₴|грн|uah|€|eur|zł|pln|usd|\$|gbp|£)?\b/gi,
    ' '
  );
  clean = clean.replace(/[₴€$£]|грн|uah|eur|pln|usd|gbp/gi, ' ');

  // 3. Remove time patterns (e.g. 14:30) and date patterns
  clean = clean.replace(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g, ' ');
  clean = clean.replace(/\b\d{1,2}[./]\d{1,2}(?:[./]\d{2,4})?\b/g, ' ');

  // 4. Clean punctuation and whitespace
  clean = clean.replace(/[:;,\-_*#]+/g, ' ');
  clean = normalizeWhitespace(clean);

  // 5. Look for known prominent merchant names in text
  const knownMerchants = [
    'Сільпо', 'АТБ', 'Новус', 'Варус', 'Ашан', 'Biedronka', 'Zabka', 'Lidl',
    'WOG', 'ОККО', 'БРСМ', 'КЛО', 'SOCAR', 'Shell',
    'Укрзалізниця', 'Uber', 'Bolt', 'Uklon', 'Booking', 'Airbnb',
    "McDonald's", 'KFC', 'Starbucks',
  ];

  for (const merchant of knownMerchants) {
    if (new RegExp(merchant, 'i').test(text)) {
      return merchant;
    }
  }

  // If first line has a meaningful string, use it
  const firstWordChunk = clean.split(/[.!?\n]/)[0]?.trim();
  if (firstWordChunk && firstWordChunk.length >= 2 && firstWordChunk.length <= 40) {
    return capitalizeFirstLetter(firstWordChunk);
  }

  // Fallback by category
  const categoryFallbackNames: Record<ExpenseCategory, string> = {
    food_drinks: 'Продукти / Кафе',
    accommodation: 'Проживання / Готель',
    transport: 'Транспорт / Пальне',
    entertainment: 'Розваги / Екскурсія',
    shopping: 'Покупки',
    services: 'Послуги',
    other: 'Витрата',
  };

  return categoryFallbackNames[category];
}

function capitalizeFirstLetter(str: string): string {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// ─── Main Public API ─────────────────────────────────────────────────────────

/**
 * Universal parser taking any raw text (receipt, bank notification, SMS, shorthand)
 * and extracting structured expense parameters.
 */
export function parseReceiptText(
  rawText: string,
  baseCurrency: CurrencyCode = 'UAH'
): ParsedReceipt {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      rawText: '',
      title: 'Нова витрата',
      amount: null,
      currency: baseCurrency,
      category: 'other',
      date: new Date().toISOString().split('T')[0],
      confidence: { amount: false, title: false, category: false, date: false },
    };
  }

  const amount = extractAmount(trimmed);
  const currency = extractCurrency(trimmed, baseCurrency);
  const category = detectCategory(trimmed);
  const dateResult = extractDate(trimmed);
  const title = extractTitle(trimmed, category);

  return {
    rawText: trimmed,
    title,
    amount,
    currency,
    category,
    date: dateResult.date,
    confidence: {
      amount: amount !== null,
      title: title.length > 2 && title !== 'Витрата',
      category: category !== 'other',
      date: dateResult.found,
    },
  };
}
