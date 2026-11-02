import React, { useState } from 'react';
import { Trip, Expense, ExpenseCategory, SplitType, CurrencyCode, KITTY_PAYER_ID } from '../../domain/types';
import { calculateSplits } from '../../domain/calculator/splitEngine';
import { calculateKittySummary } from '../../domain/calculator/kittyEngine';
import { X, Receipt, Check, AlertCircle, PiggyBank } from 'lucide-react';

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

const inputCls = 'w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-neutral-100/10 focus:border-neutral-400 dark:focus:border-neutral-500 transition';

export function AddExpenseModal({ isOpen, onClose, trip, onAddExpense }: AddExpenseModalProps) {
  if (!isOpen) return null;

  const kittySummary = calculateKittySummary(trip);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('food_drinks');
  const [amount, setAmount] = useState<number>(1200);
  const [currency, setCurrency] = useState<CurrencyCode>('UAH');
  const [paidById, setPaidById] = useState<string>(trip.participants[0]?.id || '');
  const [splitType, setSplitType] = useState<SplitType>('equal');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');

  const [equalIncluded, setEqualIncluded] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    trip.participants.forEach((p) => { map[p.id] = true; });
    return map;
  });

  const [customValues, setCustomValues] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    const count = trip.participants.length;
    trip.participants.forEach((p) => { map[p.id] = Math.round(100 / count); });
    return map;
  });

  const activeCurrencyConfig = CURRENCIES.find((c) => c.code === currency) || CURRENCIES[0];
  const rateToBase = activeCurrencyConfig.rate;
  const amountInBase = amount * rateToBase;

  const toggleParticipantEqual = (id: string) => {
    setEqualIncluded((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      if (Object.values(next).every((v) => !v)) return prev;
      return next;
    });
  };

  const handleCustomValueChange = (id: string, val: number) => {
    setCustomValues((prev) => ({ ...prev, [id]: Math.max(0, val) }));
  };

  const getSplits = () => {
    if (splitType === 'equal') {
      const includedIds = trip.participants.filter((p) => equalIncluded[p.id]).map((p) => p.id);
      return calculateSplits('equal', amount, includedIds.map((id) => ({ participantId: id })));
    } else if (splitType === 'exact') {
      return trip.participants.map((p) => ({
        participantId: p.id,
        amount: customValues[p.id] || 0,
        specifiedValue: customValues[p.id] || 0,
      }));
    } else if (splitType === 'percentage') {
      return calculateSplits('percentage', amount, trip.participants.map((p) => ({ participantId: p.id, value: customValues[p.id] || 0 })));
    } else {
      return calculateSplits('shares', amount, trip.participants.map((p) => ({ participantId: p.id, value: customValues[p.id] || 1 })));
    }
  };

  let isValid = true;
  let validationMessage = '';
  if (!title.trim()) {
    isValid = false; validationMessage = 'Введіть назву чека';
  } else if (amount <= 0) {
    isValid = false; validationMessage = 'Сума витрати має бути більшою за 0';
  } else if (splitType === 'exact') {
    const sum = Object.values(customValues).reduce((acc, v) => acc + v, 0);
    if (Math.abs(sum - amount) > 0.05) {
      isValid = false;
      validationMessage = `Сума часток (${sum} ${currency}) не дорівнює чеку (${amount} ${currency}). Залишок: ${(amount - sum).toFixed(2)} ${currency}`;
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-neutral-900 rounded-xl max-w-lg w-full shadow-sm border border-neutral-200 dark:border-neutral-800 overflow-hidden my-8">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Receipt className="w-5 h-5 text-neutral-500 dark:text-neutral-400" />
            <div>
              <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-base">Додати новий чек / витрату</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Гнучкий спліт з банківською точністю</p>
            </div>
          </div>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 p-1 rounded-lg transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Назва витрати *</label>
            <input
              type="text"
              required
              placeholder="напр. Вечеря в колибі або Оренда авто"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputCls}
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">Категорія</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`flex items-center gap-2 p-2 rounded-lg text-xs font-semibold border transition text-left ${
                    category === cat.id
                      ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-300 dark:border-indigo-700 text-indigo-900 dark:text-indigo-200'
                      : 'bg-white dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-700'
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
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Сума чека *</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className={inputCls + ' text-base font-bold font-mono-num'}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Валюта</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className={inputCls}
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>{c.label}</option>
                ))}
              </select>
              {currency !== 'UAH' && (
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-1 font-mono-num">
                  ≈ {Math.round(amountInBase).toLocaleString('uk-UA')} ₴ (за курсом {rateToBase})
                </p>
              )}
            </div>
          </div>

          {/* Payer & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Хто оплатив чек?</label>
              <select
                value={paidById}
                onChange={(e) => setPaidById(e.target.value)}
                className={inputCls}
              >
                {kittySummary.isEnabled && (
                  <option value={KITTY_PAYER_ID}>
                    🏦 Спільна каса (Залишок: {kittySummary.balance.toLocaleString('uk-UA')} {trip.baseCurrency})
                  </option>
                )}
                {trip.participants.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Дата</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          {paidById === KITTY_PAYER_ID && (
            <div className="p-3 rounded-lg bg-amber-500/10 dark:bg-amber-500/20 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
              <PiggyBank className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                Оплата з каси: кошти спишуться із загального банку подорожі. Взаємні борги між друзями <strong>не нараховуватимуться</strong>.
              </span>
            </div>
          )}

          {/* Split Mode Selector */}
          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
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
                  className={`py-2 rounded-lg text-xs font-semibold border transition ${
                    splitType === mode.id
                      ? 'bg-neutral-950 dark:bg-neutral-100 text-white dark:text-neutral-900 border-neutral-950 dark:border-neutral-100 shadow-xs'
                      : 'bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-700'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          {/* Dynamic Split Allocations Input */}
          <div className="bg-neutral-50 dark:bg-neutral-800/50 p-4 rounded-xl border border-neutral-200 dark:border-neutral-700 space-y-2.5">
            <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 block">
              {splitType === 'equal' && 'Оберіть, хто брав участь у витраті:'}
              {splitType === 'exact' && `Введіть точну суму для кожного (${currency}):`}
              {splitType === 'percentage' && 'Вкажіть відсоток для кожного (%):'}
              {splitType === 'shares' && 'Вкажіть кількість часток / днів:'}
            </span>

            {trip.participants.map((p) => {
              const isIncluded = equalIncluded[p.id];
              const smallInput = 'px-2 py-1 text-right rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 text-xs font-semibold font-mono-num focus:outline-none focus:ring-1 focus:ring-indigo-500';
              return (
                <div key={p.id} className="flex items-center justify-between gap-3 bg-white dark:bg-neutral-800 p-2.5 rounded-lg border border-neutral-200/80 dark:border-neutral-700">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-6 h-6 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0"
                      style={{ backgroundColor: p.avatarColor }}
                    >
                      {p.name[0]}
                    </div>
                    <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">{p.name}</span>
                  </div>

                  {splitType === 'equal' && (
                    <button
                      type="button"
                      onClick={() => toggleParticipantEqual(p.id)}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center transition ${
                        isIncluded
                          ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900'
                          : 'bg-neutral-100 dark:bg-neutral-700 text-neutral-300 dark:text-neutral-500 hover:bg-neutral-200 dark:hover:bg-neutral-600'
                      }`}
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  )}

                  {splitType === 'exact' && (
                    <div className="flex items-center gap-1">
                      <input
                        type="number" min="0" step="0.01"
                        value={customValues[p.id] || 0}
                        onChange={(e) => handleCustomValueChange(p.id, Number(e.target.value))}
                        className={smallInput + ' w-24'}
                      />
                      <span className="text-xs text-neutral-400 dark:text-neutral-500 font-semibold">{currency}</span>
                    </div>
                  )}

                  {splitType === 'percentage' && (
                    <div className="flex items-center gap-1">
                      <input
                        type="number" min="0" max="100"
                        value={customValues[p.id] || 0}
                        onChange={(e) => handleCustomValueChange(p.id, Number(e.target.value))}
                        className={smallInput + ' w-20'}
                      />
                      <span className="text-xs text-neutral-400 dark:text-neutral-500 font-semibold">%</span>
                    </div>
                  )}

                  {splitType === 'shares' && (
                    <div className="flex items-center gap-1">
                      <input
                        type="number" min="1"
                        value={customValues[p.id] || 1}
                        onChange={(e) => handleCustomValueChange(p.id, Number(e.target.value))}
                        className={smallInput + ' w-16 text-center'}
                      />
                      <span className="text-xs text-neutral-400 dark:text-neutral-500 font-semibold">част.</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Нотатка (необов'язково)</label>
            <input
              type="text"
              placeholder="напр. Чек з супермаркету біля вокзалу"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={inputCls + ' text-xs font-medium'}
            />
          </div>

          {/* Validation Warning */}
          {!isValid && validationMessage && (
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-2 text-amber-800 dark:text-amber-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <span>{validationMessage}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-100 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
            >
              Скасувати
            </button>
            <button
              type="submit"
              disabled={!isValid}
              className="px-5 py-2.5 rounded-lg text-xs font-semibold bg-neutral-950 dark:bg-neutral-100 hover:bg-neutral-700 dark:hover:bg-neutral-300 disabled:opacity-50 text-white dark:text-neutral-900 transition shadow-sm"
            >
              Зберегти чек
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
