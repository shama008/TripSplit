import { useState } from 'react';
import { Trip, ParticipantSummary, SimplifiedDebt } from '../domain/types';
import { KittySummary } from '../domain/calculator/kittyEngine';
import { BudgetSummary } from '../domain/calculator/budgetEngine';
import { getCurrencySymbol } from '../domain/currencyRates';
import { GuideTabId } from '../domain/helpGuideData';
import { FeatureHintBanner } from './common/FeatureHintBanner';
import { BalanceInspectorModal } from './modals/BalanceInspectorModal';
import { QuickSplitWidget } from './QuickSplitWidget';
import { BudgetTrackerWidget } from './BudgetTrackerWidget';
import { VaultQuickWidget } from './VaultQuickWidget';
import { MapPin, Calendar, Users, Wallet, ArrowRightLeft, CheckSquare, ArrowRight, PiggyBank, HardDriveDownload, Map, Pencil, Share2, Receipt } from 'lucide-react';

interface OverviewTabProps {
  trip: Trip;
  balances: Record<string, ParticipantSummary>;
  simplifiedDebts: SimplifiedDebt[];
  totalSpending: number;
  packingProgress: number;
  kittySummary?: KittySummary;
  budgetSummary: BudgetSummary;
  activeParticipantId?: string;
  onSelectActiveParticipant?: (id: string) => void;
  onNavigateTab: (tabId: string) => void;
  onOpenSetBudget: () => void;
  onOpenDataPortability: () => void;
  onOpenEditTrip: () => void;
  onOpenShareTrip?: () => void;
  onOpenGuide?: (sectionId: GuideTabId) => void;
}

export function OverviewTab({
  trip,
  balances,
  simplifiedDebts,
  totalSpending,
  packingProgress,
  kittySummary,
  budgetSummary,
  activeParticipantId,
  onSelectActiveParticipant,
  onNavigateTab,
  onOpenSetBudget,
  onOpenDataPortability,
  onOpenEditTrip,
  onOpenShareTrip,
  onOpenGuide,
}: OverviewTabProps) {
  const [isInspectBalanceOpen, setIsInspectBalanceOpen] = useState(false);
  const activeParticipant =
    trip.participants.find((p) => p.id === activeParticipantId) || trip.participants[0];
  const myBalance = activeParticipant ? (balances[activeParticipant.id]?.netBalance ?? 0) : 0;
  const myName = activeParticipant?.name ?? 'Ви';
  const baseSymbol = getCurrencySymbol(trip.baseCurrency);
  const visitedCount = trip.itinerary.filter((i) => i.status === 'visited').length;

  return (
    <div className="space-y-6">
      <FeatureHintBanner tabId="overview" onOpenGuide={onOpenGuide} />

      {/* Hero Card */}
      <div className="relative overflow-hidden rounded-xl card-theme p-6 sm:p-8 shadow-sm border border-neutral-200 dark:border-neutral-800">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 mb-3 text-neutral-600 dark:text-neutral-300">
              <span>Активна подорож • {trip.baseCurrency}</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight mb-2 text-neutral-900 dark:text-neutral-100">
              {trip.name}
            </h2>
            <p className="text-neutral-500 dark:text-neutral-400 text-xs sm:text-sm leading-relaxed mb-5">
              {trip.description}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-neutral-600 dark:text-neutral-300 font-medium">
              <span className="flex items-center gap-1.5 bg-neutral-100 dark:bg-neutral-800 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700">
                <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                {trip.destination}
              </span>
              <button
                type="button"
                onClick={onOpenEditTrip}
                className="flex items-center gap-1.5 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 transition cursor-pointer text-left"
                title="Натисніть щоб змінити дати подорожі"
              >
                <Calendar className="w-3.5 h-3.5 text-sky-500" />
                <span>{trip.startDate || 'Дати не вказано'} — {trip.endDate || ''}</span>
                <Pencil className="w-2.5 h-2.5 text-neutral-400 ml-0.5" />
              </button>
              <span className="flex items-center gap-1.5 bg-neutral-100 dark:bg-neutral-800 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700">
                <Users className="w-3.5 h-3.5 text-amber-500" />
                {trip.participants.length} друзів
              </span>
            </div>
          </div>

          <div className="self-start flex items-center gap-2 shrink-0">
            {onOpenShareTrip && (
              <button
                type="button"
                onClick={onOpenShareTrip}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold btn-accent transition shadow-sm"
                title="Поділитися посиланням або QR-кодом"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Поділитися</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenEditTrip}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700 transition"
              title="Редагувати назву, дати та локацію"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Редагувати подорож</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Total Spent */}
        <div className="bg-white dark:bg-neutral-900 p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">Бюджет витрат</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono-num text-neutral-900 dark:text-neutral-100">
            {totalSpending.toLocaleString('uk-UA')} {baseSymbol}
          </div>
          <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-1">{trip.expenses.length} чеків зафіксовано</p>
        </div>

        {/* My Net Balance */}
        <div className="bg-white dark:bg-neutral-900 p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-2">
            {onSelectActiveParticipant && trip.participants.length > 1 ? (
              <select
                aria-label="Обрати ваш профіль у поїздці"
                value={activeParticipant?.id || ''}
                onChange={(e) => onSelectActiveParticipant(e.target.value)}
                className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-300 uppercase tracking-wider bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-md px-1.5 py-0.5 max-w-[140px] truncate focus:outline-none focus:ring-1 focus:ring-neutral-400"
              >
                {trip.participants.map((p) => (
                  <option key={p.id} value={p.id}>
                    Я: {p.name}
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider truncate">
                Баланс ({myName})
              </span>
            )}
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                myBalance >= 0
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                  : 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
              }`}
            >
              <ArrowRightLeft className="w-4 h-4" />
            </div>
          </div>
          <div
            className={`text-xl sm:text-2xl font-bold font-mono-num ${
              myBalance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {myBalance > 0
              ? `+${myBalance.toLocaleString('uk-UA')} ${baseSymbol}`
              : `${myBalance.toLocaleString('uk-UA')} ${baseSymbol}`}
          </div>
          <div className="flex items-center justify-between gap-2 mt-1">
            <p className="text-xs text-neutral-400 dark:text-neutral-500">
              {myBalance > 0 ? 'Вам повертають' : myBalance < 0 ? 'Вам слід переказати' : 'Усе розраховано'}
            </p>
            {activeParticipant && (
              <button
                type="button"
                onClick={() => setIsInspectBalanceOpen(true)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline shrink-0"
              >
                <Receipt className="w-3 h-3" />
                <span>Деталі</span>
              </button>
            )}
          </div>
        </div>

        {/* Packing Readiness */}
        <div className="bg-white dark:bg-neutral-900 p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">Збори речей</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <CheckSquare className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono-num text-neutral-900 dark:text-neutral-100">
            {packingProgress}%
          </div>
          <div className="w-full bg-neutral-100 dark:bg-neutral-800 rounded-full h-1.5 mt-2">
            <div
              className="bg-amber-500 h-1.5 rounded-full transition-all"
              style={{ width: `${packingProgress}%` }}
            />
          </div>
        </div>

        {/* Itinerary progress */}
        <button
          type="button"
          onClick={() => onNavigateTab('itinerary')}
          className="bg-white dark:bg-neutral-900 p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm text-left hover:border-sky-500/50 transition group cursor-pointer"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider group-hover:text-sky-500 transition">
              Маршрут & Мапа →
            </span>
            <div className="w-8 h-8 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <Map className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono-num text-neutral-900 dark:text-neutral-100">
            {visitedCount} / {trip.itinerary.length}
          </div>
          <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-1">Точок на мапі</p>
        </button>
      </div>

      {/* Budget & Burn-Rate Tracker Widget */}
      <BudgetTrackerWidget
        trip={trip}
        budgetSummary={budgetSummary}
        onOpenSetBudget={onOpenSetBudget}
      />

      {/* Interactive Map Showcase Card */}
      <div className="p-5 rounded-xl border border-sky-500/30 bg-sky-500/5 dark:bg-sky-500/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 border border-sky-500/25">
            <Map className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-semibold text-neutral-900 dark:text-neutral-100 text-sm sm:text-base">
                Інтерактивна OpenStreetMap мапа
              </h4>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                {trip.itinerary.length} зупинок
              </span>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Живі піни локацій, нитка маршруту (полілінія), підрахунок кілометрів та фільтрація по днях.
            </p>
          </div>
        </div>
        <button
          onClick={() => onNavigateTab('itinerary')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-sky-500 hover:bg-sky-600 text-white transition shadow-sm whitespace-nowrap"
        >
          <Map className="w-3.5 h-3.5" />
          <span>Відкрити живу мапу</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Travel Vault Quick Codes & Keys */}
      <VaultQuickWidget
        items={trip.vaultItems || []}
        onNavigateToVault={() => onNavigateTab('vault')}
      />

      {/* Debt Optimizer Preview Banner */}
      <div className="bg-neutral-100 dark:bg-neutral-900 p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/80 px-2 py-0.5 rounded-md mb-1.5 border border-emerald-300/60 dark:border-emerald-800">
            Min-Cash-Flow активний
          </span>
          <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-sm sm:text-base">
            Алгоритм скоротив борги компанії до <span className="font-mono-num">{simplifiedDebts.length}</span> прямих переказів
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Замість заплутаних переказів між усіма друзями система звела все до оптимального мінімуму.
          </p>
        </div>
        <button
          onClick={() => onNavigateTab('settlements')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold btn-accent transition shadow-sm whitespace-nowrap"
        >
          <span>Дивитися розрахунок</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Group Kitty Quick Card if enabled */}
      {kittySummary?.isEnabled && (
        <div className="p-5 rounded-xl border border-amber-500/30 bg-amber-500/5 dark:bg-amber-500/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/25">
              <PiggyBank className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-semibold text-neutral-900 dark:text-neutral-100 text-sm sm:text-base">
                  Спільна каса: <span className="font-mono-num">{kittySummary.balance.toLocaleString('uk-UA')}</span> {trip.baseCurrency}
                </h4>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  {kittySummary.refundPerPerson > 0 ? <><span className="font-mono-num">+{kittySummary.refundPerPerson.toLocaleString('uk-UA')}</span> {baseSymbol} кожному</> : 'У балансі'}
                </span>
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                Зібрано <span className="font-mono-num">{kittySummary.totalCollected.toLocaleString('uk-UA')}</span> {baseSymbol} • Витрачено з каси <span className="font-mono-num">{kittySummary.totalSpent.toLocaleString('uk-UA')}</span> {baseSymbol} (<span className="font-mono-num">{kittySummary.spentPercentage}%</span> фонду)
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigateTab('settlements')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-white transition shadow-sm whitespace-nowrap"
          >
            <span>Керувати касою</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Data Export Quick Card */}
      <div className="bg-neutral-100 dark:bg-neutral-900 p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 border border-sky-500/25">
            <HardDriveDownload className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-semibold text-neutral-900 dark:text-neutral-100 text-sm sm:text-base">
              Експорт та резервне копіювання
            </h4>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              CSV-таблиця витрат для Excel • JSON-бекап для перенесення • Імпорт подорожей
            </p>
          </div>
        </div>
        <button
          onClick={onOpenDataPortability}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-sky-500 hover:bg-sky-600 text-white transition shadow-sm whitespace-nowrap"
        >
          <span>Відкрити</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Quick Split Playground */}
      <QuickSplitWidget trip={trip} />
      <BalanceInspectorModal
        isOpen={isInspectBalanceOpen}
        onClose={() => setIsInspectBalanceOpen(false)}
        trip={trip}
        participantId={activeParticipant?.id || null}
      />
    </div>
  );
}
