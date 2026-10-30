import React, { useState } from 'react';
import { Trip, Expense, ExpenseCategory, SplitType, CurrencyCode } from '../../domain/types';
import { calculateSplits } from '../../domain/calculator/splitEngine';
import { X, Receipt, Check, AlertCircle } from 'lucide-react';

interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: Trip;
  onAddExpense: (expense: Expense) => void;
}

const CATEGORIES: { id: ExpenseCategory; label: string; icon: string }[] = [
  { id: 'food_drinks', label: 'Їжа та напої', icon: '🍽️' },
  { id: 'accommodation', label: 'Проживання', icon: '🏡' },
  { id: 'transport', label: 'Транспорт', icon: '🚗' },
  { id: 'entertainment', label: 'Розваги & Скіпас', icon: '⛷️' },
  { id: 'shopping', label: 'Покупки', icon: '🛍️' },
  { id: 'services', label: 'Послуги / Гід', icon: '🧭' },
  { id: 'other', label: 'Інше', icon: '📦' },
];

const CURRENCIES: { code: CurrencyCode; label: string; rate: number }[] = [
  { code: 'UAH', label: '₴ Гривня (UAH)', rate: 1 },
  { code: 'EUR', label: '€ Євро (EUR)', rate: 44.5 },
  { code: 'USD', label: '$ Долар (USD)', rate: 41.5 },
  { code: 'PLN', label: 'zł Злотий (PLN)', rate: 10.5 },
];

export function AddExpenseModal({ isOpen, onClose, trip, onAddExpense }: AddExpenseModalProps) {
  if (!isOpen) return null;

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('food_drinks');
  const [amount, setAmount] = useState<number>(1200);
  const [currency, setCurrency] = useState<CurrencyCode>('UAH');
  const [paidById, setPaidById] = useState<string>(trip.participants[0]?.id || '');
  const [splitType, setSplitType] = useState<SplitType>('equal');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');

  // Equal split: who participates (array of IDs)
  const [equalIncluded, setEqualIncluded] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    trip.participants.forEach((p) => {
      map[p.id] = true;
    });
    return map;
  });

  // Custom values for Exact, % or Shares
  const [customValues, setCustomValues] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    const count = trip.participants.length;
    trip.participants.forEach((p) => {
      map[p.id] = Math.round(100 / count);
    });
    return map;
  });

  const activeCurrencyConfig = CURRENCIES.find((c) => c.code === currency) || CURRENCIES[0];
  const rateToBase = activeCurrencyConfig.rate;
  const amountInBase = amount * rateToBase;

  // Toggle checkbox in equal split
  const toggleParticipantEqual = (id: string) => {
    setEqualIncluded((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      // Ensure at least one person is included
      if (Object.values(next).every((v) => !v)) return prev;
      return next;
    });
  };

  // Update custom value
  const handleCustomValueChange = (id: string, val: number) => {
    setCustomValues((prev) => ({
      ...prev,
      [id]: Math.max(0, val),
    }));
  };

  // Prepare split allocations
  const getSplits = () => {
    if (splitType === 'equal') {
      const includedIds = trip.participants.filter((p) => equalIncluded[p.id]).map((p) => p.id);
      return calculateSplits(
        'equal',
        amount,
        includedIds.map((id) => ({ participantId: id }))
      );
    } else if (splitType === 'exact') {
      return trip.participants.map((p) => ({
        participantId: p.id,
        amount: customValues[p.id] || 0,
        specifiedValue: customValues[p.id] || 0,
      }));
    } else if (splitType === 'percentage') {
      return calculateSplits(
        'percentage',
        amount,
        trip.participants.map((p) => ({ participantId: p.id, value: customValues[p.id] || 0 }))
      );
    } else {
      // shares
      return calculateSplits(
        'shares',
        amount,
        trip.participants.map((p) => ({ participantId: p.id, value: customValues[p.id] || 1 }))
      );
    }
  };

  // Validation
  let isValid = true;
  let validationMessage = '';

  if (!title.trim()) {
    isValid = false;
    validationMessage = 'Введіть назву чека';
  } else if (amount <= 0) {
    isValid = false;
    validationMessage = 'Сума витрати має бути більшою за 0';
  } else if (splitType === 'exact') {
    const sum = Object.values(customValues).reduce((acc, v) => acc + v, 0);
    if (Math.abs(sum - amount) > 0.05) {
      isValid = false;
      const diff = amount - sum;
      validationMessage = `Сума часток (${sum} ${currency}) не дорівнює чеку (${amount} ${currency}). Залишок: ${diff.toFixed(2)} ${currency}`;
    }
  } else if (splitType === 'percentage') {
    const sumPct = Object.values(customValues).reduce((acc, v) => acc + v, 0);
    if (Math.abs(sumPct - 100) > 0.01) {
      isValid = false;
      validationMessage = `Сума відсотків (${sumPct}%) має складати рівно 100%`;
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;

    const splits = getSplits();
    const newExpense: Expense = {
      id: `exp-${Date.now()}`,
      tripId: trip.id,
      title: title.trim(),
      category,
      amount,
      currency,
      exchangeRateToBase: rateToBase,
      paidById,
      splitType,
      splits,
      date,
      notes: notes.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    onAddExpense(newExpense);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">Додати новий чек / витрату</h3>
              <p className="text-xs text-slate-400">Гнучкий спліт з банківською точністю</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Назва витрати *</label>
            <input
              type="text"
              required
              placeholder="напр. Вечеря в колибі або Оренда авто"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Категорія</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`flex items-center gap-2 p-2 rounded-xl text-xs font-semibold border transition text-left ${
                    category === cat.id
                      ? 'bg-indigo-50 border-indigo-300 text-indigo-900'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="text-base">{cat.icon}</span>
                  <span className="truncate">{cat.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Amount & Currency */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Сума чека *</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-base font-extrabold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Валюта</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
              {currency !== 'UAH' && (
                <p className="text-[11px] text-emerald-600 font-semibold mt-1">
                  ≈ {Math.round(amountInBase).toLocaleString('uk-UA')} ₴ (за курсом {rateToBase})
                </p>
              )}
            </div>
          </div>

          {/* Payer & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Хто оплатив чек?</label>
              <select
                value={paidById}
                onChange={(e) => setPaidById(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              >
                {trip.participants.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Дата</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>
          </div>

          {/* Split Mode Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Як розділити між друзями?
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {[
                { id: 'equal', label: 'Порівну' },
                { id: 'exact', label: 'Точні суми' },
                { id: 'percentage', label: 'Відсотки (%)' },
                { id: 'shares', label: 'Частки / Дні' },
              ].map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setSplitType(mode.id as SplitType)}
                  className={`py-2 rounded-xl text-xs font-bold border transition ${
                    splitType === mode.id
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          {/* Dynamic Split Allocations Input */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2.5">
            <span className="text-xs font-bold text-slate-700 block">
              {splitType === 'equal' && 'Оберіть, хто брав участь у витраті:'}
              {splitType === 'exact' && `Введіть точну суму для кожного (${currency}):`}
              {splitType === 'percentage' && 'Вкажіть відсоток для кожного (%):'}
              {splitType === 'shares' && 'Вкажіть кількість часток / днів:'}
            </span>

            {trip.participants.map((p) => {
              const isIncluded = equalIncluded[p.id];
              return (
                <div key={p.id} className="flex items-center justify-between gap-3 bg-white p-2.5 rounded-xl border border-slate-200/80">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-6 h-6 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0"
                      style={{ backgroundColor: p.avatarColor }}
                    >
                      {p.name[0]}
                    </div>
                    <span className="text-xs font-bold text-slate-800">{p.name}</span>
                  </div>

                  {splitType === 'equal' && (
                    <button
                      type="button"
                      onClick={() => toggleParticipantEqual(p.id)}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center transition ${
                        isIncluded
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  )}

                  {splitType === 'exact' && (
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={customValues[p.id] || 0}
                        onChange={(e) => handleCustomValueChange(p.id, Number(e.target.value))}
                        className="w-24 px-2 py-1 text-right rounded-lg border border-slate-200 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                      <span className="text-xs text-slate-400 font-semibold">{currency}</span>
                    </div>
                  )}

                  {splitType === 'percentage' && (
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={customValues[p.id] || 0}
                        onChange={(e) => handleCustomValueChange(p.id, Number(e.target.value))}
                        className="w-20 px-2 py-1 text-right rounded-lg border border-slate-200 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                      <span className="text-xs text-slate-400 font-semibold">%</span>
                    </div>
                  )}

                  {splitType === 'shares' && (
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min="1"
                        value={customValues[p.id] || 1}
                        onChange={(e) => handleCustomValueChange(p.id, Number(e.target.value))}
                        className="w-16 px-2 py-1 text-center rounded-lg border border-slate-200 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                      <span className="text-xs text-slate-400 font-semibold">част.</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Нотатка (необов'язково)</label>
            <input
              type="text"
              placeholder="напр. Чек з супермаркету біля вокзалу"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
            />
          </div>

          {/* Validation Warning */}
          {!isValid && validationMessage && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2 text-amber-800 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>{validationMessage}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
            >
              Скасувати
            </button>
            <button
              type="submit"
              disabled={!isValid}
              className="px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white transition shadow-sm"
            >
              Зберегти чек
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

