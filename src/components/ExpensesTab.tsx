import { Trip } from '../domain/types';
import { Receipt, Calendar, CreditCard, ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

interface ExpensesTabProps {
  trip: Trip;
  totalSpending: number;
  onOpenAddModal: () => void;
  onDeleteExpense: (expenseId: string) => void;
}

export function ExpensesTab({
  trip,
  totalSpending,
  onOpenAddModal,
  onDeleteExpense,
}: ExpensesTabProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const getParticipant = (id: string) => {
    return trip.participants.find((p) => p.id === id);
  };

  const avgPerPerson = trip.participants.length > 0 ? totalSpending / trip.participants.length : 0;

  return (
    <div className="space-y-6">
      {/* Header with Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
            Спільні витрати та чеки
          </h2>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            Фіксуйте чеки у будь-якій валюті з автоматичним сплітом між друзями
          </p>
        </div>
        <button
          onClick={onOpenAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Додати новий чек</span>
        </button>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 shadow-xs">
          <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">Усього витрачено</span>
          <div className="text-2xl font-black text-zinc-900 dark:text-zinc-100 mt-1">
            {totalSpending.toLocaleString('uk-UA')} {trip.baseCurrency === 'UAH' ? '₴' : trip.baseCurrency}
          </div>
          <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">{trip.expenses.length} чеків зафіксовано</p>
        </div>

        <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 shadow-xs">
          <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">Середнє на людину</span>
          <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">
            {Math.round(avgPerPerson).toLocaleString('uk-UA')} {trip.baseCurrency === 'UAH' ? '₴' : trip.baseCurrency}
          </div>
          <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">При рівномірному розподілі</p>
        </div>

        <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 shadow-xs">
          <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">Мультивалютність</span>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
            UAH & EUR / USD / PLN
          </div>
          <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">Автоматичний перерахунок у базу</p>
        </div>
      </div>

      {/* Expenses List */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
          <h3 className="font-extrabold text-zinc-900 dark:text-zinc-100 text-sm sm:text-base flex items-center gap-2">
            <Receipt className="w-4 h-4 text-indigo-500" />
            Чеки подорожі
          </h3>
          <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            {trip.expenses.length} транзакцій
          </span>
        </div>

        {trip.expenses.length === 0 ? (
          <div className="py-12 text-center text-zinc-400 dark:text-zinc-500">
            <Receipt className="w-12 h-12 mx-auto mb-2 opacity-40" />
            <p className="text-sm font-semibold">Чеків ще немає</p>
            <button
              onClick={onOpenAddModal}
              className="mt-3 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              + Додати перший чек
            </button>
          </div>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {trip.expenses.map((exp) => {
              const payer = getParticipant(exp.paidById);
              const isExpanded = expandedId === exp.id;
              const amountInBase = exp.amount * (exp.exchangeRateToBase || 1);

              return (
                <div key={exp.id} className="transition hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40">
                  <div
                    onClick={() => setExpandedId(isExpanded ? null : exp.id)}
                    className="p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 flex items-center justify-center font-bold shrink-0">
                        <Receipt className="w-5 h-5 text-indigo-500" />
                      </div>

                      <div className="min-w-0">
                        <h4 className="font-bold text-zinc-900 dark:text-zinc-100 text-sm sm:text-base truncate">
                          {exp.title}
                        </h4>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                          <span className="flex items-center gap-1 font-medium">
                            <Calendar className="w-3 h-3 text-zinc-400" />
                            {exp.date}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <CreditCard className="w-3 h-3 text-zinc-400" />
                            Оплатив: <strong className="text-zinc-800 dark:text-zinc-200">{payer?.name}</strong>
                          </span>
                          <span className="hidden sm:inline">•</span>
                          <span className="hidden sm:inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                            {exp.splitType === 'equal'
                              ? 'Порівну'
                              : exp.splitType === 'shares'
                              ? 'За частками'
                              : exp.splitType === 'percentage'
                              ? 'Відсотки'
                              : 'Точний'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <div className="font-extrabold text-zinc-900 dark:text-zinc-100 text-base sm:text-lg">
                          {exp.currency === trip.baseCurrency ? (
                            `${exp.amount.toLocaleString('uk-UA')} ${trip.baseCurrency === 'UAH' ? '₴' : trip.baseCurrency}`
                          ) : (
                            <span>
                              {exp.amount} {exp.currency}{' '}
                              <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 block sm:inline">
                                (~{Math.round(amountInBase).toLocaleString('uk-UA')} {trip.baseCurrency === 'UAH' ? '₴' : trip.baseCurrency})
                              </span>
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-zinc-400 dark:text-zinc-500 block sm:inline">
                          на {exp.splits.length} учасників
                        </span>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`Видалити витрату "${exp.title}"?`)) {
                            onDeleteExpense(exp.id);
                          }
                        }}
                        className="text-zinc-300 hover:text-rose-500 dark:text-zinc-600 dark:hover:text-rose-400 p-1 transition"
                        title="Видалити чек"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>

                      <button className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 p-1">
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Expandable Split Allocations Breakdown */}
                  {isExpanded && (
                    <div className="bg-zinc-50/80 dark:bg-zinc-800/40 px-5 py-4 border-t border-zinc-100 dark:border-zinc-800">
                      <h5 className="text-xs font-bold text-zinc-600 dark:text-zinc-400 mb-2.5">
                        Деталізація часток за цим чеком:
                      </h5>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {exp.splits.map((split) => {
                          const person = getParticipant(split.participantId);
                          const splitBase = split.amount * (exp.exchangeRateToBase || 1);
                          return (
                            <div
                              key={split.participantId}
                              className="bg-white dark:bg-zinc-900 p-2.5 rounded-xl border border-zinc-200/70 dark:border-zinc-800"
                            >
                              <div className="flex items-center gap-1.5 mb-1">
                                <div
                                  className="w-2.5 h-2.5 rounded-full"
                                  style={{ backgroundColor: person?.avatarColor }}
                                />
                                <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 truncate">
                                  {person?.name}
                                </span>
                              </div>
                              <div className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
                                {split.amount} {exp.currency}
                                {exp.currency !== trip.baseCurrency && (
                                  <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-normal ml-1">
                                    ({Math.round(splitBase)} {trip.baseCurrency === 'UAH' ? '₴' : trip.baseCurrency})
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      {exp.notes && (
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-3 italic">
                          Нотатка: {exp.notes}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
