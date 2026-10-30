import React, { useState } from 'react';
import { Trip, ItineraryItem } from '../../domain/types';
import { X, Calendar } from 'lucide-react';

interface AddItineraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: Trip;
  onAddItem: (item: Omit<ItineraryItem, 'id' | 'tripId'>) => void;
}

export function AddItineraryModal({ isOpen, onClose, trip, onAddItem }: AddItineraryModalProps) {
  if (!isOpen) return null;

  const existingDays = Array.from(new Set(trip.itinerary.map((i) => i.dayNumber))).sort();
  const maxDay = existingDays.length > 0 ? Math.max(...existingDays) : 1;

  const [dayNumber, setDayNumber] = useState<number>(1);
  const [time, setTime] = useState('12:00');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [costEstimate, setCostEstimate] = useState<number>(0);
  const [notes, setNotes] = useState('');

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">Додати пункт маршруту</h3>
              <p className="text-xs text-slate-400">План дій та активностей по днях</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">День подорожі</label>
              <select
                value={dayNumber}
                onChange={(e) => setDayNumber(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {[...Array(maxDay + 2)].map((_, i) => (
                  <option key={i + 1} value={i + 1}>
                    День {i + 1}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Час</label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Назва активності *</label>
            <input
              type="text"
              required
              placeholder="напр. Підйом канатною дорогою або Вечеря"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Локація</label>
            <input
              type="text"
              placeholder="напр. Вершина гори або Колиба Смерека"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Орієнтовний бюджет на групу (₴, якщо є)
            </label>
            <input
              type="number"
              min="0"
              value={costEstimate}
              onChange={(e) => setCostEstimate(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Нотатка / Порада</label>
            <input
              type="text"
              placeholder="напр. Взяти з собою готівку та дощовики"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
            >
              Скасувати
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs"
            >
              Додати в маршрут
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

