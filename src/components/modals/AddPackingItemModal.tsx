import React, { useState } from 'react';
import { Trip, PackingCategory, PackingItem } from '../../domain/types';
import { X, CheckSquare } from 'lucide-react';

interface AddPackingItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: Trip;
  onAddItem: (item: Omit<PackingItem, 'id' | 'tripId'>) => void;
}

const CATEGORIES: { id: PackingCategory; label: string }[] = [
  { id: 'gear', label: '⛺ Спорядження' },
  { id: 'clothing', label: '👕 Одяг' },
  { id: 'food', label: '🥪 Їжа та напої' },
  { id: 'first_aid', label: '🩹 Аптечка' },
  { id: 'electronics', label: '🔋 Електроніка / Зарядки' },
  { id: 'documents', label: '📑 Документи / Страховка' },
  { id: 'other', label: '📦 Інше' },
];

export function AddPackingItemModal({ isOpen, onClose, trip, onAddItem }: AddPackingItemModalProps) {
  if (!isOpen) return null;

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PackingCategory>('gear');
  const [isGroupItem, setIsGroupItem] = useState(true);
  const [assignedToId, setAssignedToId] = useState<string>(trip.participants[0]?.id || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onAddItem({
      title: title.trim(),
      category,
      isGroupItem,
      assignedToParticipantId: isGroupItem ? assignedToId : undefined,
      isPacked: false,
    });

    onClose();
    setTitle('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
              <CheckSquare className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">Додати річ у чек-лист</h3>
              <p className="text-xs text-slate-400">Спільне спорядження або особисті речі</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Що потрібно взяти? *</label>
            <input
              type="text"
              required
              placeholder="напр. Газовий пальник або Теплий фліс"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Категорія</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as PackingCategory)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          {/* Group vs Personal */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isGroupItem}
                onChange={(e) => setIsGroupItem(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-xs font-bold text-slate-800">
                Спільна річ для компанії (призначити відповідального)
              </span>
            </label>

            {isGroupItem && (
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Хто з друзів бере цю річ?
                </label>
                <select
                  value={assignedToId}
                  onChange={(e) => setAssignedToId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {trip.participants.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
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
              Додати в список
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

