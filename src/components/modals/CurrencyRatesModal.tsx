import { useState, useEffect } from 'react';
import {
  X,
  RotateCcw,
  Check,
  TrendingUp,
  ArrowRightLeft,
  DollarSign,
  Info,
} from 'lucide-react';
import { CurrencyCode, Trip } from '../../domain/types';
import {
  CURRENCY_METAS,
  SUPPORTED_CURRENCIES,
  getDefaultRateToBase,
  getTripExchangeRate,
  convertAmount,
} from '../../domain/currencyRates';

interface CurrencyRatesModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: Trip;
  onUpdateRates: (rates: Partial<Record<CurrencyCode, number>>, recalculateExisting: boolean) => void;
  onResetRates: (recalculateExisting: boolean) => void;
}

export function CurrencyRatesModal({
  isOpen,
  onClose,
  trip,
  onUpdateRates,
  onResetRates,
}: CurrencyRatesModalProps) {
  // Other currencies to configure (excluding trip.baseCurrency)
  const otherCurrencies = SUPPORTED_CURRENCIES.filter((c) => c !== trip.baseCurrency);

  // Local state for editing rates
  const [rates, setRates] = useState<Partial<Record<CurrencyCode, number>>>(() => {
    const initial: Partial<Record<CurrencyCode, number>> = {};
    otherCurrencies.forEach((c) => {
      initial[c] = getTripExchangeRate(trip, c);
    });
    return initial;
  });

  const [recalculateExisting, setRecalculateExisting] = useState(true);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Converter state
  const [converterAmount, setConverterAmount] = useState<number>(100);
  const [converterCurrency, setConverterCurrency] = useState<CurrencyCode>(
    otherCurrencies[0] || 'EUR'
  );

  useEffect(() => {
    if (!isOpen) return;
    const next: Partial<Record<CurrencyCode, number>> = {};
    SUPPORTED_CURRENCIES.filter((c) => c !== trip.baseCurrency).forEach((c) => {
      next[c] = getTripExchangeRate(trip, c);
    });
    setRates(next);
    setConverterCurrency(SUPPORTED_CURRENCIES.find((c) => c !== trip.baseCurrency) || 'EUR');
    setSaveSuccess(false);
  }, [isOpen, trip.id, trip.baseCurrency, trip.customExchangeRates]);

  if (!isOpen) return null;

  const handleRateChange = (curr: CurrencyCode, valueStr: string) => {
    const val = parseFloat(valueStr);
    setRates((prev) => ({
      ...prev,
      [curr]: isNaN(val) ? 0 : val,
    }));
  };

  const handleSetMarketDefault = (curr: CurrencyCode) => {
    const def = getDefaultRateToBase(curr, trip.baseCurrency);
    setRates((prev) => ({
      ...prev,
      [curr]: def,
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateRates(rates, recalculateExisting);
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      onClose();
    }, 600);
  };

  const handleReset = () => {
    onResetRates(recalculateExisting);
    const resetValues: Partial<Record<CurrencyCode, number>> = {};
    otherCurrencies.forEach((c) => {
      resetValues[c] = getDefaultRateToBase(c, trip.baseCurrency);
    });
    setRates(resetValues);
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      onClose();
    }, 600);
  };

  const baseMeta = CURRENCY_METAS[trip.baseCurrency];
  const convertedResult = convertAmount(
    converterAmount,
    converterCurrency,
    trip.baseCurrency,
    rates,
    trip.baseCurrency
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Курси валют подорожі"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white dark:bg-neutral-900 rounded-xl max-w-lg w-full shadow-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden my-8 animate-fade-in-up">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-accent" />
            </div>
            <div>
              <h3 className="font-bold text-neutral-900 dark:text-neutral-100 text-base leading-snug">
                Курси валют подорожі
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Базова валюта:{' '}
                <span className="font-bold text-neutral-900 dark:text-neutral-200">
                  {trip.baseCurrency} ({baseMeta.symbol})
                </span>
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

        <form onSubmit={handleSave} className="p-6 space-y-6">
          {/* Base currency info pill */}
          <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700/80 text-xs text-neutral-600 dark:text-neutral-400 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-accent shrink-0 mt-0.5" />
            <p>
              Всі спліти, спільна каса та оптимізація боргів розраховуються у базовій валюті (<strong>{trip.baseCurrency}</strong>).
              Чеки в інших валютах автоматично конвертуються за вказаним тут курсом.
            </p>
          </div>

          {/* Rates List */}
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider">
              Обмінні курси до 1 {trip.baseCurrency}
            </label>

            <div className="space-y-2.5">
              {otherCurrencies.map((curr) => {
                const meta = CURRENCY_METAS[curr];
                const marketDefault = getDefaultRateToBase(curr, trip.baseCurrency);
                const currentVal = rates[curr] ?? marketDefault;
                const isCustom = Math.abs(currentVal - marketDefault) > 0.0001;

                return (
                  <div
                    key={curr}
                    className="p-3.5 rounded-xl bg-neutral-50/70 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-[140px]">
                      <span className="text-xl leading-none" role="img" aria-label={meta.name}>
                        {meta.flag}
                      </span>
                      <div>
                        <div className="flex items-center gap-1.5 font-bold text-neutral-900 dark:text-neutral-100 text-sm">
                          <span>{curr}</span>
                          <span className="text-xs text-neutral-500 font-normal">({meta.symbol})</span>
                          {isCustom && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300">
                              Власний
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block truncate max-w-[130px]">
                          {meta.name}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-mono font-medium text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                          1 {curr} =
                        </span>
                        <input
                          type="number"
                          step="0.0001"
                          min="0.0001"
                          value={currentVal || ''}
                          onChange={(e) => handleRateChange(curr, e.target.value)}
                          className="w-24 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 text-sm font-mono-num font-bold text-right focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition"
                        />
                        <span className="text-xs font-bold text-neutral-700 dark:text-neutral-300 font-mono-num">
                          {baseMeta.symbol}
                        </span>
                      </div>

                      {isCustom && (
                        <button
                          type="button"
                          onClick={() => handleSetMarketDefault(curr)}
                          className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-200/60 dark:hover:bg-neutral-700 transition"
                          title={`Скинути до ринкового орієнтиру (${marketDefault})`}
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recalculate existing expenses checkbox */}
          <label className="flex items-start gap-2.5 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={recalculateExisting}
              onChange={(e) => setRecalculateExisting(e.target.checked)}
              className="mt-0.5 rounded text-accent focus:ring-accent"
            />
            <div className="text-xs">
              <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                Перерахувати вже збережені чеки за оновленими курсами
              </span>
              <p className="text-neutral-500 dark:text-neutral-400">
                Автоматично оновить суму у {trip.baseCurrency} для всіх раніше доданих витрат в іноземній валюті.
              </p>
            </div>
          </label>

          {/* Quick Currency Converter */}
          <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800">
            <div className="p-3.5 rounded-xl bg-neutral-50/80 dark:bg-neutral-800/40 border border-neutral-200 dark:border-neutral-700">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2.5">
                <ArrowRightLeft className="w-3.5 h-3.5 text-accent" />
                <span>Швидкий калькулятор конвертації</span>
              </div>

              <div className="grid grid-cols-2 gap-3 items-center">
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min="1"
                    value={converterAmount || ''}
                    onChange={(e) => setConverterAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 text-sm font-mono-num font-bold focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition"
                    placeholder="100"
                  />
                  <select
                    value={converterCurrency}
                    onChange={(e) => setConverterCurrency(e.target.value as CurrencyCode)}
                    className="px-2 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-accent"
                  >
                    {otherCurrencies.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="p-2 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700/60 text-right">
                  <span className="text-[10px] text-neutral-400 block">Еквівалент:</span>
                  <span className="font-mono-num font-bold text-sm text-neutral-900 dark:text-neutral-100 text-accent">
                    {convertedResult.toLocaleString('uk-UA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
                    {baseMeta.symbol}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 font-medium text-xs hover:bg-neutral-100 dark:hover:bg-neutral-800 transition flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Стандартні курси</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl text-neutral-600 dark:text-neutral-400 font-medium text-sm hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
              >
                Скасувати
              </button>

              <button
                type="submit"
                disabled={saveSuccess}
                className="px-5 py-2.5 rounded-xl bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 font-bold text-sm hover:opacity-90 transition flex items-center gap-2"
              >
                {saveSuccess ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-500" />
                    <span>Збережено</span>
                  </>
                ) : (
                  <>
                    <TrendingUp className="w-4 h-4 text-accent" />
                    <span>Зберегти курси</span>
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

