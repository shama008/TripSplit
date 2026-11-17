import React, { useState } from 'react';
import { Trip } from '../domain/types';
import { KittySummary, getKittyExpenses } from '../domain/calculator/kittyEngine';
import { getCurrencySymbol } from '../domain/currencyRates';
import { useToast } from '../context/ToastContext';
import {
  Coins,
  PiggyBank,
  Plus,
  Receipt,
  Users,
  ChevronDown,
  ChevronUp,
  Power,
  X,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';

interface GroupKittyWidgetProps {
  trip: Trip;
  kittySummary: KittySummary;
  onEnableKitty: (amountPerPerson: number) => void;
  onAddContribution: (amountPerPerson: number, notes?: string) => void;
  onToggleKitty?: (enabled: boolean) => void;
  onOpenAddExpense?: () => void;
}

export function GroupKittyWidget({
  trip,
  kittySummary,
  onEnableKitty,
  onAddContribution,
  onToggleKitty,
  onOpenAddExpense,
}: GroupKittyWidgetProps) {
  const [isTopUpOpen, setIsTopUpOpen] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState<number>(500);
  const [topUpNote, setTopUpNote] = useState<string>('');
  const [showHistory, setShowHistory] = useState(false);

  // Setup modal state
  const [isEnableModalOpen, setIsEnableModalOpen] = useState(false);
  const [initialAmount, setInitialAmount] = useState<number>(1000);
  const { confirmAction, showToast } = useToast();
  const baseSymbol = getCurrencySymbol(trip.baseCurrency);

  const isEnabled = kittySummary.isEnabled;
  const kittyExpenses = isEnabled ? getKittyExpenses(trip.expenses) : [];
  const contributions = trip.groupKitty?.contributions || [];
  const participantCount = trip.participants.length || 1;

  const handleTopUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (topUpAmount <= 0) return;
    onAddContribution(topUpAmount, topUpNote.trim() || undefined);
    setTopUpNote('');
    setIsTopUpOpen(false);
  };

  const handleEnableSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (initialAmount <= 0) return;
    onEnableKitty(initialAmount);
    setIsEnableModalOpen(false);
  };

  if (!isEnabled) {
    return (
      <div className="card-theme rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 flex items-center justify-center shrink-0 border border-neutral-200/80 dark:border-neutral-700">
              <PiggyBank className="w-5 h-5 text-accent" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mb-1">
                Груповий бюджет
              </div>
              <h3 className="text-lg font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">
                Спільна каса подорожі
              </h3>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 max-w-xl mt-1 leading-relaxed">
                Скидайтеся фіксованою сумою на старті. Оплачуйте спільні витрати з каси без взаємних розрахунків, а залишок повертається порівну наприкінці подорожі.
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsEnableModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl btn-accent font-semibold text-xs shadow-sm transition shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Увімкнути спільну касу</span>
          </button>
        </div>

        {/* Enable Modal */}
        {isEnableModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white dark:bg-neutral-900 rounded-2xl max-w-md w-full shadow-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden animate-fade-in-up">
              <div className="px-5 py-4 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <PiggyBank className="w-4 h-4 text-accent" />
                  <h4 className="font-bold text-sm text-neutral-900 dark:text-neutral-100">
                    Створити спільну касу
                  </h4>
                </div>
                <button
                  onClick={() => setIsEnableModalOpen(false)}
                  className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 p-1 rounded-md"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleEnableSubmit} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                    Внесок з кожного учасника ({trip.baseCurrency})
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="1"
                      step="any"
                      required
                      value={initialAmount || ''}
                      onChange={(e) => setInitialAmount(parseFloat(e.target.value) || 0)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 font-mono-num text-lg font-bold focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 font-semibold text-neutral-400 text-xs">
                      {trip.baseCurrency}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-2">
                    {[500, 1000, 1500, 2000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setInitialAmount(preset)}
                        className={`text-xs px-2.5 py-1 rounded-lg font-mono-num font-medium border transition ${
                          initialAmount === preset
                            ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 border-transparent'
                            : 'bg-neutral-50 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100'
                        }`}
                      >
                        {preset} {baseSymbol}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/80 dark:border-neutral-700/80 text-xs space-y-1.5">
                  <div className="flex justify-between text-neutral-500 dark:text-neutral-400">
                    <span>Учасників у поїздці:</span>
                    <strong className="text-neutral-900 dark:text-neutral-100 font-mono-num">{participantCount}</strong>
                  </div>
                  <div className="flex justify-between font-bold text-sm text-neutral-900 dark:text-neutral-100 pt-1.5 border-t border-neutral-200/60 dark:border-neutral-700/60">
                    <span>Загальний фонд каси:</span>
                    <span className="font-mono-num text-emerald-600 dark:text-emerald-400">
                      {(initialAmount * participantCount).toLocaleString('uk-UA')} {trip.baseCurrency}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsEnableModalOpen(false)}
                    className="flex-1 py-2 rounded-xl text-xs font-semibold border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition"
                  >
                    Скасувати
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2 rounded-xl text-xs font-semibold btn-accent transition"
                  >
                    Запустити касу
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Visual status pill
  const isDeficit = kittySummary.status === 'deficit';

  return (
    <div className="card-theme rounded-2xl overflow-hidden">
      {/* Statement Header */}
      <div className="p-5 sm:p-6 border-b border-neutral-100 dark:border-neutral-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
              Спільна каса подорожі
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold font-mono-num ${
                isDeficit
                  ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200 dark:border-rose-900'
                  : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900'
              }`}
            >
              {isDeficit ? 'Дефіцит' : 'Активна'} • {kittySummary.spentPercentage}% витрачено
            </span>
          </div>

          <div className="flex items-baseline gap-2">
            <span
              className={`text-2xl sm:text-3xl font-bold font-mono-num ${
                kittySummary.balance < 0 ? 'text-rose-600' : 'text-neutral-900 dark:text-neutral-100'
              }`}
            >
              {kittySummary.balance.toLocaleString('uk-UA')}
            </span>
            <span className="text-neutral-500 dark:text-neutral-400 font-semibold text-sm">
              {trip.baseCurrency} залишок
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 self-start md:self-auto">
          {onOpenAddExpense && (
            <button
              onClick={onOpenAddExpense}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-semibold transition"
            >
              <Receipt className="w-3.5 h-3.5 text-neutral-500" />
              <span>Оплатити з каси</span>
            </button>
          )}

          <button
            onClick={() => setIsTopUpOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg btn-accent text-xs font-semibold transition shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Поповнити</span>
          </button>

          {onToggleKitty && (
            <button
              onClick={async () => {
                const ok = await confirmAction({
                  title: 'Призупинити спільну касу?',
                  message: 'Ви зможете увімкнути її знову будь-коли без втрати історії.',
                  confirmLabel: 'Призупинити',
                });
                if (ok) {
                  onToggleKitty(false);
                  showToast('Спільну касу призупинено', 'info');
                }
              }}
              title="Призупинити касу"
              className="p-1.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
            >
              <Power className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Progress Line */}
      <div className="h-1 w-full bg-neutral-100 dark:bg-neutral-800">
        <div
          className={`h-full transition-all duration-500 ${
            isDeficit ? 'bg-rose-500' : kittySummary.spentPercentage > 75 ? 'bg-amber-500' : 'bg-emerald-500'
          }`}
          style={{ width: `${Math.min(100, kittySummary.spentPercentage)}%` }}
        />
      </div>

      {/* 3-Column Financial Statement Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-neutral-100 dark:divide-neutral-800 text-xs">
        {/* Metric 1: Collected */}
        <div className="p-4 sm:p-5">
          <div className="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-300 mb-1">
            <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500" />
            <span className="font-medium">Зібрано авансом</span>
          </div>
          <div className="text-base sm:text-lg font-bold font-mono-num text-neutral-900 dark:text-neutral-100">
            {kittySummary.totalCollected.toLocaleString('uk-UA')} {trip.baseCurrency}
          </div>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
            {contributions.length} {contributions.length === 1 ? 'раунд збору' : 'раунди'}
          </p>
        </div>

        {/* Metric 2: Spent */}
        <div className="p-4 sm:p-5">
          <div className="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-300 mb-1">
            <ArrowDownRight className="w-3.5 h-3.5 text-neutral-400" />
            <span className="font-medium">Витрачено з каси</span>
          </div>
          <div className="text-base sm:text-lg font-bold font-mono-num text-neutral-900 dark:text-neutral-100">
            {kittySummary.totalSpent.toLocaleString('uk-UA')} {trip.baseCurrency}
          </div>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
            {kittyExpenses.length} {kittyExpenses.length === 1 ? 'чек' : 'чеків'}
          </p>
        </div>

        {/* Metric 3: Refund per person */}
        <div className="p-4 sm:p-5">
          <div className="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-300 mb-1">
            <Coins className="w-3.5 h-3.5 text-emerald-500" />
            <span className="font-medium">
              {kittySummary.balance >= 0 ? 'До повернення кожному' : 'Доплата з кожного'}
            </span>
          </div>
          <div
            className={`text-base sm:text-lg font-bold font-mono-num ${
              kittySummary.balance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {kittySummary.balance >= 0
              ? `+${kittySummary.refundPerPerson.toLocaleString('uk-UA')}`
              : `-${kittySummary.deficitPerPerson.toLocaleString('uk-UA')}`}{' '}
            {trip.baseCurrency}
          </div>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
            {kittySummary.balance >= 0 ? 'Рівний розподіл залишку' : 'Покриття перевитрати'}
          </p>
        </div>
      </div>

      {/* Expandable Ledger Accordion */}
      <div className="border-t border-neutral-100 dark:border-neutral-800 px-5 py-3.5 bg-neutral-50/70 dark:bg-neutral-900/60">
        <button
          onClick={() => setShowHistory(!showHistory)}
          className="w-full flex items-center justify-between text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:text-neutral-950 dark:hover:text-white transition"
        >
          <span className="flex items-center gap-2">
            <Users className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
            <span>Історія операцій каси ({contributions.length + kittyExpenses.length})</span>
          </span>
          {showHistory ? (
            <ChevronUp className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
          )}
        </button>

        {showHistory && (
          <div className="mt-3 pt-3 border-t border-neutral-200/60 dark:border-neutral-800 space-y-4 animate-fade-in-up">
            {/* Contributions */}
            <div>
              <div className="text-[10px] font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider mb-2">
                Внески учасників
              </div>
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800 rounded-xl border border-neutral-200/70 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden">
                {contributions.map((c, i) => (
                  <div key={c.id || i} className="p-3 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-medium text-neutral-900 dark:text-neutral-100">
                        {c.notes || 'Поповнення фонду'}
                      </div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono-num">
                        {c.date} • по {c.amountPerPerson.toLocaleString('uk-UA')} {baseSymbol} з {participantCount} друзів
                      </div>
                    </div>
                    <span className="font-bold font-mono-num text-emerald-600 dark:text-emerald-400">
                      +{(c.amountPerPerson * participantCount).toLocaleString('uk-UA')} {baseSymbol}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Expenses */}
            {kittyExpenses.length > 0 && (
              <div>
                <div className="text-[10px] font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider mb-2">
                  Витрати, оплачені з каси
                </div>
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800 rounded-xl border border-neutral-200/70 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden">
                  {kittyExpenses.map((exp) => (
                    <div key={exp.id} className="p-3 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-medium text-neutral-900 dark:text-neutral-100">{exp.title}</div>
                        <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono-num">
                          {exp.date} • {exp.notes || 'Без приміток'}
                        </div>
                      </div>
                      <span className="font-bold font-mono-num text-neutral-900 dark:text-neutral-100">
                        -{Math.round(exp.amount * (exp.exchangeRateToBase || 1)).toLocaleString('uk-UA')} {baseSymbol}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Top-up Modal */}
      {isTopUpOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-neutral-900 rounded-2xl max-w-md w-full shadow-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden animate-fade-in-up">
            <div className="px-5 py-4 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-accent" />
                <h4 className="font-bold text-sm text-neutral-900 dark:text-neutral-100">Поповнити спільну касу</h4>
              </div>
              <button
                onClick={() => setIsTopUpOpen(false)}
                className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 p-1 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleTopUpSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Сума внеску з кожного ({trip.baseCurrency}) *
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    step="any"
                    required
                    value={topUpAmount || ''}
                    onChange={(e) => setTopUpAmount(parseFloat(e.target.value) || 0)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 font-mono-num text-lg font-bold focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 font-semibold text-neutral-400 text-xs">
                    {trip.baseCurrency}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 mt-2">
                  {[200, 500, 1000, 1500].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setTopUpAmount(preset)}
                      className={`text-xs px-2.5 py-1 rounded-lg font-mono-num font-medium border transition ${
                        topUpAmount === preset
                          ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 border-transparent'
                          : 'bg-neutral-50 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100'
                      }`}
                    >
                      +{preset} {baseSymbol}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Призначення / Коментар
                </label>
                <input
                  type="text"
                  placeholder="напр. На додаткові екскурсії або супермаркет"
                  value={topUpNote}
                  onChange={(e) => setTopUpNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 text-xs focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/80 dark:border-neutral-700/80 text-xs space-y-1">
                <div className="flex justify-between text-neutral-500 dark:text-neutral-400">
                  <span>Учасників:</span>
                  <strong className="text-neutral-900 dark:text-neutral-100 font-mono-num">{participantCount}</strong>
                </div>
                <div className="flex justify-between font-bold text-sm text-neutral-900 dark:text-neutral-100 pt-1 border-t border-neutral-200/60 dark:border-neutral-700/60">
                  <span>Каса поповниться на:</span>
                  <span className="font-mono-num text-emerald-600 dark:text-emerald-400">
                    +{(topUpAmount * participantCount).toLocaleString('uk-UA')} {trip.baseCurrency}
                  </span>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsTopUpOpen(false)}
                  className="flex-1 py-2 rounded-xl text-xs font-semibold border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition"
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl text-xs font-semibold btn-accent transition"
                >
                  Поповнити касу
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
