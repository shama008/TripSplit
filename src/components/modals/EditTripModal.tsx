import React, { useState, useEffect } from 'react';
import { Trip, CurrencyCode } from '../../domain/types';
import { useToast } from '../../context/ToastContext';
import { X, Calendar, MapPin, Compass, Check } from 'lucide-react';

interface EditTripModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: Trip;
  onUpdateTrip: (details: {
    name?: string;
    destination?: string;
    description?: string;
    startDate?: string;
    endDate?: string;
    baseCurrency?: CurrencyCode;
  }) => void;
}

export function EditTripModal({
  isOpen,
  onClose,
  trip,
  onUpdateTrip,
}: EditTripModalProps) {
  const { showToast } = useToast();
  const [name, setName] = useState(trip.name);
  const [destination, setDestination] = useState(trip.destination);
  const [description, setDescription] = useState(trip.description || '');
  const [startDate, setStartDate] = useState(
    trip.startDate || new Date().toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState(
    trip.endDate ||
      new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0]
  );
  const [baseCurrency, setBaseCurrency] = useState<CurrencyCode>(trip.baseCurrency);

  useEffect(() => {
    setName(trip.name);
    setDestination(trip.destination);
    setDescription(trip.description || '');
    setStartDate(trip.startDate || new Date().toISOString().split('T')[0]);
    setEndDate(
      trip.endDate ||
        new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0]
    );
    setBaseCurrency(trip.baseCurrency);
  }, [trip]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (startDate && endDate && endDate < startDate) {
      showToast('Дата закінчення не може бути раніше дати початку', 'warning');
      return;
    }

    onUpdateTrip({
      name: name.trim(),
      destination: destination.trim() || 'Україна',
      description: description.trim() || undefined,
      startDate,
      endDate,
      baseCurrency,
    });
    onClose();
  };

  const handleSetQuickDates = (daysFromNow: number, duration: number) => {
    const start = new Date(Date.now() + daysFromNow * 86400000);
    const end = new Date(start.getTime() + (duration - 1) * 86400000);
    setStartDate(start.toISOString().split('T')[0]);
    setEndDate(end.toISOString().split('T')[0]);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Редагувати подорож"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="card-theme rounded-xl max-w-lg w-full shadow-sm border border-neutral-200 dark:border-neutral-800 overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-accent" />
            <div>
              <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-base">
                Налаштування подорожі
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Зміна дат, назви, локації та валюти
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 p-1 rounded-lg transition"
            title="Закрити (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
              Назва подорожі *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Локація / Напрямок
              </label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-medium focus:ring-1 focus:ring-accent"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Базова валюта
              </label>
              <select
                value={baseCurrency}
                onChange={(e) => setBaseCurrency(e.target.value as CurrencyCode)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-medium focus:ring-1 focus:ring-accent"
              >
                <option value="UAH">₴ Гривня (UAH)</option>
                <option value="EUR">€ Євро (EUR)</option>
                <option value="USD">$ Долар (USD)</option>
                <option value="PLN">zł Злотий (PLN)</option>
                <option value="GBP">£ Фунт (GBP)</option>
              </select>
            </div>
          </div>

          {/* Dates Section */}
          <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-700 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-sky-500" />
                Дати подорожі
              </span>
              <span className="text-[11px] font-mono-num text-neutral-500">
                {startDate} — {endDate}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-1">
                  Дата початку (виїзду)
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-mono-num font-medium"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-1">
                  Дата закінчення
                </label>
                <input
                  type="date"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-mono-num font-medium"
                />
              </div>
            </div>

            {/* Quick date presets */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] text-neutral-400">Швидкі дати:</span>
              <button
                type="button"
                onClick={() => handleSetQuickDates(0, 3)}
                className="px-2 py-0.5 rounded-md bg-neutral-200/80 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 text-[11px] hover:bg-neutral-300"
              >
                Сьогодні (3 дні)
              </button>
              <button
                type="button"
                onClick={() => handleSetQuickDates(5, 3)}
                className="px-2 py-0.5 rounded-md bg-neutral-200/80 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 text-[11px] hover:bg-neutral-300"
              >
                Наступні вихідні
              </button>
              <button
                type="button"
                onClick={() => handleSetQuickDates(14, 7)}
                className="px-2 py-0.5 rounded-md bg-neutral-200/80 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 text-[11px] hover:bg-neutral-300"
              >
                Через 2 тижні (7 днів)
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
              Опис / Примітки
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Короткий опис або план"
              className="w-full px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-medium focus:ring-1 focus:ring-accent"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-100 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
            >
              Скасувати
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold btn-accent transition shadow-sm"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Зберегти зміни</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

