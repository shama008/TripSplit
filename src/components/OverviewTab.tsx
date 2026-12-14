import { useState } from 'react';
import { Trip, ParticipantSummary, SimplifiedDebt } from '../domain/types';
import { KittySummary } from '../domain/calculator/kittyEngine';
import { BudgetSummary } from '../domain/calculator/budgetEngine';
import { getCurrencySymbol } from '../domain/currencyRates';
import { GuideTabId } from '../domain/helpGuideData';
import { FeatureHintBanner } from './common/FeatureHintBanner';
import { BalanceInspectorModal } from './modals/BalanceInspectorModal';
import { BudgetTrackerWidget } from './BudgetTrackerWidget';
import { VaultQuickWidget } from './VaultQuickWidget';
import {
  MapPin,
  Calendar,
  Users,
  Wallet,
  ArrowRightLeft,
  CheckSquare,
  ArrowRight,
  PiggyBank,
  HardDriveDownload,
  Map,
  Pencil,
  Share2,
  Receipt,
} from 'lucide-react';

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
    <div className="space-y-5">
      <FeatureHintBanner tabId="overview" onOpenGuide={onOpenGuide} />

      {/* Clean Trip Header */}
      <div className="rounded-xl card-theme p-5 sm:p-7 border border-neutral-200 dark:border-neutral-800 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
              {trip.name}
            </h2>
            {trip.description && (
              <p className="text-neutral-500 dark:text-neutral-400 text-xs sm:text-sm leading-relaxed mt-1.5">
                {trip.description}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2 mt-4 text-xs text-neutral-600 dark:text-neutral-300 font-medium">
              <span className="inline-flex items-center gap-1.5 bg-neutral-100 dark:bg-neutral-800 px-2.5 py-1 rounded-lg">
                <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                {trip.destination}
              </span>
              <button
                type="button"
                onClick={onOpenEditTrip}
                className="inline-flex items-center gap-1.5 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 px-2.5 py-1 rounded-lg transition"
                title="Змінити дати подорожі"
              >
                <Calendar className="w-3.5 h-3.5 text-sky-500" />
                <span>{trip.startDate || 'Дати не вказано'}{trip.endDate ? ` — ${trip.endDate}` : ''}</span>
              </button>
              <span className="inline-flex items-center gap-1.5 bg-neutral-100 dark:bg-neutral-800 px-2.5 py-1 rounded-lg">
                <Users className="w-3.5 h-3.5 text-amber-500" />
                {trip.participants.length} друзів • {trip.baseCurrency}
              </span>
            </div>
          </div>

          <div className="self-start flex items-center gap-2 shrink-0">
            {onOpenShareTrip && (
              <button
                type="button"
                onClick={onOpenShareTrip}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold btn-accent transition shadow-sm"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Поділитися</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenEditTrip}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 transition"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Редагувати</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 Clickable Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Total Spent -> Expenses */}
        <button
          type="button"
          onClick={() => onNavigateTab('expenses')}
          className="bg-white dark:bg-neutral-900 p-4 sm:p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm text-left hover:border-emerald-500/50 transition group"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider group-hover:text-emerald-500 transition">
              Витрачено →
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono-num text-neutral-900 dark:text-neutral-100">
            {totalSpending.toLocaleString('uk-UA')} {baseSymbol}
          </div>
          <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-1">
            {trip.expenses.length} чеків
          </p>
        </button>

        {/* My Balance */}
        <div className="bg-white dark:bg-neutral-900 p-4 sm:p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-2">
            {onSelectActiveParticipant && trip.participants.length > 1 ? (
              <select
                aria-label="Обрати ваш профіль у поїздці"
                value={activeParticipant?.id || ''}
                onChange={(e) => onSelectActiveParticipant(e.target.value)}
                className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-300 bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-md px-1.5 py-0.5 max-w-[135px] truncate focus:outline-none focus:ring-1 focus:ring-neutral-400"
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
            <p className="text-xs text-neutral-400 dark:text-neutral-500 truncate">
              {myBalance > 0 ? 'Вам повертають' : myBalance < 0 ? 'Треба переказати' : 'Усе закрито'}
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

        {/* Packing Readiness -> Packing */}
        <button
          type="button"
          onClick={() => onNavigateTab('packing')}
          className="bg-white dark:bg-neutral-900 p-4 sm:p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm text-left hover:border-amber-500/50 transition group"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider group-hover:text-amber-500 transition">
              Речі →
            </span>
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
        </button>

        {/* Route progress -> Itinerary */}
        <button
          type="button"
          onClick={() => onNavigateTab('itinerary')}
          className="bg-white dark:bg-neutral-900 p-4 sm:p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm text-left hover:border-sky-500/50 transition group"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider group-hover:text-sky-500 transition">
              Маршрут →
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

      {/* Focused 2-Column Next Actions (Settlements + Kitty/Backup) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="bg-white dark:bg-neutral-900 p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-sm">
              {simplifiedDebts.length === 0
                ? 'Усі борги закрито'
                : `Залишилось ${simplifiedDebts.length} переказів`}
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Оптимальний розрахунок (Min-Cash-Flow) із QR-оплатою
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('settlements')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold btn-accent transition shrink-0 whitespace-nowrap"
          >
            <span>Розрахуватись</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {kittySummary?.isEnabled ? (
          <div className="bg-white dark:bg-neutral-900 p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <PiggyBank className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-sm truncate">
                  Каса: <span className="font-mono-num">{kittySummary.balance.toLocaleString('uk-UA')}</span> {baseSymbol}
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 truncate">
                  Використано {kittySummary.spentPercentage}% із {kittySummary.totalCollected.toLocaleString('uk-UA')} {baseSymbol}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('kitty')}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 transition shrink-0 whitespace-nowrap"
            >
              <span>Каса</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="bg-white dark:bg-neutral-900 p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                <HardDriveDownload className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-sm">
                  Експорт та бекап
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 truncate">
                  Таблиця CSV для Excel або файл JSON
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenDataPortability}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 transition shrink-0 whitespace-nowrap"
            >
              <span>Відкрити</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Budget Tracker */}
      <BudgetTrackerWidget
        trip={trip}
        budgetSummary={budgetSummary}
        onOpenSetBudget={onOpenSetBudget}
      />

      {/* Pinned Vault Codes (Wi-Fi, door codes, tickets) */}
      <VaultQuickWidget
        items={trip.vaultItems || []}
        onNavigateToVault={() => onNavigateTab('vault')}
      />

      {/* Quiet Data Portability Link when Kitty is already in top 2-col row */}
      {kittySummary?.isEnabled && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onOpenDataPortability}
            className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-200 transition"
          >
            <HardDriveDownload className="w-3.5 h-3.5" />
            <span>Експорт у CSV / JSON-бекап</span>
          </button>
        </div>
      )}

      <BalanceInspectorModal
        isOpen={isInspectBalanceOpen}
        onClose={() => setIsInspectBalanceOpen(false)}
        trip={trip}
        participantId={activeParticipant?.id || null}
      />
    </div>
  );
}
