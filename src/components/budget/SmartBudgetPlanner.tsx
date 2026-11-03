import React, { useState } from 'react';
import {
  CurrencyCode,
  ExpenseCategory,
} from '../../domain/types';
import { CURRENCY_METAS } from '../../domain/currencyRates';
import {
  BudgetComfortLevel,
  CustomExpenseItem,
  EstimatedBudgetBreakdown,
} from '../../domain/tripBudgetEstimator';
import {
  Home,
  Car,
  Utensils,
  Ticket,
  Plus,
  Trash2,
  Sparkles,
  Users,
  Calendar,
} from 'lucide-react';

interface SmartBudgetPlannerProps {
  currency: CurrencyCode;
  durationDays: number;
  partySize: number;
  breakdown: EstimatedBudgetBreakdown;
  comfortLevel: BudgetComfortLevel;
  onChangeComfortLevel: (level: BudgetComfortLevel) => void;
  onUpdateCategory: (
    cat: 'accommodation' | 'transport' | 'food_drinks' | 'entertainment',
    value: number
  ) => void;
  onAddCustomExpense: (item: CustomExpenseItem) => void;
  onRemoveCustomExpense: (id: string) => void;
  onUpdateCustomExpense: (id: string, amount: number) => void;
}

export function SmartBudgetPlanner({
  currency,
  durationDays,
  partySize,
  breakdown,
  comfortLevel,
  onChangeComfortLevel,
  onUpdateCategory,
  onAddCustomExpense,
  onRemoveCustomExpense,
  onUpdateCustomExpense,
}: SmartBudgetPlannerProps) {
  const symbol = CURRENCY_METAS[currency]?.symbol || currency;
  const [newTitle, setNewTitle] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newCategory, setNewCategory] = useState<ExpenseCategory>('services');
  const [isAddingOpen, setIsAddingOpen] = useState(false);

  const handleAddNewItem = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newTitle.trim()) return;
    const parsedAmount = Math.max(0, parseFloat(newAmount) || 0);

    onAddCustomExpense({
      id: `custom-exp-${Date.now()}`,
      title: newTitle.trim(),
      category: newCategory,
      amount: parsedAmount,
    });

    setNewTitle('');
    setNewAmount('');
    setIsAddingOpen(false);
  };

  return (
    <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/60 space-y-3.5 animate-in fade-in">
      {/* Header with Title and Comfort Level Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-neutral-200/80 dark:border-neutral-800">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-900 dark:text-neutral-100">
            <Sparkles className="w-4 h-4 text-accent" />
            <span>Прорахований бюджет подорожі</span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {durationDays} дн.
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Users className="w-3 h-3" />
              {partySize} друзів
            </span>
          </div>
        </div>

        {/* Comfort Level Selector */}
        <div className="flex items-center gap-1 bg-white dark:bg-neutral-800 p-0.5 rounded-lg border border-neutral-200/80 dark:border-neutral-700/80 text-[11px]">
          <button
            type="button"
            onClick={() => onChangeComfortLevel('economy')}
            className={`px-2 py-1 rounded-md font-medium transition ${
              comfortLevel === 'economy'
                ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 font-semibold shadow-2xs'
                : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
            }`}
          >
            🪙 Економ
          </button>
          <button
            type="button"
            onClick={() => onChangeComfortLevel('standard')}
            className={`px-2 py-1 rounded-md font-medium transition ${
              comfortLevel === 'standard'
                ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 font-semibold shadow-2xs'
                : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
            }`}
          >
            ⚖️ Стандарт
          </button>
          <button
            type="button"
            onClick={() => onChangeComfortLevel('comfort')}
            className={`px-2 py-1 rounded-md font-medium transition ${
              comfortLevel === 'comfort'
                ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 font-semibold shadow-2xs'
                : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
            }`}
          >
            💎 Комфорт
          </button>
        </div>
      </div>

      {/* 4 Pillars Grid: Accommodation, Transport, Food, Entertainment */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {/* 1. Accommodation */}
        <div className="p-3 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-700 space-y-1.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
              <span className="w-5 h-5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Home className="w-3 h-3" />
              </span>
              1. Проживання
            </span>
            <span className="text-[10px] text-neutral-400">
              {Math.max(1, durationDays - 1)} ночей
            </span>
          </div>
          <div className="relative">
            <input
              type="number"
              min="0"
              step="any"
              value={breakdown.accommodation || ''}
              onChange={(e) => onUpdateCategory('accommodation', parseFloat(e.target.value) || 0)}
              className="w-full pl-3 pr-8 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-xs font-mono-num font-semibold text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-accent"
            />
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-mono-num text-neutral-400">
              {symbol}
            </span>
          </div>
          <p className="text-[10px] text-neutral-400 leading-tight">
            Готелі, апартаменти чи котеджі на компанію
          </p>
        </div>

        {/* 2. Transport */}
        <div className="p-3 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-700 space-y-1.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
              <span className="w-5 h-5 rounded-md bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                <Car className="w-3 h-3" />
              </span>
              2. Добирання
            </span>
            <span className="text-[10px] text-neutral-400">в обидва боки</span>
          </div>
          <div className="relative">
            <input
              type="number"
              min="0"
              step="any"
              value={breakdown.transport || ''}
              onChange={(e) => onUpdateCategory('transport', parseFloat(e.target.value) || 0)}
              className="w-full pl-3 pr-8 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-xs font-mono-num font-semibold text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-accent"
            />
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-mono-num text-neutral-400">
              {symbol}
            </span>
          </div>
          <p className="text-[10px] text-neutral-400 leading-tight">
            Поїзд, пальне, авто або трансфер
          </p>
        </div>

        {/* 3. Food & Drinks */}
        <div className="p-3 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-700 space-y-1.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
              <span className="w-5 h-5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <Utensils className="w-3 h-3" />
              </span>
              3. Харчування
            </span>
            <span className="text-[10px] text-neutral-400">
              ~{Math.round(breakdown.food_drinks / (partySize * durationDays))} {symbol}/день
            </span>
          </div>
          <div className="relative">
            <input
              type="number"
              min="0"
              step="any"
              value={breakdown.food_drinks || ''}
              onChange={(e) => onUpdateCategory('food_drinks', parseFloat(e.target.value) || 0)}
              className="w-full pl-3 pr-8 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-xs font-mono-num font-semibold text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-accent"
            />
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-mono-num text-neutral-400">
              {symbol}
            </span>
          </div>
          <p className="text-[10px] text-neutral-400 leading-tight">
            Сніданки, обіди, кафе, супермаркет
          </p>
        </div>

        {/* 4. Entertainment */}
        <div className="p-3 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-700 space-y-1.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
              <span className="w-5 h-5 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                <Ticket className="w-3 h-3" />
              </span>
              4. Розваги
            </span>
            <span className="text-[10px] text-neutral-400">активності</span>
          </div>
          <div className="relative">
            <input
              type="number"
              min="0"
              step="any"
              value={breakdown.entertainment || ''}
              onChange={(e) => onUpdateCategory('entertainment', parseFloat(e.target.value) || 0)}
              className="w-full pl-3 pr-8 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-xs font-mono-num font-semibold text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-accent"
            />
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-mono-num text-neutral-400">
              {symbol}
            </span>
          </div>
          <p className="text-[10px] text-neutral-400 leading-tight">
            Екскурсії, музеї, скіпаси або релакс
          </p>
        </div>
      </div>

      {/* Custom Expenses List (if any) */}
      {breakdown.customExpenses.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <span className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">
            Додаткові статті витрат:
          </span>
          <div className="space-y-1">
            {breakdown.customExpenses.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-700 text-xs"
              >
                <span className="font-medium text-neutral-800 dark:text-neutral-200 truncate">
                  {item.title}
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={item.amount || ''}
                    onChange={(e) => onUpdateCustomExpense(item.id, parseFloat(e.target.value) || 0)}
                    className="w-20 px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-xs font-mono-num font-semibold text-right"
                  />
                  <span className="text-[11px] font-mono-num text-neutral-400">{symbol}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveCustomExpense(item.id)}
                    className="p-1 text-neutral-400 hover:text-rose-500 rounded"
                    title="Видалити статтю"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Custom Expense Input Form / Button */}
      {!isAddingOpen ? (
        <button
          type="button"
          onClick={() => setIsAddingOpen(true)}
          className="flex items-center gap-1.5 text-xs font-semibold text-accent hover:opacity-80 transition py-1"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>+ Додати власну статтю витрат</span>
        </button>
      ) : (
        <div className="p-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 space-y-2 animate-in fade-in">
          <div className="flex items-center justify-between text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">
            <span>Нова стаття витрат</span>
            <button
              type="button"
              onClick={() => setIsAddingOpen(false)}
              className="text-neutral-400 hover:text-neutral-600"
            >
              ✕
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              placeholder="напр. Оренда спорядження, сувеніри, гід"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="sm:col-span-6 px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs bg-neutral-50 dark:bg-neutral-900"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as ExpenseCategory)}
              className="sm:col-span-3 px-2 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs bg-neutral-50 dark:bg-neutral-900"
            >
              <option value="services">Послуги</option>
              <option value="shopping">Покупки</option>
              <option value="entertainment">Розваги</option>
              <option value="other">Інше</option>
            </select>
            <div className="sm:col-span-3 relative">
              <input
                type="number"
                min="0"
                step="any"
                placeholder="Сума"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                className="w-full pl-2 pr-6 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs font-mono-num bg-neutral-50 dark:bg-neutral-900"
              />
              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-neutral-400">
                {symbol}
              </span>
            </div>
          </div>
          <div className="flex justify-end gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setIsAddingOpen(false)}
              className="px-2.5 py-1 rounded text-xs text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-700"
            >
              Скасувати
            </button>
            <button
              type="button"
              onClick={() => handleAddNewItem()}
              disabled={!newTitle.trim()}
              className="px-3 py-1 rounded bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-semibold disabled:opacity-50"
            >
              Додати
            </button>
          </div>
        </div>
      )}

      {/* Summary KPI Banner */}
      <div className="p-3 rounded-xl bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 flex items-center justify-between shadow-xs">
        <div>
          <span className="text-[10px] uppercase font-semibold text-neutral-400 dark:text-neutral-500 tracking-wider block">
            Загальний прорахований бюджет
          </span>
          <div className="text-lg sm:text-xl font-bold font-mono-num leading-tight mt-0.5">
            {breakdown.total.toLocaleString('uk-UA')} {symbol}
          </div>
        </div>
        <div className="text-right">
          <span className="text-[10px] text-neutral-400 dark:text-neutral-500 block">
            На 1 людину:
          </span>
          <div className="text-sm sm:text-base font-bold font-mono-num text-accent">
            ~{breakdown.perPerson.toLocaleString('uk-UA')} {symbol}
          </div>
          <span className="text-[10px] text-neutral-400 dark:text-neutral-500 font-mono-num">
            (~{breakdown.perPersonPerDay.toLocaleString('uk-UA')} {symbol}/день)
          </span>
        </div>
      </div>
    </div>
  );
}
