import { Trip, ParticipantSummary, SimplifiedDebt } from '../domain/types';
import { KittySummary } from '../domain/calculator/kittyEngine';
import { QuickSplitWidget } from './QuickSplitWidget';
import { MapPin, Calendar, Users, Wallet, ArrowRightLeft, CheckSquare, Sparkles, ArrowRight, PiggyBank } from 'lucide-react';

interface OverviewTabProps {
  trip: Trip;
  balances: Record<string, ParticipantSummary>;
  simplifiedDebts: SimplifiedDebt[];
  totalSpending: number;
  packingProgress: number;
  kittySummary?: KittySummary;
  onNavigateTab: (tabId: string) => void;
}

export function OverviewTab({
  trip,
  balances,
  simplifiedDebts,
  totalSpending,
  packingProgress,
  kittySummary,
  onNavigateTab,
}: OverviewTabProps) {
  const myBalance = balances[trip.participants[0]?.id]?.netBalance ?? 0;
  const myName = trip.participants[0]?.name ?? 'Ви';
  const visitedCount = trip.itinerary.filter((i) => i.status === 'visited').length;

  return (
    <div className="space-y-6">
      {/* Hero Card */}
      <div className="relative overflow-hidden rounded-3xl bg-zinc-950 dark:bg-zinc-900 text-white p-6 sm:p-8 shadow-xl border border-zinc-800">
        <div
          className="absolute -right-20 -top-20 w-96 h-96 rounded-full blur-3xl opacity-25 pointer-events-none transition-all duration-700 animate-float-blob"
          style={{ background: 'var(--accent-gradient)' }}
        />
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 dark:bg-zinc-800/80 border border-white/15 dark:border-zinc-700 mb-3 text-emerald-400">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Активна подорож • {trip.baseCurrency}</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-black tracking-tight mb-2 text-white">
            {trip.name}
          </h2>
          <p className="text-zinc-300 dark:text-zinc-400 text-xs sm:text-sm leading-relaxed mb-5">
            {trip.description}
          </p>
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-zinc-300 font-medium">
            <span className="flex items-center gap-1.5 bg-white/10 dark:bg-zinc-800 px-3 py-1.5 rounded-xl border border-white/10 dark:border-zinc-700">
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              {trip.destination}
            </span>
            <span className="flex items-center gap-1.5 bg-white/10 dark:bg-zinc-800 px-3 py-1.5 rounded-xl border border-white/10 dark:border-zinc-700">
              <Calendar className="w-3.5 h-3.5 text-sky-400" />
              {trip.startDate} — {trip.endDate}
            </span>
            <span className="flex items-center gap-1.5 bg-white/10 dark:bg-zinc-800 px-3 py-1.5 rounded-xl border border-white/10 dark:border-zinc-700">
              <Users className="w-3.5 h-3.5 text-amber-400" />
              {trip.participants.length} друзів
            </span>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Total Spent */}
        <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">Бюджет витрат</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-100">
            {totalSpending.toLocaleString('uk-UA')} {trip.baseCurrency === 'UAH' ? '₴' : trip.baseCurrency}
          </div>
          <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">{trip.expenses.length} чеків зафіксовано</p>
        </div>

        {/* My Net Balance */}
        <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider truncate">
              Баланс ({myName})
            </span>
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                myBalance >= 0
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                  : 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
              }`}
            >
              <ArrowRightLeft className="w-4 h-4" />
            </div>
          </div>
          <div
            className={`text-xl sm:text-2xl font-black ${
              myBalance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {myBalance > 0
              ? `+${myBalance.toLocaleString('uk-UA')} ${trip.baseCurrency === 'UAH' ? '₴' : trip.baseCurrency}`
              : `${myBalance.toLocaleString('uk-UA')} ${trip.baseCurrency === 'UAH' ? '₴' : trip.baseCurrency}`}
          </div>
          <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">
            {myBalance > 0 ? 'Вам повертають' : myBalance < 0 ? 'Вам слід переказати' : 'Усе розраховано'}
          </p>
        </div>

        {/* Packing Readiness */}
        <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">Збори речей</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <CheckSquare className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-100">
            {packingProgress}%
          </div>
          <div className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-full h-1.5 mt-2">
            <div
              className="bg-amber-500 h-1.5 rounded-full transition-all"
              style={{ width: `${packingProgress}%` }}
            />
          </div>
        </div>

        {/* Itinerary progress */}
        <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">Маршрут</span>
            <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <MapPin className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-100">
            {visitedCount} / {trip.itinerary.length}
          </div>
          <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">Точок відвідано</p>
        </div>
      </div>

      {/* Debt Optimizer Preview Banner */}
      <div className="bg-zinc-100 dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/80 px-2 py-0.5 rounded-md mb-1.5 border border-emerald-300/60 dark:border-emerald-800">
            Min-Cash-Flow активний
          </span>
          <h3 className="font-extrabold text-zinc-900 dark:text-zinc-100 text-sm sm:text-base">
            Алгоритм скоротив борги компанії до {simplifiedDebts.length} прямих переказів
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Замість заплутаних переказів між усіма друзями система звела все до оптимального мінімуму.
          </p>
        </div>
        <button
          onClick={() => onNavigateTab('settlements')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold btn-accent transition shadow-xs whitespace-nowrap"
        >
          <span>Дивитися розрахунок</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Group Kitty Quick Card if enabled */}
      {kittySummary?.isEnabled && (
        <div className="p-5 rounded-2xl border border-amber-500/30 bg-amber-500/5 dark:bg-amber-500/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold shrink-0 border border-amber-500/25">
              <PiggyBank className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-extrabold text-zinc-900 dark:text-zinc-100 text-sm sm:text-base">
                  Спільна каса: {kittySummary.balance.toLocaleString('uk-UA')} {trip.baseCurrency}
                </h4>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  {kittySummary.refundPerPerson > 0 ? `+${kittySummary.refundPerPerson.toLocaleString('uk-UA')} ₴ кожному` : 'У балансі'}
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Зібрано {kittySummary.totalCollected.toLocaleString('uk-UA')} ₴ • Витрачено з каси {kittySummary.totalSpent.toLocaleString('uk-UA')} ₴ ({kittySummary.spentPercentage}% фонду)
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigateTab('settlements')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white transition shadow-xs whitespace-nowrap hover:scale-[1.02] active:scale-[0.98]"
          >
            <span>Керувати касою</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Quick Split Playground */}
      <QuickSplitWidget />
    </div>
  );
}
