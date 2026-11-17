import React, { useState, useMemo } from 'react';
import { Trip, CurrencyCode, Participant } from '../../domain/types';
import { useToast } from '../../context/ToastContext';
import {
  TripLocationCategory,
  BudgetTier,
  TripVibe,
  generateAiTrip,
} from '../../domain/aiTripGenerator';
import {
  generateTripWithGemini,
  getGeminiApiKey,
  setGeminiApiKey,
  removeGeminiApiKey,
} from '../../domain/geminiService';
import { SmartBudgetPlanner } from '../budget/SmartBudgetPlanner';
import {
  estimateTripBudget,
  BudgetComfortLevel,
  CustomExpenseItem,
} from '../../domain/tripBudgetEstimator';
import {
  X,
  Plus,
  Trash2,
  Sparkles,
  Mountain,
  Waves,
  Plane,
  Building2,
  Tent,
  Loader2,
  MapPin,
  PenTool,
  Calendar,
  Bot,
  Key,
  Eye,
  EyeOff,
  AlertCircle,
  Send,
} from 'lucide-react';

interface CreateTripModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateTrip: (newTrip: Trip) => void;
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

type CreationMode = 'gemini' | 'ai' | 'manual';

const GEMINI_PROMPT_EXAMPLES = [
  'Вікенд у Барселоні на 4 дні, 3 друзі, бюджет 800€ на людину. Хочемо пляж, тапас і Саграда Фамілію.',
  'Похід Карпатами на 3 дні, 5 людей, бюджетно. Хочемо Говерлу та озеро Бребенескул.',
  'Тиждень у Нью-Йорку, 2 людини, преміум. Бродвей, Центральний парк, найкращі ресторани.',
  'Кемпінг на Шацьких озерах, 6 друзів, каяки та барбекю.',
];

const AI_LOADING_STEPS = [
  'Аналізуємо обрану локацію та сезон...',
  'Прокладаємо оптимальний географічний маршрут з GPS-координатами...',
  'Складаємо список речей та спільну аптечку...',
  'Розраховуємо стартові чеки та добовий Burn-Rate ліміт...',
];

export function CreateTripModal({ isOpen, onClose, onCreateTrip }: CreateTripModalProps) {
  const { showToast } = useToast();
  const [mode, setMode] = useState<CreationMode>('gemini');

  // Gemini AI state
  const [geminiPrompt, setGeminiPrompt] = useState('');
  const [geminiApiKey, setGeminiApiKeyState] = useState(getGeminiApiKey() || '');
  const [sessionOnlyKey, setSessionOnlyKey] = useState(true);
  const [showApiKey, setShowApiKey] = useState(false);
  const [isGeminiGenerating, setIsGeminiGenerating] = useState(false);
  const [geminiError, setGeminiError] = useState<string | null>(null);
  const hasApiKey = !!getGeminiApiKey();

  // AI Generator state (offline fallback)
  const [locationType, setLocationType] = useState<TripLocationCategory>('mountains');
  const [customLocation, setCustomLocation] = useState('');
  const [budgetTier, setBudgetTier] = useState<BudgetTier>('standard');
  const [durationDays, setDurationDays] = useState<number>(3);
  const [partySize, setPartySize] = useState<number>(4);
  const [aiStartDate, setAiStartDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [vibe, setVibe] = useState<TripVibe>('active');
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingStepIdx, setLoadingStepIdx] = useState(0);

  const aiEndDate = useMemo(() => {
    const start = new Date(aiStartDate);
    const end = new Date(start.getTime() + (durationDays - 1) * 86400000);
    return end.toISOString().split('T')[0];
  }, [aiStartDate, durationDays]);

  // Manual Creation state
  const [name, setName] = useState('');
  const [destination, setDestination] = useState('');
  const [baseCurrency, setBaseCurrency] = useState<CurrencyCode>('UAH');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0]
  );
  const [participants, setParticipants] = useState<string[]>([
    'Я (Організатор)',
    'Друг 1',
    'Друг 2',
  ]);
  const [newParticipantInput, setNewParticipantInput] = useState('');

  // Manual Budget State
  const [manualComfortLevel, setManualComfortLevel] = useState<BudgetComfortLevel>('standard');
  const [manualOverrides, setManualOverrides] = useState<Partial<Record<'accommodation' | 'transport' | 'food_drinks' | 'entertainment', number>>>({});
  const [manualCustomExpenses, setManualCustomExpenses] = useState<CustomExpenseItem[]>([]);

  const manualDurationDays = useMemo(() => {
    if (startDate && endDate) {
      const s = new Date(startDate);
      const e = new Date(endDate);
      const diff = Math.ceil((e.getTime() - s.getTime()) / 86400000) + 1;
      if (diff > 0) return diff;
    }
    return 3;
  }, [startDate, endDate]);

  const manualBudgetBreakdown = useMemo(() => {
    return estimateTripBudget({
      durationDays: manualDurationDays,
      partySize: participants.length,
      currency: baseCurrency,
      comfortLevel: manualComfortLevel,
      destination,
      customExpenses: manualCustomExpenses,
      manualOverrides,
    });
  }, [manualDurationDays, participants.length, baseCurrency, manualComfortLevel, destination, manualCustomExpenses, manualOverrides]);

  // AI Template Budget State
  const aiCurrency: CurrencyCode = locationType === 'abroad' ? 'EUR' : 'UAH';
  const [aiCustomExpenses, setAiCustomExpenses] = useState<CustomExpenseItem[]>([]);
  const [aiOverrides, setAiOverrides] = useState<Partial<Record<'accommodation' | 'transport' | 'food_drinks' | 'entertainment', number>>>({});

  const aiBudgetBreakdown = useMemo(() => {
    return estimateTripBudget({
      durationDays,
      partySize,
      currency: aiCurrency,
      comfortLevel: budgetTier === 'economy' ? 'economy' : budgetTier === 'premium' ? 'comfort' : 'standard',
      destination: customLocation.trim() || undefined,
      customExpenses: aiCustomExpenses,
      manualOverrides: aiOverrides,
    });
  }, [durationDays, partySize, aiCurrency, budgetTier, customLocation, aiCustomExpenses, aiOverrides]);

  if (!isOpen) return null;

  const handleAddParticipant = () => {
    if (!newParticipantInput.trim()) return;
    setParticipants([...participants, newParticipantInput.trim()]);
    setNewParticipantInput('');
  };

  const handleRemoveParticipant = (index: number) => {
    if (participants.length <= 2) {
      showToast('Потрібно щонайменше 2 учасники!', 'warning');
      return;
    }
    setParticipants(participants.filter((_, i) => i !== index));
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (startDate && endDate && endDate < startDate) {
      showToast('Дата закінчення не може бути раніше дати початку', 'warning');
      return;
    }

    const baseTs = Date.now();
    const tripId = `trip-${baseTs}`;

    const formattedParticipants: Participant[] = participants.map((pName, index) => ({
      id: `p-${baseTs}-${index}`,
      name: pName,
      avatarColor: AVATAR_COLORS[index % AVATAR_COLORS.length],
    }));

    const newTrip: Trip = {
      id: tripId,
      name: name.trim(),
      destination: destination.trim() || 'Україна',
      description: `Подорож компанії (${participants.length} друзів): ${participants.join(', ')}. Прорахований бюджет: ${manualBudgetBreakdown.total.toLocaleString('uk-UA')} ${baseCurrency}.`,
      baseCurrency,
      startDate,
      endDate,
      budget: {
        totalBudget: manualBudgetBreakdown.total,
        dailyBudgetLimit: manualBudgetBreakdown.dailyTotal,
        categoryBudgets: {
          accommodation: manualBudgetBreakdown.accommodation,
          transport: manualBudgetBreakdown.transport,
          food_drinks: manualBudgetBreakdown.food_drinks,
          entertainment: manualBudgetBreakdown.entertainment,
          ...(manualCustomExpenses.length > 0
            ? manualCustomExpenses.reduce<Partial<Record<string, number>>>((acc, item) => {
                acc[item.category] = (acc[item.category] || 0) + item.amount;
                return acc;
              }, {})
            : {}),
        },
      },
      participants: formattedParticipants,
      expenses: [],
      settlements: [],
      itinerary: [
        {
          id: `it-${baseTs}-1`,
          tripId,
          dayNumber: 1,
          time: '10:00',
          title: 'Зустріч та початок подорожі',
          location: destination.trim() || 'Місце збору',
          status: 'planned',
        },
      ],
      packingList: [
        {
          id: `pk-${baseTs}-1`,
          tripId,
          title: 'Документи та гроші / картки',
          category: 'documents',
          isGroupItem: false,
          isPacked: false,
        },
        {
          id: `pk-${baseTs}-2`,
          tripId,
          title: 'Похідна аптечка',
          category: 'first_aid',
          isGroupItem: true,
          assignedToParticipantId: formattedParticipants[0]?.id,
          isPacked: false,
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onCreateTrip(newTrip);
    onClose();
  };

  const handleAiGenerate = () => {
    setIsGenerating(true);
    setLoadingStepIdx(0);

    const stepInterval = setInterval(() => {
      setLoadingStepIdx((prev) => (prev + 1) % AI_LOADING_STEPS.length);
    }, 450);

    setTimeout(() => {
      clearInterval(stepInterval);
      const trip = generateAiTrip({
        locationType,
        customLocation: customLocation.trim() || undefined,
        budgetTier,
        customBudget: aiBudgetBreakdown.total,
        categoryBudgets: {
          accommodation: aiBudgetBreakdown.accommodation,
          transport: aiBudgetBreakdown.transport,
          food_drinks: aiBudgetBreakdown.food_drinks,
          entertainment: aiBudgetBreakdown.entertainment,
        },
        durationDays,
        partySize,
        vibe,
        startDate: aiStartDate,
      });

      setIsGenerating(false);
      onCreateTrip(trip);
      onClose();
    }, 1500);
  };

  const handleSaveApiKey = () => {
    const key = geminiApiKey.trim();
    if (key) {
      setGeminiApiKey(key, sessionOnlyKey);
      setGeminiApiKeyState(key);
      setGeminiError(null);
      showToast(
        sessionOnlyKey ? 'Ключ збережено лише на поточну сесію вкладки' : 'Ключ збережено у браузері',
        'success'
      );
    }
  };

  const handleRemoveApiKey = () => {
    removeGeminiApiKey();
    setGeminiApiKeyState('');
  };

  const handleGeminiGenerate = async () => {
    if (!geminiPrompt.trim()) return;
    if (!getGeminiApiKey()) {
      setGeminiError('Будь ласка, вкажіть ваш безкоштовний API ключ Google Gemini вище.');
      setShowApiKey(true);
      return;
    }

    setIsGeminiGenerating(true);
    setGeminiError(null);

    try {
      const trip = await generateTripWithGemini({
        prompt: geminiPrompt.trim(),
        partySize,
        durationDays,
        startDate: aiStartDate,
      });
      onCreateTrip(trip);
      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Невідома помилка';
      if (message.includes('API_KEY_INVALID') || message.includes('401') || message.includes('API key not valid')) {
        setGeminiError('Невалідний API ключ. Перевірте його в Google AI Studio.');
      } else if (message.includes('SAFETY') || message.includes('blocked')) {
        setGeminiError('Запит заблоковано фільтром безпеки. Спробуйте переформулювати.');
      } else if (message.includes('quota') || message.includes('429')) {
        setGeminiError('Перевищено ліміт запитів до Gemini API. Спробуйте через 1-2 хвилини.');
      } else if (message.includes('503') || message.includes('high demand') || message.includes('overloaded')) {
        setGeminiError('Сервери Gemini зараз перевантажені (High Demand). Зачекайте кілька секунд і натисніть кнопку знову.');
      } else {
        setGeminiError(message);
      }
    } finally {
      setIsGeminiGenerating(false);
    }
  };

  const LOCATION_OPTIONS: Array<{
    type: TripLocationCategory;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
  }> = [
    {
      type: 'mountains',
      title: 'В горах',
      subtitle: 'Карпати, Татри, Говерла',
      icon: <Mountain className="w-4 h-4 text-emerald-500" />,
    },
    {
      type: 'sea_lake',
      title: 'На морі / озері',
      subtitle: 'Світязь, Бакота, пляж',
      icon: <Waves className="w-4 h-4 text-sky-500" />,
    },
    {
      type: 'abroad',
      title: 'За кордоном',
      subtitle: 'Краків, Прага, Відень',
      icon: <Plane className="w-4 h-4 text-indigo-500" />,
    },
    {
      type: 'city_culture',
      title: 'Сіті-брейк',
      subtitle: 'Львів, Київ, Чернівці',
      icon: <Building2 className="w-4 h-4 text-amber-500" />,
    },
    {
      type: 'nature_camp',
      title: 'Дика природа',
      subtitle: 'Каньйони, намети, скелі',
      icon: <Tent className="w-4 h-4 text-teal-500" />,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Нова подорож"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="card-theme rounded-xl max-w-lg w-full shadow-sm border border-neutral-200 dark:border-neutral-800 overflow-hidden my-8 text-neutral-900 dark:text-neutral-100 animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-accent">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-base">
                Нова подорож
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                AI-генерація за вашими критеріями або створення з нуля
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 p-1 rounded-lg transition"
            title="Закрити (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-6 pt-4 flex gap-1">
          <button
            type="button"
            onClick={() => setMode('gemini')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition ${
              mode === 'gemini'
                ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 shadow-sm'
                : 'text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
          >
            <Bot className="w-3.5 h-3.5 text-accent" />
            <span>🤖 Справжній AI</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('ai')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition ${
              mode === 'ai'
                ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 shadow-sm'
                : 'text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            <span>✨ Швидкий шаблон</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition ${
              mode === 'manual'
                ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 shadow-sm'
                : 'text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            <span>Вручну</span>
          </button>
        </div>

        {/* Gemini Real AI Mode */}
        {mode === 'gemini' && (
          <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
            {isGeminiGenerating ? (
              <div className="py-14 text-center space-y-4 animate-in fade-in">
                <div className="w-14 h-14 rounded-2xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mx-auto text-accent">
                  <Loader2 className="w-7 h-7 animate-spin" />
                </div>
                <div>
                  <h4 className="font-bold text-base text-neutral-900 dark:text-neutral-100">
                    Gemini AI генерує подорож...
                  </h4>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1.5 max-w-sm mx-auto leading-relaxed">
                    Підбираємо реальні місця з точними GPS-координатами, розраховуємо добовий бюджет та чек-лист спорядження
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* API Key Banner / Settings */}
                <div className="p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                      <Key className="w-3.5 h-3.5 text-amber-500" />
                      <span>Google Gemini API Key</span>
                      {hasApiKey && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-normal">
                          Підключено
                        </span>
                      )}
                    </div>
                    {hasApiKey && (
                      <button
                        type="button"
                        onClick={handleRemoveApiKey}
                        className="text-[11px] text-rose-500 hover:underline"
                      >
                        Видалити ключ
                      </button>
                    )}
                  </div>

                  {(!hasApiKey || showApiKey) && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex gap-1.5">
                        <div className="relative flex-1">
                          <input
                            type={showApiKey ? 'text' : 'password'}
                            placeholder="AIzaSy..."
                            value={geminiApiKey}
                            onChange={(e) => setGeminiApiKeyState(e.target.value)}
                            className="w-full pl-3 pr-8 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => setShowApiKey(!showApiKey)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                          >
                            {showApiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={handleSaveApiKey}
                          disabled={!geminiApiKey.trim()}
                          className="px-3 py-1.5 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-semibold disabled:opacity-50"
                        >
                          Зберегти
                        </button>
                      </div>
                      <label className="flex items-center gap-1.5 text-[11px] text-neutral-600 dark:text-neutral-400 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={sessionOnlyKey}
                          onChange={(e) => setSessionOnlyKey(e.target.checked)}
                          className="rounded border-neutral-300 dark:border-neutral-600 text-neutral-900 focus:ring-0"
                        />
                        <span>Зберегти лише на поточну сесію вкладки (безпечніше)</span>
                      </label>
                      <p className="text-[10px] text-neutral-400 leading-relaxed">
                        Безкоштовний ключ можна створити в 1 клік на{' '}
                        <a
                          href="https://aistudio.google.com/apikey"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-accent underline hover:opacity-80"
                        >
                          Google AI Studio
                        </a>
                        . Він передається у заголовку запиту суто до Google Gemini.
                      </p>
                    </div>
                  )}
                </div>

                {/* Free Prompt Textarea */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                    Опишіть вашу ідеальну поїздку
                  </label>
                  <textarea
                    rows={4}
                    value={geminiPrompt}
                    onChange={(e) => setGeminiPrompt(e.target.value)}
                    placeholder="Наприклад: 4 дні в Барселоні для 3 друзів, бюджет ~700€ на людину. Хочемо пляж, затишні тапас-бари, Саграда Фамілію та парки Гауді..."
                    className="w-full p-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-medium focus:ring-1 focus:ring-accent focus:outline-none resize-none leading-relaxed"
                  />
                </div>

                {/* Example Quick Prompts */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">
                    Швидкі приклади для натхнення:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {GEMINI_PROMPT_EXAMPLES.map((ex, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setGeminiPrompt(ex)}
                        className="text-left text-[11px] px-2.5 py-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 transition border border-neutral-200/60 dark:border-neutral-700/60 line-clamp-1"
                      >
                        {ex.slice(0, 48)}...
                      </button>
                    ))}
                  </div>
                </div>

                {/* Optional Overrides (Duration / Party / Start Date) */}
                <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-800 grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] font-medium text-neutral-500 dark:text-neutral-400 mb-1">
                      Старт поїздки:
                    </label>
                    <input
                      type="date"
                      value={aiStartDate}
                      onChange={(e) => setAiStartDate(e.target.value)}
                      className="w-full px-2 py-1 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-[11px] font-mono-num font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-neutral-500 dark:text-neutral-400 mb-1">
                      Днів:
                    </label>
                    <select
                      value={durationDays}
                      onChange={(e) => setDurationDays(Number(e.target.value))}
                      className="w-full px-2 py-1 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-[11px] font-mono-num font-medium"
                    >
                      <option value={2}>2 дні</option>
                      <option value={3}>3 дні</option>
                      <option value={4}>4 дні</option>
                      <option value={5}>5 днів</option>
                      <option value={7}>7 днів</option>
                      <option value={10}>10 днів</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-neutral-500 dark:text-neutral-400 mb-1">
                      Друзів:
                    </label>
                    <select
                      value={partySize}
                      onChange={(e) => setPartySize(Number(e.target.value))}
                      className="w-full px-2 py-1 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-[11px] font-mono-num font-medium"
                    >
                      <option value={2}>2 людини</option>
                      <option value={3}>3 людини</option>
                      <option value={4}>4 людини</option>
                      <option value={5}>5 людей</option>
                      <option value={6}>6 людей</option>
                      <option value={8}>8 людей</option>
                    </select>
                  </div>
                </div>

                {/* Error Banner */}
                {geminiError && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-start gap-2 animate-in fade-in">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="flex-1 leading-relaxed">{geminiError}</div>
                  </div>
                )}

                {/* Submit Action */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleGeminiGenerate}
                    disabled={!geminiPrompt.trim() || isGeminiGenerating}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold btn-accent transition shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Send className="w-4 h-4" />
                    <span>Згенерувати подорож з Gemini</span>
                  </button>
                  <p className="text-[11px] text-neutral-400 text-center mt-1.5">
                    Створить повну персоналізовану подорож: точки на карті, розклад, бюджет і список речей
                  </p>
                </div>
              </>
            )}
          </div>
        )}

        {/* AI Generator Mode */}
        {mode === 'ai' && (
          <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
            {isGenerating ? (
              <div className="py-12 text-center space-y-4 animate-in fade-in">
                <div className="w-12 h-12 rounded-2xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mx-auto text-accent">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </div>
                <div>
                  <h4 className="font-bold text-sm sm:text-base text-neutral-900 dark:text-neutral-100">
                    AI генерує вашу подорож...
                  </h4>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 min-h-[20px] transition-all">
                    {AI_LOADING_STEPS[loadingStepIdx]}
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* 1. Location Category */}
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
                    1. Де плануєте відпочивати?
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {LOCATION_OPTIONS.map((loc) => {
                      const isSelected = locationType === loc.type;
                      return (
                        <button
                          key={loc.type}
                          type="button"
                          onClick={() => setLocationType(loc.type)}
                          className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-left transition ${
                            isSelected
                              ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-50 dark:bg-neutral-800/80 shadow-sm'
                              : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 bg-white dark:bg-neutral-900'
                          }`}
                        >
                          <div className="w-7 h-7 rounded-lg bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center shrink-0 mt-0.5">
                            {loc.icon}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-xs text-neutral-900 dark:text-neutral-100">
                              {loc.title}
                            </div>
                            <div className="text-[10px] text-neutral-400 truncate">
                              {loc.subtitle}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom location input */}
                  <div className="mt-2.5 relative">
                    <MapPin className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                    <input
                      type="text"
                      placeholder="Або вкажіть конкретне місто/країну (напр. Рим, Яремче, Норвегія)"
                      value={customLocation}
                      onChange={(e) => setCustomLocation(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-medium focus:ring-1 focus:ring-accent"
                    />
                  </div>
                </div>

                {/* 2. Dates & Calendar Selection */}
                <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-700 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-sky-500" />
                      2. Дати поїздки
                    </label>
                    <span className="text-[11px] font-mono-num font-semibold text-neutral-600 dark:text-neutral-300">
                      {aiStartDate} — {aiEndDate} ({durationDays} дн.)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-medium text-neutral-500 dark:text-neutral-400 mb-1">
                        Дата виїзду (старт):
                      </label>
                      <input
                        type="date"
                        value={aiStartDate}
                        onChange={(e) => setAiStartDate(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-mono-num font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-neutral-500 dark:text-neutral-400 mb-1">
                        Дата повернення:
                      </label>
                      <input
                        type="date"
                        disabled
                        value={aiEndDate}
                        className="w-full px-3 py-1.5 rounded-lg border border-neutral-200/60 dark:border-neutral-700/60 bg-neutral-100 dark:bg-neutral-800/40 text-xs font-mono-num text-neutral-400 cursor-not-allowed"
                      />
                    </div>
                  </div>

                  {/* Quick date preset buttons */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="text-[10px] text-neutral-400">Швидко:</span>
                    <button
                      type="button"
                      onClick={() => setAiStartDate(new Date().toISOString().split('T')[0])}
                      className="px-2 py-0.5 rounded-md bg-neutral-200/80 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 text-[10px] hover:bg-neutral-300"
                    >
                      Сьогодні
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const nextFri = new Date();
                        const day = nextFri.getDay();
                        const diff = (5 - day + 7) % 7 || 7;
                        nextFri.setDate(nextFri.getDate() + diff);
                        setAiStartDate(nextFri.toISOString().split('T')[0]);
                      }}
                      className="px-2 py-0.5 rounded-md bg-neutral-200/80 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 text-[10px] hover:bg-neutral-300"
                    >
                      Цієї пʼятниці
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const d = new Date(Date.now() + 7 * 86400000);
                        setAiStartDate(d.toISOString().split('T')[0]);
                      }}
                      className="px-2 py-0.5 rounded-md bg-neutral-200/80 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 text-[10px] hover:bg-neutral-300"
                    >
                      Через тиждень
                    </button>
                  </div>
                </div>

                {/* 4. Duration & Party Size */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                      4. Тривалість
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { days: 2, label: '2 дні' },
                        { days: 3, label: '3 дні' },
                        { days: 5, label: '5 днів' },
                        { days: 7, label: '7 днів' },
                      ].map((d) => (
                        <button
                          key={d.days}
                          type="button"
                          onClick={() => setDurationDays(d.days)}
                          className={`py-1.5 rounded-lg text-xs font-mono-num font-semibold border transition ${
                            durationDays === d.days
                              ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 border-transparent'
                              : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                          }`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                      4. Компанія (друзі)
                    </label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[2, 3, 4, 6].map((size) => (
                        <button
                          key={size}
                          type="button"
                          onClick={() => setPartySize(size)}
                          className={`py-1.5 rounded-lg text-xs font-mono-num font-semibold border transition ${
                            partySize === size
                              ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 border-transparent'
                              : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                          }`}
                        >
                          {size} ос.
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 5. Vibe */}
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                    5. Стиль та атмосфера
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { v: 'active' as TripVibe, label: '🏃 Активний драйв' },
                      { v: 'relax' as TripVibe, label: '🧖 Релакс & СПА' },
                      { v: 'culture_food' as TripVibe, label: '🍷 Гастро & Культура' },
                    ].map((item) => (
                      <button
                        key={item.v}
                        type="button"
                        onClick={() => setVibe(item.v)}
                        className={`py-1.5 px-2 rounded-lg text-xs font-semibold border text-center transition ${
                          vibe === item.v
                            ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 border-transparent'
                            : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 5. Smart Budget Planner Breakdown */}
                <div className="pt-1">
                  <SmartBudgetPlanner
                    currency={aiCurrency}
                    durationDays={durationDays}
                    partySize={partySize}
                    breakdown={aiBudgetBreakdown}
                    comfortLevel={
                      budgetTier === 'economy'
                        ? 'economy'
                        : budgetTier === 'premium'
                        ? 'comfort'
                        : 'standard'
                    }
                    onChangeComfortLevel={(lvl) =>
                      setBudgetTier(lvl === 'comfort' ? 'premium' : lvl)
                    }
                    onUpdateCategory={(cat, val) =>
                      setAiOverrides((prev) => ({ ...prev, [cat]: val }))
                    }
                    onAddCustomExpense={(item) =>
                      setAiCustomExpenses((prev) => [...prev, item])
                    }
                    onRemoveCustomExpense={(id) =>
                      setAiCustomExpenses((prev) => prev.filter((it) => it.id !== id))
                    }
                    onUpdateCustomExpense={(id, amount) =>
                      setAiCustomExpenses((prev) =>
                        prev.map((it) => (it.id === id ? { ...it, amount } : it))
                      )
                    }
                  />
                </div>

                {/* Generate Button */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleAiGenerate}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold btn-accent transition shadow-sm"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Згенерувати повну подорож з AI</span>
                  </button>
                  <p className="text-[11px] text-neutral-400 text-center mt-1.5">
                    Створить розклад з точками на мапі, розрахує бюджет і підготує чек-лист спорядження
                  </p>
                </div>
              </>
            )}
          </div>
        )}

        {/* Manual Creation Form */}
        {mode === 'manual' && (
          <form onSubmit={handleManualSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Назва подорожі *
              </label>
              <input
                type="text"
                required
                placeholder="напр. Вікенд у Львові або Похід на Синевир"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-neutral-100/10 focus:border-neutral-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Місце / Локація
                </label>
                <input
                  type="text"
                  placeholder="напр. Львів, Карпати, Рим"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-neutral-100/10 focus:border-neutral-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Базова валюта
                </label>
                <select
                  value={baseCurrency}
                  onChange={(e) => setBaseCurrency(e.target.value as CurrencyCode)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-neutral-100/10 focus:border-neutral-400"
                >
                  <option value="UAH">₴ Гривня (UAH)</option>
                  <option value="EUR">€ Євро (EUR)</option>
                  <option value="USD">$ Долар (USD)</option>
                  <option value="PLN">zł Злотий (PLN)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Дата початку
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-neutral-100/10 focus:border-neutral-400"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Дата закінчення
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-neutral-100/10 focus:border-neutral-400"
                />
              </div>
            </div>

            {/* Participants Builder */}
            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                Хто їде в поїздку? ({participants.length} друзів)
              </label>

              <div className="flex gap-2 mb-2.5">
                <input
                  type="text"
                  placeholder="Ім'я друга"
                  value={newParticipantInput}
                  onChange={(e) => setNewParticipantInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddParticipant())}
                  className="flex-1 px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-neutral-100/10 focus:border-neutral-400"
                />
                <button
                  type="button"
                  onClick={handleAddParticipant}
                  className="px-3.5 py-2 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 font-semibold text-xs rounded-lg flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Додати</span>
                </button>
              </div>

              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {participants.map((pName, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-2 rounded-lg bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/80 dark:border-neutral-800 text-xs font-medium"
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className="w-5 h-5 rounded-full text-white text-[10px] font-bold flex items-center justify-center"
                        style={{ backgroundColor: AVATAR_COLORS[index % AVATAR_COLORS.length] }}
                      >
                        {pName[0]}
                      </div>
                      <span>{pName}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveParticipant(index)}
                      className="text-neutral-400 hover:text-rose-500 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Smart Budget Planner Breakdown */}
            <div className="pt-2">
              <SmartBudgetPlanner
                currency={baseCurrency}
                durationDays={manualDurationDays}
                partySize={participants.length}
                breakdown={manualBudgetBreakdown}
                comfortLevel={manualComfortLevel}
                onChangeComfortLevel={setManualComfortLevel}
                onUpdateCategory={(cat, val) =>
                  setManualOverrides((prev) => ({ ...prev, [cat]: val }))
                }
                onAddCustomExpense={(item) =>
                  setManualCustomExpenses((prev) => [...prev, item])
                }
                onRemoveCustomExpense={(id) =>
                  setManualCustomExpenses((prev) => prev.filter((it) => it.id !== id))
                }
                onUpdateCustomExpense={(id, amount) =>
                  setManualCustomExpenses((prev) =>
                    prev.map((it) => (it.id === id ? { ...it, amount } : it))
                  )
                }
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-100 dark:border-neutral-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-lg text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
              >
                Скасувати
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg text-xs font-semibold btn-accent transition shadow-sm"
              >
                Створити та почати планування
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
