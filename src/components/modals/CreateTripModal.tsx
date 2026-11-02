import React, { useState } from 'react';
import { Trip, CurrencyCode, Participant } from '../../domain/types';
import { X, Plus, Trash2, Compass } from 'lucide-react';

interface CreateTripModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateTrip: (newTrip: Trip) => void;
}

const AVATAR_COLORS = [
  '#10b981', // emerald
  '#6366f1', // indigo
  '#f59e0b', // amber
  '#ec4899', // pink
  '#0ea5e9', // sky
  '#8b5cf6', // violet
  '#14b8a6', // teal
  '#f97316', // orange
];

export function CreateTripModal({ isOpen, onClose, onCreateTrip }: CreateTripModalProps) {
  if (!isOpen) return null;

  const [name, setName] = useState('');
  const [destination, setDestination] = useState('');
  const [baseCurrency, setBaseCurrency] = useState<CurrencyCode>('UAH');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0]
  );
  const [participants, setParticipants] = useState<string[]>(['Я (Організатор)', 'Друг 1', 'Друг 2']);
  const [newParticipantInput, setNewParticipantInput] = useState('');

  const handleAddParticipant = () => {
    if (!newParticipantInput.trim()) return;
    setParticipants([...participants, newParticipantInput.trim()]);
    setNewParticipantInput('');
  };

  const handleRemoveParticipant = (index: number) => {
    if (participants.length <= 2) {
      alert('Потрібно щонайменше 2 учасники!');
      return;
    }
    setParticipants(participants.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const formattedParticipants: Participant[] = participants.map((pName, index) => ({
      id: `p-${Date.now()}-${index}`,
      name: pName,
      avatarColor: AVATAR_COLORS[index % AVATAR_COLORS.length],
    }));

    const newTrip: Trip = {
      id: `trip-${Date.now()}`,
      name: name.trim(),
      destination: destination.trim() || 'Україна',
      description: `Подорож компанії: ${participants.join(', ')}`,
      baseCurrency,
      startDate,
      endDate,
      participants: formattedParticipants,
      expenses: [],
      settlements: [],
      itinerary: [
        {
          id: `it-${Date.now()}-1`,
          tripId: `trip-${Date.now()}`,
          dayNumber: 1,
          time: '10:00',
          title: 'Зустріч та початок подорожі',
          location: destination.trim() || 'Місце збору',
          status: 'planned',
        },
      ],
      packingList: [
        {
          id: `pk-${Date.now()}-1`,
          tripId: `trip-${Date.now()}`,
          title: 'Документи та гроші / картки',
          category: 'documents',
          isGroupItem: false,
          isPacked: false,
        },
        {
          id: `pk-${Date.now()}-2`,
          tripId: `trip-${Date.now()}`,
          title: 'Похідна аптечка',
          category: 'first_aid',
          isGroupItem: true,
          assignedToParticipantId: formattedParticipants[0]?.id,
          isPacked: false,
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onCreateTrip(newTrip);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white dark:bg-neutral-900 rounded-xl max-w-lg w-full shadow-sm border border-neutral-200 dark:border-neutral-800 overflow-hidden my-8 text-neutral-900 dark:text-neutral-100">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-neutral-500 dark:text-neutral-400" />
            <div>
              <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-base">Створити нову подорож</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Чистий простір під вашу реальну поїздку</p>
            </div>
          </div>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 p-1 rounded-lg transition">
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
              placeholder="напр. Вікенд у Львові або Похід на Синевир"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-neutral-100/10 focus:border-neutral-400"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Місце / Локація
              </label>
              <input
                type="text"
                placeholder="напр. Львів, Карпати, Рим"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-neutral-100/10 focus:border-neutral-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Базова валюта
              </label>
              <select
                value={baseCurrency}
                onChange={(e) => setBaseCurrency(e.target.value as CurrencyCode)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-neutral-100/10 focus:border-neutral-400"
              >
                <option value="UAH">₴ Гривня (UAH)</option>
                <option value="EUR">€ Євро (EUR)</option>
                <option value="USD">$ Долар (USD)</option>
                <option value="PLN">zł Злотий (PLN)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Дата початку
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-neutral-100/10 focus:border-neutral-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Дата закінчення
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-neutral-100/10 focus:border-neutral-400"
              />
            </div>
          </div>

          {/* Participants Builder */}
          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
              Хто їде в поїздку? ({participants.length} друзів)
            </label>

            <div className="flex gap-2 mb-2.5">
              <input
                type="text"
                placeholder="Ім'я друга"
                value={newParticipantInput}
                onChange={(e) => setNewParticipantInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddParticipant())}
                className="flex-1 px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-neutral-100/10 focus:border-neutral-400"
              />
              <button
                type="button"
                onClick={handleAddParticipant}
                className="px-3.5 py-2 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 font-semibold text-xs rounded-lg flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Додати</span>
              </button>
            </div>

            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {participants.map((pName, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-2 rounded-lg bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/80 dark:border-neutral-800 text-xs font-medium"
                >
                  <div className="flex items-center gap-2">
                    <div
                      className="w-5 h-5 rounded-full text-white text-[10px] font-bold flex items-center justify-center"
                      style={{ backgroundColor: AVATAR_COLORS[index % AVATAR_COLORS.length] }}
                    >
                      {pName[0]}
                    </div>
                    <span>{pName}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveParticipant(index)}
                    className="text-neutral-400 hover:text-rose-500 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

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
              className="px-5 py-2.5 rounded-lg text-xs font-semibold btn-accent transition shadow-sm"
            >
              Створити та почати планування
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
