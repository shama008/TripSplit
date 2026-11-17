import { useState, useEffect } from 'react';
import { X, TrendingDown, Check, Trash2 } from 'lucide-react';
import { Trip, TripBudget, ExpenseCategory } from '../../domain/types';
import { CURRENCY_METAS } from '../../domain/currencyRates';
import { calculateTripDurationDays } from '../../domain/calculator/budgetEngine';

interface SetBudgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: Trip;
  onSaveBudget: (budget: TripBudget | undefined) => void;
}

const CATEGORY_LABELS: Record<ExpenseCategory, { label: string; icon: string }> = {
  accommodation: { label: 'Проживання', icon: '🏡' },
  food_drinks: { label: 'Їжа та напої', icon: '🍽️' },
  transport: { label: 'Транспорт', icon: '🚗' },
  entertainment: { label: 'Розваги & Скіпас', icon: '⛷️' },
  shopping: { label: 'Покупки', icon: '🛍️' },
  services: { label: 'Послуги / Гід', icon: '🧭' },
  other: { label: 'Інше', icon: '📦' },
};

export function SetBudgetModal({
  isOpen,
  onClose,
  trip,
  onSaveBudget,
}: SetBudgetModalProps) {
  const symbol = CURRENCY_METAS[trip.baseCurrency]?.symbol || trip.baseCurrency;
  const duration = calculateTripDurationDays(trip);
  const participantCount = Math.max(1, trip.participants.length);

  const [totalBudget, setTotalBudget] = useState<number>(
    trip.budget?.totalBudget || 30000
  );
  const [dailyBudgetLimit, setDailyBudgetLimit] = useState<number>(
    trip.budget?.dailyBudgetLimit || Math.round((trip.budget?.totalBudget || 30000) / Math.max(1, duration))
  );
  const [showCategoryCaps, setShowCategoryCaps] = useState<boolean>(
    Boolean(trip.budget?.categoryBudgets && Object.keys(trip.budget.categoryBudgets).length > 0)
  );
  const [categoryBudgets, setCategoryBudgets] = useState<Partial<Record<ExpenseCategory, number>>>(
    trip.budget?.categoryBudgets || {}
  );
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const total = trip.budget?.totalBudget || 30000;
    setTotalBudget(total);
    setDailyBudgetLimit(trip.budget?.dailyBudgetLimit || Math.round(total / Math.max(1, duration)));
    setShowCategoryCaps(Boolean(trip.budget?.categoryBudgets && Object.keys(trip.budget.categoryBudgets).length > 0));
    setCategoryBudgets(trip.budget?.categoryBudgets || {});
    setSaveSuccess(false);
  }, [isOpen, trip.id, trip.budget, duration]);

  if (!isOpen) return null;

  const handleTotalChange = (val: number) => {
    const clean = Math.max(0, val);
    setTotalBudget(clean);
    if (clean > 0 && duration > 0) {
      setDailyBudgetLimit(Math.round(clean / duration));
    }
  };

  const handleCategoryCapChange = (cat: ExpenseCategory, val: number) => {
    setCategoryBudgets((prev) => ({
      ...prev,
      [cat]: val > 0 ? val : undefined,
    }));
  };

  const handleApplyPresetPerPerson = (perPerson: number) => {
    const total = perPerson * participantCount;
    handleTotalChange(total);
  };

  const handleClearBudget = () => {
    onSaveBudget(undefined);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (totalBudget <= 0) {
      onSaveBudget(undefined);
      onClose();
      return;
    }

    const budget: TripBudget = {
      totalBudget,
      dailyBudgetLimit: dailyBudgetLimit > 0 ? dailyBudgetLimit : Math.round(totalBudget / duration),
      categoryBudgets: showCategoryCaps ? categoryBudgets : undefined,
    };

    onSaveBudget(budget);
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      onClose();
    }, 450);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Плановий бюджет та Burn-Rate"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white dark:bg-neutral-900 rounded-xl max-w-lg w-full shadow-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden my-8 animate-fade-in-up">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 flex items-center justify-center">
              <TrendingDown className="w-5 h-5 text-accent" />
            </div>
            <div>
              <h3 className="font-bold text-neutral-900 dark:text-neutral-100 text-base leading-snug">
                Плановий бюджет та Burn-Rate
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Контроль витрат на {duration} дн. • {participantCount} друзів
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
            title="Закрити"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Total Budget Input */}
          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
              Загальний бюджет поїздки ({trip.baseCurrency}) *
            </label>
            <div className="relative">
              <input
                type="number"
                min="0"
                step="any"
                required
                value={totalBudget || ''}
                onChange={(e) => handleTotalChange(parseFloat(e.target.value) || 0)}
                placeholder="напр. 35000"
                className="w-full px-4 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 text-lg font-mono-num font-bold focus:outline-none focus:ring-2 focus:ring-accent"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 font-mono-num font-bold text-neutral-400 text-base">
                {symbol}
              </span>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
              <span className="text-[11px] text-neutral-400">Швидкі пресети:</span>
              {[5000, 8000, 10000, 15000].map((perPerson) => {
                const total = perPerson * participantCount;
                return (
                  <button
                    key={perPerson}
                    type="button"
                    onClick={() => handleApplyPresetPerPerson(perPerson)}
                    className="px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 text-xs font-mono-num transition"
                  >
                    {perPerson.toLocaleString('uk-UA')} {symbol}/ос. ({total.toLocaleString('uk-UA')} {symbol})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Daily Limit */}
          <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-700">
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                Плановий ліміт на день (Burn Rate)
              </label>
              <span className="text-[11px] text-neutral-400 font-mono-num">
                {duration} днів подорожі
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                step="any"
                value={dailyBudgetLimit || ''}
                onChange={(e) => setDailyBudgetLimit(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 font-mono-num font-bold text-sm focus:ring-1 focus:ring-accent"
              />
              <span className="text-xs font-mono-num font-bold text-neutral-500 whitespace-nowrap">
                {symbol} / день
              </span>
            </div>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1.5">
              TripSplit автоматично контролюватиме швидкість витрат і попереджатиме при темпі понад{' '}
              <strong className="font-mono-num text-neutral-700 dark:text-neutral-300">
                {Math.round(dailyBudgetLimit * 1.05).toLocaleString('uk-UA')} {symbol}/день
              </strong>.
            </p>
          </div>

          {/* Optional Category Limits */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                <input
                  type="checkbox"
                  checked={showCategoryCaps}
                  onChange={(e) => setShowCategoryCaps(e.target.checked)}
                  className="rounded text-accent focus:ring-accent"
                />
                <span>Встановити ліміти за категоріями</span>
              </label>
              <span className="text-[10px] text-neutral-400">Опціонально</span>
            </div>

            {showCategoryCaps && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 animate-fade-in-up">
                {(['accommodation', 'food_drinks', 'transport', 'entertainment'] as ExpenseCategory[]).map(
                  (cat) => {
                    const info = CATEGORY_LABELS[cat];
                    const val = categoryBudgets[cat] || '';
                    return (
                      <div
                        key={cat}
                        className="p-2.5 rounded-lg bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200 dark:border-neutral-700 flex items-center justify-between gap-2"
                      >
                        <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5 truncate">
                          <span>{info.icon}</span>
                          <span className="truncate">{info.label}</span>
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            placeholder="Немає"
                            value={val}
                            onChange={(e) => handleCategoryCapChange(cat, parseFloat(e.target.value) || 0)}
                            className="w-20 px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-right font-mono-num font-bold text-xs"
                          />
                          <span className="text-[10px] font-mono-num text-neutral-400">{symbol}</span>
                        </div>
                      </div>
                    );
                  }
                )}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between gap-3 pt-3 border-t border-neutral-200 dark:border-neutral-800">
            {trip.budget ? (
              <button
                type="button"
                onClick={handleClearBudget}
                className="px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/40 transition flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Очистити бюджет</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-neutral-600 dark:text-neutral-400 text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
              >
                Скасувати
              </button>

              <button
                type="submit"
                disabled={saveSuccess}
                className="px-5 py-2.5 rounded-xl bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-bold hover:opacity-90 transition flex items-center gap-1.5 shadow-sm"
              >
                {saveSuccess ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-500" />
                    <span>Збережено</span>
                  </>
                ) : (
                  <>
                    <TrendingDown className="w-4 h-4 text-accent" />
                    <span>Зберегти бюджет</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
