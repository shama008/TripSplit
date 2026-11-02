import { Trip } from '../domain/types';
import { BudgetSummary } from '../domain/calculator/budgetEngine';
import { CURRENCY_METAS } from '../domain/currencyRates';
import {
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  Settings2,
  Sparkles,
} from 'lucide-react';

interface BudgetTrackerWidgetProps {
  trip: Trip;
  budgetSummary: BudgetSummary;
  onOpenSetBudget: () => void;
}

export function BudgetTrackerWidget({
  trip,
  budgetSummary,
  onOpenSetBudget,
}: BudgetTrackerWidgetProps) {
  const symbol = CURRENCY_METAS[trip.baseCurrency]?.symbol || trip.baseCurrency;

  if (!budgetSummary.hasBudget) {
    return (
      <div className="card-theme p-5 sm:p-6 rounded-xl border border-neutral-200/80 dark:border-neutral-800 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 flex items-center justify-center shrink-0">
            <TrendingDown className="w-5 h-5 text-accent" />
          </div>
          <div>
            <h4 className="font-bold text-sm sm:text-base text-neutral-900 dark:text-neutral-100">
              Бюджет та Burn-Rate подорожі
            </h4>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Встановіть ліміт витрат, щоб TripSplit аналізував швидкість витрачання грошей та попереджав про дефіцит.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenSetBudget}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold btn-accent transition shadow-xs whitespace-nowrap self-stretch sm:self-auto justify-center"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Встановити бюджет</span>
        </button>
      </div>
    );
  }

  const {
    totalBudget,
    totalSpent,
    remainingBudget,
    budgetUsedPercent,
    plannedDailyRate,
    actualDailyBurnRate,
    burnPaceRatio,
    burnStatus,
    burnStatusLabel,
    projectedTotalSpending,
    projectedOverUnder,
    tripDurationDays,
    daysElapsed,
    burnDownChartPoints,
  } = budgetSummary;

  // Status visual styles
  const statusStyles = {
    under_budget: {
      badge: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      bar: 'bg-emerald-500',
      icon: CheckCircle2,
    },
    on_track: {
      badge: 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700',
      bar: 'bg-accent',
      icon: CheckCircle2,
    },
    warning: {
      badge: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20',
      bar: 'bg-amber-500',
      icon: AlertTriangle,
    },
    critical: {
      badge: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/20',
      bar: 'bg-rose-500',
      icon: AlertTriangle,
    },
  }[burnStatus];

  const StatusIcon = statusStyles.icon;
  const isOverBudget = remainingBudget < 0;

  // SVG Burn-Down Chart dimensions
  const svgWidth = 420;
  const svgHeight = 110;
  const paddingX = 28;
  const paddingY = 16;
  const chartW = svgWidth - paddingX * 2;
  const chartH = svgHeight - paddingY * 2;

  const maxVal = Math.max(totalBudget, ...burnDownChartPoints.map((p) => p.actualRemaining || 0));
  const pointsCount = Math.max(1, burnDownChartPoints.length - 1);

  const getX = (idx: number) => paddingX + (idx / pointsCount) * chartW;
  const getY = (val: number) => paddingY + chartH - (val / (maxVal || 1)) * chartH;

  const idealPath = burnDownChartPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx).toFixed(1)} ${getY(p.idealRemaining).toFixed(1)}`)
    .join(' ');

  const actualPoints = burnDownChartPoints.filter((p) => typeof p.actualRemaining === 'number');
  const actualPath = actualPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx).toFixed(1)} ${getY(p.actualRemaining!).toFixed(1)}`)
    .join(' ');

  return (
    <div className="card-theme p-5 sm:p-6 rounded-xl border border-neutral-200/80 dark:border-neutral-800 shadow-xs space-y-5 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 flex items-center justify-center shrink-0">
            <TrendingDown className="w-5 h-5 text-accent" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-base text-neutral-900 dark:text-neutral-100 tracking-tight">
                Контроль бюджету та Burn-Rate
              </h3>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold border font-mono-num flex items-center gap-1 ${statusStyles.badge}`}
              >
                <StatusIcon className="w-3 h-3" />
                <span>{burnStatusLabel}</span>
              </span>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              План на {tripDurationDays} дн. • День {daysElapsed} з {tripDurationDays}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenSetBudget}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-semibold hover:bg-neutral-50 dark:hover:bg-neutral-750 transition shadow-2xs self-start sm:self-auto"
        >
          <Settings2 className="w-3.5 h-3.5 text-neutral-500" />
          <span>Налаштувати</span>
        </button>
      </div>

      {/* Progress Bar & High-Level Figures */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="text-neutral-700 dark:text-neutral-300">
            Використано{' '}
            <strong className="font-mono-num text-neutral-900 dark:text-neutral-100">
              {totalSpent.toLocaleString('uk-UA')} {symbol}
            </strong>{' '}
            з{' '}
            <span className="font-mono-num text-neutral-500">
              {totalBudget.toLocaleString('uk-UA')} {symbol}
            </span>
          </span>
          <span className="font-mono-num font-bold text-neutral-900 dark:text-neutral-100">
            {budgetUsedPercent}%
          </span>
        </div>

        <div className="w-full h-3 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden relative">
          <div
            className={`h-full transition-all duration-500 rounded-full ${statusStyles.bar}`}
            style={{ width: `${Math.min(100, budgetUsedPercent)}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400">
          <span>
            {isOverBudget ? (
              <strong className="text-rose-500 font-mono-num">
                Перевитрата: +{Math.abs(remainingBudget).toLocaleString('uk-UA')} {symbol}
              </strong>
            ) : (
              <span>
                Залишок бюджету:{' '}
                <strong className="font-mono-num text-neutral-800 dark:text-neutral-200">
                  {remainingBudget.toLocaleString('uk-UA')} {symbol}
                </strong>
              </span>
            )}
          </span>
          <span className="font-mono-num">
            по {(Math.round(totalSpent / Math.max(1, trip.participants.length))).toLocaleString('uk-UA')} {symbol} / ос.
          </span>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
        <div className="p-3 rounded-xl bg-neutral-50/80 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-700/60">
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
            Плановий ліміт
          </span>
          <div className="font-mono-num font-bold text-sm sm:text-base text-neutral-900 dark:text-neutral-100">
            {plannedDailyRate.toLocaleString('uk-UA')}{' '}
            <span className="text-xs font-normal text-neutral-500">{symbol}/дн.</span>
          </div>
          <span className="text-[10px] text-neutral-400 block mt-0.5">
            розрахунковий план
          </span>
        </div>

        <div className="p-3 rounded-xl bg-neutral-50/80 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-700/60">
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
            Фактичний Burn Rate
          </span>
          <div
            className={`font-mono-num font-bold text-sm sm:text-base ${
              burnStatus === 'critical'
                ? 'text-rose-600 dark:text-rose-400'
                : burnStatus === 'warning'
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-neutral-900 dark:text-neutral-100'
            }`}
          >
            {actualDailyBurnRate.toLocaleString('uk-UA')}{' '}
            <span className="text-xs font-normal text-neutral-500">{symbol}/дн.</span>
          </div>
          <span className="text-[10px] text-neutral-500 dark:text-neutral-400 block mt-0.5">
            темп: {burnPaceRatio}x від норми
          </span>
        </div>

        <div className="p-3 rounded-xl bg-neutral-50/80 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-700/60">
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
            Прогноз витрат
          </span>
          <div className="font-mono-num font-bold text-sm sm:text-base text-neutral-900 dark:text-neutral-100">
            ~{projectedTotalSpending.toLocaleString('uk-UA')}{' '}
            <span className="text-xs font-normal text-neutral-500">{symbol}</span>
          </div>
          <span
            className={`text-[10px] font-medium block mt-0.5 ${
              projectedOverUnder > 0
                ? 'text-rose-500'
                : projectedOverUnder < 0
                ? 'text-emerald-500'
                : 'text-neutral-400'
            }`}
          >
            {projectedOverUnder > 0
              ? `+${projectedOverUnder.toLocaleString('uk-UA')} ${symbol} перевитрати`
              : `${Math.abs(projectedOverUnder).toLocaleString('uk-UA')} ${symbol} економії`}
          </span>
        </div>

        <div className="p-3 rounded-xl bg-neutral-50/80 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-700/60">
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
            Залишок на день
          </span>
          <div className="font-mono-num font-bold text-sm sm:text-base text-neutral-900 dark:text-neutral-100">
            {Math.max(0, Math.round(remainingBudget / Math.max(1, tripDurationDays - daysElapsed + 1))).toLocaleString('uk-UA')}{' '}
            <span className="text-xs font-normal text-neutral-500">{symbol}/дн.</span>
          </div>
          <span className="text-[10px] text-neutral-400 block mt-0.5">
            на {Math.max(1, tripDurationDays - daysElapsed + 1)} дн. що залишились
          </span>
        </div>
      </div>

      {/* Mini Burn-down Curve SVG Chart */}
      <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-bold text-neutral-700 dark:text-neutral-300">
            Графік темпу витрат (Burn-down Curve)
          </span>
          <div className="flex items-center gap-3 text-[11px] text-neutral-500">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 border-t border-dashed border-neutral-400 inline-block"></span>
              <span>План (ідеал)</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-indigo-500 inline-block"></span>
              <span className="font-semibold text-neutral-700 dark:text-neutral-300">Факт</span>
            </span>
          </div>
        </div>

        <div className="w-full overflow-hidden rounded-lg bg-neutral-50/60 dark:bg-neutral-800/30 border border-neutral-200/60 dark:border-neutral-700/60 p-2">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full h-24 overflow-visible"
          >
            {/* Horizontal Grid lines */}
            <line
              x1={paddingX}
              y1={paddingY}
              x2={svgWidth - paddingX}
              y2={paddingY}
              stroke="currentColor"
              strokeDasharray="2,2"
              className="text-neutral-200 dark:text-neutral-800"
            />
            <line
              x1={paddingX}
              y1={paddingY + chartH}
              x2={svgWidth - paddingX}
              y2={paddingY + chartH}
              stroke="currentColor"
              className="text-neutral-300 dark:text-neutral-700"
            />

            {/* Ideal Line (Dashed) */}
            <path
              d={idealPath}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="4,4"
              className="text-neutral-400 dark:text-neutral-500"
            />

            {/* Actual Spending Line */}
            {actualPoints.length > 0 && (
              <path
                d={actualPath}
                fill="none"
                stroke="#6366f1"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Actual Points Markers */}
            {actualPoints.map((p, idx) => {
              const cx = getX(idx);
              const cy = getY(p.actualRemaining!);
              return (
                <circle
                  key={p.dayNumber}
                  cx={cx}
                  cy={cy}
                  r="3.5"
                  fill="#6366f1"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
              );
            })}

            {/* Labels at ends */}
            <text
              x={paddingX}
              y={svgHeight - 2}
              textAnchor="start"
              className="text-[9px] fill-neutral-400 font-mono-num"
            >
              Старт ({totalBudget.toLocaleString('uk-UA')})
            </text>
            <text
              x={svgWidth - paddingX}
              y={svgHeight - 2}
              textAnchor="end"
              className="text-[9px] fill-neutral-400 font-mono-num"
            >
              День {tripDurationDays} (0 {symbol})
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
}
