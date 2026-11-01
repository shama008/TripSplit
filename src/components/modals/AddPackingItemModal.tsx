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

const inputCls = 'w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition';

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-zinc-900 rounded-3xl max-w-md w-full shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
        {/* Header */}
        <div className="bg-zinc-950 dark:bg-zinc-800 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white" style={{ backgroundColor: "var(--accent)" }}>
              <CheckSquare className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">Додати річ у чек-лист</h3>
              <p className="text-xs text-zinc-400">Спільне спорядження або особисті речі</p>
            </div>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-white p-1 rounded-lg transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">Що потрібно взяти? *</label>
            <input
              type="text"
              required
              placeholder="напр. Газовий пальник або Теплий фліс"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">Категорія</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as PackingCategory)}
              className={inputCls}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.label}</option>
              ))}
            </select>
          </div>

          {/* Group vs Personal */}
          <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700 space-y-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isGroupItem}
                onChange={(e) => setIsGroupItem(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                Спільна річ для компанії (призначити відповідального)
              </span>
            </label>

            {isGroupItem && (
              <div>
                <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-400 mb-1">
                  Хто з друзів бере цю річ?
                </label>
                <select
                  value={assignedToId}
                  onChange={(e) => setAssignedToId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {trip.participants.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            >
              Скасувати
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-bold bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-700 dark:hover:bg-zinc-300 text-white dark:text-zinc-900 shadow-xs transition"
            >
              Додати в список
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
