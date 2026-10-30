import { Trip, ParticipantSummary, SimplifiedDebt } from '../domain/types';
import { QuickSplitWidget } from './QuickSplitWidget';
import { MapPin, Calendar, Users, Wallet, ArrowRightLeft, CheckSquare, Sparkles, ArrowRight } from 'lucide-react';

interface OverviewTabProps {
  trip: Trip;
  balances: Record<string, ParticipantSummary>;
  simplifiedDebts: SimplifiedDebt[];
  totalSpending: number;
  packingProgress: number;
  onNavigateTab: (tabId: string) => void;
}

export function OverviewTab({
  trip,
  balances,
  simplifiedDebts,
  totalSpending,
  packingProgress,
  onNavigateTab,
}: OverviewTabProps) {
  const myBalance = balances['p1']?.netBalance ?? 0;
  const visitedCount = trip.itinerary.filter((i) => i.status === 'visited').length;

  return (
    <div className="space-y-6">
      {/* Hero Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-900 text-white p-6 sm:p-8 shadow-xl">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 backdrop-blur-md border border-white/20 mb-3 text-indigo-200">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            Активна подорож • Live Sync
          </div>
          <h2 className="text-2xl sm:text-4xl font-black tracking-tight mb-2">
            {trip.name}
          </h2>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed mb-4">
            {trip.description}
          </p>
          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-slate-300 font-medium">
            <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-lg">
              <MapPin className="w-4 h-4 text-emerald-400" />
              {trip.destination}
            </span>
            <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-lg">
              <Calendar className="w-4 h-4 text-sky-400" />
              {trip.startDate} — {trip.endDate}
            </span>
            <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-lg">
              <Users className="w-4 h-4 text-amber-400" />
              {trip.participants.length} друзів у поїздці
            </span>
          </div>
        </div>

        {/* Decorative elements */}
        <div className="absolute -right-8 -bottom-10 text-8xl opacity-15 select-none pointer-events-none">
          🏔️
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Spent */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Бюджет витрат</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900">
            {totalSpending.toLocaleString('uk-UA')} ₴
          </div>
          <p className="text-xs text-slate-500 mt-1">4 чеки у UAH та EUR</p>
        </div>

        {/* My Net Balance */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Ваш баланс</span>
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
              myBalance >= 0 ? 'bg-indigo-50 text-indigo-600' : 'bg-rose-50 text-rose-600'
            }`}>
              <ArrowRightLeft className="w-4 h-4" />
            </div>
          </div>
          <div className={`text-xl sm:text-2xl font-black ${
            myBalance >= 0 ? 'text-indigo-600' : 'text-rose-600'
          }`}>
            {myBalance > 0 ? `+${myBalance.toLocaleString('uk-UA')} ₴` : `${myBalance.toLocaleString('uk-UA')} ₴`}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {myBalance > 0 ? 'Вам мають повернути' : myBalance < 0 ? 'Вам слід переказати' : 'Всі розрахунки закрито'}
          </p>
        </div>

        {/* Packing Readiness */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Збори речей</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <CheckSquare className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900">
            {packingProgress}%
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2">
            <div
              className="bg-amber-500 h-1.5 rounded-full transition-all"
              style={{ width: `${packingProgress}%` }}
            />
          </div>
        </div>

        {/* Itinerary progress */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Маршрут</span>
            <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
              <MapPin className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900">
            {visitedCount} / {trip.itinerary.length}
          </div>
          <p className="text-xs text-slate-500 mt-1">Точок відвідано</p>
        </div>
      </div>

      {/* Debt Optimizer Preview Banner */}
      <div className="bg-linear-to-r from-emerald-500/10 via-indigo-500/10 to-transparent p-5 rounded-2xl border border-emerald-200/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wide text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md mb-1.5">
            Min-Cash-Flow активний
          </span>
          <h3 className="font-extrabold text-slate-900 text-base">
            Алгоритм скоротив борги компанії всього до {simplifiedDebts.length} прямих переказів!
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Замість заплутаних переказів між усіма чотирма друзями система звела все до оптимального мінімуму.
          </p>
        </div>
        <button
          onClick={() => onNavigateTab('settlements')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-sm whitespace-nowrap"
        >
          <span>Дивитися розрахунок</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Quick Split Playground */}
      <QuickSplitWidget />
    </div>
  );
}

