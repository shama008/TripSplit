import React, { useState } from 'react';
import { Trip } from '../../domain/types';
import { X, Users, UserPlus, Trash2, Edit2, Check } from 'lucide-react';

interface ManageParticipantsModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: Trip;
  onUpdateName: (id: string, newName: string) => void;
  onAddParticipant: (name: string) => void;
  onRemoveParticipant: (id: string) => void;
}

export function ManageParticipantsModal({
  isOpen,
  onClose,
  trip,
  onUpdateName,
  onAddParticipant,
  onRemoveParticipant,
}: ManageParticipantsModalProps) {
  if (!isOpen) return null;

  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNameValue, setEditNameValue] = useState('');

  const handleStartEdit = (id: string, currentName: string) => {
    setEditingId(id);
    setEditNameValue(currentName);
  };

  const handleSaveEdit = (id: string) => {
    if (editNameValue.trim()) {
      onUpdateName(id, editNameValue.trim());
    }
    setEditingId(null);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddParticipant(newName.trim());
    setNewName('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-zinc-900 rounded-3xl max-w-md w-full shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
        {/* Header */}
        <div className="bg-zinc-950 dark:bg-zinc-800 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white" style={{ backgroundColor: "var(--accent)" }}>
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">Учасники подорожі</h3>
              <p className="text-xs text-zinc-400">Редагування імен та додавання друзів</p>
            </div>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-white p-1 rounded-lg transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* Add New Participant Form */}
          <form onSubmit={handleAddSubmit} className="flex gap-2">
            <input
              type="text"
              placeholder="Ім'я нового друга (напр. Тарас)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition"
            />
            <button
              type="submit"
              disabled={!newName.trim()}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-700 dark:hover:bg-zinc-300 disabled:opacity-50 text-white dark:text-zinc-900 transition flex items-center gap-1.5 shadow-xs shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              <span>Додати</span>
            </button>
          </form>

          {/* Current Participants List */}
          <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
            <label className="block text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-2">
              Друзі в поїздці ({trip.participants.length})
            </label>

            {trip.participants.map((p) => {
              const isEditing = editingId === p.id;
              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/50 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div
                      className="w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-xs"
                      style={{ backgroundColor: p.avatarColor }}
                    >
                      {p.name[0]}
                    </div>

                    {isEditing ? (
                      <div className="flex items-center gap-1.5 flex-1">
                        <input
                          type="text"
                          value={editNameValue}
                          onChange={(e) => setEditNameValue(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit(p.id)}
                          autoFocus
                          className="w-full px-2.5 py-1 text-xs font-bold rounded-lg border border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100 transition"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(p.id)}
                          className="p-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition"
                          title="Зберегти ім'я"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span className="font-bold text-zinc-900 dark:text-zinc-100 text-xs sm:text-sm truncate">
                        {p.name}
                      </span>
                    )}
                  </div>

                  {!isEditing && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(p.id, p.name)}
                        className="p-1.5 text-zinc-400 dark:text-zinc-500 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg hover:bg-white dark:hover:bg-zinc-700 transition"
                        title="Змінити ім'я"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`Видалити "${p.name}" зі списку учасників?`)) {
                            onRemoveParticipant(p.id);
                          }
                        }}
                        className="p-1.5 text-zinc-400 dark:text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-white dark:hover:bg-zinc-700 transition"
                        title="Видалити"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-700 dark:hover:bg-zinc-300 text-white dark:text-zinc-900 transition"
            >
              Готово
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
