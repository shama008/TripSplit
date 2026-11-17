import React, { useState, useEffect } from 'react';
import { Trip, ItineraryItem } from '../../domain/types';
import { getCurrencySymbol } from '../../domain/currencyRates';
import { X, Calendar } from 'lucide-react';

interface AddItineraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: Trip;
  onAddItem: (item: Omit<ItineraryItem, 'id' | 'tripId'>) => void;
}

const inputCls = 'w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-neutral-100/10 focus:border-neutral-400 dark:focus:border-neutral-500 transition';

export function AddItineraryModal({ isOpen, onClose, trip, onAddItem }: AddItineraryModalProps) {
  const existingDays = Array.from(new Set(trip.itinerary.map((i) => i.dayNumber))).sort();
  const maxDay = existingDays.length > 0 ? Math.max(...existingDays) : 1;
  const currencySymbol = getCurrencySymbol(trip.baseCurrency);

  const [dayNumber, setDayNumber] = useState<number>(1);
  const [time, setTime] = useState('12:00');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [costEstimate, setCostEstimate] = useState<number>(0);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (isOpen) {
      setDayNumber(1);
      setTime('12:00');
      setTitle('');
      setLocation('');
      setCostEstimate(0);
      setNotes('');
    }
  }, [isOpen, trip.id]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddItem({
      dayNumber,
      time: time.trim() || undefined,
      title: title.trim(),
      location: location.trim() || undefined,
      notes: notes.trim() || undefined,
      status: 'planned',
      costEstimate: costEstimate > 0 ? costEstimate : undefined,
    });
    onClose();
    setTitle('');
    setLocation('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Додати пункт маршруту"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white dark:bg-neutral-900 rounded-xl max-w-md w-full shadow-sm border border-neutral-200 dark:border-neutral-800 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-5 h-5 text-neutral-500 dark:text-neutral-400" />
            <div>
              <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-base">Додати пункт маршруту</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">План дій та активностей по днях</p>
            </div>
          </div>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 p-1 rounded-lg transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">День подорожі</label>
              <select
                value={dayNumber}
                onChange={(e) => setDayNumber(Number(e.target.value))}
                className={inputCls}
              >
                {[...Array(maxDay + 2)].map((_, i) => (
                  <option key={i + 1} value={i + 1}>День {i + 1}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Час</label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Назва активності *</label>
            <input
              type="text"
              required
              placeholder="напр. Підйом канатною дорогою або Вечеря"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Локація на мапі</label>
            <input
              type="text"
              placeholder="напр. Водоспад Пробій або Колиба Смерека"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className={inputCls}
            />
            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
              <span className="text-[10px] text-neutral-400">Швидкі локації:</span>
              {(trip.destination.toLowerCase().includes('крак')
                ? ['Площа Ринок', 'Вавель', 'Казімєж', 'Сукенниці']
                : trip.destination.toLowerCase().includes('шацьк') || trip.destination.toLowerCase().includes('світ')
                ? ['Озеро Світязь', 'Шацьк', 'Урочище Гряда']
                : ['Яремче', 'Водоспад Пробій', 'Говерла (Заросляк)', 'Буковель']
              ).map((sug) => (
                <button
                  key={sug}
                  type="button"
                  onClick={() => setLocation(sug)}
                  className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 transition"
                >
                  📍 {sug}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
              Орієнтовний бюджет на групу ({currencySymbol}, якщо є)
            </label>
            <input
              type="number"
              min="0"
              value={costEstimate}
              onChange={(e) => setCostEstimate(Number(e.target.value))}
              className={inputCls + ' font-mono-num'}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Нотатка / Порада</label>
            <input
              type="text"
              placeholder="напр. Взяти з собою готівку та дощовики"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={inputCls + ' text-xs font-medium'}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
            >
              Скасувати
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg text-xs font-semibold bg-neutral-950 dark:bg-neutral-100 hover:bg-neutral-700 dark:hover:bg-neutral-300 text-white dark:text-neutral-900 shadow-sm transition"
            >
              Додати в маршрут
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
