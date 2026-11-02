import React, { useState } from 'react';
import { Trip } from '../domain/types';
import { KittySummary, getKittyExpenses } from '../domain/calculator/kittyEngine';
import {
  Coins,
  PiggyBank,
  PlusCircle,
  TrendingDown,
  TrendingUp,
  Receipt,
  Users,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Wallet,
  Power,
  X,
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

  // Setup / Enable modal state
  const [isEnableModalOpen, setIsEnableModalOpen] = useState(false);
  const [initialAmount, setInitialAmount] = useState<number>(1000);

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

  // Status badge config
  const statusConfig = {
    healthy: {
      label: 'Баланс у нормі',
      bg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      icon: CheckCircle2,
    },
    low: {
      label: 'Кошти закінчуються',
      bg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      icon: AlertTriangle,
    },
    empty: {
      label: 'Касу вичерпано',
      bg: 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20',
      icon: PiggyBank,
    },
    deficit: {
      label: 'Дефіцит коштів',
      bg: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
      icon: AlertTriangle,
    },
  }[kittySummary.status];

  const StatusIcon = statusConfig.icon;

  if (!isEnabled) {
    return (
      <div className="card-theme rounded-3xl border border-zinc-200/90 dark:border-zinc-800/90 p-6 shadow-sm relative overflow-hidden transition-all">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/20">
              <PiggyBank className="w-6 h-6" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 mb-1.5">
                <Sparkles className="w-3 h-3" />
                <span>Груповий бюджет</span>
              </div>
              <h3 className="text-lg font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
                Спільна каса / «Банк подорожі»
              </h3>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 max-w-xl mt-1 leading-relaxed">
                Скидайтеся фіксованою сумою на старті (напр. по 1 000 ₴). Оплачуйте спільні витрати з каси в один клік, а залишок після поїздки система автоматично поверне кожному порівну без довгих розрахунків боргів.
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsEnableModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 font-bold text-sm shadow-md transition-all shrink-0 hover:scale-[1.02] active:scale-[0.98]"
          >
            <Coins className="w-4 h-4 text-amber-400 dark:text-amber-600" />
            <span>Увімкнути спільну касу</span>
          </button>
        </div>

        {/* Enable Modal */}
        {isEnableModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <div className="bg-white dark:bg-zinc-900 rounded-3xl max-w-md w-full shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden animate-scale-up">
              <div className="px-6 py-4 bg-zinc-950 text-white flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <PiggyBank className="w-5 h-5 text-amber-400" />
                  <h4 className="font-extrabold text-sm sm:text-base">Створити спільну касу</h4>
                </div>
                <button
                  onClick={() => setIsEnableModalOpen(false)}
                  className="text-zinc-400 hover:text-white p-1 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleEnableSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                    Скільки скидається кожен учасник? ({trip.baseCurrency})
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="1"
                      step="50"
                      required
                      value={initialAmount}
                      onChange={(e) => setInitialAmount(Number(e.target.value))}
                      className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-lg font-black focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 font-bold text-zinc-400">
                      {trip.baseCurrency}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    {[500, 1000, 1500, 2000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setInitialAmount(preset)}
                        className={`text-xs px-2.5 py-1 rounded-lg font-semibold border transition ${
                          initialAmount === preset
                            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
                            : 'bg-zinc-50 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100'
                        }`}
                      >
                        {preset.toLocaleString('uk-UA')} ₴
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/80 text-xs space-y-1.5">
                  <div className="flex justify-between font-semibold text-zinc-600 dark:text-zinc-400">
                    <span>Учасників у подорожі:</span>
                    <strong className="text-zinc-900 dark:text-zinc-100">{participantCount}</strong>
                  </div>
                  <div className="flex justify-between font-black text-sm text-zinc-900 dark:text-zinc-100 pt-1 border-t border-zinc-200/60 dark:border-zinc-700/60">
                    <span>Стартовий фонд каси:</span>
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {(initialAmount * participantCount).toLocaleString('uk-UA')} {trip.baseCurrency}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsEnableModalOpen(false)}
                    className="flex-1 py-2.5 rounded-xl text-xs font-bold border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition"
                  >
                    Скасувати
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-white shadow-sm transition"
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

  // Visual spent bar color
  const barColor =
    kittySummary.spentPercentage > 95
      ? 'bg-rose-500'
      : kittySummary.spentPercentage > 75
      ? 'bg-amber-500'
      : 'bg-emerald-500';

  return (
    <div className="card-theme rounded-3xl border border-zinc-200/90 dark:border-zinc-800/90 p-5 sm:p-6 shadow-sm space-y-5 transition-all">
      {/* Top Banner / Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-zinc-100 dark:border-zinc-800/80">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold border border-amber-500/20">
            <PiggyBank className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
                Спільна каса подорожі
              </h3>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusConfig.bg}`}
              >
                <StatusIcon className="w-3 h-3" />
                <span>{statusConfig.label}</span>
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Усі скидаються порівну • Оплата витрат без боргів
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {onOpenAddExpense && (
            <button
              onClick={onOpenAddExpense}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-bold transition"
            >
              <Receipt className="w-3.5 h-3.5 text-accent" />
              <span>Оплатити з каси</span>
            </button>
          )}

          <button
            onClick={() => setIsTopUpOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-xs transition hover:scale-[1.02] active:scale-[0.98]"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Поповнити касу</span>
          </button>

          {onToggleKitty && (
            <button
              onClick={() => {
                if (confirm('Призупинити використання спільної каси? Ви зможете увімкнути її знову будь-коли.')) {
                  onToggleKitty(false);
                }
              }}
              title="Призупинити касу"
              className="p-1.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            >
              <Power className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* 4 Financial Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Metric 1: Current Balance */}
        <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-800">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1 mb-1">
            <Wallet className="w-3.5 h-3.5 text-accent" />
            Залишок у касі
          </span>
          <div
            className={`text-xl sm:text-2xl font-black ${
              kittySummary.balance < 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-zinc-900 dark:text-zinc-100'
            }`}
          >
            {kittySummary.balance.toLocaleString('uk-UA')} {trip.baseCurrency}
          </div>
          <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-1 font-medium">
            {kittySummary.balance >= 0 ? 'Доступно для витрат' : 'Потрібне поповнення'}
          </p>
        </div>

        {/* Metric 2: Total Collected */}
        <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-800">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1 mb-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
            Зібрано всього
          </span>
          <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {kittySummary.totalCollected.toLocaleString('uk-UA')} {trip.baseCurrency}
          </div>
          <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-1 font-medium">
            {contributions.length} {contributions.length === 1 ? 'раунд збору' : 'раунди збору'}
          </p>
        </div>

        {/* Metric 3: Total Spent */}
        <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-800">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1 mb-1">
            <TrendingDown className="w-3.5 h-3.5 text-amber-500" />
            Витрачено з каси
          </span>
          <div className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400">
            {kittySummary.totalSpent.toLocaleString('uk-UA')} {trip.baseCurrency}
          </div>
          <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-1 font-medium">
            {kittyExpenses.length} {kittyExpenses.length === 1 ? 'чек' : 'чеків'}
          </p>
        </div>

        {/* Metric 4: Refund / Deficit per person */}
        <div
          className={`p-4 rounded-2xl border ${
            kittySummary.balance >= 0
              ? 'bg-emerald-500/5 dark:bg-emerald-500/10 border-emerald-500/30'
              : 'bg-rose-500/5 dark:bg-rose-500/10 border-rose-500/30'
          }`}
        >
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1 mb-1">
            <Coins className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            {kittySummary.balance >= 0 ? 'Повернення кожному' : 'Доплата з кожного'}
          </span>
          <div
            className={`text-xl sm:text-2xl font-black ${
              kittySummary.balance >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {kittySummary.balance >= 0
              ? `+${kittySummary.refundPerPerson.toLocaleString('uk-UA')}`
              : `-${kittySummary.deficitPerPerson.toLocaleString('uk-UA')}`}{' '}
            {trip.baseCurrency}
          </div>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 font-medium">
            {kittySummary.balance >= 0 ? 'Частка невитрачених коштів' : 'Покриття перевитрати'}
          </p>
        </div>
      </div>

      {/* Progress / Utilization Bar */}
      <div className="space-y-1.5 pt-1">
        <div className="flex justify-between items-center text-xs font-semibold">
          <span className="text-zinc-600 dark:text-zinc-400 flex items-center gap-1.5">
            <span>Використання коштів фонду:</span>
            <strong className="text-zinc-900 dark:text-zinc-100">
              {kittySummary.spentPercentage}%
            </strong>
          </span>
          <span className="text-zinc-400 text-[11px]">
            {kittySummary.balance > 0
              ? `Залишилось ${(100 - Math.min(100, kittySummary.spentPercentage)).toFixed(0)}%`
              : 'Перевитрата ліміту'}
          </span>
        </div>
        <div className="h-2.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
          <div
            className={`h-full ${barColor} transition-all duration-700 rounded-full`}
            style={{ width: `${Math.min(100, kittySummary.spentPercentage)}%` }}
          />
        </div>
      </div>

      {/* Toggle History Accordion */}
      <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
        <button
          onClick={() => setShowHistory(!showHistory)}
          className="w-full flex items-center justify-between text-xs font-bold text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition py-1"
        >
          <span className="flex items-center gap-2">
            <Users className="w-3.5 h-3.5 text-accent" />
            <span>
              Історія каси ({contributions.length} внесків, {kittyExpenses.length} витрат)
            </span>
          </span>
          {showHistory ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showHistory && (
          <div className="mt-3 space-y-4 animate-scale-up">
            {/* Contributions List */}
            <div>
              <h5 className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-2">
                Внески учасників (поповнення)
              </h5>
              <div className="space-y-2">
                {contributions.map((c, i) => (
                  <div
                    key={c.id || i}
                    className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/60 dark:border-zinc-800 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-zinc-900 dark:text-zinc-100">
                        {c.notes || 'Поповнення каси'}
                      </div>
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {c.date} • по {c.amountPerPerson.toLocaleString('uk-UA')} ₴ з {participantCount} друзів
                      </div>
                    </div>
                    <div className="font-black text-emerald-600 dark:text-emerald-400 text-sm">
                      +{(c.amountPerPerson * participantCount).toLocaleString('uk-UA')} ₴
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Kitty Expenses List */}
            {kittyExpenses.length > 0 && (
              <div>
                <h5 className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-2">
                  Витрати, оплачені зі спільної каси
                </h5>
                <div className="space-y-2">
                  {kittyExpenses.map((exp) => (
                    <div
                      key={exp.id}
                      className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/60 dark:border-zinc-800 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-bold text-zinc-900 dark:text-zinc-100">{exp.title}</div>
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          {exp.date} • {exp.notes || 'Без приміток'}
                        </div>
                      </div>
                      <div className="font-black text-amber-600 dark:text-amber-400 text-sm">
                        -{exp.amount.toLocaleString('uk-UA')} ₴
                      </div>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl max-w-md w-full shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden animate-scale-up">
            <div className="px-6 py-4 bg-zinc-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <PlusCircle className="w-5 h-5 text-amber-400" />
                <h4 className="font-extrabold text-sm sm:text-base">Поповнити спільну касу</h4>
              </div>
              <button
                onClick={() => setIsTopUpOpen(false)}
                className="text-zinc-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleTopUpSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  Сума додаткового внеску з кожного ({trip.baseCurrency}) *
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    step="50"
                    required
                    value={topUpAmount}
                    onChange={(e) => setTopUpAmount(Number(e.target.value))}
                    className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-lg font-black focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 font-bold text-zinc-400">
                    {trip.baseCurrency}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  {[200, 500, 1000, 1500].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setTopUpAmount(preset)}
                      className={`text-xs px-2.5 py-1 rounded-lg font-semibold border transition ${
                        topUpAmount === preset
                          ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
                          : 'bg-zinc-50 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100'
                      }`}
                    >
                      +{preset.toLocaleString('uk-UA')} ₴
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  Призначення / Коментар
                </label>
                <input
                  type="text"
                  placeholder="напр. На додаткові екскурсії або супермаркет"
                  value={topUpNote}
                  onChange={(e) => setTopUpNote(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/80 text-xs space-y-1.5">
                <div className="flex justify-between font-semibold text-zinc-600 dark:text-zinc-400">
                  <span>Учасників:</span>
                  <strong className="text-zinc-900 dark:text-zinc-100">{participantCount}</strong>
                </div>
                <div className="flex justify-between font-black text-sm text-zinc-900 dark:text-zinc-100 pt-1 border-t border-zinc-200/60 dark:border-zinc-700/60">
                  <span>Каса поповниться на:</span>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    +{(topUpAmount * participantCount).toLocaleString('uk-UA')} {trip.baseCurrency}
                  </span>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsTopUpOpen(false)}
                  className="flex-1 py-2.5 rounded-xl text-xs font-bold border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition"
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white shadow-sm transition"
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
