/**
 * Gemini AI Service — Real AI trip generation via Google Gemini API.
 *
 * Sends a structured prompt with the user's free-text description and
 * returns a fully formed Trip object with itinerary, packing list,
 * budget, and real GPS coordinates.
 */

import type { ResponseSchema } from '@google/generative-ai';
import type { Trip, CurrencyCode, ItineraryItem, PackingItem } from './types';

// ---------------------------------------------------------------------------
// LocalStorage key for the API key
// ---------------------------------------------------------------------------
const API_KEY_STORAGE_KEY = 'tripsplit_gemini_api_key';

export function getGeminiApiKey(): string | null {
  try {
    if (typeof sessionStorage !== 'undefined') {
      const fromSession = sessionStorage.getItem(API_KEY_STORAGE_KEY);
      if (fromSession && fromSession.trim()) {
        return fromSession.trim();
      }
    }
  } catch {
    // Ignore storage access errors
  }

  try {
    if (typeof localStorage !== 'undefined') {
      const fromStorage = localStorage.getItem(API_KEY_STORAGE_KEY);
      if (fromStorage && fromStorage.trim()) {
        return fromStorage.trim();
      }
    }
  } catch {
    // Ignore storage access errors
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

export function setGeminiApiKey(key: string, sessionOnly = false): void {
  const clean = key.trim();
  if (!clean) return;
  try {
    if (sessionOnly && typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(API_KEY_STORAGE_KEY, clean);
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(API_KEY_STORAGE_KEY);
      }
      return;
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(API_KEY_STORAGE_KEY, clean);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function removeGeminiApiKey(): void {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(API_KEY_STORAGE_KEY);
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(API_KEY_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors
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
// JSON response schema builder for Gemini structured output (keeps SDK lazy)
// ---------------------------------------------------------------------------
function buildTripResponseSchema(
  SchemaTypeEnum: typeof import('@google/generative-ai').SchemaType
): ResponseSchema {
  return {
    type: SchemaTypeEnum.OBJECT,
    properties: {
      name: { type: SchemaTypeEnum.STRING, description: 'Назва подорожі українською' },
      destination: { type: SchemaTypeEnum.STRING, description: 'Місто / регіон / країна призначення' },
      description: { type: SchemaTypeEnum.STRING, description: 'Короткий атмосферний опис подорожі (1-2 речення), українською' },
      baseCurrency: { type: SchemaTypeEnum.STRING, description: 'Код валюти: UAH, EUR, USD, PLN або GBP' },
      startDate: { type: SchemaTypeEnum.STRING, description: 'Дата початку у форматі YYYY-MM-DD' },
      endDate: { type: SchemaTypeEnum.STRING, description: 'Дата закінчення у форматі YYYY-MM-DD' },
      totalBudget: { type: SchemaTypeEnum.NUMBER, description: 'Загальний бюджет подорожі у базовій валюті' },
      dailyBudgetLimit: { type: SchemaTypeEnum.NUMBER, description: 'Денний ліміт витрат' },
      participants: {
        type: SchemaTypeEnum.ARRAY,
        items: {
          type: SchemaTypeEnum.OBJECT,
          properties: {
            name: { type: SchemaTypeEnum.STRING },
          },
          required: ['name'],
        },
      },
      itinerary: {
        type: SchemaTypeEnum.ARRAY,
        items: {
          type: SchemaTypeEnum.OBJECT,
          properties: {
            dayNumber: { type: SchemaTypeEnum.NUMBER },
            time: { type: SchemaTypeEnum.STRING, description: 'Час у форматі HH:MM' },
            title: { type: SchemaTypeEnum.STRING, description: 'Назва активності українською' },
            location: { type: SchemaTypeEnum.STRING, description: 'Назва місця' },
            lat: { type: SchemaTypeEnum.NUMBER, description: 'GPS широта (latitude). Має бути точна координата реального місця НА СУШІ, а не у воді.' },
            lng: { type: SchemaTypeEnum.NUMBER, description: 'GPS довгота (longitude). Має бути точна координата реального місця НА СУШІ, а не у воді.' },
            notes: { type: SchemaTypeEnum.STRING },
            costEstimate: { type: SchemaTypeEnum.NUMBER },
          },
          required: ['dayNumber', 'time', 'title', 'location', 'lat', 'lng'],
        },
      },
      packingList: {
        type: SchemaTypeEnum.ARRAY,
        items: {
          type: SchemaTypeEnum.OBJECT,
          properties: {
            title: { type: SchemaTypeEnum.STRING, description: 'Назва речі українською' },
            category: {
              type: SchemaTypeEnum.STRING,
              description: 'Категорія: documents, clothing, gear, first_aid, food, electronics, other',
            },
            isGroupItem: { type: SchemaTypeEnum.BOOLEAN, description: 'true — спільна річ на групу, false — особиста' },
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
}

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

/**
 * Dynamically queries Google API for models supported by the provided API key.
 * Prioritizes fast 'flash' models.
 */
async function getAvailableModels(apiKey: string): Promise<string[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models',
      {
        headers: {
          'x-goog-api-key': apiKey,
        },
        signal: controller.signal,
      }
    );
    if (!res.ok) return [];
    const data = await res.json();
    if (!data.models || !Array.isArray(data.models)) return [];

    const available = data.models
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .filter((m: any) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .map((m: any) => (typeof m.name === 'string' ? m.name.replace(/^models\//, '') : ''))
      .filter(Boolean);

    // Prioritize flash models
    available.sort((a: string, b: string) => {
      const aScore = a.includes('flash') ? 3 : a.includes('pro') ? 2 : 1;
      const bScore = b.includes('flash') ? 3 : b.includes('pro') ? 2 : 1;
      return bScore - aScore;
    });

    return available;
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export async function generateTripWithGemini(options: GeminiTripOptions): Promise<Trip> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error('API ключ Gemini не налаштований. Додайте його в налаштуваннях.');
  }

  const { GoogleGenerativeAI, SchemaType } = await import('@google/generative-ai');
  const genAI = new GoogleGenerativeAI(apiKey);
  const responseSchema = buildTripResponseSchema(SchemaType);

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

  // 1. Discover models available for this API key
  const discoveredModels = await getAvailableModels(apiKey);

  // 2. Candidates: dynamically discovered first, with solid defaults
  const CANDIDATE_MODELS = discoveredModels.length > 0
    ? discoveredModels
    : ['gemini-3.8-flash', 'gemini-3.8-pro'];

  let lastError: unknown;
  let text = '';

  for (const modelName of CANDIDATE_MODELS) {
    // Retry up to 2 times for temporary 503 high demand spikes
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema,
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

        // If 503 / high demand, pause 1.5s and retry this model once
        if ((msg.includes('503') || msg.includes('high demand') || msg.includes('overloaded')) && attempt < 2) {
          await new Promise((resolve) => setTimeout(resolve, 1500));
          continue;
        }

        // Otherwise move to next candidate model
        break;
      }
    }

    if (text) break;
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

  // Transform & strictly validate Gemini JSON output
  const validCurrencies: CurrencyCode[] = ['UAH', 'EUR', 'USD', 'PLN', 'GBP'];
  const validPackingCats = new Set(['documents', 'clothing', 'gear', 'first_aid', 'food', 'electronics', 'other']);

  const tripId = `trip-gemini-${Date.now()}`;
  const now = new Date().toISOString();

  const rawParticipants = Array.isArray(parsed.participants) && parsed.participants.length >= 2
    ? parsed.participants.slice(0, 20)
    : [{ name: 'Організатор' }, { name: 'Друг' }];

  const participants = rawParticipants.map(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (p: any, i: number) => ({
      id: `p-${Date.now()}-${i + 1}`,
      name: (typeof p?.name === 'string' && p.name.trim() ? p.name.trim() : `Друг ${i + 1}`).slice(0, 60),
      avatarColor: AVATAR_COLORS[i % AVATAR_COLORS.length],
    }),
  );

  const itinerary: ItineraryItem[] = (Array.isArray(parsed.itinerary) ? parsed.itinerary : []).slice(0, 100).map(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (item: any, i: number) => {
      const validLat = typeof item?.lat === 'number' && Number.isFinite(item.lat) && item.lat >= -90 && item.lat <= 90
        ? item.lat
        : undefined;
      const validLng = typeof item?.lng === 'number' && Number.isFinite(item.lng) && item.lng >= -180 && item.lng <= 180
        ? item.lng
        : undefined;
      const validCost = typeof item?.costEstimate === 'number' && Number.isFinite(item.costEstimate) && item.costEstimate >= 0
        ? item.costEstimate
        : undefined;
      return {
        id: `it-${Date.now()}-${i + 1}`,
        tripId,
        dayNumber: typeof item?.dayNumber === 'number' && Number.isFinite(item.dayNumber) && item.dayNumber >= 1
          ? Math.min(60, Math.floor(item.dayNumber))
          : 1,
        time: typeof item?.time === 'string' ? item.time.slice(0, 10) : '10:00',
        title: (typeof item?.title === 'string' && item.title.trim() ? item.title.trim() : 'Активність').slice(0, 150),
        location: typeof item?.location === 'string' ? item.location.trim().slice(0, 150) : undefined,
        lat: validLat,
        lng: validLng,
        notes: typeof item?.notes === 'string' ? item.notes.trim().slice(0, 400) : undefined,
        costEstimate: validCost,
        status: 'planned' as const,
      };
    },
  );

  const packingList: PackingItem[] = (Array.isArray(parsed.packingList) ? parsed.packingList : []).slice(0, 100).map(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (item: any, i: number) => ({
      id: `pk-${Date.now()}-${i + 1}`,
      tripId,
      title: (typeof item?.title === 'string' && item.title.trim() ? item.title.trim() : 'Річ').slice(0, 120),
      category: (validPackingCats.has(item?.category) ? item.category : 'other') as PackingItem['category'],
      isGroupItem: Boolean(item?.isGroupItem),
      assignedToParticipantId: item?.isGroupItem
        ? participants[i % participants.length]?.id
        : undefined,
      isPacked: false,
    }),
  );

  const currency: CurrencyCode = validCurrencies.includes(parsed.baseCurrency)
    ? parsed.baseCurrency
    : 'UAH';

  const safeTotalBudget =
    typeof parsed.totalBudget === 'number' && Number.isFinite(parsed.totalBudget) && parsed.totalBudget >= 0
      ? Math.round(parsed.totalBudget)
      : 0;
  const safeDailyLimit =
    typeof parsed.dailyBudgetLimit === 'number' && Number.isFinite(parsed.dailyBudgetLimit) && parsed.dailyBudgetLimit >= 0
      ? Math.round(parsed.dailyBudgetLimit)
      : undefined;

  const trip: Trip = {
    id: tripId,
    name: (typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : 'AI Подорож').slice(0, 120),
    destination: (typeof parsed.destination === 'string' ? parsed.destination.trim() : '').slice(0, 120),
    description: typeof parsed.description === 'string' ? parsed.description.trim().slice(0, 500) : undefined,
    baseCurrency: currency,
    startDate: typeof parsed.startDate === 'string' ? parsed.startDate.slice(0, 20) : undefined,
    endDate: typeof parsed.endDate === 'string' ? parsed.endDate.slice(0, 20) : undefined,
    budget: {
      totalBudget: safeTotalBudget,
      dailyBudgetLimit: safeDailyLimit,
      categoryBudgets: {
        accommodation: Math.round(safeTotalBudget * 0.40),
        transport: Math.round(safeTotalBudget * 0.20),
        food_drinks: Math.round(safeTotalBudget * 0.25),
        entertainment: Math.round(safeTotalBudget * 0.15),
      },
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

