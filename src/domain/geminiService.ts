/**
 * Gemini AI Service — Real AI trip generation via Google Gemini API.
 *
 * Sends a structured prompt with the user's free-text description and
 * returns a fully formed Trip object with itinerary, packing list,
 * budget, and real GPS coordinates.
 */

import { GoogleGenerativeAI, SchemaType, ResponseSchema } from '@google/generative-ai';
import type { Trip, CurrencyCode, ItineraryItem, PackingItem } from './types';

// ---------------------------------------------------------------------------
// LocalStorage key for the API key
// ---------------------------------------------------------------------------
const API_KEY_STORAGE_KEY = 'tripsplit_gemini_api_key';

export function getGeminiApiKey(): string | null {
  if (typeof localStorage !== 'undefined') {
    const fromStorage = localStorage.getItem(API_KEY_STORAGE_KEY);
    if (fromStorage && fromStorage.trim()) {
      return fromStorage.trim();
    }
  }
  // Optional Vite env variable fallback
  try {
    const fromEnv = (import.meta as unknown as { env?: { VITE_GEMINI_API_KEY?: string } }).env?.VITE_GEMINI_API_KEY;
    if (fromEnv && fromEnv.trim()) {
      return fromEnv.trim();
    }
  } catch {
    // Ignore in non-bundler environments
  }
  return null;
}

export function setGeminiApiKey(key: string): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(API_KEY_STORAGE_KEY, key.trim());
  }
}

export function removeGeminiApiKey(): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(API_KEY_STORAGE_KEY);
  }
}

// ---------------------------------------------------------------------------
// Avatar colors — must match the app palette
// ---------------------------------------------------------------------------
const AVATAR_COLORS = [
  '#10b981', '#6366f1', '#f59e0b', '#ec4899',
  '#0ea5e9', '#8b5cf6', '#14b8a6', '#f97316',
];

// ---------------------------------------------------------------------------
// JSON response schema for Gemini structured output
// ---------------------------------------------------------------------------
const TRIP_RESPONSE_SCHEMA: ResponseSchema = {
  type: SchemaType.OBJECT,
  properties: {
    name: { type: SchemaType.STRING, description: 'Назва подорожі українською' },
    destination: { type: SchemaType.STRING, description: 'Місто / регіон / країна призначення' },
    description: { type: SchemaType.STRING, description: 'Короткий атмосферний опис подорожі (1-2 речення), українською' },
    baseCurrency: { type: SchemaType.STRING, description: 'Код валюти: UAH, EUR, USD, PLN або GBP' },
    startDate: { type: SchemaType.STRING, description: 'Дата початку у форматі YYYY-MM-DD' },
    endDate: { type: SchemaType.STRING, description: 'Дата закінчення у форматі YYYY-MM-DD' },
    totalBudget: { type: SchemaType.NUMBER, description: 'Загальний бюджет подорожі у базовій валюті' },
    dailyBudgetLimit: { type: SchemaType.NUMBER, description: 'Денний ліміт витрат' },
    participants: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          name: { type: SchemaType.STRING },
        },
        required: ['name'],
      },
    },
    itinerary: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          dayNumber: { type: SchemaType.NUMBER },
          time: { type: SchemaType.STRING, description: 'Час у форматі HH:MM' },
          title: { type: SchemaType.STRING, description: 'Назва активності українською' },
          location: { type: SchemaType.STRING, description: 'Назва місця' },
          lat: { type: SchemaType.NUMBER, description: 'GPS широта (latitude). Має бути точна координата реального місця НА СУШІ, а не у воді.' },
          lng: { type: SchemaType.NUMBER, description: 'GPS довгота (longitude). Має бути точна координата реального місця НА СУШІ, а не у воді.' },
          notes: { type: SchemaType.STRING },
          costEstimate: { type: SchemaType.NUMBER },
        },
        required: ['dayNumber', 'time', 'title', 'location', 'lat', 'lng'],
      },
    },
    packingList: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          title: { type: SchemaType.STRING, description: 'Назва речі українською' },
          category: {
            type: SchemaType.STRING,
            description: 'Категорія: documents, clothing, gear, first_aid, food, electronics, other',
          },
          isGroupItem: { type: SchemaType.BOOLEAN, description: 'true — спільна річ на групу, false — особиста' },
        },
        required: ['title', 'category', 'isGroupItem'],
      },
    },
  },
  required: [
    'name', 'destination', 'description', 'baseCurrency',
    'startDate', 'endDate', 'totalBudget', 'dailyBudgetLimit',
    'participants', 'itinerary', 'packingList',
  ],
};

// ---------------------------------------------------------------------------
// System prompt — instructs Gemini on what to generate
// ---------------------------------------------------------------------------
function buildSystemPrompt(): string {
  return `Ти — AI асистент для планування групових подорожей у застосунку TripSplit.
Відповідай ТІЛЬКИ українською мовою.

Правила:
1. Генеруй реалістичний, детальний маршрут подорожі з реальними місцями.
2. GPS координати ОБОВ'ЯЗКОВО мають бути точними координатами реальних місць (парків, ресторанів, визначних пам'яток тощо). НІКОЛИ не ставити координати у воді або в полі — тільки на реальних об'єктах.
3. Кожен день подорожі має мати 2-3 активності з різним часом.
4. Чек-лист речей має бути практичним та адаптованим під тип подорожі.
5. Бюджет має бути реалістичним для обраного рівня комфорту.
6. Назви місць — реальні, перевірені. Якщо це відоме місто, використовуй справжні ресторани, музеї, парки.
7. Якщо користувач не вказав кількість учасників, за замовчуванням 4 людини.
8. Якщо не вказана дата — починай з найближчого вихідного.
9. baseCurrency: для України — UAH, Польщі/Європи — EUR, США/Канади — USD, Великобританії — GBP.
10. Опис подорожі має бути атмосферним, коротким (1-2 речення), без згадок AI.`;
}

// ---------------------------------------------------------------------------
// Main generation function
// ---------------------------------------------------------------------------
export interface GeminiTripOptions {
  prompt: string;
  partySize?: number;
  startDate?: string;
  durationDays?: number;
}

export async function generateTripWithGemini(options: GeminiTripOptions): Promise<Trip> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error('API ключ Gemini не налаштований. Додайте його в налаштуваннях.');
  }

  const genAI = new GoogleGenerativeAI(apiKey);

  // Build user prompt with context
  const today = new Date().toISOString().split('T')[0];
  const contextParts: string[] = [
    `Сьогоднішня дата: ${today}.`,
  ];

  if (options.partySize) {
    contextParts.push(`Кількість учасників: ${options.partySize}.`);
  }
  if (options.startDate) {
    contextParts.push(`Бажана дата початку: ${options.startDate}.`);
  }
  if (options.durationDays) {
    contextParts.push(`Бажана тривалість: ${options.durationDays} днів.`);
  }

  const fullPrompt = `${contextParts.join(' ')}\n\nЗапит користувача: ${options.prompt}`;

  // Candidate models: start with high-capacity 1.5-flash, then 3.8-flash, 2.5-flash, 1.5-pro
  const CANDIDATE_MODELS = [
    'gemini-1.5-flash',
    'gemini-3.8-flash',
    'gemini-2.5-flash',
    'gemini-1.5-pro',
  ];

  let lastError: unknown;
  let text = '';

  for (const modelName of CANDIDATE_MODELS) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: TRIP_RESPONSE_SCHEMA,
          temperature: 0.9,
        },
        systemInstruction: buildSystemPrompt(),
      });

      const result = await model.generateContent(fullPrompt);
      text = result.response.text();
      if (text) {
        break; // Success!
      }
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);

      // Stop immediately on invalid key so user can correct it
      if (
        msg.includes('API_KEY_INVALID') ||
        msg.includes('401') ||
        msg.includes('API key not valid')
      ) {
        throw err;
      }

      // For temporary model issues (503 high demand, 404 not found, 429 quota, 500 error),
      // seamlessly try the next model candidate
      continue;
    }
  }

  if (!text) {
    throw (lastError instanceof Error
      ? lastError
      : new Error('Не вдалося згенерувати подорож через Gemini.'));
  }

  // Parse JSON response
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let parsed: any;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Gemini повернув некоректну відповідь. Спробуйте ще раз.');
  }

  // Transform to Trip object
  const tripId = `trip-gemini-${Date.now()}`;
  const now = new Date().toISOString();

  const participants = (parsed.participants || []).map(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (p: any, i: number) => ({
      id: `p-${Date.now()}-${i + 1}`,
      name: p.name || `Друг ${i + 1}`,
      avatarColor: AVATAR_COLORS[i % AVATAR_COLORS.length],
    }),
  );

  const itinerary: ItineraryItem[] = (parsed.itinerary || []).map(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (item: any, i: number) => ({
      id: `it-${Date.now()}-${i + 1}`,
      tripId,
      dayNumber: item.dayNumber || 1,
      time: item.time || '10:00',
      title: item.title || 'Активність',
      location: item.location,
      lat: item.lat,
      lng: item.lng,
      notes: item.notes,
      costEstimate: item.costEstimate,
      status: 'planned' as const,
    }),
  );

  const packingList: PackingItem[] = (parsed.packingList || []).map(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (item: any, i: number) => ({
      id: `pk-${Date.now()}-${i + 1}`,
      tripId,
      title: item.title || 'Річ',
      category: item.category || 'other',
      isGroupItem: item.isGroupItem || false,
      assignedToParticipantId: item.isGroupItem
        ? participants[i % participants.length]?.id
        : undefined,
      isPacked: false,
    }),
  );

  const currency = (parsed.baseCurrency || 'UAH') as CurrencyCode;

  const trip: Trip = {
    id: tripId,
    name: parsed.name || 'AI Подорож',
    destination: parsed.destination || '',
    description: parsed.description,
    baseCurrency: currency,
    startDate: parsed.startDate,
    endDate: parsed.endDate,
    budget: {
      totalBudget: parsed.totalBudget || 0,
      dailyBudgetLimit: parsed.dailyBudgetLimit,
    },
    participants,
    expenses: [],
    settlements: [],
    itinerary,
    packingList,
    groupKitty: {
      isEnabled: false,
      contributions: [],
    },
    createdAt: now,
    updatedAt: now,
  };

  return trip;
}

