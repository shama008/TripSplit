import React, { useState, useEffect } from 'react';
import { Trip, Expense, ExpenseCategory, SplitType, CurrencyCode, KITTY_PAYER_ID } from '../../domain/types';
import { calculateSplits } from '../../domain/calculator/splitEngine';
import { calculateKittySummary } from '../../domain/calculator/kittyEngine';
import { CURRENCY_METAS, SUPPORTED_CURRENCIES, getTripExchangeRate } from '../../domain/currencyRates';
import { parseReceiptText, ParsedReceipt } from '../../domain/receiptParser';
import { X, Receipt, Check, AlertCircle, PiggyBank, Settings2, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';

interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: Trip;
  onAddExpense: (expense: Expense) => void;
  onUpdateExpense?: (expense: Expense) => void;
  editExpense?: Expense | null;
  onOpenCurrencyRates?: () => void;
}

function buildBalancedPercentages(participantIds: string[]): Record<string, number> {
  const map: Record<string, number> = {};
  const count = participantIds.length;
  if (count === 0) return map;
  const base = Math.floor(100 / count);
  let remainder = 100 - base * count;
  participantIds.forEach((id) => {
    const extra = remainder > 0 ? 1 : 0;
    if (remainder > 0) remainder--;
    map[id] = base + extra;
  });
  return map;
}

function buildBalancedExact(participantIds: string[], total: number): Record<string, number> {
  const map: Record<string, number> = {};
  const count = participantIds.length;
  if (count === 0) return map;
  const per = Math.floor((total / count) * 100) / 100;
  const used = per * count;
  const diff = Math.round((total - used) * 100) / 100;
  participantIds.forEach((id, idx) => {
    map[id] = idx === 0 ? Math.round((per + diff) * 100) / 100 : per;
  });
  return map;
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

const inputCls = 'w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-neutral-100/10 focus:border-neutral-400 dark:focus:border-neutral-500 transition';

export function AddExpenseModal({
  isOpen,
  onClose,
  trip,
  onAddExpense,
  onUpdateExpense,
  editExpense,
  onOpenCurrencyRates,
}: AddExpenseModalProps) {
  const kittySummary = calculateKittySummary(trip);
  const participantIds = trip.participants.map((p) => p.id);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('food_drinks');
  const [amount, setAmount] = useState<number>(1200);
  const [currency, setCurrency] = useState<CurrencyCode>(trip.baseCurrency);
  const [rateToBase, setRateToBase] = useState<number>(() => getTripExchangeRate(trip, trip.baseCurrency));
  const [paidById, setPaidById] = useState<string>(trip.participants[0]?.id || '');
  const [splitType, setSplitType] = useState<SplitType>('equal');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');

  // Smart receipt / SMS parser state
  const [isSmartPasteOpen, setIsSmartPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [appliedFeedback, setAppliedFeedback] = useState(false);

  const [equalIncluded, setEqualIncluded] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    trip.participants.forEach((p) => { map[p.id] = true; });
    return map;
  });

  const [customValues, setCustomValues] = useState<Record<string, number>>(() =>
    buildBalancedPercentages(trip.participants.map((p) => p.id))
  );

  useEffect(() => {
    if (!isOpen) return;
    if (editExpense) {
      setTitle(editExpense.title);
      setCategory(editExpense.category);
      setAmount(editExpense.amount);
      setCurrency(editExpense.currency);
      setRateToBase(editExpense.exchangeRateToBase > 0 ? editExpense.exchangeRateToBase : getTripExchangeRate(trip, editExpense.currency));
      setPaidById(editExpense.paidById);
      setSplitType(editExpense.splitType);
      setDate(editExpense.date);
      setNotes(editExpense.notes || '');
      setIsSmartPasteOpen(false);
      setPasteText('');

      const eqMap: Record<string, boolean> = {};
      const splitSet = new Set(editExpense.splits.map((s) => s.participantId));
      trip.participants.forEach((p) => {
        eqMap[p.id] = editExpense.splitType === 'equal' ? splitSet.has(p.id) : true;
      });
      setEqualIncluded(eqMap);

      if (editExpense.splitType === 'percentage') {
        const pctMap: Record<string, number> = {};
        trip.participants.forEach((p) => {
          const found = editExpense.splits.find((s) => s.participantId === p.id);
          pctMap[p.id] = found?.specifiedValue ?? 0;
        });
        setCustomValues(pctMap);
      } else if (editExpense.splitType === 'exact') {
        const exMap: Record<string, number> = {};
        trip.participants.forEach((p) => {
          const found = editExpense.splits.find((s) => s.participantId === p.id);
          exMap[p.id] = found?.amount ?? 0;
        });
        setCustomValues(exMap);
      } else if (editExpense.splitType === 'shares') {
        const shMap: Record<string, number> = {};
        trip.participants.forEach((p) => {
          const found = editExpense.splits.find((s) => s.participantId === p.id);
          shMap[p.id] = found?.specifiedValue ?? 1;
        });
        setCustomValues(shMap);
      } else {
        setCustomValues(buildBalancedPercentages(participantIds));
      }
    } else {
      setTitle('');
      setCategory('food_drinks');
      setAmount(1200);
      setCurrency(trip.baseCurrency);
      setRateToBase(getTripExchangeRate(trip, trip.baseCurrency));
      setPaidById(trip.participants[0]?.id || '');
      setSplitType('equal');
      setDate(new Date().toISOString().split('T')[0]);
      setNotes('');
      setIsSmartPasteOpen(false);
      setPasteText('');
      const eqMap: Record<string, boolean> = {};
      trip.participants.forEach((p) => { eqMap[p.id] = true; });
      setEqualIncluded(eqMap);
      setCustomValues(buildBalancedPercentages(participantIds));
    }
  }, [isOpen, editExpense, trip.id, trip.participants.length, trip.baseCurrency]);

  if (!isOpen) return null;

  const handleCurrencyChange = (newCurr: CurrencyCode) => {
    setCurrency(newCurr);
    setRateToBase(getTripExchangeRate(trip, newCurr));
  };

  const parsedResult: ParsedReceipt | null = pasteText.trim()
    ? parseReceiptText(pasteText, trip.baseCurrency)
    : null;

  const applyParsedReceipt = (parsed?: ParsedReceipt | null) => {
    const target = parsed || parsedResult;
    if (!target) return;

    if (target.title) setTitle(target.title);
    if (target.amount !== null && target.amount > 0) setAmount(target.amount);
    if (target.currency) handleCurrencyChange(target.currency);
    if (target.category) setCategory(target.category);
    if (target.date) setDate(target.date);

    setAppliedFeedback(true);
    setTimeout(() => setAppliedFeedback(false), 2500);
  };

  const handleSampleClick = (sample: string) => {
    setPasteText(sample);
    const parsed = parseReceiptText(sample, trip.baseCurrency);
    applyParsedReceipt(parsed);
  };

  const amountInBase = amount * (rateToBase > 0 ? rateToBase : 1);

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

  const handleSplitTypeChange = (nextMode: SplitType) => {
    setSplitType(nextMode);
    if (nextMode === 'percentage') {
      setCustomValues(buildBalancedPercentages(participantIds));
    } else if (nextMode === 'exact') {
      setCustomValues(buildBalancedExact(participantIds, amount));
    } else if (nextMode === 'shares') {
      const shMap: Record<string, number> = {};
      participantIds.forEach((id) => { shMap[id] = 1; });
      setCustomValues(shMap);
    }
  };

  let isValid = true;
  let validationMessage = '';
  if (!title.trim()) {
    isValid = false; validationMessage = 'Введіть назву чека';
  } else if (amount <= 0) {
    isValid = false; validationMessage = 'Сума витрати має бути більшою за 0';
  } else if (currency !== trip.baseCurrency && rateToBase <= 0) {
    isValid = false; validationMessage = 'Вкажіть коректний курс валюти більший за 0';
  } else if (splitType === 'exact') {
    const sum = Object.values(customValues).reduce((acc, v) => acc + v, 0);
    if (Math.abs(sum - amount) > 0.05) {
      isValid = false;
      validationMessage = `Сума часток (${sum.toFixed(2)} ${currency}) не дорівнює чеку (${amount} ${currency}). Залишок: ${(amount - sum).toFixed(2)} ${currency}`;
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
    const safeRate = currency === trip.baseCurrency ? 1 : rateToBase;
    if (editExpense && onUpdateExpense) {
      onUpdateExpense({
        ...editExpense,
        title: title.trim(),
        category,
        amount,
        currency,
        exchangeRateToBase: safeRate,
        paidById,
        splitType,
        splits,
        date,
        notes: notes.trim() || undefined,
      });
    } else {
      const newExpense: Expense = {
        id: `exp-${Date.now()}`,
        tripId: trip.id,
        title: title.trim(),
        category,
        amount,
        currency,
        exchangeRateToBase: safeRate,
        paidById,
        splitType,
        splits,
        date,
        notes: notes.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      onAddExpense(newExpense);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={editExpense ? 'Редагувати чек' : 'Додати новий чек'}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-neutral-900 rounded-xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-sm border border-neutral-200 dark:border-neutral-800 overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <Receipt className="w-5 h-5 text-neutral-500 dark:text-neutral-400" />
            <div>
              <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-base">
                {editExpense ? 'Редагувати чек / витрату' : 'Додати новий чек / витрату'}
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Гнучкий спліт з банківською точністю</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Закрити"
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 p-1 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
          {/* Smart Receipt & Bank Parser Accordion */}
          <div className="rounded-xl border border-indigo-200 dark:border-indigo-800/60 bg-gradient-to-br from-indigo-50/70 via-indigo-50/30 to-purple-50/20 dark:from-indigo-950/30 dark:via-neutral-900 dark:to-purple-950/20 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setIsSmartPasteOpen(!isSmartPasteOpen)}
                className="flex items-center gap-2 text-left group"
              >
                <div className="w-6 h-6 rounded-lg bg-indigo-500/10 dark:bg-indigo-400/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition">
                      Розумний парсер чека / SMS
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-mono">
                      Mono • Privat24 • EU
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Вставте пуш з банку або чек — дані заповняться автоматично
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setIsSmartPasteOpen(!isSmartPasteOpen)}
                className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 p-1 rounded-md transition"
              >
                {isSmartPasteOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>

            {isSmartPasteOpen && (
              <div className="space-y-3 pt-1 border-t border-indigo-100/60 dark:border-indigo-900/40">
                <div>
                  <textarea
                    rows={2}
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    placeholder="Вставте SMS, пуш або нотатку (напр. 'Сільпо 1 450.50 ₴' або 'WOG 1 200 грн 02.11')..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 resize-none"
                  />
                </div>

                {/* Quick sample chips */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-medium text-neutral-500 dark:text-neutral-400">Приклади:</span>
                  {[
                    'Сільпо 1 450.50 ₴',
                    'WOG 1 200 грн',
                    'Укрзалізниця 820 ₴ 02.11',
                    'Biedronka Krakow 64.50 PLN',
                  ].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => handleSampleClick(sample)}
                      className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 hover:border-indigo-400 dark:hover:border-indigo-600 text-neutral-700 dark:text-neutral-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
                    >
                      {sample}
                    </button>
                  ))}
                </div>

                {/* Live Parsed Preview & Apply Button */}
                {parsedResult && (parsedResult.amount !== null || parsedResult.title) && (
                  <div className="p-2.5 rounded-lg bg-white dark:bg-neutral-800/80 border border-indigo-200 dark:border-indigo-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="text-xs space-y-0.5">
                      <div className="font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                        <span>{parsedResult.title || 'Чек'}</span>
                        {parsedResult.amount !== null && (
                          <span className="font-mono-num font-bold text-indigo-600 dark:text-indigo-400">
                            {parsedResult.amount.toLocaleString('uk-UA')} {parsedResult.currency}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-2">
                        <span>Категорія: <strong className="text-neutral-700 dark:text-neutral-300">{CATEGORIES.find((c) => c.id === parsedResult.category)?.label || parsedResult.category}</strong></span>
                        <span>•</span>
                        <span>Дата: <strong className="text-neutral-700 dark:text-neutral-300 font-mono-num">{parsedResult.date}</strong></span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {appliedFeedback ? (
                        <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Застосовано!
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => applyParsedReceipt()}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition flex items-center gap-1.5"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Застосувати
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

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
                step="any"
                required
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className={inputCls + ' text-base font-bold font-mono-num'}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Валюта чека</label>
              <select
                value={currency}
                onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
                className={inputCls}
              >
                {SUPPORTED_CURRENCIES.map((code) => {
                  const meta = CURRENCY_METAS[code];
                  return (
                    <option key={code} value={code}>
                      {meta.flag} {code} ({meta.symbol}) — {meta.name}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          {/* Currency exchange rate card if currency differs from base currency */}
          {currency !== trip.baseCurrency && (
            <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700/80 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                  <Settings2 className="w-3.5 h-3.5 text-accent" />
                  <span>Курс конвертації до {trip.baseCurrency}</span>
                </span>
                {onOpenCurrencyRates && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCurrencyRates();
                    }}
                    className="text-accent hover:underline text-[11px] font-medium"
                  >
                    Курси подорожі ⚙️
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono text-neutral-500 dark:text-neutral-400">
                  1 {currency} =
                </span>
                <input
                  type="number"
                  step="0.0001"
                  min="0.0001"
                  value={rateToBase || ''}
                  onChange={(e) => setRateToBase(parseFloat(e.target.value) || 0)}
                  className="w-24 px-2 py-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 font-mono-num font-bold text-neutral-900 dark:text-neutral-100 text-xs focus:ring-1 focus:ring-accent"
                />
                <span className="font-bold text-neutral-700 dark:text-neutral-300 font-mono-num">
                  {CURRENCY_METAS[trip.baseCurrency].symbol}
                </span>

                <div className="ml-auto text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                  В бюджеті:{' '}
                  <span className="font-mono-num text-accent font-bold">
                    {amountInBase.toLocaleString('uk-UA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
                    {CURRENCY_METAS[trip.baseCurrency].symbol}
                  </span>
                </div>
              </div>
            </div>
          )}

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
                  onClick={() => handleSplitTypeChange(mode.id as SplitType)}
                  className={`py-2 rounded-lg text-xs font-semibold border transition ${
                    splitType === mode.id
                      ? 'bg-neutral-950 dark:bg-neutral-100 text-white dark:text-neutral-900 border-neutral-950 dark:border-neutral-100 shadow-sm'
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
