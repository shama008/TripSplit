import React, { useState, useMemo } from 'react';
import { Trip, CurrencyCode, Participant } from '../../domain/types';
import {
  TripLocationCategory,
  BudgetTier,
  TripVibe,
  generateAiTrip,
} from '../../domain/aiTripGenerator';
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

type CreationMode = 'ai' | 'manual';

const AI_LOADING_STEPS = [
  'Аналізуємо обрану локацію та сезон...',
  'Прокладаємо оптимальний географічний маршрут з GPS-координатами...',
  'Складаємо список речей та спільну аптечку...',
  'Розраховуємо стартові чеки та добовий Burn-Rate ліміт...',
];

export function CreateTripModal({ isOpen, onClose, onCreateTrip }: CreateTripModalProps) {
  if (!isOpen) return null;

  const [mode, setMode] = useState<CreationMode>('ai');

  // AI Generator state
  const [locationType, setLocationType] = useState<TripLocationCategory>('mountains');
  const [customLocation, setCustomLocation] = useState('');
  const [budgetTier, setBudgetTier] = useState<BudgetTier>('standard');
  const [customBudget, setCustomBudget] = useState<string>('');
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

  const handleAddParticipant = () => {
    if (!newParticipantInput.trim()) return;
    setParticipants([...participants, newParticipantInput.trim()]);
    setNewParticipantInput('');
  };

  const handleRemoveParticipant = (index: number) => {
    if (participants.length <= 2) {
      alert('Потрібно щонайменше 2 учасники!');
      return;
    }
    setParticipants(participants.filter((_, i) => i !== index));
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const formattedParticipants: Participant[] = participants.map((pName, index) => ({
      id: `p-${Date.now()}-${index}`,
      name: pName,
      avatarColor: AVATAR_COLORS[index % AVATAR_COLORS.length],
    }));

    const newTrip: Trip = {
      id: `trip-${Date.now()}`,
      name: name.trim(),
      destination: destination.trim() || 'Україна',
      description: `Подорож компанії: ${participants.join(', ')}`,
      baseCurrency,
      startDate,
      endDate,
      participants: formattedParticipants,
      expenses: [],
      settlements: [],
      itinerary: [
        {
          id: `it-${Date.now()}-1`,
          tripId: `trip-${Date.now()}`,
          dayNumber: 1,
          time: '10:00',
          title: 'Зустріч та початок подорожі',
          location: destination.trim() || 'Місце збору',
          status: 'planned',
        },
      ],
      packingList: [
        {
          id: `pk-${Date.now()}-1`,
          tripId: `trip-${Date.now()}`,
          title: 'Документи та гроші / картки',
          category: 'documents',
          isGroupItem: false,
          isPacked: false,
        },
        {
          id: `pk-${Date.now()}-2`,
          tripId: `trip-${Date.now()}`,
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
      const parsedCustomBudget = customBudget ? parseFloat(customBudget) : undefined;
      const trip = generateAiTrip({
        locationType,
        customLocation: customLocation.trim() || undefined,
        budgetTier,
        customBudget: parsedCustomBudget,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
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
            onClick={() => setMode('ai')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition ${
              mode === 'ai'
                ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 shadow-xs'
                : 'text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            <span>✨ Згенерувати з AI</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition ${
              mode === 'manual'
                ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 shadow-xs'
                : 'text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            <span>Вручну з нуля</span>
          </button>
        </div>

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
                              ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-50 dark:bg-neutral-800/80 shadow-2xs'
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

                {/* 2. Budget Tier & Amount */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                      2. Орієнтовний бюджет
                    </label>
                    <span className="text-[10px] text-neutral-400">
                      {locationType === 'abroad' ? 'в EUR' : 'в UAH'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { tier: 'economy' as BudgetTier, label: '🪙 Економ', desc: 'Хостели, намети, спільне авто' },
                      { tier: 'standard' as BudgetTier, label: '⚖️ Стандарт', desc: 'Апартаменти, кафе, екскурсії' },
                      { tier: 'premium' as BudgetTier, label: '💎 Преміум', desc: 'Котеджі, чани, ресторани' },
                    ].map((b) => (
                      <button
                        key={b.tier}
                        type="button"
                        onClick={() => setBudgetTier(b.tier)}
                        className={`p-2 rounded-xl border text-center transition ${
                          budgetTier === b.tier
                            ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-50 dark:bg-neutral-800/80 shadow-2xs'
                            : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 bg-white dark:bg-neutral-900'
                        }`}
                      >
                        <div className="font-semibold text-xs text-neutral-900 dark:text-neutral-100">
                          {b.label}
                        </div>
                        <div className="text-[9px] text-neutral-400 mt-0.5 line-clamp-1">
                          {b.desc}
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="mt-2">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      placeholder="Або введіть точний загальний бюджет (напр. 40000 ₴)"
                      value={customBudget}
                      onChange={(e) => setCustomBudget(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-mono-num font-medium"
                    />
                  </div>
                </div>

                {/* 3. Dates & Calendar Selection */}
                <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-700 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-sky-500" />
                      3. Дати поїздки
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

                {/* Generate Button */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleAiGenerate}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold btn-accent transition shadow-xs"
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
