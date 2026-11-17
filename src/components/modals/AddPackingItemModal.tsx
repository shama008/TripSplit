import React, { useState, useEffect } from 'react';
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

const inputCls = 'w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-neutral-100/10 focus:border-neutral-400 dark:focus:border-neutral-500 transition';

export function AddPackingItemModal({ isOpen, onClose, trip, onAddItem }: AddPackingItemModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PackingCategory>('gear');
  const [isGroupItem, setIsGroupItem] = useState(true);
  const [assignedToId, setAssignedToId] = useState<string>(trip.participants[0]?.id || '');

  useEffect(() => {
    if (isOpen) {
      setTitle('');
      setCategory('gear');
      setIsGroupItem(true);
      setAssignedToId(trip.participants[0]?.id || '');
    }
  }, [isOpen, trip.id]);

  if (!isOpen) return null;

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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Додати річ у чек-лист"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white dark:bg-neutral-900 rounded-xl max-w-md w-full shadow-sm border border-neutral-200 dark:border-neutral-800 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <CheckSquare className="w-5 h-5 text-neutral-500 dark:text-neutral-400" />
            <div>
              <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-base">Додати річ у чек-лист</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Спільне спорядження або особисті речі</p>
            </div>
          </div>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 p-1 rounded-lg transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Що потрібно взяти? *</label>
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
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Категорія</label>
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
          <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-700 space-y-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isGroupItem}
                onChange={(e) => setIsGroupItem(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                Спільна річ для компанії (призначити відповідального)
              </span>
            </label>

            {isGroupItem && (
              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                  Хто з друзів бере цю річ?
                </label>
                <select
                  value={assignedToId}
                  onChange={(e) => setAssignedToId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-semibold bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {trip.participants.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
            )}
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
              Додати в список
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
