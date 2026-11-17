import { useState } from 'react';
import { Trip, ExpenseCategory } from '../domain/types';
import { getCurrencySymbol } from '../domain/currencyRates';
import { Trophy, TrendingUp, PieChart, ShoppingBag } from 'lucide-react';

interface ExpensesAnalyticsProps {
  trip: Trip;
  totalSpending: number;
  onFilterCategory?: (category: ExpenseCategory | null) => void;
  selectedCategory?: ExpenseCategory | null;
}

const CATEGORY_META: Record<ExpenseCategory, { label: string; icon: string; color: string }> = {
  food_drinks: { label: 'Їжа та напої', icon: '🍽️', color: '#f59e0b' },
  accommodation: { label: 'Проживання', icon: '🏡', color: '#6366f1' },
  transport: { label: 'Транспорт', icon: '🚗', color: '#0ea5e9' },
  entertainment: { label: 'Розваги & Скіпас', icon: '⛷️', color: '#ec4899' },
  shopping: { label: 'Покупки', icon: '🛍️', color: '#8b5cf6' },
  services: { label: 'Послуги / Гід', icon: '🧭', color: '#10b981' },
  other: { label: 'Інше', icon: '📦', color: '#94a3b8' },
};

export function ExpensesAnalytics({
  trip,
  totalSpending,
  onFilterCategory,
  selectedCategory,
}: ExpensesAnalyticsProps) {
  const [hoveredCategory, setHoveredCategory] = useState<ExpenseCategory | null>(null);
  const baseSymbol = getCurrencySymbol(trip.baseCurrency);

  // 1. Group expenses by category
  const categoryTotals: Record<ExpenseCategory, number> = {
    food_drinks: 0,
    accommodation: 0,
    transport: 0,
    entertainment: 0,
    shopping: 0,
    services: 0,
    other: 0,
  };

  trip.expenses.forEach((exp) => {
    const amountInBase = exp.amount * (exp.exchangeRateToBase || 1);
    categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + amountInBase;
  });

  const categoriesWithSpending = (Object.keys(categoryTotals) as ExpenseCategory[])
    .filter((cat) => categoryTotals[cat] > 0)
    .sort((a, b) => categoryTotals[b] - categoryTotals[a]);

  // 2. Leaderboard: Sponsors ranking (who paid what)
  const sponsors = trip.participants.map((p) => {
    const paidTotal = trip.expenses
      .filter((e) => e.paidById === p.id)
      .reduce((sum, e) => sum + e.amount * (e.exchangeRateToBase || 1), 0);
    const percentage = totalSpending > 0 ? (paidTotal / totalSpending) * 100 : 0;
    return {
      ...p,
      paidTotal,
      percentage: Math.round(percentage),
    };
  }).sort((a, b) => b.paidTotal - a.paidTotal);

  // 3. Top expense
  const topExpense = trip.expenses.length > 0
    ? [...trip.expenses].sort((a, b) => (b.amount * b.exchangeRateToBase) - (a.amount * a.exchangeRateToBase))[0]
    : null;
  const topExpensePayer = topExpense
    ? topExpense.paidById === 'kitty'
      ? 'Спільна каса'
      : trip.participants.find((p) => p.id === topExpense.paidById)?.name
    : '';

  // 4. Days calculation
  const start = trip.startDate ? new Date(trip.startDate) : new Date();
  const end = trip.endDate ? new Date(trip.endDate) : new Date();
  const diffTime = Math.abs(end.getTime() - start.getTime());
  const tripDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1);
  const avgPerDay = totalSpending > 0 ? Math.round(totalSpending / tripDays) : 0;
  const avgPerExpense = trip.expenses.length > 0 ? Math.round(totalSpending / trip.expenses.length) : 0;

  // 5. SVG Donut calculation
  const size = 200;
  const strokeWidth = 28;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const slices = categoriesWithSpending.map((cat) => {
    const amount = categoryTotals[cat];
    const pct = totalSpending > 0 ? amount / totalSpending : 0;
    const strokeDasharray = `${pct * circumference} ${circumference}`;
    const strokeDashoffset = -cumulativeOffset;
    cumulativeOffset += pct * circumference;
    return {
      cat,
      pct,
      amount,
      strokeDasharray,
      strokeDashoffset,
      color: CATEGORY_META[cat]?.color || '#94a3b8',
    };
  });

  const activeCat = hoveredCategory || selectedCategory || (categoriesWithSpending[0] ?? null);
  const activeAmount = activeCat ? categoryTotals[activeCat] : totalSpending;
  const activePct = totalSpending > 0 && activeCat ? Math.round((activeAmount / totalSpending) * 100) : 100;
  const activeMeta = activeCat ? CATEGORY_META[activeCat] : null;

  return (
    <div className="space-y-6">
      {/* Analytics KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {/* Top Expense */}
        <div className="card-theme p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider">
              Найбільший чек
            </span>
            <div className="w-7 h-7 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <ShoppingBag className="w-3.5 h-3.5" />
            </div>
          </div>
          {topExpense ? (
            <div>
              <div className="text-lg font-bold text-neutral-900 dark:text-neutral-100 truncate">
                {topExpense.title}
              </div>
              <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 mt-0.5">
                <span className="font-mono-num">{(topExpense.amount * topExpense.exchangeRateToBase).toLocaleString('uk-UA')} {baseSymbol}</span> • оплатив {topExpensePayer}
              </p>
            </div>
          ) : (
            <p className="text-xs text-neutral-400 mt-1">Немає витрат</p>
          )}
        </div>

        {/* Average per day */}
        <div className="card-theme p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider">
              Витрати на день (~{tripDays} дні)
            </span>
            <div className="w-7 h-7 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <TrendingUp className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-lg font-bold text-neutral-900 dark:text-neutral-100">
            <span className="font-mono-num">{avgPerDay.toLocaleString('uk-UA')} {baseSymbol}</span> / день
          </div>
          <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-0.5">
            Середній чек: <span className="font-mono-num">{avgPerExpense.toLocaleString('uk-UA')} {baseSymbol}</span>
          </p>
        </div>

        {/* Top Sponsor */}
        <div className="card-theme p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider">
              Головний інвестор
            </span>
            <div className="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Trophy className="w-3.5 h-3.5" />
            </div>
          </div>
          {sponsors[0] && sponsors[0].paidTotal > 0 ? (
            <div>
              <div className="text-lg font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                <span>{sponsors[0].name}</span>
                <span className="text-xs font-bold text-amber-600 font-mono-num">({sponsors[0].percentage}%)</span>
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                Оплатив <span className="font-mono-num">{Math.round(sponsors[0].paidTotal).toLocaleString('uk-UA')} {baseSymbol}</span> із загальних чеків
              </p>
            </div>
          ) : (
            <p className="text-xs text-neutral-400 mt-1">Очікуємо оплат</p>
          )}
        </div>
      </div>

      {/* Main Charts Grid: Donut Chart + Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Category Donut Chart Card */}
        <div className="card-theme rounded-xl border border-neutral-200 dark:border-neutral-800 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-sm sm:text-base text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                <PieChart className="w-4 h-4 text-accent" />
                Витрати за категоріями
              </h3>
              {selectedCategory && (
                <button
                  onClick={() => onFilterCategory?.(null)}
                  className="text-xs font-bold text-accent hover:underline"
                >
                  Скинути фільтр
                </button>
              )}
            </div>

            {totalSpending === 0 || categoriesWithSpending.length === 0 ? (
              <div className="py-12 text-center text-neutral-400">
                <PieChart className="w-12 h-12 mx-auto mb-2 opacity-40" />
                <p className="text-xs font-semibold">Додайте чеки щоб побачити кругову діаграму</p>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-center justify-around gap-6 py-2">
                {/* SVG Donut */}
                <div className="relative shrink-0 flex items-center justify-center">
                  <svg
                    width={size}
                    height={size}
                    className="transform -rotate-90 transition-transform duration-300"
                  >
                    {/* Background circle */}
                    <circle
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      fill="transparent"
                      stroke="currentColor"
                      strokeWidth={strokeWidth}
                      className="text-neutral-100 dark:text-neutral-800/80"
                    />
                    {/* Category slices */}
                    {slices.map((slice) => {
                      const isHovered = hoveredCategory === slice.cat;
                      const isSelected = selectedCategory === slice.cat;
                      return (
                        <circle
                          key={slice.cat}
                          cx={size / 2}
                          cy={size / 2}
                          r={radius}
                          fill="transparent"
                          stroke={slice.color}
                          strokeWidth={isHovered || isSelected ? strokeWidth + 4 : strokeWidth}
                          strokeDasharray={slice.strokeDasharray}
                          strokeDashoffset={slice.strokeDashoffset}
                          className="cursor-pointer transition-all duration-300 ease-out"
                          onMouseEnter={() => setHoveredCategory(slice.cat)}
                          onMouseLeave={() => setHoveredCategory(null)}
                          onClick={() => onFilterCategory?.(selectedCategory === slice.cat ? null : slice.cat)}
                          opacity={hoveredCategory && !isHovered ? 0.45 : 1}
                        />
                      );
                    })}
                  </svg>

                  {/* Center donut text */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
                    <span className="text-xl select-none">
                      {activeMeta ? activeMeta.icon : ''}
                    </span>
                    <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100 mt-0.5 truncate max-w-[100px]">
                      {activeMeta ? activeMeta.label : 'Усього'}
                    </span>
                    <span className="text-xs font-semibold text-accent font-mono-num">
                      {Math.round(activeAmount).toLocaleString('uk-UA')} {baseSymbol}
                    </span>
                    <span className="text-[10px] font-bold text-neutral-400 font-mono-num">
                      ({activePct}%)
                    </span>
                  </div>
                </div>

                {/* Legend */}
                <div className="space-y-2 w-full sm:w-auto flex-1 max-w-xs">
                  {categoriesWithSpending.map((cat) => {
                    const meta = CATEGORY_META[cat];
                    const amount = categoryTotals[cat];
                    const pct = totalSpending > 0 ? Math.round((amount / totalSpending) * 100) : 0;
                    const isSelected = selectedCategory === cat;
                    const isHovered = hoveredCategory === cat;

                    return (
                      <button
                        key={cat}
                        onClick={() => onFilterCategory?.(selectedCategory === cat ? null : cat)}
                        onMouseEnter={() => setHoveredCategory(cat)}
                        onMouseLeave={() => setHoveredCategory(null)}
                        className={`w-full flex items-center justify-between p-2 rounded-xl text-xs transition border text-left ${
                          isSelected || isHovered
                            ? 'bg-neutral-100 dark:bg-neutral-800 border-neutral-300 dark:border-neutral-600 scale-[1.02]'
                            : 'border-transparent hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3 h-3 rounded-full shrink-0 shadow-sm"
                            style={{ backgroundColor: meta.color }}
                          />
                          <span className="truncate font-semibold text-neutral-700 dark:text-neutral-300">
                            {meta.icon} {meta.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 font-bold ml-2">
                          <span className="text-neutral-900 dark:text-neutral-100 font-mono-num">
                            {Math.round(amount).toLocaleString('uk-UA')} {baseSymbol}
                          </span>
                          <span className="text-[10px] text-neutral-400 w-8 text-right font-mono-num">
                            {pct}%
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          <p className="text-[11px] text-neutral-400 text-center mt-3 border-t border-neutral-100 dark:border-neutral-800/80 pt-2.5">
            Натисніть на категорію, щоб відфільтрувати список чеків нижче
          </p>
        </div>

        {/* Sponsors Leaderboard Card */}
        <div className="card-theme rounded-xl border border-neutral-200 dark:border-neutral-800 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-sm sm:text-base text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                Рейтинг внесків («Спонсори»)
              </h3>
              <span className="text-xs font-semibold text-neutral-400">
                {sponsors.length} друзів
              </span>
            </div>

            <div className="space-y-3">
              {sponsors.map((p, index) => {
                const rank = `#${index + 1}`;
                return (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl bg-neutral-50/60 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-700/60 transition hover:bg-neutral-100/60 dark:hover:bg-neutral-800/70"
                  >
                    <div className="flex items-center justify-between gap-3 mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs font-bold text-neutral-500 select-none w-5 text-center">{rank}</span>
                        <div
                          className="w-5 h-5 rounded-full text-white text-[10px] font-bold flex items-center justify-center shrink-0 shadow-sm"
                          style={{ backgroundColor: p.avatarColor }}
                        >
                          {p.name[0]}
                        </div>
                        <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100 truncate">
                          {p.name}
                        </span>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100 font-mono-num">
                          {Math.round(p.paidTotal).toLocaleString('uk-UA')} {baseSymbol}
                        </span>
                        <span className="text-[10px] font-semibold text-neutral-400 ml-1.5 font-mono-num">
                          ({p.percentage}%)
                        </span>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="w-full bg-neutral-200/70 dark:bg-neutral-700/70 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="h-1.5 rounded-full transition-all duration-500 ease-out"
                        style={{
                          width: `${Math.max(2, p.percentage)}%`,
                          backgroundColor: p.avatarColor,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="text-[11px] text-neutral-400 text-center mt-3 border-t border-neutral-100 dark:border-neutral-800/80 pt-2.5">
            Показує хто фактично діставав карту чи готівку для сплати рахунків
          </p>
        </div>
      </div>
    </div>
  );
}
