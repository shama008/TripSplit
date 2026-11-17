import { Trip, Expense, ExpenseCategory, KITTY_PAYER_ID } from '../domain/types';
import { KittySummary } from '../domain/calculator/kittyEngine';
import { getCurrencySymbol } from '../domain/currencyRates';
import { GuideTabId } from '../domain/helpGuideData';
import { FeatureHintBanner } from './common/FeatureHintBanner';
import { useToast } from '../context/ToastContext';
import { Receipt, Calendar, CreditCard, ChevronDown, ChevronUp, Plus, Trash2, Pencil, Search, X, PieChart, ListFilter, PiggyBank, ArrowRight, DollarSign } from 'lucide-react';
import { useState, useMemo, useCallback } from 'react';
import { ExpensesAnalytics } from './ExpensesAnalytics';

interface ExpensesTabProps {
  trip: Trip;
  totalSpending: number;
  onOpenAddModal: () => void;
  onEditExpense?: (expense: Expense) => void;
  onDeleteExpense: (expenseId: string) => void;
  onRestoreExpense?: (expense: Expense) => void;
  kittySummary?: KittySummary;
  onNavigateTab?: (tabId: string) => void;
  onOpenCurrencyRates?: () => void;
  onOpenGuide?: (sectionId: GuideTabId) => void;
}

export function ExpensesTab({
  trip,
  totalSpending,
  onOpenAddModal,
  onEditExpense,
  onDeleteExpense,
  onRestoreExpense,
  kittySummary,
  onNavigateTab,
  onOpenCurrencyRates,
  onOpenGuide,
}: ExpensesTabProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<'both' | 'analytics' | 'list'>('both');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | null>(null);
  const [selectedPayerId, setSelectedPayerId] = useState<string | null>(null);
  const { confirmAction, showToast } = useToast();
  const baseSymbol = getCurrencySymbol(trip.baseCurrency);

  const participantMap = useMemo(
    () => new Map(trip.participants.map((p) => [p.id, p])),
    [trip.participants]
  );

  const getParticipant = useCallback(
    (id: string) => participantMap.get(id),
    [participantMap]
  );

  // Filtered expenses
  const filteredExpenses = useMemo(() => {
    return trip.expenses.filter((exp) => {
      // Category filter
      if (selectedCategory && exp.category !== selectedCategory) {
        return false;
      }
      // Payer filter
      if (selectedPayerId && exp.paidById !== selectedPayerId) {
        return false;
      }
      // Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const payerName = exp.paidById === KITTY_PAYER_ID
          ? 'спільна каса'
          : getParticipant(exp.paidById)?.name.toLowerCase() || '';
        const titleMatch = exp.title.toLowerCase().includes(q);
        const notesMatch = exp.notes?.toLowerCase().includes(q) || false;
        const payerMatch = payerName.includes(q);
        const amountMatch = exp.amount.toString().includes(q);
        if (!titleMatch && !notesMatch && !payerMatch && !amountMatch) {
          return false;
        }
      }
      return true;
    });
  }, [trip.expenses, selectedCategory, selectedPayerId, searchQuery, getParticipant]);

  const hasActiveFilters = Boolean(searchQuery.trim() || selectedCategory || selectedPayerId);

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory(null);
    setSelectedPayerId(null);
  };

  return (
    <div className="space-y-6">
      <FeatureHintBanner tabId="expenses" onOpenGuide={onOpenGuide} />

      {/* Header with Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">
            Спільні витрати та аналітика
          </h2>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">
            Діаграми за категоріями, рейтинг спонсорів та реєстр чеків з мультивалютним сплітом
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* View switcher */}
          <div className="inline-flex items-center bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl border border-neutral-200/80 dark:border-neutral-700 text-xs font-bold">
            <button
              onClick={() => setActiveView('both')}
              className={`px-2.5 py-1 rounded-lg transition ${
                activeView === 'both'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-sm'
                  : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
              }`}
            >
              Усе
            </button>
            <button
              onClick={() => setActiveView('analytics')}
              className={`px-2.5 py-1 rounded-lg transition flex items-center gap-1 ${
                activeView === 'analytics'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-sm'
                  : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
              }`}
            >
              <PieChart className="w-3 h-3 text-accent" />
              <span>Діаграми</span>
            </button>
            <button
              onClick={() => setActiveView('list')}
              className={`px-2.5 py-1 rounded-lg transition flex items-center gap-1 ${
                activeView === 'list'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-sm'
                  : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
              }`}
            >
              <ListFilter className="w-3 h-3" />
              <span>Чеки ({trip.expenses.length})</span>
            </button>
          </div>

          {onOpenCurrencyRates && (
            <button
              onClick={onOpenCurrencyRates}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-750 transition shadow-sm shrink-0"
              title="Налаштувати курси валют подорожі"
            >
              <DollarSign className="w-3.5 h-3.5 text-accent" />
              <span className="hidden sm:inline">Курси валют</span>
            </button>
          )}

          <button
            onClick={onOpenAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold btn-accent transition shadow-sm shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Додати чек</span>
          </button>
        </div>
      </div>

      {/* Analytics Section (Donut Chart & Leaderboard) */}
      {(activeView === 'both' || activeView === 'analytics') && (
        <div className="animate-fade-in-up">
          <ExpensesAnalytics
            trip={trip}
            totalSpending={totalSpending}
            selectedCategory={selectedCategory}
            onFilterCategory={(cat) => {
              setSelectedCategory(cat);
              if (activeView === 'analytics') setActiveView('both');
            }}
          />
        </div>
      )}

      {/* Group Kitty Alert / Summary Banner */}
      {kittySummary?.isEnabled && (
        <div className="p-4 rounded-lg border border-amber-500/30 bg-amber-500/5 dark:bg-amber-500/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold border border-amber-500/30 shrink-0">
              <PiggyBank className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-neutral-900 dark:text-neutral-100">
                  Спільна каса подорожі: <span className="font-mono-num">{kittySummary.balance.toLocaleString('uk-UA')} {trip.baseCurrency}</span>
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-mono-num">
                  {kittySummary.refundPerPerson > 0 ? `+${kittySummary.refundPerPerson.toLocaleString('uk-UA')} ${baseSymbol} кожному` : 'Збалансовано'}
                </span>
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                Зібрано <span className="font-mono-num">{kittySummary.totalCollected.toLocaleString('uk-UA')} {baseSymbol}</span> • Витрачено з каси <span className="font-mono-num">{kittySummary.totalSpent.toLocaleString('uk-UA')} {baseSymbol}</span> • {kittySummary.transactionsCount} чек(ів)
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigateTab ? onNavigateTab('kitty') : undefined}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white transition shadow-sm whitespace-nowrap self-stretch sm:self-auto justify-center hover:scale-[1.02] active:scale-[0.98]"
          >
            <span>Деталі каси</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      {(activeView === 'both' || activeView === 'list') && (
        <div className="space-y-4">
          <div className="card-theme p-3 rounded-lg border border-neutral-200 dark:border-neutral-800 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Пошук чека за назвою, сумою або платником..."
                className="w-full pl-9 pr-8 py-2 rounded-xl border border-neutral-200/70 dark:border-neutral-700/70 bg-neutral-50 dark:bg-neutral-800/60 text-xs font-semibold text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-accent"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 transform -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Payer Filter Dropdown */}
            <select
              value={selectedPayerId || ''}
              onChange={(e) => setSelectedPayerId(e.target.value || null)}
              className="px-3 py-2 rounded-xl border border-neutral-200/70 dark:border-neutral-700/70 bg-neutral-50 dark:bg-neutral-800/60 text-xs font-bold text-neutral-700 dark:text-neutral-200 focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <option value="">Всі платники ({trip.participants.length})</option>
              {(trip.groupKitty?.isEnabled || trip.expenses.some((e) => e.paidById === KITTY_PAYER_ID)) && (
                <option value={KITTY_PAYER_ID}>Спільна каса</option>
              )}
              {trip.participants.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            {/* Clear Filters Button */}
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="px-3 py-2 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition shrink-0"
              >
                Скинути ({filteredExpenses.length}/{trip.expenses.length})
              </button>
            )}
          </div>

          {/* Active Filter Pill */}
          {selectedCategory && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-accent-light text-accent text-xs font-bold border border-accent w-fit">
              <span>Фільтр за категорією: <strong>{selectedCategory}</strong></span>
              <button onClick={() => setSelectedCategory(null)} className="hover:opacity-75">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Expenses List */}
          <div className="card-theme rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
              <h3 className="font-bold text-neutral-900 dark:text-neutral-100 text-sm sm:text-base flex items-center gap-2">
                <Receipt className="w-4 h-4 text-accent" />
                Реєстр чеків
              </h3>
              <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                {filteredExpenses.length} із {trip.expenses.length} транзакцій
              </span>
            </div>

            {filteredExpenses.length === 0 ? (
              <div className="py-12 text-center text-neutral-400 dark:text-neutral-500">
                <Receipt className="w-12 h-12 mx-auto mb-2 opacity-40" />
                <p className="text-sm font-semibold">
                  {trip.expenses.length === 0
                    ? 'Чеків ще немає'
                    : 'За вашим фільтром нічого не знайдено'}
                </p>
                {hasActiveFilters ? (
                  <button
                    onClick={clearFilters}
                    className="mt-3 text-xs font-bold text-accent hover:underline"
                  >
                    Скинути всі фільтри
                  </button>
                ) : (
                  <button
                    onClick={onOpenAddModal}
                    className="mt-3 text-xs font-bold text-accent hover:underline"
                  >
                    + Додати перший чек
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {filteredExpenses.map((exp) => {
                  const payer = getParticipant(exp.paidById);
                  const isExpanded = expandedId === exp.id;
                  const amountInBase = exp.amount * (exp.exchangeRateToBase || 1);

                  return (
                    <div key={exp.id} className="transition hover:bg-neutral-50/60 dark:hover:bg-neutral-800/40">
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => setExpandedId(isExpanded ? null : exp.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setExpandedId(isExpanded ? null : exp.id);
                          }
                        }}
                        className="p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-accent-light text-accent flex items-center justify-center font-bold shrink-0">
                            <Receipt className="w-5 h-5" />
                          </div>

                          <div className="min-w-0">
                            <h4 className="font-bold text-neutral-900 dark:text-neutral-100 text-sm sm:text-base truncate">
                              {exp.title}
                            </h4>
                            <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                              <span className="flex items-center gap-1 font-medium">
                                <Calendar className="w-3 h-3 text-neutral-400" />
                                {exp.date}
                              </span>
                              <span>•</span>
                              <span className="flex items-center gap-1">
                                <CreditCard className="w-3 h-3 text-neutral-400" />
                                Оплатив:{' '}
                                {exp.paidById === KITTY_PAYER_ID ? (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 font-bold text-[11px] border border-amber-500/20">
                                    Спільна каса
                                  </span>
                                ) : (
                                  <strong className="text-neutral-800 dark:text-neutral-200">{payer?.name}</strong>
                                )}
                              </span>
                              <span className="hidden sm:inline">•</span>
                              <span className="hidden sm:inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300">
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
                            <div className="font-semibold font-mono-num text-neutral-900 dark:text-neutral-100 text-base sm:text-lg">
                              {exp.currency === trip.baseCurrency ? (
                                `${exp.amount.toLocaleString('uk-UA')} ${baseSymbol}`
                              ) : (
                                <span>
                                  {exp.amount} {exp.currency}{' '}
                                  <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 block sm:inline font-mono-num">
                                    (~{Math.round(amountInBase).toLocaleString('uk-UA')} {baseSymbol})
                                  </span>
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-neutral-400 dark:text-neutral-500 block sm:inline">
                              на {exp.splits.length} учасників
                            </span>
                          </div>

                          {onEditExpense && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditExpense(exp);
                              }}
                              className="text-neutral-300 hover:text-neutral-700 dark:text-neutral-600 dark:hover:text-neutral-200 p-1 transition"
                              title="Редагувати чек"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={async (e) => {
                              e.stopPropagation();
                              const ok = await confirmAction({
                                title: 'Видалити витрату?',
                                message: `Видалити чек "${exp.title}" (${exp.amount} ${exp.currency})?`,
                                confirmLabel: 'Видалити',
                                destructive: true,
                              });
                              if (ok) {
                                onDeleteExpense(exp.id);
                                showToast(
                                  `Витрату "${exp.title}" видалено`,
                                  'info',
                                  onRestoreExpense
                                    ? { label: 'Відмінити', onClick: () => onRestoreExpense(exp) }
                                    : undefined
                                );
                              }
                            }}
                            className="text-neutral-300 hover:text-rose-500 dark:text-neutral-600 dark:hover:text-rose-400 p-1 transition"
                            title="Видалити чек"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>

                          <button className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 p-1">
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      {/* Expandable Split Allocations Breakdown */}
                      {isExpanded && (
                        <div className="bg-neutral-50/80 dark:bg-neutral-800/40 px-5 py-4 border-t border-neutral-100 dark:border-neutral-800">
                          <h5 className="text-xs font-bold text-neutral-600 dark:text-neutral-400 mb-2.5">
                            Деталізація часток за цим чеком:
                          </h5>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {exp.splits.map((split) => {
                              const person = getParticipant(split.participantId);
                              const splitBase = split.amount * (exp.exchangeRateToBase || 1);
                              return (
                                <div
                                  key={split.participantId}
                                  className="bg-white dark:bg-neutral-900 p-2.5 rounded-xl border border-neutral-200/70 dark:border-neutral-800"
                                >
                                  <div className="flex items-center gap-1.5 mb-1">
                                    <div
                                      className="w-2.5 h-2.5 rounded-full"
                                      style={{ backgroundColor: person?.avatarColor }}
                                    />
                                    <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200 truncate">
                                      {person?.name}
                                    </span>
                                  </div>
                                  <div className="text-xs font-semibold text-accent font-mono-num">
                                    {split.amount} {exp.currency}
                                    {exp.currency !== trip.baseCurrency && (
                                      <span className="text-[10px] text-neutral-400 dark:text-neutral-500 font-normal ml-1 font-mono-num">
                                        ({Math.round(splitBase)} {trip.baseCurrency === 'UAH' ? '₴' : trip.baseCurrency})
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                          {exp.currency !== trip.baseCurrency && (
                            <div className="mt-2.5 text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5 font-mono-num">
                              <span>Курс чека:</span>
                              <span className="font-semibold text-neutral-700 dark:text-neutral-300">
                                1 {exp.currency} = {exp.exchangeRateToBase} {trip.baseCurrency}
                              </span>
                            </div>
                          )}
                          {exp.notes && (
                            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-2.5 italic">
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
      )}
    </div>
  );
}
